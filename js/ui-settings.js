// =========================================================================
// 8B. SETTINGS & PAUSE MENU MODAL (Issue #2 & #5)
// =========================================================================
const settingsDraft = {
  drawMode: 'single',
  maxTurns: 6,
};

let joyconBenMode = 'hold';

function getJoyConBenMode() {
  return joyconBenMode;
}

function setJoyConBenMode(mode) {
  joyconBenMode = ['hold', 'tilt', 'button'].includes(mode) ? mode : 'hold';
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

  ['hold', 'tilt', 'button'].forEach((m) => {
    const btn = document.getElementById(`seg-jcben-${m}`);
    if (btn) btn.classList.toggle('is-active', joyconBenMode === m);
  });
  const benHint = document.getElementById('settings-jcben-hint');
  if (benHint) {
    if (joyconBenMode === 'hold') {
      benHint.textContent = 'SL と SR の両方を押しながら奥へカタッと倒すと発動します（最も誤動作しにくい推奨設定）。';
    } else if (joyconBenMode === 'button') {
      benHint.textContent = '傾きを使わず、SL と SR の同時押しだけで「ベン！！」を発動します（傾き誤爆ゼロで確実に上がれます）。';
    } else {
      benHint.textContent = 'ボタン不要で水平からカタッと奥へ倒すと「ベン！！」が発動します（役なし時は短い振動 1 回のみ）。';
    }
  }
}

function selectSettingJoyConBenMode(mode) {
  setJoyConBenMode(mode);
  SFX.cursor();
  persistSettings();
  renderJoyConSettings();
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
// 8C. IN-GAME INTERACTIVE JOY-CON GUIDE MODAL
// =========================================================================
const jcGuideState = {
  tab: 'setup',
  os: 'win',
  side: 'R',
  key: 'btnRight',
};

const JC_GUIDE_LABELS = {
  R: { btnTop: 'Y', btnRight: 'X', btnBottom: 'A', btnLeft: 'B', subLeft: 'H', subRight: '+' },
  L: { btnTop: '→', btnRight: '↓', btnBottom: '←', btnLeft: '↑', subLeft: '−', subRight: '□' },
};

const JC_GUIDE_INFO = {
  R: {
    btnRight:  { title: '右ボタン（X）', action: '官能基をおく / 決定', desc: '選択中のベンゼン環頂点に官能基を配置します（タイトルでは開始、結果画面ではリトライ）。配置時に軽い HD 振動が返ります。' },
    btnBottom: { title: '下ボタン（A）', action: 'パス / もどる', desc: '引いた官能基を見送って次のターンへ進みます。モーダル表示中は閉じる操作になります。' },
    btnLeft:   { title: '左ボタン（B）', action: 'H にもどす', desc: '選択中の頂点の官能基を 1 ターン消費して水素（H）に戻します。' },
    btnTop:    { title: '上ボタン（Y）', action: '役一覧の開閉', desc: 'プレイ中でもワンボタンで化合物の役一覧（レシピ帳）を開閉できます。' },
    sl:        { title: '左肩ボタン（SL）', action: '左へ切替 ／ SR と同時押しでベンロック解除', desc: '単押しで頂点・3択ドラフトを左へ切替。SR と両方押しながら奥へ倒すと安全に「ベン！！」を発動できます。' },
    sr:        { title: '右肩ボタン（SR）', action: '右へ切替 ／ SL と同時押しでベンロック解除', desc: '単押しで頂点・3択ドラフトを右へ切替。SL と両方押しながら奥へ倒すと安全に「ベン！！」を発動できます。' },
    stick:     { title: 'アナログスティック（左）', action: 'ベンゼン環の 6 頂点を直接選択', desc: '横持ちで倒した 6 方向にそのままベンゼン環の頂点（1〜6位）がスナップします。' },
    subLeft:   { title: 'HOME ボタン（左上）', action: '予備ボタン', desc: '横持ち時は左上に配置されます。' },
    subRight:  { title: '+ ボタン（右上）', action: '設定・ポーズメニュー開閉', desc: 'プレイ中に設定ややり直しメニューを開閉できます。' },
    imu:       { title: '6軸 IMU（SL+SR＋奥に倒す）', action: '「ベン！！」発動（ランク別 HD 振動）', desc: '麻雀牌を倒すように SL+SR を押しながら奥へ倒すと発動。SS は演出終了まで長時間、S は約半分、A/B は短時間、役なしは倒した瞬間の 1 回だけ振動します。' },
  },
  L: {
    btnRight:  { title: '右ボタン（↓）', action: '官能基をおく / 決定', desc: 'Joy-Con (L) 横持ちの決定位置（↓）。選択中の頂点に官能基を配置します。' },
    btnBottom: { title: '下ボタン（←）', action: 'パス / もどる', desc: 'Joy-Con (L) 横持ちのキャンセル位置（←）。パスまたはモーダルを閉じます。' },
    btnLeft:   { title: '左ボタン（↑）', action: 'H にもどす', desc: '選択中の頂点の官能基を 1 ターン消費して水素（H）に戻します。' },
    btnTop:    { title: '上ボタン（→）', action: '役一覧の開閉', desc: 'プレイ中でも化合物の役一覧（レシピ帳）を開閉できます。' },
    sl:        { title: '左肩ボタン（SL）', action: '左へ切替 ／ SR と同時押しでベンロック解除', desc: '単押しで頂点・3択ドラフトを左へ切替。SR と両方押しながら奥へ倒すと安全に「ベン！！」を発動できます。' },
    sr:        { title: '右肩ボタン（SR）', action: '右へ切替 ／ SL と同時押しでベンロック解除', desc: '単押しで頂点・3択ドラフトを右へ切替。SL と両方押しながら奥へ倒すと安全に「ベン！！」を発動できます。' },
    stick:     { title: 'アナログスティック（左）', action: 'ベンゼン環の 6 頂点を直接選択', desc: '横持ちで倒した 6 方向にそのままベンゼン環の頂点（1〜6位）がスナップします。' },
    subLeft:   { title: '− ボタン（左上）', action: '設定・ポーズメニュー開閉', desc: 'プレイ中に設定ややり直しメニューを開閉できます。' },
    subRight:  { title: 'キャプチャーボタン（右上）', action: '予備ボタン', desc: '横持ち時は右上に配置されます。' },
    imu:       { title: '6軸 IMU（SL+SR＋奥に倒す）', action: '「ベン！！」発動（ランク別 HD 振動）', desc: '麻雀牌を倒すように SL+SR を押しながら奥へ倒すと発動。SS は演出終了まで長時間、S は約半分、A/B は短時間、役なしは倒した瞬間の 1 回だけ振動します。' },
  },
};

function openJoyConGuideModal(initialTab = 'setup') {
  SFX.cursor();
  closeModals();
  switchJoyConGuideTab(initialTab);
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
  const labels = JC_GUIDE_LABELS[side];
  Object.entries(labels).forEach(([k, txt]) => {
    const el = document.getElementById(`jcg-lbl-${k}`);
    if (el) el.textContent = txt;
  });
  selectJoyConGuideKey(jcGuideState.key);
}

function selectJoyConGuideKey(key) {
  const info = JC_GUIDE_INFO[jcGuideState.side] && JC_GUIDE_INFO[jcGuideState.side][key];
  if (!info) return;
  jcGuideState.key = key;
  document.querySelectorAll('#joycon-guide-modal .jc-hs, #joycon-guide-modal .jc-quick-btn').forEach((el) => {
    el.classList.toggle('is-selected', el.classList.contains('jc-hs') && el.dataset.jckey === key);
    el.classList.toggle('is-active', el.classList.contains('jc-quick-btn') && el.dataset.jckey === key);
  });
  const titleEl = document.getElementById('jcg-title');
  const actionEl = document.getElementById('jcg-action');
  const descEl = document.getElementById('jcg-desc');
  if (titleEl) titleEl.textContent = info.title;
  if (actionEl) actionEl.textContent = info.action;
  if (descEl) descEl.textContent = info.desc;
}

function highlightJoyConGuideFromHardware(side, button) {
  const modal = document.getElementById('joycon-guide-modal');
  if (!modal || !modal.classList.contains('open')) return false;
  if (side === 'R' || side === 'L') switchJoyConGuideSide(side);
  switchJoyConGuideTab('mapping');

  let key = null;
  if (button === 'sl' || button === 'sr') key = button;
  else if (button === 'shake') key = 'imu';
  else if (side === 'R') {
    if (button === 'x') key = 'btnRight';
    else if (button === 'a') key = 'btnBottom';
    else if (button === 'b') key = 'btnLeft';
    else if (button === 'y') key = 'btnTop';
    else if (button === 'plus') key = 'subRight';
    else if (button === 'home') key = 'subLeft';
  } else if (side === 'L') {
    if (button === 'down') key = 'btnRight';
    else if (button === 'left') key = 'btnBottom';
    else if (button === 'up') key = 'btnLeft';
    else if (button === 'right') key = 'btnTop';
    else if (button === 'minus') key = 'subLeft';
    else if (button === 'capture') key = 'subRight';
  }
  if (key) selectJoyConGuideKey(key);
  return true;
}


