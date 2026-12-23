// =========================================================================
// 4B. INTERACTIVE 6-STEP TUTORIAL (Phenol -> p-Nitrophenol -> Picric Acid Challenge & Retreat)
// =========================================================================
const TUTORIAL_TOTAL_STEPS = 6;

const tutorialState = {
  active: false,
  step: 0,
  ohPos: 0,
  orthoPos: 1,
  savedDrawMode: null,
  savedMaxTurns: null,
  nudgeMsg: '',
  nudgeTimer: null,
};

function isTutorialActive() {
  return tutorialState.active;
}

function getTutorialParaPos() {
  return (tutorialState.ohPos + 3) % 6;
}

function getTutorialOrthoCandidates() {
  return [(tutorialState.ohPos + 1) % 6, (tutorialState.ohPos + 5) % 6];
}

function getTutorialDrawForCurrentStep() {
  switch (tutorialState.step) {
    case 0: return ['OH'];
    case 1: return ['Cl'];
    case 2: return ['NO2'];
    case 3: return ['NO2'];
    case 4: return ['Cl'];
    default: return ['CH3'];
  }
}

function clearTutorialSpotlights() {
  document.querySelectorAll('.tut-spotlight').forEach(el => el.classList.remove('tut-spotlight'));
  document.querySelectorAll('.tut-target').forEach(el => el.classList.remove('tut-target'));
}

function nudgeTutorial(msg) {
  tutorialState.nudgeMsg = msg;
  SFX.pass();
  renderTutorialHud();
  const hud = document.getElementById('tutorial-hud');
  if (hud) {
    hud.classList.remove('is-nudge');
    void hud.offsetWidth;
    hud.classList.add('is-nudge');
  }
  if (tutorialState.nudgeTimer) clearTimeout(tutorialState.nudgeTimer);
  tutorialState.nudgeTimer = setTimeout(() => {
    tutorialState.nudgeMsg = '';
    tutorialState.nudgeTimer = null;
    renderTutorialHud();
  }, 2600);
}

function getTutorialPrompt(kind, params, fallback) {
  if (window.inputGuide && typeof window.inputGuide.getTutorialHint === 'function') {
    const msg = window.inputGuide.getTutorialHint(kind, params);
    if (msg) return msg;
  }
  return fallback;
}

function canTutorialPerform(action, vertexIdx) {
  if (!tutorialState.active) return true;
  const s = tutorialState.step;

  if (s === 0) {
    if (action === 'place') return true;
    nudgeTutorial(getTutorialPrompt('nudge_place_first', {}, 'まずは「おく！」で OH をおいてみよう！'));
    return false;
  }

  if (s === 1) {
    if (action === 'pass') return true;
    nudgeTutorial(getTutorialPrompt('nudge_pass', {}, 'ここでは「パス」を押して Cl をやり過ごしてみよう！'));
    return false;
  }

  if (s === 2) {
    const para = getTutorialParaPos();
    if (action === 'place' && vertexIdx === para) return true;
    if (action === 'place') {
      nudgeTutorial(`光っている向かい側の ${para + 1}位 をえらんでから「おく！」を押そう！`);
    } else {
      nudgeTutorial(`向かい側の ${para + 1}位 をえらんで NO2 をおいてみよう！`);
    }
    return false;
  }

  if (s === 3) {
    const [adj1, adj2] = getTutorialOrthoCandidates();
    if (action === 'place' && (vertexIdx === adj1 || vertexIdx === adj2)) return true;
    if (action === 'place') {
      nudgeTutorial(`OH の隣（${adj1 + 1}位 か ${adj2 + 1}位）をえらんでから「おく！」を押そう！`);
    } else {
      nudgeTutorial(`OH の隣（${adj1 + 1}位 か ${adj2 + 1}位）に NO2 をおいてみよう！`);
    }
    return false;
  }

  if (s === 4) {
    const target = tutorialState.orthoPos;
    if (action === 'remove' && vertexIdx === target) return true;
    if (action === 'remove') {
      nudgeTutorial(`さっき置いた ${target + 1}位 をえらんでから「Hにもどす」を押そう！`);
    } else {
      nudgeTutorial(`さっき置いた ${target + 1}位 をえらんで「Hにもどす」を押そう！`);
    }
    return false;
  }

  if (s === 5) {
    if (action === 'ben') return true;
    nudgeTutorial(getTutorialPrompt('nudge_ben', {}, '右下の黄色い「ベン！！」を押してアガってみよう！'));
    return false;
  }

  return true;
}

function onTutorialActionCompleted(action, vertexIdx) {
  if (!tutorialState.active) return;
  tutorialState.nudgeMsg = '';
  if (tutorialState.nudgeTimer) {
    clearTimeout(tutorialState.nudgeTimer);
    tutorialState.nudgeTimer = null;
  }

  if (tutorialState.step === 0 && action === 'place') {
    tutorialState.ohPos = vertexIdx;
    tutorialState.step = 1;
  } else if (tutorialState.step === 1 && action === 'pass') {
    tutorialState.step = 2;
  } else if (tutorialState.step === 2 && action === 'place') {
    tutorialState.step = 3;
  } else if (tutorialState.step === 3 && action === 'place') {
    tutorialState.orthoPos = vertexIdx;
    tutorialState.step = 4;
  } else if (tutorialState.step === 4 && action === 'remove') {
    tutorialState.step = 5;
  } else if (tutorialState.step === 5 && action === 'ben') {
    clearTutorialSpotlights();
    const hud = document.getElementById('tutorial-hud');
    if (hud) hud.classList.remove('is-visible');
  }
}

function renderTutorialHud() {
  const hud = document.getElementById('tutorial-hud');
  if (!hud) return;
  clearTutorialSpotlights();

  if (!tutorialState.active || state.gameOver || state.screen !== 'playing') {
    hud.classList.remove('is-visible');
    return;
  }

  hud.classList.add('is-visible');
  const s = tutorialState.step;

  const stepNumEl = document.getElementById('tutorial-step-num');
  if (stepNumEl) stepNumEl.textContent = `${s + 1} / ${TUTORIAL_TOTAL_STEPS}`;

  const dotsEl = document.getElementById('tutorial-dots');
  if (dotsEl) {
    let html = '';
    for (let i = 0; i < TUTORIAL_TOTAL_STEPS; i++) {
      const cls = i < s ? 'is-done' : (i === s ? 'is-current' : '');
      html += `<span class="tutorial-dot ${cls}"></span>`;
    }
    dotsEl.innerHTML = html;
  }

  const titleEl = document.getElementById('tutorial-title');
  const bodyEl = document.getElementById('tutorial-body');
  const hintEl = document.getElementById('tutorial-action-hint');

  let title = '';
  let body = '';
  let hint = '';

  const btnPlace = document.getElementById('btn-place');
  const btnPass = document.getElementById('btn-pass');
  const btnRemove = document.getElementById('btn-remove');
  const btnBen = document.getElementById('btn-ben');
  const yakuBanner = document.getElementById('yaku-banner');
  const reachCallout = document.getElementById('reach-callout');

  if (s === 0) {
    title = 'まずは1枚おいてみよう！';
    body = 'すきな場所（<strong>1〜6位どこでもOK</strong>）をえらんで、<strong>OH</strong> を配置しよう。';
    hint = getTutorialPrompt('place_first', {}, '「おく！」を押す');
    if (btnPlace) btnPlace.classList.add('tut-spotlight');
  } else if (s === 1) {
    title = '1個で完成！いらない牌はパス';
    body = '上のバナーに注目！いま早上がり <span class="tut-em">+25%</span>。役が崩れる <strong>Cl</strong> は<strong>パス</strong>しよう。';
    hint = getTutorialPrompt('pass', {}, '「パス」を押す → ボーナスの変化に注目！');
    if (btnPass) btnPass.classList.add('tut-spotlight');
    if (yakuBanner) yakuBanner.classList.add('tut-spotlight');
  } else if (s === 2) {
    const para = getTutorialParaPos();
    title = 'ボーナス減少！次は2個で点数UP';
    body = '<span class="tut-em">+25% → +20%</span> に減ったね。でも2個そろえると大幅UP！向かい側に <strong>NO2</strong> をおこう。';
    const isTargetSel = state.selectedVertex === para;
    hint = isTargetSel
      ? getTutorialPrompt('place_selected', { pos: para + 1 }, `「${para + 1}位 におく！」を押そう！`)
      : getTutorialPrompt('select_pos', { label: `${para + 1}位` }, `「ここ！」の ${para + 1}位 をえらぼう`);
    const vEl = document.getElementById(`vslot-${para}`);
    if (vEl) vEl.classList.add('tut-target');
    if (reachCallout && reachCallout.classList.contains('visible')) {
      reachCallout.classList.add('tut-spotlight');
    }
    if (isTargetSel && btnPlace) btnPlace.classList.add('tut-spotlight');
  } else if (s === 3) {
    const [adj1, adj2] = getTutorialOrthoCandidates();
    title = '伝説の大役「ピクリン酸」に挑戦！';
    body = `回転しても同じ役！OH の隣（<strong>${adj1 + 1}位</strong> か <strong>${adj2 + 1}位</strong>）に <strong>NO2</strong> をおいて大役まであと1手！`;
    const isAdjSel = state.selectedVertex === adj1 || state.selectedVertex === adj2;
    hint = isAdjSel
      ? getTutorialPrompt('place_selected', { pos: state.selectedVertex + 1 }, `「${state.selectedVertex + 1}位 におく！」を押そう！`)
      : getTutorialPrompt('select_pos', { label: `${adj1 + 1}位 か ${adj2 + 1}位` }, `「ここ！」の ${adj1 + 1}位 か ${adj2 + 1}位 をえらぼう`);
    [adj1, adj2].forEach(idx => {
      const vEl = document.getElementById(`vslot-${idx}`);
      if (vEl) vEl.classList.add('tut-target');
    });
    if (isAdjSel && btnPlace) btnPlace.classList.add('tut-spotlight');
  } else if (s === 4) {
    const target = tutorialState.orthoPos;
    title = 'ピンチ！「Hにもどす」で安全撤退';
    body = `いまは <span class="tut-em">役なし 0 pt</span>！必要な <strong>NO2</strong> が来なかったので、<strong>${target + 1}位</strong> を消して安全に戻そう。`;
    const isTargetSel = state.selectedVertex === target;
    hint = isTargetSel
      ? getTutorialPrompt('remove_selected', {}, '「Hにもどす」を押そう！')
      : getTutorialPrompt('select_pos', { label: `${target + 1}位` }, `「ここ！」の ${target + 1}位 をえらぼう`);
    const vEl = document.getElementById(`vslot-${target}`);
    if (vEl) vEl.classList.add('tut-target');
    if (isTargetSel && btnRemove) btnRemove.classList.add('tut-spotlight');
  } else if (s === 5) {
    title = '「ベン！！」で早上がりフィニッシュ！';
    body = '役が復活！のこり1ターンで <span class="tut-em">+5%</span> つきます。<strong>「ベン！！」</strong>でアガろう！';
    hint = getTutorialPrompt('ben', {}, '右下の黄色い「ベン！！」を押す！');
    if (btnBen) btnBen.classList.add('tut-spotlight');
  }

  if (titleEl) titleEl.textContent = title;
  if (bodyEl) bodyEl.innerHTML = body;
  if (hintEl) {
    const hasNudge = Boolean(tutorialState.nudgeMsg);
    hintEl.textContent = hasNudge ? tutorialState.nudgeMsg : hint;
    hintEl.classList.toggle('is-warn', hasNudge);
  }
}

function beginTutorialSession() {
  if (!tutorialState.active) {
    tutorialState.savedDrawMode = state.drawMode;
    tutorialState.savedMaxTurns = state.maxTurns;
  }
  tutorialState.active = true;
  tutorialState.step = 0;
  tutorialState.ohPos = 0;
  tutorialState.orthoPos = 1;
  tutorialState.nudgeMsg = '';
  if (tutorialState.nudgeTimer) {
    clearTimeout(tutorialState.nudgeTimer);
    tutorialState.nudgeTimer = null;
  }

  state.drawMode = 'single';
  state.maxTurns = 6;
  state.screen = 'playing';

  closeModals();
  const titleEl = document.getElementById('title-screen');
  if (titleEl) titleEl.classList.add('is-hidden');

  resetGame();
  triggerStageEnterAnim();
}

function startTutorial() {
  if (typeof isTransitioning !== 'undefined' && isTransitioning) return;
  SFX.cursor();
  if (state.screen === 'title' && typeof runHexTransition === 'function') {
    runHexTransition(() => beginTutorialSession());
  } else {
    beginTutorialSession();
  }
}

function endTutorial(restoreSettings = true) {
  if (!tutorialState.active) return;
  tutorialState.active = false;
  tutorialState.nudgeMsg = '';
  if (tutorialState.nudgeTimer) {
    clearTimeout(tutorialState.nudgeTimer);
    tutorialState.nudgeTimer = null;
  }
  clearTutorialSpotlights();
  const hud = document.getElementById('tutorial-hud');
  if (hud) hud.classList.remove('is-visible');

  if (restoreSettings) {
    if (tutorialState.savedDrawMode) state.drawMode = tutorialState.savedDrawMode;
    if (tutorialState.savedMaxTurns) state.maxTurns = tutorialState.savedMaxTurns;
    if (typeof updateTitleRuleSummary === 'function') updateTitleRuleSummary();
  }
  tutorialState.savedDrawMode = null;
  tutorialState.savedMaxTurns = null;
}

function exitTutorialToTitle() {
  endTutorial(true);
  showTitleScreen();
}

function exitTutorialToPlay() {
  endTutorial(true);
  resetGame();
}

function handleResultRetry() {
  if (isTutorialActive()) {
    exitTutorialToPlay();
  } else {
    resetGame();
  }
}
