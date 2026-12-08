// =========================================================================
// 4. GAME STATE & CORE LOOP
// =========================================================================
const state = {
  ring: ['H', 'H', 'H', 'H', 'H', 'H'],
  selectedVertex: 0,
  maxTurns: 6,
  turnsLeft: 6,
  drawMode: 'single', // 'single' | 'draft'
  drawnOptions: [],
  selectedDraftIdx: 0,
  gameOver: false,
  inCutin: false,
  lastMatchedKey: null,
  placedCount: 0,
  cutinTimer: null,
};

function drawWeighted(exclude = []) {
  const pool = DRAWABLE_KEYS.filter(k => !exclude.includes(k));
  const tot = pool.reduce((a, k) => a + GROUPS[k].weight, 0);
  let r = Math.random() * tot;
  for (const k of pool) {
    r -= GROUPS[k].weight;
    if (r <= 0) return k;
  }
  return pool[0];
}

function dealDraw() {
  if (state.drawMode === 'draft') {
    const opts = [];
    for (let i = 0; i < 3; i++) opts.push(drawWeighted(opts));
    state.drawnOptions = opts;
  } else {
    state.drawnOptions = [drawWeighted()];
  }
  state.selectedDraftIdx = 0;
}

function cycleDrawMode() {
  state.drawMode = state.drawMode === 'single' ? 'draft' : 'single';
  SFX.cursor();
  resetGame();
}

function cycleMaxTurns() {
  const seq = [6, 8, 10];
  state.maxTurns = seq[(seq.indexOf(state.maxTurns) + 1) % seq.length];
  SFX.cursor();
  resetGame();
}

function resetGame() {
  clearCutinTimers();
  state.ring = ['H', 'H', 'H', 'H', 'H', 'H'];
  state.selectedVertex = 0;
  state.turnsLeft = state.maxTurns;
  state.gameOver = false;
  state.inCutin = false;
  state.lastMatchedKey = null;
  state.placedCount = 0;
  dealDraw();
  document.getElementById('ben-overlay').classList.remove('show');
  stopMolSim();
  renderAll();
}

function consumeTurn() {
  state.turnsLeft -= 1;
  const comp = lookupCompound(state.ring);
  if (comp && comp.canonical !== state.lastMatchedKey) {
    state.lastMatchedKey = comp.canonical;
    SFX.yakuReady();
  } else if (!comp) {
    state.lastMatchedKey = null;
  }

  if (state.turnsLeft <= 0) {
    renderAll();
    setTimeout(() => triggerBen(true), 240);
  } else {
    dealDraw();
    renderAll();
  }
}

function actionPlace() {
  if (state.gameOver) return;
  const gKey = state.drawnOptions[state.selectedDraftIdx];
  if (!gKey) return;

  const idx = state.selectedVertex;
  state.ring[idx] = gKey;
  state.placedCount += 1;
  SFX.place(state.placedCount);
  triggerShake(false);

  // Brief Hit-stop feeling + crisp Hit Mark at vertex!
  renderRing();
  const el = document.getElementById(`vslot-${idx}`);
  if (el) {
    el.classList.add('slam-in');
    const rect = el.getBoundingClientRect();
    spawnHitMark(rect.left + rect.width / 2, rect.top + rect.height / 2, GROUPS[gKey].bg, false);
  }

  setTimeout(() => consumeTurn(), 55);
}

function actionPass() {
  if (state.gameOver) return;
  SFX.pass();
  consumeTurn();
}

function actionRemoveToH() {
  if (state.gameOver || state.ring[state.selectedVertex] === 'H') return;
  state.ring[state.selectedVertex] = 'H';
  SFX.remove();
  consumeTurn();
}

function selectVertex(i) {
  if (state.gameOver) return;
  state.selectedVertex = (i + 6) % 6;
  SFX.cursor();
  renderRing();
  renderBottomControls();
}

function selectDraft(i) {
  if (state.gameOver || state.drawMode !== 'draft') return;
  state.selectedDraftIdx = (i + state.drawnOptions.length) % state.drawnOptions.length;
  SFX.cursor();
  renderDrawnTiles();
}
