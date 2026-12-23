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

  // Single Source of Truth: "ベン!!" activation modes
  const BEN_MODES = Object.freeze([
    Object.freeze({
      id: 'hold',
      label: 'SL+SR＋倒す',
      shortNote: 'SL+SR＋奥倒しで「ベン！！」',
      hint: 'SL と SR の両方を押しながら奥へカタッと倒すと発動します（最も誤動作しにくい推奨設定）。',
    }),
    Object.freeze({
      id: 'tilt',
      label: '奥に倒すのみ',
      shortNote: '奥に倒して「ベン！！」',
      hint: 'ボタン不要で水平からカタッと奥へ倒すと「ベン！！」が発動します（役なし時は短い振動 1 回のみ）。',
    }),
    Object.freeze({
      id: 'button',
      label: 'SL+SR同時押し',
      shortNote: 'SL+SR同時押しで「ベン！！」',
      hint: '傾きを使わず、SL と SR の同時押しだけで「ベン！！」を発動します（傾き誤爆ゼロで確実に上がれます）。',
    }),
  ]);
  const DEFAULT_BEN_MODE = BEN_MODES[0].id;

  // Single Source of Truth: Horizontal (sideways) button/sensor mapping for both R and L
  // Note: On Joy-Con (L) held sideways (90deg CCW), the printed arrows rotate with the
  // controller, so right button shows → (raw: down), bottom shows ↓ (raw: left),
  // left shows ← (raw: up), and top shows ↑ (raw: right).
  const SIDEWAYS_CONTROLS = Object.freeze([
    Object.freeze({
      key: 'btnRight',
      quickLabel: '右ボタン',
      shortAction: '右=おく',
      phys: { R: 'x', L: 'down' },
      svgLabel: { R: 'X', L: '→' },
      title: { R: '右ボタン（X）', L: '右ボタン（→）' },
      action: '官能基をおく / 決定',
      desc: '選択中のベンゼン環頂点に官能基を配置します（タイトルでは開始、結果画面ではリトライ）。配置時に軽い HD 振動が返ります。',
    }),
    Object.freeze({
      key: 'btnBottom',
      quickLabel: '下ボタン',
      shortAction: '下=パス',
      phys: { R: 'a', L: 'left' },
      svgLabel: { R: 'A', L: '↓' },
      title: { R: '下ボタン（A）', L: '下ボタン（↓）' },
      action: 'パス / もどる',
      desc: '引いた官能基を見送って次のターンへ進みます。モーダル表示中は閉じる操作になります。',
    }),
    Object.freeze({
      key: 'btnLeft',
      quickLabel: '左ボタン',
      shortAction: '左=Hにもどす',
      phys: { R: 'b', L: 'up' },
      svgLabel: { R: 'B', L: '←' },
      title: { R: '左ボタン（B）', L: '左ボタン（←）' },
      action: 'H にもどす',
      desc: '選択中の頂点の官能基を 1 ターン消費して水素（H）に戻します。',
    }),
    Object.freeze({
      key: 'btnTop',
      quickLabel: '上ボタン',
      shortAction: '上=役一覧',
      phys: { R: 'y', L: 'right' },
      svgLabel: { R: 'Y', L: '↑' },
      title: { R: '上ボタン（Y）', L: '上ボタン（↑）' },
      action: '役一覧の開閉',
      desc: 'プレイ中でもワンボタンで化合物の役一覧（レシピ帳）を開閉できます。',
    }),
    Object.freeze({
      key: 'sl',
      quickLabel: 'SL',
      phys: { R: 'sl', L: 'sl' },
      svgLabel: { R: 'SL', L: 'SL' },
      title: { R: '左肩ボタン（SL）', L: '左肩ボタン（SL）' },
      action: '左へ切替 ／ SR と同時押しでベン操作',
      desc: '単押しで頂点・3択ドラフトを左へ切替。SR と両方押しながら奥へ倒すと安全に「ベン！！」を発動できます。',
    }),
    Object.freeze({
      key: 'sr',
      quickLabel: 'SR',
      phys: { R: 'sr', L: 'sr' },
      svgLabel: { R: 'SR', L: 'SR' },
      title: { R: '右肩ボタン（SR）', L: '右肩ボタン（SR）' },
      action: '右へ切替 ／ SL と同時押しでベン操作',
      desc: '単押しで頂点・3択ドラフトを右へ切替。SL と両方押しながら奥へ倒すと安全に「ベン！！」を発動できます。',
    }),
    Object.freeze({
      key: 'stick',
      quickLabel: 'Stick',
      phys: { R: 'rightStick', L: 'leftStick' },
      svgLabel: { R: 'Stick', L: 'Stick' },
      title: { R: 'アナログスティック（左）', L: 'アナログスティック（左）' },
      action: '6頂点を選択 ／ 押し込みで右上メニュー',
      desc: '横持ちで倒した 6 方向にベンゼン環の頂点（1〜6位）がスナップします。スティックを 1 回押し込むと右上の「あそびかた・役一覧・メニュー」にカーソルが移ります。',
    }),
    Object.freeze({
      key: 'subLeft',
      quickLabel: null,
      phys: { R: 'home', L: 'minus' },
      svgLabel: { R: 'H', L: '−' },
      title: { R: 'HOME ボタン（左上）', L: '− ボタン（左上）' },
      action: 'メニュー / 予備ボタン',
      desc: 'Joy-Con (L) では設定・ポーズメニュー開閉、Joy-Con (R) では予備ボタンとして配置されます。',
    }),
    Object.freeze({
      key: 'subRight',
      quickLabel: null,
      phys: { R: 'plus', L: 'capture' },
      svgLabel: { R: '+', L: '□' },
      title: { R: '+ ボタン（右上）', L: 'キャプチャーボタン（右上）' },
      action: 'メニュー / 予備ボタン',
      desc: 'Joy-Con (R) では設定・ポーズメニュー開閉、Joy-Con (L) では予備ボタンとして配置されます。',
    }),
    Object.freeze({
      key: 'imu',
      quickLabel: '奥に倒す（ベン！！）',
      phys: { R: 'benflip', L: 'benflip' },
      svgLabel: { R: '傾き', L: '傾き' },
      title: { R: '傾きセンサー（SL+SR＋奥に倒す）', L: '傾きセンサー（SL+SR＋奥に倒す）' },
      action: '「ベン！！」発動（ランク別 HD 振動）',
      desc: '麻雀牌を倒すように SL+SR を押しながら奥へ倒すと発動。SS は演出終了まで長時間、S は約半分、A/B は短時間、役なしは倒した瞬間の 1 回だけ振動します。',
    }),
  ]);

  function normalizeBenMode(mode) {
    return BEN_MODES.some((m) => m.id === mode) ? mode : DEFAULT_BEN_MODE;
  }

  function getBenModeSpec(mode) {
    const id = normalizeBenMode(mode);
    return BEN_MODES.find((m) => m.id === id) || BEN_MODES[0];
  }

  function getControlSpec(key) {
    return SIDEWAYS_CONTROLS.find((c) => c.key === key) || null;
  }

  function resolveSidewaysKey(side, rawButton) {
    if (!rawButton) return null;
    if (rawButton === 'benflip' || rawButton === 'shake') return 'imu';
    const primary = side === 'L' ? 'L' : 'R';
    const secondary = primary === 'L' ? 'R' : 'L';
    const found =
      SIDEWAYS_CONTROLS.find((c) => c.phys && c.phys[primary] === rawButton) ||
      SIDEWAYS_CONTROLS.find((c) => c.phys && c.phys[secondary] === rawButton);
    return found ? found.key : null;
  }

  // Single Source of Truth: Map raw vertical stick (rx, ry) to sideways screen-space (hx, hy)
  // Joy-Con (L) is rotated 90deg CCW (hx = ry, hy = -rx); Joy-Con (R) is rotated 90deg CW (hx = -ry, hy = rx).
  function mapSidewaysStick(side, rx, ry) {
    if (side === 'L') {
      return { hx: ry, hy: -rx };
    }
    return { hx: -ry, hy: rx };
  }

  function formatControlsSummary(benMode) {
    const modeSpec = getBenModeSpec(benMode);
    const faceNotes = SIDEWAYS_CONTROLS.filter((c) => c.shortAction).map((c) => c.shortAction);
    return `横持ち操作：スティック / SL・SR で選択（押込=右上メニュー） ／ ${faceNotes.join(' ／ ')} ／ ${modeSpec.shortNote}`;
  }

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
    const pid = joyCon && joyCon.device ? joyCon.device.productId : 0;
    const name = (joyCon && joyCon.device && joyCon.device.productName) || '';
    if (pid === 0x2006) return 'L';
    if (pid === 0x2007 && !/Famicom|HVC/i.test(name)) return 'R';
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

  const waitMs = (ms) => new Promise((r) => setTimeout(r, ms));

  async function attachJoyCon(joyCon, lib) {
    if (!joyCon || !joyCon.device || joyCon.eventListenerAttached) return;

    const side = detectSide(joyCon, lib);
    const productName = joyCon.device.productName || 'Joy-Con';

    await joyCon.open();
    if (typeof joyCon.enableStandardFullMode === 'function') {
      await joyCon.enableStandardFullMode();
      await waitMs(25);
    }
    if (typeof joyCon.enableIMUMode === 'function') {
      await joyCon.enableIMUMode();
      await waitMs(25);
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
        if (btnName.startsWith('_') || typeof pressed !== 'boolean') continue;
        const wasPressed = Boolean(stateEntry.prevButtons[btnName]);
        if (pressed && !wasPressed) {
          emit('buttondown', { side, button: btnName, productName, bothShoulders });
        } else if (!pressed && wasPressed) {
          emit('buttonup', { side, button: btnName, productName, bothShoulders });
        }
        stateEntry.prevButtons[btnName] = pressed;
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
    BEN_MODES,
    DEFAULT_BEN_MODE,
    SIDEWAYS_CONTROLS,
    normalizeBenMode,
    getBenModeSpec,
    getControlSpec,
    resolveSidewaysKey,
    mapSidewaysStick,
    formatControlsSummary,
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
