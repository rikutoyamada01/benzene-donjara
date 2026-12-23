// =========================================================================
// 7. RENDERING
// =========================================================================
const RING_VERTEX_COUNT = 6;
const RING_STEP_DEG = 360 / RING_VERTEX_COUNT;
const RING_START_ANGLE_DEG = -90;

const VERTEX_COORDS = Array.from({ length: RING_VERTEX_COUNT }, (_, i) => {
  const rad = ((i * RING_STEP_DEG) + RING_START_ANGLE_DEG) * (Math.PI / 180);
  return {
    pctX: 50 + Math.cos(rad) * 39.5,
    pctY: 50 + Math.sin(rad) * 39.5,
    x1: 200 + Math.cos(rad) * 102,
    y1: 200 + Math.sin(rad) * 102,
    x2: 200 + Math.cos(rad) * 150,
    y2: 200 + Math.sin(rad) * 150,
  };
});

function getNearestVertexIndex(dx, dy) {
  const deg = Math.atan2(dy, dx) * (180 / Math.PI) - RING_START_ANGLE_DEG;
  return ((Math.round(deg / RING_STEP_DEG) % RING_VERTEX_COUNT) + RING_VERTEX_COUNT) % RING_VERTEX_COUNT;
}

function renderTopHud() {
  document.getElementById('turn-num').textContent = state.turnsLeft;
  const pips = document.getElementById('turn-pips');
  pips.innerHTML = '';
  for (let i = 0; i < state.maxTurns; i++) {
    const d = document.createElement('div');
    const active = i < state.turnsLeft;
    d.className = `turn-pip ${active ? (state.turnsLeft <= 2 ? 'danger' : 'active') : ''}`;
    pips.appendChild(d);
  }

  const comp = lookupCompound(state.ring);
  const banner = document.getElementById('yaku-banner');
  const rankTag = document.getElementById('yaku-rank-tag');
  const nameTxt = document.getElementById('yaku-name-txt');
  const ptTxt = document.getElementById('yaku-pt-txt');

  if (comp) {
    const early = calcEarlyFinishScore(comp.score, state.turnsLeft, state.maxTurns);
    banner.classList.add('yaku-active');
    rankTag.textContent = `RANK ${comp.rank}`;
    nameTxt.textContent = comp.name;
    ptTxt.textContent = early.bonusPt > 0
      ? `${early.finalScore.toLocaleString()} pt (+${early.pct}%)`
      : `${comp.score.toLocaleString()} pt`;
  } else {
    banner.classList.remove('yaku-active');
    const fb = calcFallbackScore(state.ring);
    nameTxt.textContent = fb.parts.length === 0 ? 'ベンゼン' : '合成ちゅう…（役なし）';
    ptTxt.textContent = '0 pt';
  }
}

function renderRing() {
  const sticksG = document.getElementById('svg-sticks');
  if (sticksG.children.length === 0) {
    VERTEX_COORDS.forEach(c => {
      const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      ln.setAttribute('x1', c.x1); ln.setAttribute('y1', c.y1);
      ln.setAttribute('x2', c.x2); ln.setAttribute('y2', c.y2);
      sticksG.appendChild(ln);
    });
  }

  const comp = lookupCompound(state.ring);
  const reaches = findReaches(state.ring, comp);
  const handReachTargets = new Set(
    reaches.filter(r => state.drawnOptions.includes(r.needGroup)).map(r => r.posIndex)
  );

  // Highlight ring body when Yaku is formed
  const hex = document.getElementById('svg-hex');
  const inner = document.getElementById('svg-ring');
  hex.setAttribute('fill', comp ? '#fef9c3' : '#ffffff');
  inner.setAttribute('stroke', comp ? '#f59e0b' : '#0284c7');

  const layer = document.getElementById('vertex-layer');
  layer.innerHTML = '';

  VERTEX_COORDS.forEach((c, i) => {
    const gKey = state.ring[i];
    const g = GROUPS[gKey];
    const isSel = i === state.selectedVertex;
    const isReach = handReachTargets.has(i) && !isSel;

    const slot = document.createElement('button');
    slot.id = `vslot-${i}`;
    slot.style.left = `${c.pctX}%`;
    slot.style.top = `${c.pctY}%`;
    slot.style.background = g.bg;
    slot.style.color = g.fg;
    slot.className = `vertex-slot ${gKey === 'H' ? 'is-h' : ''} ${isSel ? 'selected' : ''} ${isReach ? 'reach-hint' : ''}`;
    slot.innerHTML = `
      <span class="vertex-pos-badge">${i + 1}</span>
      <span class="vertex-formula">${g.html}</span>
      <span class="vertex-subname">${g.name}</span>
    `;
    slot.onclick = () => selectVertex(i);
    slot.ondblclick = () => { selectVertex(i); actionPlace(); };
    layer.appendChild(slot);
  });

  // Situational Reach Callout (only shown when 1-move away from a higher Yaku!)
  const callout = document.getElementById('reach-callout');
  const cardsBox = document.getElementById('reach-cards');
  const hasAnySubstituent = state.ring.some(g => g !== 'H');
  if (hasAnySubstituent && reaches.length > 0 && !state.gameOver) {
    callout.classList.add('visible');
    cardsBox.innerHTML = '';
    reaches.slice(0, 3).forEach(r => {
      const g = GROUPS[r.needGroup];
      const inHand = state.drawnOptions.includes(r.needGroup);
      const card = document.createElement('div');
      card.className = `reach-card ${inHand ? 'in-hand' : ''}`;
      card.onclick = () => selectReachTarget(r.posIndex, r.needGroup);
      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:4px;">
          <span style="font-size:13px; font-weight:900; color:#111827;">${r.compound.name}</span>
          <span style="font-size:13px; font-weight:900; color:#dc2626;">${r.compound.score}pt</span>
        </div>
        <div style="font-size:11px; font-weight:800; color:#334155; margin-top:3px;">
          <strong style="color:#0284c7;">${r.posIndex + 1}位</strong> →
          <span style="background:${g.bg}; color:${g.fg}; border:1.5px solid #111827; padding:0 5px; border-radius:4px;">${g.html}</span>
          ${inHand ? '<span style="color:#dc2626; margin-left:4px;">★今ひいてる!</span>' : ''}
        </div>
      `;
      cardsBox.appendChild(card);
    });
  } else {
    callout.classList.remove('visible');
  }
}

function renderDrawnTiles() {
  const box = document.getElementById('drawn-tiles');
  const tag = document.getElementById('hand-dock-tag');
  const isDraft = state.drawMode === 'draft';
  tag.textContent = isDraft ? '3択からえらぶ' : 'ひいた牌';
  box.innerHTML = '';

  state.drawnOptions.forEach((gKey, idx) => {
    const g = GROUPS[gKey];
    const chosen = idx === state.selectedDraftIdx;
    const tile = document.createElement('button');
    tile.className = `donjara-tile ${chosen ? 'chosen' : ''}`;
    tile.style.background = g.bg;
    tile.style.color = g.fg;
    tile.onclick = () => selectDraft(idx);
    tile.innerHTML = `
      <span class="tile-pt-pill">${g.directing}</span>
      <span class="tile-formula">${g.html}</span>
      <span class="tile-jp">${g.name}</span>
    `;
    box.appendChild(tile);
  });
}

function renderBottomControls() {
  document.getElementById('place-pos-label').textContent = `${state.selectedVertex + 1}位`;
  document.getElementById('btn-remove').disabled = state.ring[state.selectedVertex] === 'H' || state.gameOver;

  const comp = lookupCompound(state.ring);
  const benBtn = document.getElementById('btn-ben');
  const benSub = document.getElementById('ben-btn-sub');
  if (comp && !state.gameOver) {
    const early = calcEarlyFinishScore(comp.score, state.turnsLeft, state.maxTurns);
    benBtn.disabled = false;
    benSub.textContent = `${comp.name} (${early.finalScore.toLocaleString()}pt)`;
  } else {
    benBtn.disabled = true;
    benSub.textContent = '役ができたらアガれる';
  }
}

function renderAll() {
  renderTopHud();
  renderRing();
  renderDrawnTiles();
  renderBottomControls();
  if (typeof renderTutorialHud === 'function') renderTutorialHud();
  if (window.inputGuide) window.inputGuide.render();
}
