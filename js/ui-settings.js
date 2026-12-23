// =========================================================================
// 8B. SETTINGS & PAUSE MENU MODAL (Issue #2 & #5)
// =========================================================================
const settingsDraft = {
  drawMode: 'single',
  maxTurns: 6,
};

function persistSettings() {
  saveSettings({
    drawMode: state.drawMode,
    maxTurns: state.maxTurns,
    soundOn: isSoundEnabled(),
    reducedMotion: isReducedMotion(),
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

