// =========================================================================
// 8A. TITLE SCREEN (Issue #4 — Unified Arcade Tabletop Attract Screen)
// =========================================================================
const DEFAULT_TITLE_HELP = '官能基をくみあわせて有名化合物をつくるゲームです（Enter / Space ですぐスタート！）';

function setTitleHelp(text) {
  const el = document.getElementById('title-help-text');
  if (el) el.textContent = text || DEFAULT_TITLE_HELP;
}

function updateTitleRuleSummary() {
  const el = document.getElementById('title-rule-summary');
  if (!el) return;
  const modeLabel = state.drawMode === 'draft' ? '3択ドラフト' : '1枚引き';
  el.textContent = `[Enter / Space]  ${modeLabel}・${state.maxTurns}ターン`;
}

function showTitleScreen() {
  clearActionTimers();
  clearCutinTimers();
  cancelAllFx(true);
  stopMolSim();
  closeModals();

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

function startGameFromTitle() {
  closeModals();
  state.screen = 'playing';

  const screen = document.getElementById('title-screen');
  if (screen) screen.classList.add('is-hidden');

  SFX.cursor();
  resetGame();
}
