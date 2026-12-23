// =========================================================================
// 4. GAME STATE & CORE LOOP
// =========================================================================
const state = {
  screen: 'title', // 'title' | 'playing'
  ring: ['H', 'H', 'H', 'H', 'H', 'H'],
  selectedVertex: 0,
  maxTurns: 6,
  turnsLeft: 6,
  drawMode: 'single', // 'single' | 'draft'
  drawnOptions: [],
  selectedDraftIdx: 0,
  gameOver: false,
  inCutin: false,
  cutinReadyToProceed: false,
  isBusy: false,
  lastMatchedKey: null,
  placedCount: 0,
  cutinTimer: null,
};

const actionTimers = new Set();

function scheduleActionTimer(fn, ms) {
  const id = setTimeout(() => {
    actionTimers.delete(id);
    fn();
  }, ms);
  actionTimers.add(id);
  return id;
}

function clearActionTimers() {
  actionTimers.forEach(id => clearTimeout(id));
  actionTimers.clear();
}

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
  if (typeof isTutorialActive === 'function' && isTutorialActive()) {
    state.drawnOptions = getTutorialDrawForCurrentStep();
    state.selectedDraftIdx = 0;
    return;
  }
  if (state.drawMode === 'draft') {
    const opts = [];
    for (let i = 0; i < 3; i++) opts.push(drawWeighted(opts));
    state.drawnOptions = opts;
  } else {
    state.drawnOptions = [drawWeighted()];
  }
  state.selectedDraftIdx = 0;
}

function resetGame() {
  clearActionTimers();
  clearCutinTimers();
  cancelAllFx(true);
  state.ring = ['H', 'H', 'H', 'H', 'H', 'H'];
  state.selectedVertex = 0;
  state.turnsLeft = state.maxTurns;
  state.gameOver = false;
  state.inCutin = false;
  state.cutinReadyToProceed = false;
  state.isBusy = false;
  state.lastMatchedKey = null;
  state.placedCount = 0;
  dealDraw();
  document.getElementById('ben-overlay').classList.remove('show');
  stopMolSim();
  renderAll();
}

function consumeTurn() {
  state.turnsLeft = Math.max(0, state.turnsLeft - 1);
  const comp = lookupCompound(state.ring);
  if (comp && comp.canonical !== state.lastMatchedKey) {
    state.lastMatchedKey = comp.canonical;
    SFX.yakuReady();
  } else if (!comp) {
    state.lastMatchedKey = null;
  }

  if (state.turnsLeft <= 0) {
    state.isBusy = true;
    renderAll();
    scheduleActionTimer(() => {
      state.isBusy = false;
      triggerBen(true);
    }, 240);
  } else {
    dealDraw();
    renderAll();
  }
}

function actionPlace() {
  if (state.gameOver || state.isBusy) return;
  const idx = state.selectedVertex;
  if (typeof canTutorialPerform === 'function' && !canTutorialPerform('place', idx)) return;
  const gKey = state.drawnOptions[state.selectedDraftIdx];
  if (!gKey) return;

  state.isBusy = true;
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

  scheduleActionTimer(() => {
    state.isBusy = false;
    if (typeof onTutorialActionCompleted === 'function') onTutorialActionCompleted('place', idx);
    consumeTurn();
  }, 55);
}

function actionPass() {
  if (state.gameOver || state.isBusy) return;
  if (typeof canTutorialPerform === 'function' && !canTutorialPerform('pass', state.selectedVertex)) return;
  SFX.pass();
  if (typeof onTutorialActionCompleted === 'function') onTutorialActionCompleted('pass', state.selectedVertex);
  consumeTurn();
}

function actionRemoveToH() {
  if (state.gameOver || state.isBusy || state.ring[state.selectedVertex] === 'H') return;
  const idx = state.selectedVertex;
  if (typeof canTutorialPerform === 'function' && !canTutorialPerform('remove', idx)) return;
  state.ring[idx] = 'H';
  SFX.remove();
  if (typeof onTutorialActionCompleted === 'function') onTutorialActionCompleted('remove', idx);
  consumeTurn();
}

function selectVertex(i) {
  if (state.gameOver || state.isBusy) return;
  state.selectedVertex = (i + 6) % 6;
  SFX.cursor();
  renderRing();
  renderBottomControls();
  if (typeof renderTutorialHud === 'function') renderTutorialHud();
}

function selectDraft(i) {
  if (state.gameOver || state.isBusy || state.drawMode !== 'draft') return;
  state.selectedDraftIdx = (i + state.drawnOptions.length) % state.drawnOptions.length;
  SFX.cursor();
  renderDrawnTiles();
}

function selectReachTarget(posIndex, needGroup) {
  if (state.gameOver || state.isBusy) return;
  state.selectedVertex = (posIndex + 6) % 6;
  if (state.drawMode === 'draft' && needGroup && needGroup !== 'H') {
    const draftIdx = state.drawnOptions.indexOf(needGroup);
    if (draftIdx !== -1) {
      state.selectedDraftIdx = draftIdx;
    }
  }
  SFX.cursor();
  renderRing();
  renderDrawnTiles();
  renderBottomControls();
  if (typeof renderTutorialHud === 'function') renderTutorialHud();
}
