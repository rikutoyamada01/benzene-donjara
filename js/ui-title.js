// =========================================================================
// 8A. TITLE SCREEN (Issue #4 — Arcade Attract Screen & 3D Benzene Backdrop)
// =========================================================================
const DEFAULT_TITLE_HELP = '官能基をくみあわせて有名化合物をつくるゲームです（Enter / Space ですぐスタート！）';
let titleMolViewer = null;

function initTitleBackdrop() {
  const stage = document.getElementById('title-mol-stage');
  if (!stage || titleMolViewer) return;

  const benzeneSdf = (window.PUBCHEM_3D_SDFS && window.PUBCHEM_3D_SDFS['ベンゼン'])
    ? window.PUBCHEM_3D_SDFS['ベンゼン']
    : buildFallbackSdfAndMeta(['H', 'H', 'H', 'H', 'H', 'H']).sdf;

  if (window.$3Dmol) {
    titleMolViewer = $3Dmol.createViewer(stage, {
      backgroundColor: '#0284c7',
      backgroundAlpha: 0,
      antialias: true,
    });
    titleMolViewer.addModel(benzeneSdf, 'sdf');
    titleMolViewer.setStyle({}, {
      stick: { radius: 0.2, colorscheme: 'Jmol' },
      sphere: { scale: 0.34, colorscheme: 'Jmol' },
    });
    titleMolViewer.zoomTo({}, 0);
    titleMolViewer.zoom(0.95);
    titleMolViewer.rotate(22, 'x');
    titleMolViewer.spin('y', 0.35);
    titleMolViewer.render();
  } else {
    stage.innerHTML = `
      <svg viewBox="0 0 300 300" style="width:100%;height:100%;">
        <polygon points="150,36 248,93 248,207 150,264 52,207 52,93"
          fill="none" stroke="#ffffff" stroke-width="14" stroke-linejoin="round"/>
        <circle cx="150" cy="150" r="66" fill="none" stroke="#fde047" stroke-width="10" stroke-dasharray="22 14"/>
      </svg>
    `;
  }
}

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

  initTitleBackdrop();
  if (titleMolViewer) {
    titleMolViewer.resize();
    titleMolViewer.spin('y', 0.35);
    titleMolViewer.render();
  }

  const startBtn = document.getElementById('btn-title-start');
  if (startBtn) startBtn.focus();
}

function startGameFromTitle() {
  closeModals();
  state.screen = 'playing';

  const screen = document.getElementById('title-screen');
  if (screen) screen.classList.add('is-hidden');

  if (titleMolViewer) {
    titleMolViewer.spin(false);
  }

  SFX.cursor();
  resetGame();
}
