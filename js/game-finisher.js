// =========================================================================
// 5. "BEN!!" FINISHER SEQUENCE (Flash -> Flip -> Slam -> Explosion -> Result)
// =========================================================================
const FINISHER_TIMING = {
  SS:   { chargeMs: 850, totalMs: 2750 },
  S:    { chargeMs: 320, totalMs: 1720 },
  A:    { chargeMs: 0,   totalMs: 1150 },
  B:    { chargeMs: 0,   totalMs: 680  },
  NONE: { chargeMs: 0,   totalMs: 540  },
};

const CUTIN_PROMPT_DELAY_MS = 560;
const CUTIN_NONE_PROMPT_DELAY_MS = 420;

let currentBenComp = null;
let cutinSubTimers = [];
let currentCutinOnDone = null;
let scoreAnimRafId = null;
let resultPanelOpenedAt = 0;

function hideCutinNextPrompt() {
  state.cutinReadyToProceed = false;
  const wrap = document.getElementById('cutin-next-wrap');
  if (wrap) wrap.classList.remove('is-visible');
  const overlay = document.getElementById('ben-overlay');
  if (overlay) overlay.classList.remove('is-ready-to-proceed');
}

function showCutinNextPrompt(isReplay = false) {
  if (!state.inCutin) return;
  state.cutinReadyToProceed = true;
  const btn = document.getElementById('btn-cutin-next');
  if (btn) btn.textContent = isReplay ? '結果画面にもどる' : '結果詳細をみる';
  const wrap = document.getElementById('cutin-next-wrap');
  if (wrap) wrap.classList.add('is-visible');
  const overlay = document.getElementById('ben-overlay');
  if (overlay) overlay.classList.add('is-ready-to-proceed');
}

function clearCutinTimers() {
  if (state.cutinTimer) { clearTimeout(state.cutinTimer); state.cutinTimer = null; }
  cutinSubTimers.forEach(t => clearTimeout(t));
  cutinSubTimers.length = 0;
  if (scoreAnimRafId) { cancelAnimationFrame(scoreAnimRafId); scoreAnimRafId = null; }
  currentCutinOnDone = null;
  hideCutinNextPrompt();
  cancelAllFx();
  triggerShake('stop');
  if (window.JoyConBridge && typeof window.JoyConBridge.stopRumble === 'function') {
    window.JoyConBridge.stopRumble();
  }
  const chargeBox = document.getElementById('yakuman-charge-box');
  if (chargeBox) chargeBox.style.display = 'none';
  const overlay = document.getElementById('ben-overlay');
  if (overlay) overlay.classList.remove('is-blackout', 'is-subtle');
}

function proceedFromBenCutin() {
  if (!state.inCutin || !state.cutinReadyToProceed || !currentCutinOnDone) return;
  const done = currentCutinOnDone;
  currentCutinOnDone = null;
  hideCutinNextPrompt();
  SFX.cursor();
  done();
}

function skipBenCutin() {
  proceedFromBenCutin();
}

function playBenCutin(comp, onDone, isReplay = false) {
  clearCutinTimers();
  currentCutinOnDone = onDone;
  if (window.JoyConBridge && typeof window.JoyConBridge.playBenRumble === 'function') {
    const rank = comp ? comp.rank : 'NONE';
    const timing = FINISHER_TIMING[rank] || { chargeMs: 0, totalMs: 0 };
    window.JoyConBridge.playBenRumble(rank, {
      ...timing,
      ssTotalMs: FINISHER_TIMING.SS.totalMs,
    });
  }
  const overlay = document.getElementById('ben-overlay');
  const sunburst = document.getElementById('sunburst');
  const chargeBox = document.getElementById('yakuman-charge-box');
  const warnTitle = document.getElementById('yakuman-warn-title');
  const warnSub = document.getElementById('yakuman-warn-sub');
  const warnBand = document.getElementById('yakuman-warn-band');
  const cutinBox = document.getElementById('cutin-box');
  const resPanel = document.getElementById('result-panel');
  const cutinWord = document.getElementById('cutin-word');
  const cutinComp = document.getElementById('cutin-comp');
  const cutinRibbon = document.getElementById('cutin-ribbon');

  overlay.classList.add('show');
  resPanel.style.display = 'none';
  cutinBox.style.display = 'none';
  chargeBox.style.display = 'none';
  sunburst.style.display = 'none';
  cutinWord.classList.remove('is-small');
  hideCutinNextPrompt();
  state.inCutin = true;

  const retrigger = (els) => els.forEach(el => {
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
  });

  // Unregistered / Time-up: plain cut-in, waits for button/key/click to proceed
  if (!comp) {
    overlay.classList.add('is-subtle');
    impactFlash(false);
    SFX.pass();
    cutinWord.textContent = 'タイムアップ';
    cutinWord.classList.add('is-small');
    cutinWord.style.color = '#e2e8f0';
    cutinComp.style.display = 'none';
    cutinRibbon.textContent = 'TURN OVER';
    cutinRibbon.style.color = '#94a3b8';
    cutinRibbon.style.borderColor = '#64748b';
    retrigger([cutinWord, cutinRibbon]);
    cutinBox.style.display = 'flex';
    state.cutinTimer = setTimeout(() => showCutinNextPrompt(isReplay), CUTIN_NONE_PROMPT_DELAY_MS);
    return;
  }

  const theme = getCompoundFinisherTheme(comp);
  const rank = comp.rank;

  // Helper to unleash Phase 1 (Impact Slam + Chemical FX)
  const unleash = () => {
    if (!state.inCutin) return;
    chargeBox.style.display = 'none';
    overlay.classList.remove('is-blackout');
    triggerShake('stop');

    if (rank === 'B') {
      // Rank B (1-sub): brisk, light pop, NO sunburst, NO screen shake -> strong contrast with higher ranks!
      overlay.classList.add('is-subtle');
      cutinWord.classList.add('is-small');
      impactFlash(false);
      SFX.lightPop();
      spawnCompoundFinisherFx(theme);
      sunburst.style.display = 'none';
    } else if (rank === 'A') {
      // Rank A (2-sub): standard arcade punch + layered feature FX
      impactFlash(true);
      triggerShake('small');
      SFX.benImpact();
      spawnCompoundFinisherFx(theme);
      sunburst.style.background = `repeating-conic-gradient(from 0deg, ${theme.burstColor} 0deg 6deg, rgba(17, 24, 39, 0.0) 6deg 14deg)`;
      sunburst.style.display = 'block';
    } else if (rank === 'S') {
      // Rank S (3-4-sub): big shake + bespoke S animation + confetti
      impactFlash(true);
      triggerShake('big');
      if (theme.sfx === 'yakuman_triple') SFX.yakumanBlast(true);
      else if (theme.sfx === 'crystal') { SFX.benImpact(); SFX.crystalChime(); }
      else if (theme.sfx === 'suction') { SFX.suction(); cutinSubTimers.push(setTimeout(() => SFX.benImpact(), 240)); }
      else SFX.benImpact();
      spawnCompoundFinisherFx(theme);
      spawnConfettiBurst(window.innerWidth / 2, window.innerHeight / 2, 55);
      sunburst.style.background = `repeating-conic-gradient(from 0deg, ${theme.burstColor} 0deg 6deg, rgba(17, 24, 39, 0.0) 6deg 14deg)`;
      sunburst.style.display = 'block';
    } else {
      // Rank SS (Yakuman): Sakurai #221 alternating flash + #103 massive shake + #056 fireball blast!
      impactFlash('yakuman');
      triggerShake('massive');
      if (theme.sfx === 'yakuman_triple') SFX.yakumanBlast(true);
      else SFX.yakumanBlast(false);
      spawnCompoundFinisherFx(theme);
      spawnConfettiBurst(window.innerWidth / 2, window.innerHeight / 2, 110);
      sunburst.style.background = `repeating-conic-gradient(from 0deg, ${theme.burstColor} 0deg 5deg, rgba(17, 24, 39, 0.0) 5deg 11deg)`;
      sunburst.style.display = 'block';
    }

    cutinWord.textContent = theme.word;
    cutinWord.style.color = theme.wordColor;
    cutinComp.textContent = comp.name;
    cutinComp.style.display = 'block';
    cutinRibbon.textContent = theme.ribbon;
    cutinRibbon.style.color = theme.ribbonColor;
    cutinRibbon.style.borderColor = theme.borderColor;
    retrigger([cutinWord, cutinComp, cutinRibbon]);
    cutinBox.style.display = 'flex';
    state.cutinTimer = setTimeout(() => showCutinNextPrompt(isReplay), CUTIN_PROMPT_DELAY_MS);
  };

  // Rank SS (Yakuman) & Rank S: Dramatic Phase 0 "Tame" (Anticipation Blackout -> Explosive Release!)
  const t = FINISHER_TIMING[rank] || FINISHER_TIMING.B;
  if (rank === 'SS') {
    overlay.classList.add('is-blackout');
    warnTitle.textContent = '【 役 満 確 定 】';
    warnTitle.style.color = '#fde047';
    warnSub.textContent = comp.name === 'ピクリン酸' ? '2,4,6-TRINITROPHENOL // DETONATION IMMINENT' : '2,4,6-TRINITROTOLUENE // LOCK-ON COMPLETE';
    warnBand.style.borderColor = '#ef4444';
    retrigger([warnBand]);
    chargeBox.style.display = 'flex';
    SFX.yakumanCharge(t.chargeMs / 1000);
    spawnYakumanChargeFx(true);
    cutinSubTimers.push(setTimeout(() => { if (state.inCutin) triggerShake('charge'); }, Math.round(t.chargeMs * 0.42)));
    cutinSubTimers.push(setTimeout(unleash, t.chargeMs));
  } else if (rank === 'S') {
    overlay.classList.add('is-blackout');
    warnTitle.textContent = '【 大 役 確 定 】';
    warnTitle.style.color = '#7dd3fc';
    warnSub.textContent = `${comp.iupac.toUpperCase()}`;
    warnBand.style.borderColor = '#38bdf8';
    retrigger([warnBand]);
    chargeBox.style.display = 'flex';
    SFX.yakumanCharge(t.chargeMs / 1000);
    spawnYakumanChargeFx(false);
    cutinSubTimers.push(setTimeout(unleash, t.chargeMs));
  } else {
    unleash();
  }
}

function triggerBen(isAutoEnd = false) {
  if (state.gameOver) return;
  const comp = lookupCompound(state.ring);
  if (!isAutoEnd && !comp) return;
  if (!isAutoEnd && typeof canTutorialPerform === 'function' && !canTutorialPerform('ben', state.selectedVertex)) return;
  if (!isAutoEnd && typeof onTutorialActionCompleted === 'function') onTutorialActionCompleted('ben', state.selectedVertex);

  state.gameOver = true;
  currentBenComp = comp;

  // Flip-down animation on all 6 vertex tiles (like revealing Mahjong/Donjara tiles!)
  document.querySelectorAll('.vertex-slot').forEach((el, idx) => {
    cutinSubTimers.push(setTimeout(() => el.classList.add('ben-flip'), idx * 28));
  });

  playBenCutin(comp, () => revealResultPanel(comp), false);
}

function replayBenFinisher() {
  if (!currentBenComp) return;
  playBenCutin(currentBenComp, () => {
    if (!state.inCutin) return;
    state.inCutin = false;
    clearCutinTimers();
    document.getElementById('cutin-box').style.display = 'none';
    document.getElementById('result-panel').style.display = 'block';
    resultPanelOpenedAt = performance.now();
    if (molLab.viewer) { molLab.viewer.resize(); molLab.viewer.render(); }
    if (window.FocusNav && (document.body.classList.contains('focus-nav-active') || (window.JoyConBridge && window.JoyConBridge.getConnectedDevices().length > 0))) {
      requestAnimationFrame(() => window.FocusNav.focusFirst());
    }
  }, true);
}

function revealResultPanel(comp) {
  if (!state.inCutin) return;
  state.inCutin = false;
  clearCutinTimers();

  document.getElementById('cutin-box').style.display = 'none';
  const panel = document.getElementById('result-panel');
  const stamp = document.getElementById('res-rank-stamp');
  const rankLetter = document.getElementById('res-rank-letter');
  const catEl = document.getElementById('res-cat');
  const nameEl = document.getElementById('res-name');
  const iupacEl = document.getElementById('res-iupac');
  const scoreEl = document.getElementById('res-score-val');
  const breakdownEl = document.getElementById('res-breakdown');
  const triviaEl = document.getElementById('res-trivia');
  const newRecEl = document.getElementById('res-new-rec');
  const tutBadgeEl = document.getElementById('res-tut-badge');
  const retryBtnEl = document.getElementById('btn-result-retry');

  let finalScore = 0;
  let rank = 'NONE';
  let recName = '';

  if (comp) {
    const early = calcEarlyFinishScore(comp.score, state.turnsLeft, state.maxTurns);
    finalScore = early.finalScore;
    rank = comp.rank;
    recName = comp.name;
    catEl.textContent = comp.cat;
    nameEl.textContent = comp.name;
    iupacEl.textContent = comp.iupac && comp.iupac !== comp.name
      ? `正式名（IUPAC）：${comp.iupac}`
      : `IUPAC名：${comp.iupac}`;
    if (early.bonusPt > 0) {
      breakdownEl.textContent = `基本点 ${comp.score.toLocaleString()} pt ＋ 早上がり +${early.bonusPt.toLocaleString()} pt（+${early.pct}%・のこり${state.turnsLeft}T）`;
    } else {
      breakdownEl.textContent = `役成立スコア：${comp.score.toLocaleString()} pt（のこり0ターン）`;
    }
    triviaEl.textContent = comp.trivia;
    rankLetter.textContent = rank;

    const stampBg = { SS: '#ef4444', S: '#f59e0b', A: '#38bdf8', B: '#22c55e' }[rank] || '#94a3b8';
    stamp.style.background = stampBg;
    stamp.style.color = rank === 'SS' ? '#ffffff' : '#111827';
  } else {
    const fb = calcFallbackScore(state.ring);
    finalScore = 0;
    recName = fb.parts.length === 0 ? 'ベンゼン' : '未登録化合物';
    catEl.textContent = '役なし（0 pt）';
    nameEl.textContent = fb.parts.length === 0 ? 'ただのベンゼン' : '未登録の芳香族化合物';
    iupacEl.textContent = fb.parts.length === 0 ? '置換基なし' : `構成：${fb.parts.join(' + ')}`;
    breakdownEl.textContent = fb.parts.length ? '登録された役が成立しなかったため 0 pt' : 'まずは1つ置換基をおいてみよう！';
    triviaEl.textContent = '登録されている役を成立させるとスコアが入ります。次は画面右の「あと1手！」ガイドを頼りに有名化合物を狙ってみよう！';
    rankLetter.textContent = '-';
    stamp.style.background = '#cbd5e1';
    stamp.style.color = '#334155';
  }

  const tutMode = typeof isTutorialActive === 'function' && isTutorialActive();
  const isNew = tutMode ? false : saveScore(recName, finalScore, rank);
  newRecEl.style.display = (isNew && finalScore > 0) ? 'inline-block' : 'none';
  if (tutBadgeEl) tutBadgeEl.classList.toggle('is-visible', tutMode);
  const tutPraiseEl = document.getElementById('res-tut-praise');
  if (tutPraiseEl) tutPraiseEl.classList.toggle('is-visible', tutMode && Boolean(comp));
  if (retryBtnEl) {
    retryBtnEl.textContent = tutMode ? '本番をあそぶ！' : 'もう一回あそぶ！';
  }
  const replayBtnEl = document.getElementById('btn-replay-finisher');
  if (replayBtnEl) {
    replayBtnEl.style.display = comp ? '' : 'none';
  }

  panel.style.display = 'block';
  resultPanelOpenedAt = performance.now();
  if (window.FocusNav && (document.body.classList.contains('focus-nav-active') || (window.JoyConBridge && window.JoyConBridge.getConnectedDevices().length > 0))) {
    requestAnimationFrame(() => window.FocusNav.focusFirst());
  }
  startMolSim(state.ring, comp);
  SFX.fanfare(rank);
  cutinSubTimers.push(setTimeout(() => SFX.stamp(), 200));

  if (rank === 'SS' || rank === 'S' || (tutMode && comp)) {
    cutinSubTimers.push(setTimeout(() => {
      spawnConfettiBurst(window.innerWidth * 0.22, window.innerHeight * 0.3, tutMode ? 36 : 45);
      spawnConfettiBurst(window.innerWidth * 0.78, window.innerHeight * 0.3, tutMode ? 36 : 45);
    }, 220));
  }

  // Fast arcade score count-up
  const start = performance.now();
  const dur = 520;
  let lastTick = 0;
  function animScore(now) {
    const t = Math.min(1, (now - start) / dur);
    const val = Math.round(finalScore * (1 - Math.pow(1 - t, 3)));
    scoreEl.textContent = val.toLocaleString();
    if (t < 1) {
      if (now - lastTick > 48 && finalScore > 0) { SFX.tick(); lastTick = now; }
      scoreAnimRafId = requestAnimationFrame(animScore);
    } else {
      scoreAnimRafId = null;
      scoreEl.textContent = finalScore.toLocaleString();
      if (finalScore > 0) SFX.done();
    }
  }
  scoreAnimRafId = requestAnimationFrame(animScore);
}
