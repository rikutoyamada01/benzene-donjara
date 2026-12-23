// =========================================================================
// 8B. SETTINGS & PAUSE MENU MODAL (Issue #2 & #5)
// =========================================================================
const settingsDraft = {
  drawMode: 'single',
  maxTurns: 6,
};

let joyconBenMode = window.JoyConBridge ? window.JoyConBridge.DEFAULT_BEN_MODE : 'hold';

function getJoyConBenMode() {
  return joyconBenMode;
}

function setJoyConBenMode(mode) {
  joyconBenMode = window.JoyConBridge
    ? window.JoyConBridge.normalizeBenMode(mode)
    : 'hold';
}

function persistSettings() {
  saveSettings({
    drawMode: state.drawMode,
    maxTurns: state.maxTurns,
    soundOn: isSoundEnabled(),
    reducedMotion: isReducedMotion(),
    joyconBenMode,
  });
}

function hasPendingRuleChanges() {
  return state.screen === 'playing' && (
    settingsDraft.drawMode !== state.drawMode ||
    settingsDraft.maxTurns !== state.maxTurns
  );
}

function renderSettingsModal() {
  const isPlaying = state.screen === 'playing';
  const titleEl = document.getElementById('settings-modal-title');
  if (titleEl) {
    titleEl.textContent = isPlaying ? 'メニュー・設定' : 'ゲーム設定';
  }
  const ruleBadge = document.getElementById('settings-rule-badge');
  if (ruleBadge) {
    ruleBadge.textContent = isPlaying ? '変更時はやり直し' : 'すぐ反映';
  }

  const singleBtn = document.getElementById('seg-mode-single');
  const draftBtn = document.getElementById('seg-mode-draft');
  if (singleBtn) singleBtn.classList.toggle('is-active', settingsDraft.drawMode === 'single');
  if (draftBtn) draftBtn.classList.toggle('is-active', settingsDraft.drawMode === 'draft');

  const modeHint = document.getElementById('settings-mode-hint');
  if (modeHint) {
    modeHint.textContent = settingsDraft.drawMode === 'draft'
      ? '3枚のこうほから1枚えらべます。大役（ランクS/SS）をねらいやすい戦略モードです。'
      : '1ターンに1枚ランダムにひきます。運とひらめきのスタンダードモードです。';
  }

  [6, 8, 10].forEach(t => {
    const btn = document.getElementById(`seg-turns-${t}`);
    if (btn) btn.classList.toggle('is-active', settingsDraft.maxTurns === t);
  });

  const soundOnNow = isSoundEnabled();
  const sOnBtn = document.getElementById('seg-sound-on');
  const sOffBtn = document.getElementById('seg-sound-off');
  if (sOnBtn) sOnBtn.classList.toggle('is-active', soundOnNow);
  if (sOffBtn) sOffBtn.classList.toggle('is-active', !soundOnNow);

  const reducedNow = isReducedMotion();
  const mStdBtn = document.getElementById('seg-motion-std');
  const mLowBtn = document.getElementById('seg-motion-low');
  if (mStdBtn) mStdBtn.classList.toggle('is-active', !reducedNow);
  if (mLowBtn) mLowBtn.classList.toggle('is-active', reducedNow);

  const pending = hasPendingRuleChanges();
  const pendingNote = document.getElementById('settings-pending-note');
  if (pendingNote) pendingNote.classList.toggle('show', pending);

  renderJoyConSettings();

  const footer = document.getElementById('settings-footer');
  if (!footer) return;

  if (!isPlaying) {
    footer.innerHTML = '';
  } else if (pending) {
    footer.innerHTML = `
      <button type="button" class="btn-settings-danger" onclick="applySettingsAndRestart()">適用してやり直す</button>
    `;
  } else {
    footer.innerHTML = `
      <div class="settings-footer-actions">
        <button type="button" class="btn-settings-secondary" onclick="openRankingFromMenu()"><svg class="ui-ic ic-sm" aria-hidden="true"><use href="#ic-trophy"/></svg> ランキング</button>
        <button type="button" class="btn-settings-secondary" onclick="startTutorialFromMenu()"><svg class="ui-ic ic-sm" aria-hidden="true"><use href="#ic-help"/></svg> チュートリアル</button>
        <button type="button" class="btn-settings-secondary" onclick="restartFromMenu()"><svg class="ui-ic ic-sm" aria-hidden="true"><use href="#ic-rotate"/></svg> やり直す</button>
        <button type="button" class="btn-settings-secondary" onclick="goToTitleFromMenu()"><svg class="ui-ic ic-sm" aria-hidden="true"><use href="#ic-home"/></svg> タイトルへ</button>
      </div>
    `;
  }
}

function openSettingsModal() {
  settingsDraft.drawMode = state.drawMode;
  settingsDraft.maxTurns = state.maxTurns;
  renderSettingsModal();
  openModal('settings-modal');
}

function selectSettingDrawMode(mode) {
  if (mode !== 'single' && mode !== 'draft') return;
  settingsDraft.drawMode = mode;
  SFX.cursor();
  if (state.screen === 'title') {
    state.drawMode = mode;
    persistSettings();
    updateTitleRuleSummary();
  }
  renderSettingsModal();
}

function selectSettingMaxTurns(turns) {
  if (![6, 8, 10].includes(turns)) return;
  settingsDraft.maxTurns = turns;
  SFX.cursor();
  if (state.screen === 'title') {
    state.maxTurns = turns;
    persistSettings();
    updateTitleRuleSummary();
  }
  renderSettingsModal();
}

function selectSettingSound(enabled) {
  setSoundEnabled(enabled, true);
  persistSettings();
  renderSettingsModal();
}

function selectSettingReducedMotion(enabled) {
  setReducedMotion(enabled);
  SFX.cursor();
  persistSettings();
  renderSettingsModal();
}

function applySettingsAndRestart() {
  if (typeof endTutorial === 'function') endTutorial(false);
  state.drawMode = settingsDraft.drawMode;
  state.maxTurns = settingsDraft.maxTurns;
  persistSettings();
  updateTitleRuleSummary();
  closeModals();
  SFX.cursor();
  resetGame();
}

function cancelSettingsChanges() {
  settingsDraft.drawMode = state.drawMode;
  settingsDraft.maxTurns = state.maxTurns;
  closeModals();
}

function restartFromMenu() {
  closeModals();
  SFX.cursor();
  if (typeof isTutorialActive === 'function' && isTutorialActive()) {
    beginTutorialSession();
  } else {
    resetGame();
  }
}

function startTutorialFromMenu() {
  closeModals();
  startTutorial();
}

function openRankingFromMenu() {
  closeModals();
  openModal('ranking-modal');
}

function goToTitleFromMenu() {
  showTitleScreen();
}

function renderJoyConSettings(errorMsg = '') {
  const badge = document.getElementById('joycon-status-badge');
  const hint = document.getElementById('joycon-status-hint');
  const btnConnect = document.getElementById('btn-joycon-connect');
  const btnRumble = document.getElementById('btn-joycon-rumble');
  const btnDisconnect = document.getElementById('btn-joycon-disconnect');
  if (!badge || !hint) return;

  if (!window.JoyConBridge) {
    badge.textContent = '読込エラー';
    badge.className = 'joycon-status-badge is-unsupported';
    hint.textContent = 'Joy-Con モジュールを読み込めませんでした。';
    return;
  }

  const env = window.JoyConBridge.getEnvironmentStatus();
  const devices = window.JoyConBridge.getConnectedDevices();
  const connected = devices.length > 0;

  if (btnRumble) btnRumble.disabled = !connected;
  if (btnDisconnect) btnDisconnect.disabled = !connected;
  if (btnConnect) btnConnect.textContent = connected ? 'Joy-Con を追加接続' : 'Joy-Con を接続';

  if (connected) {
    badge.textContent = `接続中 (${devices.length}台)`;
    badge.className = 'joycon-status-badge is-connected';
    const names = devices.map((d) => `${d.productName} [${d.side}]`).join(' / ');
    hint.textContent = errorMsg || `接続済み: ${names}`;
  } else if (!env.supported) {
    badge.textContent = '環境要確認';
    badge.className = 'joycon-status-badge is-unsupported';
    hint.textContent = errorMsg || env.message;
  } else {
    badge.textContent = '未接続';
    badge.className = 'joycon-status-badge';
    hint.textContent = errorMsg || 'PCのBluetoothでペアリング後、「Joy-Con を接続」を押してください。';
  }
  const guideConn = document.getElementById('jc-guide-conn-status');
  if (guideConn) {
    guideConn.textContent = connected
      ? `接続中: ${devices.map((d) => `${d.productName} [${d.side}]`).join(' / ')}`
      : (errorMsg || (env.supported ? '未接続' : env.message));
  }

  const benSeg = document.getElementById('settings-jcben-seg');
  if (benSeg && window.JoyConBridge.BEN_MODES) {
    benSeg.innerHTML = window.JoyConBridge.BEN_MODES.map((m) => `
      <button type="button" id="seg-jcben-${m.id}" class="seg-btn ${joyconBenMode === m.id ? 'is-active' : ''}" onclick="selectSettingJoyConBenMode('${m.id}')">${m.label}</button>
    `).join('');
  }
  const benHint = document.getElementById('settings-jcben-hint');
  if (benHint && typeof window.JoyConBridge.getBenModeSpec === 'function') {
    benHint.textContent = window.JoyConBridge.getBenModeSpec(joyconBenMode).hint;
  }
  const controlsNote = document.getElementById('joycon-controls-note');
  if (controlsNote && typeof window.JoyConBridge.formatControlsSummary === 'function') {
    controlsNote.textContent = window.JoyConBridge.formatControlsSummary(joyconBenMode);
  }
}

function selectSettingJoyConBenMode(mode) {
  setJoyConBenMode(mode);
  SFX.cursor();
  persistSettings();
  renderJoyConSettings();
  if (window.inputGuide) window.inputGuide.render();
}

async function connectJoyConFromSettings() {
  if (!window.JoyConBridge) return;
  try {
    SFX.cursor();
    await window.JoyConBridge.connect();
    renderJoyConSettings();
  } catch (err) {
    renderJoyConSettings(err && err.message ? err.message : '接続に失敗しました。');
  }
}

async function testJoyConRumbleFromSettings() {
  if (!window.JoyConBridge) return;
  SFX.cursor();
  await window.JoyConBridge.rumble(320, 620, 0.45, 150);
}

async function disconnectJoyConFromSettings() {
  if (!window.JoyConBridge) return;
  SFX.cursor();
  await window.JoyConBridge.disconnectAll();
  renderJoyConSettings();
}

// =========================================================================
// 8C. IN-GAME INTERACTIVE JOY-CON GUIDE MODAL (generated from JoyConBridge)
// =========================================================================
const jcGuideState = {
  tab: 'setup',
  os: 'win',
  side: 'R',
  key: 'btnRight',
};

function renderJoyConGuideQuickRow() {
  const row = document.getElementById('jc-quick-row');
  if (!row || !window.JoyConBridge || !window.JoyConBridge.SIDEWAYS_CONTROLS) return;
  row.innerHTML = window.JoyConBridge.SIDEWAYS_CONTROLS
    .filter((c) => Boolean(c.quickLabel))
    .map((c) => `
      <button type="button" class="jc-quick-btn ${jcGuideState.key === c.key ? 'is-active' : ''}" data-jckey="${c.key}" onclick="selectJoyConGuideKey('${c.key}')">${c.quickLabel}</button>
    `)
    .join('');
}

function openJoyConGuideModal(initialTab = 'setup') {
  SFX.cursor();
  closeModals();
  renderJoyConGuideQuickRow();
  switchJoyConGuideTab(initialTab);
  switchJoyConGuideSide(jcGuideState.side);
  renderJoyConSettings();
  openModal('joycon-guide-modal');
}

function closeJoyConGuideToSettings() {
  SFX.cursor();
  closeModals();
  openSettingsModal();
}

function switchJoyConGuideTab(tab) {
  jcGuideState.tab = tab;
  document.querySelectorAll('#joycon-guide-modal .jc-tab-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.jctab === tab);
  });
  ['setup', 'mapping', 'trouble'].forEach((id) => {
    const el = document.getElementById(`jc-panel-${id}`);
    if (el) el.classList.toggle('is-hidden', id !== tab);
  });
}

function switchJoyConGuideOs(os) {
  jcGuideState.os = os;
  document.querySelectorAll('#joycon-guide-modal .jc-os-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.jcos === os);
  });
  const winEl = document.getElementById('jc-os-win');
  const macEl = document.getElementById('jc-os-mac');
  if (winEl) winEl.classList.toggle('is-hidden', os !== 'win');
  if (macEl) macEl.classList.toggle('is-hidden', os !== 'mac');
}

function switchJoyConGuideSide(side) {
  if (side !== 'R' && side !== 'L') return;
  jcGuideState.side = side;
  document.querySelectorAll('#joycon-guide-modal .jc-side-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.jcside === side);
  });
  if (window.JoyConBridge && window.JoyConBridge.SIDEWAYS_CONTROLS) {
    window.JoyConBridge.SIDEWAYS_CONTROLS.forEach((ctrl) => {
      const el = document.getElementById(`jcg-lbl-${ctrl.key}`);
      if (el && ctrl.svgLabel && ctrl.svgLabel[side]) {
        el.textContent = ctrl.svgLabel[side];
      }
    });
  }
  selectJoyConGuideKey(jcGuideState.key);
}

function selectJoyConGuideKey(key) {
  if (!window.JoyConBridge || typeof window.JoyConBridge.getControlSpec !== 'function') return;
  const spec = window.JoyConBridge.getControlSpec(key);
  if (!spec) return;
  jcGuideState.key = key;
  document.querySelectorAll('#joycon-guide-modal .jc-hs, #joycon-guide-modal .jc-quick-btn').forEach((el) => {
    el.classList.toggle('is-selected', el.classList.contains('jc-hs') && el.dataset.jckey === key);
    el.classList.toggle('is-active', el.classList.contains('jc-quick-btn') && el.dataset.jckey === key);
  });
  const titleEl = document.getElementById('jcg-title');
  const actionEl = document.getElementById('jcg-action');
  const descEl = document.getElementById('jcg-desc');
  if (titleEl) titleEl.textContent = spec.title[jcGuideState.side] || spec.title.R;
  if (actionEl) actionEl.textContent = spec.action;
  if (descEl) descEl.textContent = spec.desc;
}

function highlightJoyConGuideFromHardware(side, rawButton) {
  const modal = document.getElementById('joycon-guide-modal');
  if (!modal || !modal.classList.contains('open')) return false;
  // Only preview hardware presses on the interactive mapping tab (Tab 2),
  // and always let + / - close the modal so Joy-Con users are never trapped.
  if (jcGuideState.tab !== 'mapping') return false;
  if (rawButton === 'plus' || rawButton === 'minus') return false;

  if (side === 'R' || side === 'L') switchJoyConGuideSide(side);
  const key = window.JoyConBridge && typeof window.JoyConBridge.resolveSidewaysKey === 'function'
    ? window.JoyConBridge.resolveSidewaysKey(side, rawButton)
    : null;
  if (key) selectJoyConGuideKey(key);
  return true;
}



