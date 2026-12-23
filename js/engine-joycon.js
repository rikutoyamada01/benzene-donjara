// =========================================================================
// JOY-CON WEB-HID BRIDGE (uses vendor/joy-con-webhid.es.js)
// Conflict-free standalone engine module — does not modify existing UI/state.
// =========================================================================
(function (global) {
  'use strict';

  const POLL_INTERVAL_MS = 2000;
  const SHAKE_THRESHOLD_G = 1.65;
  const SHAKE_COOLDOWN_MS = 650;

  let libModule = null;
  let pollTimer = null;
  let lastShakeTime = 0;

  // Map<HIDDevice, { joyCon, side, prevButtons, lastBattery }>
  const trackedDevices = new Map();

  // Map<string, Set<Function>>
  const listeners = new Map();

  function emit(eventName, payload) {
    const set = listeners.get(eventName);
    if (!set) return;
    set.forEach((fn) => {
      try {
        fn(payload);
      } catch (err) {
        console.error(`[JoyConBridge] listener error (${eventName}):`, err);
      }
    });
  }

  function on(eventName, handler) {
    if (typeof handler !== 'function') return () => {};
    if (!listeners.has(eventName)) listeners.set(eventName, new Set());
    listeners.get(eventName).add(handler);
    return () => off(eventName, handler);
  }

  function off(eventName, handler) {
    const set = listeners.get(eventName);
    if (set) set.delete(handler);
  }

  function getEnvironmentStatus() {
    const hasHid = typeof navigator !== 'undefined' && 'hid' in navigator;
    const isSecure = typeof window !== 'undefined' && Boolean(window.isSecureContext);
    const protocol = typeof location !== 'undefined' ? location.protocol : '';

    if (protocol === 'file:') {
      return {
        supported: false,
        hasHid,
        isSecureContext: isSecure,
        protocol,
        message: 'WebHIDは file:// では動作しません。VS Code Live Server（http://localhost）または HTTPS 経由で開いてください。',
      };
    }
    if (!isSecure) {
      return {
        supported: false,
        hasHid,
        isSecureContext: isSecure,
        protocol,
        message: 'WebHIDはセキュアコンテキスト（https:// または http://localhost）でのみ利用できます。',
      };
    }
    if (!hasHid) {
      return {
        supported: false,
        hasHid,
        isSecureContext: isSecure,
        protocol,
        message: 'このブラウザは WebHID API に非対応です。PC版の Google Chrome または Microsoft Edge を使用してください。',
      };
    }
    return {
      supported: true,
      hasHid: true,
      isSecureContext: true,
      protocol,
      message: 'WebHID を利用できます。',
    };
  }

  function isSupported() {
    return getEnvironmentStatus().supported;
  }

  async function loadLibrary() {
    if (libModule) return libModule;
    const candidates = [
      new URL('vendor/joy-con-webhid.es.js', document.baseURI).href,
      new URL('../vendor/joy-con-webhid.es.js', document.baseURI).href,
    ];
    let lastError = null;
    for (const url of candidates) {
      try {
        libModule = await import(url);
        return libModule;
      } catch (err) {
        lastError = err;
      }
    }
    throw new Error(`joy-con-webhid の読み込みに失敗しました: ${lastError ? lastError.message : 'unknown error'}`);
  }

  function detectSide(joyCon, lib) {
    if (lib && lib.JoyConLeft && joyCon instanceof lib.JoyConLeft) return 'L';
    if (lib && lib.JoyConRight && joyCon instanceof lib.JoyConRight) return 'R';
    const name = (joyCon && joyCon.device && joyCon.device.productName) || '';
    if (/\(L\)|Left/i.test(name)) return 'L';
    if (/\(R\)|Right/i.test(name)) return 'R';
    return 'other';
  }

  async function attachJoyCon(joyCon, lib) {
    if (!joyCon || !joyCon.device || joyCon.eventListenerAttached) return;

    const side = detectSide(joyCon, lib);
    const productName = joyCon.device.productName || 'Joy-Con';

    await joyCon.open();
    if (typeof joyCon.enableStandardFullMode === 'function') {
      await joyCon.enableStandardFullMode();
    }
    if (typeof joyCon.enableIMUMode === 'function') {
      await joyCon.enableIMUMode();
    }
    if (typeof joyCon.enableVibration === 'function') {
      await joyCon.enableVibration();
    }

    const stateEntry = {
      joyCon,
      side,
      productName,
      prevButtons: {},
      lastBattery: null,
    };
    trackedDevices.set(joyCon.device, stateEntry);

    joyCon.addEventListener('hidinput', ({ detail }) => {
      if (!detail) return;

      if (detail.batteryLevel) {
        stateEntry.lastBattery = detail.batteryLevel;
      }

      // Edge-detected button presses
      const buttons = detail.buttonStatus || {};
      for (const [btnName, pressed] of Object.entries(buttons)) {
        const wasPressed = Boolean(stateEntry.prevButtons[btnName]);
        if (pressed && !wasPressed) {
          emit('buttondown', { side, button: btnName, productName });
        } else if (!pressed && wasPressed) {
          emit('buttonup', { side, button: btnName, productName });
        }
        stateEntry.prevButtons[btnName] = Boolean(pressed);
      }

      // Orientation & IMU
      const orientation = detail.actualOrientation || null;
      const accel = detail.actualAccelerometer || null;
      if (orientation || accel) {
        emit('tilt', {
          side,
          alpha: orientation ? Number(orientation.alpha) : 0,
          beta: orientation ? Number(orientation.beta) : 0,
          gamma: orientation ? Number(orientation.gamma) : 0,
          accel,
        });
      }

      // Shake / swing gesture detection (for "ベン!!" trigger)
      if (accel) {
        const ax = Number(accel.x) || 0;
        const ay = Number(accel.y) || 0;
        const az = Number(accel.z) || 0;
        const mag = Math.sqrt(ax * ax + ay * ay + az * az);
        const now = performance.now();
        if (mag >= SHAKE_THRESHOLD_G && now - lastShakeTime >= SHAKE_COOLDOWN_MS) {
          lastShakeTime = now;
          emit('shake', { side, magnitude: mag, accel });
        }
      }

      emit('input', { side, productName, detail });
    });

    joyCon.eventListenerAttached = true;
    emit('connect', { side, productName, joyCon });
  }

  async function syncConnectedDevices() {
    if (!libModule || !libModule.connectedJoyCons) return;
    for (const joyCon of libModule.connectedJoyCons.values()) {
      if (!joyCon.eventListenerAttached) {
        try {
          await attachJoyCon(joyCon, libModule);
        } catch (err) {
          console.error('[JoyConBridge] attach error:', err);
        }
      }
    }
    // Detect disconnected devices
    for (const [device, entry] of trackedDevices.entries()) {
      if (!device.opened) {
        trackedDevices.delete(device);
        emit('disconnect', { side: entry.side, productName: entry.productName });
      }
    }
  }

  function startPolling() {
    if (pollTimer) return;
    pollTimer = setInterval(syncConnectedDevices, POLL_INTERVAL_MS);
  }

  function stopPolling() {
    if (!pollTimer) return;
    clearInterval(pollTimer);
    pollTimer = null;
  }

  async function connect() {
    const env = getEnvironmentStatus();
    if (!env.supported) {
      throw new Error(env.message);
    }
    const lib = await loadLibrary();
    await lib.connectJoyCon();
    await syncConnectedDevices();
    startPolling();
    return getConnectedDevices();
  }

  async function disconnectAll() {
    stopPolling();
    for (const [device, entry] of trackedDevices.entries()) {
      try {
        if (device.opened) await device.close();
      } catch (err) {
        console.warn('[JoyConBridge] close warning:', err);
      }
      trackedDevices.delete(device);
      emit('disconnect', { side: entry.side, productName: entry.productName });
    }
  }

  function getConnectedDevices() {
    return Array.from(trackedDevices.values()).map((entry) => ({
      side: entry.side,
      productName: entry.productName,
      batteryLevel: entry.lastBattery,
    }));
  }

  async function rumble(lowFreq = 320, highFreq = 600, amplitude = 0.4, durationMs = 140) {
    const tasks = [];
    for (const entry of trackedDevices.values()) {
      if (typeof entry.joyCon.rumble === 'function') {
        tasks.push(
          entry.joyCon.rumble(lowFreq, highFreq, amplitude).catch(() => {})
        );
      }
    }
    await Promise.all(tasks);
    if (durationMs > 0) {
      setTimeout(() => {
        for (const entry of trackedDevices.values()) {
          if (typeof entry.joyCon.rumble === 'function') {
            entry.joyCon.rumble(lowFreq, highFreq, 0).catch(() => {});
          }
        }
      }, durationMs);
    }
  }

  global.JoyConBridge = {
    isSupported,
    getEnvironmentStatus,
    connect,
    disconnectAll,
    getConnectedDevices,
    rumble,
    on,
    off,
  };
})(window);
