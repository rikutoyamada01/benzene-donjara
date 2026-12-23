// =========================================================================
// 8A. TITLE SCREEN & HEXAGON TRANSITION (Issue #4 — Sakurai #044 & #078)
// =========================================================================
const DEFAULT_TITLE_HELP = '官能基をくみあわせて有名化合物をつくるゲームです';
let isTransitioning = false;

function setTitleHelp(text) {
  const el = document.getElementById('title-help-text');
  const fallback = (window.inputGuide && window.inputGuide.getTitleDefaultHelp()) || DEFAULT_TITLE_HELP;
  if (el) el.textContent = text || fallback;
}

function updateTitleRuleSummary() {
  const el = document.getElementById('title-rule-summary');
  if (!el) return;
  const modeLabel = state.drawMode === 'draft' ? '3択ドラフト' : '1枚引き';
  el.textContent = `${modeLabel}・${state.maxTurns}ターン`;
}

function triggerStageEnterAnim() {
  if (isReducedMotion()) return;
  const vp = document.getElementById('game-viewport');
  if (!vp) return;
  vp.classList.remove('stage-enter');
  void vp.offsetWidth;
  vp.classList.add('stage-enter');
}

function runHexTransition(onMidpoint) {
  const el = document.getElementById('screen-transition');
  if (!el || isReducedMotion()) {
    onMidpoint();
    return;
  }
  if (isTransitioning) return;
  isTransitioning = true;

  el.classList.remove('is-opening', 'is-closing');
  el.classList.add('is-active');
  void el.offsetWidth;
  el.classList.add('is-closing');

  setTimeout(() => {
    onMidpoint();
    el.classList.remove('is-closing');
    el.classList.add('is-opening');
    setTimeout(() => {
      el.classList.remove('is-active', 'is-opening');
      isTransitioning = false;
    }, 185);
  }, 165);
}

function applyTitleScreenImmediate() {
  clearActionTimers();
  clearCutinTimers();
  cancelAllFx(true);
  stopMolSim();
  closeModals();
  if (typeof endTutorial === 'function' && isTutorialActive()) endTutorial(true);

  state.screen = 'title';
  state.gameOver = false;
  state.inCutin = false;
  state.isBusy = false;

  const overlay = document.getElementById('ben-overlay');
  if (overlay) overlay.classList.remove('show');

  updateTitleRuleSummary();
  setTitleHelp(DEFAULT_TITLE_HELP);

  const screen = document.getElementById('title-screen');
  if (screen) screen.classList.remove('is-hidden');

  const startBtn = document.getElementById('btn-title-start');
  if (startBtn) startBtn.focus();
}

function showTitleScreen(withTransition = true) {
  if (!withTransition || state.screen === 'title') {
    applyTitleScreenImmediate();
    return;
  }
  SFX.cursor();
  runHexTransition(() => applyTitleScreenImmediate());
}

function startGameFromTitle() {
  if (isTransitioning) return;
  SFX.cursor();
  runHexTransition(() => {
    closeModals();
    state.screen = 'playing';

    const screen = document.getElementById('title-screen');
    if (screen) screen.classList.add('is-hidden');

    resetGame();
    triggerStageEnterAnim();
  });
}

function hideBootLoader() {
  const loader = document.getElementById('boot-loader');
  if (!loader) return;
  requestAnimationFrame(() => {
    loader.classList.add('is-done');
  });
}
