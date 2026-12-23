// =========================================================================
// JOY-CON WEB-HID BRIDGE (uses vendor/joy-con-webhid.es.js)
// Supports horizontal (sideways) button/stick input, IMU forward-tip
// ("カタッと奥に倒す"), SL+SR dual-shoulder safety lock, and rank-scaled HD rumble.
// =========================================================================
(function (global) {
  'use strict';

  const POLL_INTERVAL_MS = 2000;

  // Forward-tip ("カタッと奥に倒す") state machine parameters
  const NEUTRAL_MAX_DEG = 24;        // Horizontal hold posture range
  const ARM_HOLD_MS = 220;           // Must hold neutral posture before arming
  const FLIP_TRIGGER_DEG = 46;       // Forward tilt threshold (rail dipping away)
  const FLIP_MIN_GYRO_DPS = 95;      // Intentional snappy "カタッ" angular speed
  const FLIP_HOLD_FALLBACK_MS = 140; // Or deliberate steady tilt past threshold
  const FLIP_COOLDOWN_MS = 1200;     // Prevent accidental double triggers

  let libModule = null;
  let pollTimer = null;
  let rumbleTimers = [];

  // Map<HIDDevice, { joyCon, side, productName, prevButtons, lastBattery, flipState }>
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

  // Compute forward-tip angle in degrees (positive = rail SL/SR tipping away/down)
  function calcForwardTiltDeg(side, accel) {
    if (!accel) return 0;
    const ay = Number(accel.y) || 0;
    const az = Number(accel.z) || 0;
    // Hardware Y points toward rail on Joy-Con (L) and away from rail on Joy-Con (R)
    const railAxis = side === 'L' ? ay : -ay;
    const verticalAxis = Math.max(0.0001, Math.abs(az));
    return Math.atan2(railAxis, verticalAxis) * (180 / Math.PI);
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
      prevBothShoulders: false,
      lastBattery: null,
      flipState: {
        neutralSince: 0,
        armed: false,
        pastThresholdSince: 0,
        lastTriggeredAt: 0,
        smoothedDeg: 0,
      },
    };
    trackedDevices.set(joyCon.device, stateEntry);

    joyCon.addEventListener('hidinput', ({ detail }) => {
      if (!detail) return;

      if (detail.batteryLevel) {
        stateEntry.lastBattery = detail.batteryLevel;
      }

      // Edge-detected button presses + SL & SR dual-press detection
      const buttons = detail.buttonStatus || {};
      const bothShoulders = Boolean(buttons.sl && buttons.sr);
      if (bothShoulders && !stateEntry.prevBothShoulders) {
        emit('bothshoulders', { side, productName });
      }
      stateEntry.prevBothShoulders = bothShoulders;

      for (const [btnName, pressed] of Object.entries(buttons)) {
        const wasPressed = Boolean(stateEntry.prevButtons[btnName]);
        if (pressed && !wasPressed) {
          emit('buttondown', { side, button: btnName, productName, bothShoulders });
        } else if (!pressed && wasPressed) {
          emit('buttonup', { side, button: btnName, productName, bothShoulders });
        }
        stateEntry.prevButtons[btnName] = Boolean(pressed);
      }

      // Orientation & forward-tip ("カタッと奥に倒す") detection
      const orientation = detail.actualOrientation || null;
      const accel = detail.actualAccelerometer || null;
      const gyroDps = detail.actualGyroscope && detail.actualGyroscope.dps ? detail.actualGyroscope.dps : null;
      const fs = stateEntry.flipState;
      const now = performance.now();

      let forwardDeg = fs.smoothedDeg;
      if (accel) {
        const rawDeg = calcForwardTiltDeg(side, accel);
        forwardDeg = fs.smoothedDeg * 0.65 + rawDeg * 0.35;
        fs.smoothedDeg = forwardDeg;

        const gyroPitchSpeed = gyroDps
          ? Math.max(Math.abs(Number(gyroDps.x) || 0), Math.abs(Number(gyroDps.y) || 0))
          : 0;

        // 1. Arm only after holding near-horizontal neutral posture
        if (Math.abs(forwardDeg) <= NEUTRAL_MAX_DEG) {
          if (fs.neutralSince === 0) fs.neutralSince = now;
          if (!fs.armed && now - fs.neutralSince >= ARM_HOLD_MS && now - fs.lastTriggeredAt >= FLIP_COOLDOWN_MS) {
            fs.armed = true;
          }
          fs.pastThresholdSince = 0;
        } else {
          fs.neutralSince = 0;
        }

        // 2. Trigger when tipped forward ("奥に倒す") from armed neutral posture
        if (fs.armed && forwardDeg >= FLIP_TRIGGER_DEG) {
          if (fs.pastThresholdSince === 0) fs.pastThresholdSince = now;
          const isSnappyFlip = gyroPitchSpeed >= FLIP_MIN_GYRO_DPS;
          const isDeliberateHold = now - fs.pastThresholdSince >= FLIP_HOLD_FALLBACK_MS;

          if (isSnappyFlip || isDeliberateHold) {
            fs.armed = false;
            fs.pastThresholdSince = 0;
            fs.lastTriggeredAt = now;
            emit('benflip', {
              side,
              forwardDeg,
              gyroPitchSpeed,
              holdingBothShoulders: bothShoulders,
            });
          }
        } else if (forwardDeg < FLIP_TRIGGER_DEG * 0.8) {
          fs.pastThresholdSince = 0;
        }
      }

      if (orientation || accel) {
        emit('tilt', {
          side,
          alpha: orientation ? Number(orientation.alpha) : 0,
          beta: orientation ? Number(orientation.beta) : 0,
          gamma: orientation ? Number(orientation.gamma) : 0,
          forwardDeg,
          armed: fs.armed,
          bothShoulders,
          accel,
        });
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
    stopRumble();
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

  function sendRumbleRaw(lowFreq, highFreq, amplitude) {
    for (const entry of trackedDevices.values()) {
      if (typeof entry.joyCon.rumble === 'function') {
        entry.joyCon.rumble(lowFreq, highFreq, amplitude).catch(() => {});
      }
    }
  }

  function stopRumble() {
    rumbleTimers.forEach((id) => clearTimeout(id));
    rumbleTimers = [];
    sendRumbleRaw(320, 600, 0);
  }

  async function rumble(lowFreq = 320, highFreq = 600, amplitude = 0.4, durationMs = 140) {
    if (trackedDevices.size === 0) return;
    stopRumble();
    sendRumbleRaw(lowFreq, highFreq, amplitude);
    if (durationMs > 0) {
      rumbleTimers.push(setTimeout(() => sendRumbleRaw(lowFreq, highFreq, 0), durationMs));
    }
  }

  // Play a multi-step HD rumble sequence (refreshes Joy-Con motor for multi-second effects)
  function rumbleSequence(steps) {
    if (trackedDevices.size === 0 || !Array.isArray(steps) || steps.length === 0) return;
    stopRumble();
    let elapsed = 0;
    steps.forEach((step) => {
      const startAt = elapsed;
      const dur = Math.max(0, Number(step.durationMs) || 0);
      rumbleTimers.push(setTimeout(() => {
        sendRumbleRaw(step.lowFreq || 320, step.highFreq || 600, step.amplitude || 0);
      }, startAt));
      elapsed += dur;
    });
    rumbleTimers.push(setTimeout(() => sendRumbleRaw(320, 600, 0), elapsed));
  }

  // Split a continuous rumble span into motor-refresh chunks so Joy-Con does not auto-decay
  function buildSustainedSteps(totalMs, startAmp, endAmp, lowFreq, highFreq, chunkMs = 450) {
    const dur = Math.max(0, Math.round(totalMs));
    if (dur <= 0) return [];
    const count = Math.max(1, Math.ceil(dur / chunkMs));
    const steps = [];
    for (let i = 0; i < count; i++) {
      const segMs = i === count - 1 ? dur - i * chunkMs : chunkMs;
      const t = count === 1 ? 0 : i / (count - 1);
      const amp = startAmp + (endAmp - startAmp) * t;
      steps.push({ lowFreq, highFreq, amplitude: amp, durationMs: Math.max(40, segMs) });
    }
    return steps;
  }

  // Dynamic, timing-driven HD rumble (no hardcoded finisher durations).
  // `timing` is supplied by game-finisher.js: { chargeMs, totalMs, ssTotalMs }
  function playBenRumble(rank, timing = {}) {
    if (trackedDevices.size === 0) return;

    if (!rank || rank === 'NONE') {
      // No Yaku: single short tactile pulse only
      rumble(220, 480, 0.28, 85);
      return;
    }

    const chargeMs = Math.max(0, Number(timing.chargeMs) || 0);
    const totalMs = Math.max(chargeMs, Number(timing.totalMs) || 0);
    const releaseMs = Math.max(0, totalMs - chargeMs);
    const ssTotalMs = Math.max(totalMs, Number(timing.ssTotalMs) || totalMs);

    if (rank === 'SS') {
      // Continuous rumble through charge + full finisher duration until cut-in ends
      const steps = [
        ...buildSustainedSteps(chargeMs, 0.34, 0.60, 165, 380, 400),
        ...buildSustainedSteps(releaseMs, 0.90, 0.38, 175, 540, 450),
      ];
      rumbleSequence(steps);
    } else if (rank === 'S') {
      // Roughly half of SS total duration, capped to own finisher duration
      const targetTotal = Math.min(totalMs, Math.round(ssTotalMs * 0.5));
      const impactMs = Math.max(180, targetTotal - chargeMs);
      const steps = [
        ...buildSustainedSteps(chargeMs, 0.30, 0.42, 190, 380, 350),
        ...buildSustainedSteps(impactMs, 0.72, 0.38, 205, 560, 420),
      ];
      rumbleSequence(steps);
    } else if (rank === 'A') {
      // Short impact proportional to own finisher duration
      const impactMs = Math.min(releaseMs || totalMs, Math.max(240, Math.round(totalMs * 0.36)));
      rumbleSequence(buildSustainedSteps(impactMs, 0.52, 0.26, 250, 600, 240));
    } else {
      // Rank B: crisp brief pulse proportional to own finisher duration
      const impactMs = Math.min(releaseMs || totalMs, Math.max(160, Math.round(totalMs * 0.32)));
      rumble(290, 640, 0.38, impactMs);
    }
  }

  global.JoyConBridge = {
    isSupported,
    getEnvironmentStatus,
    connect,
    disconnectAll,
    getConnectedDevices,
    rumble,
    rumbleSequence,
    stopRumble,
    playBenRumble,
    on,
    off,
  };
})(window);
