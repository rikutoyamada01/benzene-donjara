// =========================================================================
// 8. MODALS (2-Layer Calm Interactive Recipe Book + Hover 1-Line Help — Sakurai #018, #132, #227)
// =========================================================================
const recipeUi = {
  selectedGroups: new Set(),
  filteredList: [],
  detailIdx: -1,
  mode: 'list',
  listScrollTop: 0,
};

const RECIPE_DEFAULT_HELP = 'カードをクリック：くわしく見る ／ 置換基チップ：複数えらんで絞り込み';
const DETAIL_DEFAULT_HELP = '属性や置換基にカーソルを合わせると1行解説が出ます';
const GUIDE_DEFAULT_HELP = 'はじめての方は左下の「チュートリアルで体験する」がおすすめです';

const RANK_HELP = {
  SS: 'ランク SS（2,500 pt〜）：最高難易度の伝説の大役。専用役満演出が発動します',
  S:  'ランク S（1,500〜2,490 pt）：3〜4置換の大役。専用の強演出が発動します',
  A:  'ランク A（500〜1,490 pt）：2置換の定番・有名化合物。狙いやすさと点数のバランスが良好',
  B:  'ランク B（〜490 pt）：1置換の基本役。手早くアガって早上がりボーナスも狙えます',
};

function setRecipeHelp(text) {
  const el = document.getElementById('recipe-help-text');
  const defaultHelp = (window.inputGuide && window.inputGuide.getRecipeDefaultHelp())
    || (recipeUi.mode === 'detail' ? DETAIL_DEFAULT_HELP : RECIPE_DEFAULT_HELP);
  if (el) el.textContent = text || defaultHelp;
}

function setDetailHelp(text) {
  setRecipeHelp(text);
}

function setGuideHelp(text) {
  const el = document.getElementById('guide-help-text');
  const defaultHelp = (window.inputGuide && window.inputGuide.getGuideDefaultHelp()) || GUIDE_DEFAULT_HELP;
  if (el) el.textContent = text || defaultHelp;
}

function setRecipeViewMode(mode) {
  recipeUi.mode = mode === 'detail' ? 'detail' : 'list';
  const modal = document.getElementById('recipe-modal');
  if (modal) modal.classList.toggle('is-detail', recipeUi.mode === 'detail');
  const pill = document.getElementById('recipe-help-pill');
  if (pill) pill.textContent = recipeUi.mode === 'detail' ? '解説' : 'ガイド';
}

function openModal(id) {
  if (id === 'recipe-modal') {
    recipeUi.detailIdx = -1;
    recipeUi.listScrollTop = 0;
    setRecipeViewMode('list');
    renderRecipeModal();
  }
  if (id === 'ranking-modal') renderRankingModal();
  if (id === 'guide-modal') setGuideHelp();
  document.getElementById(id).classList.add('open');
  SFX.cursor();
  const hasJoyCon = Boolean(
    window.JoyConBridge &&
    typeof window.JoyConBridge.getConnectedDevices === 'function' &&
    window.JoyConBridge.getConnectedDevices().length > 0
  );
  if (window.FocusNav && (hasJoyCon || document.body.classList.contains('focus-nav-active'))) {
    requestAnimationFrame(() => window.FocusNav.focusFirst());
  }
}

let rankingResetArmed = false;
let rankingResetTimer = null;

function disarmRankingReset() {
  rankingResetArmed = false;
  if (rankingResetTimer) {
    clearTimeout(rankingResetTimer);
    rankingResetTimer = null;
  }
  const btn = document.getElementById('btn-ranking-reset');
  if (btn) {
    btn.textContent = 'リセット';
    btn.classList.remove('is-confirming');
  }
}

function closeModals() {
  disarmRankingReset();
  document.querySelectorAll('.game-modal').forEach(m => m.classList.remove('open'));
  recipeUi.detailIdx = -1;
  setRecipeViewMode('list');
}

function handleClearRanking() {
  const btn = document.getElementById('btn-ranking-reset');
  if (!rankingResetArmed) {
    rankingResetArmed = true;
    if (btn) {
      btn.textContent = '本当に消す？';
      btn.classList.add('is-confirming');
    }
    if (rankingResetTimer) clearTimeout(rankingResetTimer);
    rankingResetTimer = setTimeout(disarmRankingReset, 3200);
    SFX.cursor();
    return;
  }
  disarmRankingReset();
  clearRanking();
  renderRankingModal();
  SFX.remove();
}

// Mini Benzene Ring SVG (matches main #benzene-svg palette per DESIGN.md)
function buildMiniRingSvg(pattern) {
  const cx = 30, cy = 30, rHex = 15, rSub = 23;
  const hexPts = [];
  const lines = [];
  const dots = [];
  for (let i = 0; i < 6; i++) {
    const rad = ((i * 60) - 90) * (Math.PI / 180);
    const hx = cx + Math.cos(rad) * rHex;
    const hy = cy + Math.sin(rad) * rHex;
    hexPts.push(`${hx.toFixed(1)},${hy.toFixed(1)}`);
    if (pattern[i] !== 'H') {
      const sx = cx + Math.cos(rad) * rSub;
      const sy = cy + Math.sin(rad) * rSub;
      lines.push(`<line x1="${hx.toFixed(1)}" y1="${hy.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${sy.toFixed(1)}" stroke="#111827" stroke-width="2.4" stroke-linecap="round"/>`);
      dots.push(`<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="4.8" fill="#fde047" stroke="#111827" stroke-width="2"/>`);
    }
  }
  return `
    <svg class="recipe-mini-svg" viewBox="0 0 60 60" aria-hidden="true">
      ${lines.join('')}
      <polygon points="${hexPts.join(' ')}" fill="#ffffff" stroke="#111827" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="${cx}" cy="${cy}" r="7.5" fill="none" stroke="#0284c7" stroke-width="2" stroke-dasharray="3.5 3"/>
      ${dots.join('')}
    </svg>
  `;
}

// Detailed Interactive 2D Benzene Ring SVG for 2nd-Layer Modal
function buildDetailRingSvg(pattern) {
  const cx = 100, cy = 100, rHex = 44, rSub = 78;
  const hexPts = [];
  const sticks = [];
  const nodes = [];
  for (let i = 0; i < 6; i++) {
    const rad = ((i * 60) - 90) * (Math.PI / 180);
    const hx = cx + Math.cos(rad) * rHex;
    const hy = cy + Math.sin(rad) * rHex;
    const sx = cx + Math.cos(rad) * rSub;
    const sy = cy + Math.sin(rad) * rSub;
    hexPts.push(`${hx.toFixed(1)},${hy.toFixed(1)}`);

    const gKey = pattern[i];
    const g = GROUPS[gKey];
    const isH = gKey === 'H';
    sticks.push(`<line x1="${hx.toFixed(1)}" y1="${hy.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${sy.toFixed(1)}" stroke="${isH ? '#cbd5e1' : '#111827'}" stroke-width="${isH ? 2 : 3.5}" stroke-linecap="round"/>`);

    const labelText = gKey.replace('CH3', 'CH₃').replace('NH2', 'NH₂').replace('NO2', 'NO₂').replace('SO3H', 'SO₃H');
    const helpMsg = isH
      ? `${i + 1}位：H（すいそ・未置換の位置）`
      : `${i + 1}位：${g.desc}`;
    const safeHelp = helpMsg.replace(/'/g, '&#39;');
    const rNode = isH ? 12 : 20;
    nodes.push(`
      <g class="detail-node-hit"
         onmouseenter="setDetailHelp('${safeHelp}')"
         onmouseleave="setDetailHelp()">
        <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${rNode}"
          fill="${isH ? '#ffffff' : g.bg}" stroke="${isH ? '#cbd5e1' : '#111827'}" stroke-width="${isH ? 1.8 : 2.8}"
          ${isH ? 'stroke-dasharray="3 2"' : ''}/>
        <text x="${sx.toFixed(1)}" y="${(sy + 4).toFixed(1)}"
          text-anchor="middle" font-size="${isH ? 9.5 : (labelText.length >= 4 ? 9.5 : 11.5)}"
          font-weight="900" fill="${isH ? '#94a3b8' : g.fg}">${labelText}</text>
        <text x="${(cx + Math.cos(rad) * (rHex - 11)).toFixed(1)}" y="${(cy + Math.sin(rad) * (rHex - 11) + 3.5).toFixed(1)}"
          text-anchor="middle" font-size="9.5" font-weight="900" fill="#64748b">${i + 1}</text>
      </g>
    `);
  }
  return `
    <svg class="detail-struct-svg" viewBox="0 0 200 200" aria-label="化合物の2D構造図">
      ${sticks.join('')}
      <polygon points="${hexPts.join(' ')}" fill="#ffffff" stroke="#111827" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="${cx}" cy="${cy}" r="22" fill="none" stroke="#0284c7" stroke-width="3" stroke-dasharray="8 5"/>
      ${nodes.join('')}
    </svg>
  `;
}

function toggleRecipeFilter(gKey) {
  if (recipeUi.selectedGroups.has(gKey)) recipeUi.selectedGroups.delete(gKey);
  else recipeUi.selectedGroups.add(gKey);
  SFX.cursor();
  renderRecipeModal();
}

function clearRecipeFilter() {
  recipeUi.selectedGroups.clear();
  SFX.cursor();
  renderRecipeModal();
}

function applyBoardRecipeFilter() {
  const boardGroups = state.ring.filter(g => g !== 'H');
  if (boardGroups.length === 0) return;
  recipeUi.selectedGroups = new Set(boardGroups);
  SFX.cursor();
  renderRecipeModal();
}

function renderRecipeModal() {
  const chipsWrap = document.getElementById('recipe-filter-chips');
  if (chipsWrap) {
    chipsWrap.innerHTML = '';
    DRAWABLE_KEYS.forEach(gKey => {
      const g = GROUPS[gKey];
      const active = recipeUi.selectedGroups.has(gKey);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `filter-chip ${active ? 'is-active' : ''}`;
      btn.innerHTML = `${g.html}`;
      btn.onclick = () => toggleRecipeFilter(gKey);
      btn.onmouseenter = () => setRecipeHelp(`${g.desc}（クリックで絞り込み${active ? '解除' : ''}）`);
      btn.onfocus = () => setRecipeHelp(`${g.desc}（クリックで絞り込み${active ? '解除' : ''}）`);
      btn.onmouseleave = () => setRecipeHelp();
      btn.onblur = () => setRecipeHelp();
      chipsWrap.appendChild(btn);
    });
  }

  const boardBtn = document.getElementById('btn-recipe-board-filter');
  const clearBtn = document.getElementById('btn-recipe-clear-filter');
  const hasBoardSubs = state.screen === 'playing' && state.ring.some(g => g !== 'H');
  if (boardBtn) boardBtn.disabled = !hasBoardSubs;
  if (clearBtn) clearBtn.disabled = recipeUi.selectedGroups.size === 0;

  const selected = Array.from(recipeUi.selectedGroups);
  const list = selected.length === 0
    ? COMPOUNDS
    : COMPOUNDS.filter(c => selected.every(gKey => c.pattern.includes(gKey)));
  recipeUi.filteredList = list;

  const countEl = document.getElementById('recipe-count');
  if (countEl) {
    countEl.textContent = selected.length === 0
      ? `全${COMPOUNDS.length}種`
      : `${list.length} / 全${COMPOUNDS.length}種`;
  }

  const grid = document.getElementById('recipe-grid');
  grid.innerHTML = '';

  if (list.length === 0) {
    grid.innerHTML = '<div class="recipe-empty">選んだ置換基をすべて含む役は見つかりませんでした。<br>「クリア」を押すか、置換基の選択を減らしてみてください。</div>';
    setRecipeHelp();
    return;
  }

  function buildRecipeSubsHtml(pattern) {
    const posByGroup = new Map();
    pattern.forEach((gKey, i) => {
      if (gKey === 'H') return;
      if (!posByGroup.has(gKey)) posByGroup.set(gKey, []);
      posByGroup.get(gKey).push(i + 1);
    });
    return Array.from(posByGroup.entries())
      .map(([gKey, positions]) => {
        const g = GROUPS[gKey];
        return `<span class="recipe-sub-tag"><span class="recipe-sub-pos">${positions.join(',')}位</span>:${g.html}</span>`;
      })
      .join('');
  }

  list.forEach((c, idx) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'recipe-item';
    card.onclick = () => openRecipeDetail(idx);
    const formalHint = c.iupac && c.iupac !== c.name ? `（正式名：${c.iupac}）` : '';
    const cardHelp = `${c.name}${formalHint} — クリックで構造図・詳しい解説を見る`;
    card.onmouseenter = () => setRecipeHelp(cardHelp);
    card.onfocus = () => setRecipeHelp(cardHelp);
    card.onmouseleave = () => setRecipeHelp();
    card.onblur = () => setRecipeHelp();

    card.innerHTML = `
      ${buildMiniRingSvg(c.pattern)}
      <div class="recipe-card-body">
        <div class="recipe-card-top">
          <div class="recipe-card-name">${c.name}</div>
          <span class="recipe-card-pt">${c.score.toLocaleString()} pt</span>
        </div>
        <div class="recipe-card-subs">${buildRecipeSubsHtml(c.pattern)}</div>
      </div>
    `;

    grid.appendChild(card);
  });

  setRecipeHelp();
}

function openRecipeDetail(idx) {
  const list = recipeUi.filteredList;
  if (!list || idx < 0 || idx >= list.length) return;
  const grid = document.getElementById('recipe-grid');
  if (grid && recipeUi.mode === 'list') recipeUi.listScrollTop = grid.scrollTop;
  recipeUi.detailIdx = idx;
  setRecipeViewMode('detail');
  renderRecipeDetail();
  SFX.cursor();
}

function closeRecipeDetail() {
  recipeUi.detailIdx = -1;
  setRecipeViewMode('list');
  const grid = document.getElementById('recipe-grid');
  if (grid) grid.scrollTop = recipeUi.listScrollTop;
  setRecipeHelp();
  SFX.cursor();
}

function stepRecipeDetail(delta) {
  const list = recipeUi.filteredList;
  if (!list || list.length <= 1) return;
  recipeUi.detailIdx = (recipeUi.detailIdx + delta + list.length) % list.length;
  renderRecipeDetail();
  SFX.cursor();
}

function renderRecipeDetail() {
  const list = recipeUi.filteredList;
  const c = list[recipeUi.detailIdx];
  if (!c) return;

  const posEl = document.getElementById('detail-index-label');
  if (posEl) posEl.textContent = `${recipeUi.detailIdx + 1} / ${list.length}`;

  const prevBtn = document.getElementById('btn-detail-prev');
  const nextBtn = document.getElementById('btn-detail-next');
  if (prevBtn) prevBtn.disabled = list.length <= 1;
  if (nextBtn) nextBtn.disabled = list.length <= 1;

  const svgWrap = document.getElementById('detail-svg-wrap');
  if (svgWrap) svgWrap.innerHTML = buildDetailRingSvg(c.pattern);

  const posDesc = c.pattern
    .map((g, i) => g !== 'H' ? `<span class="detail-cap-item">${i + 1}位:${GROUPS[g].html}</span>` : null)
    .filter(Boolean)
    .join('<span class="detail-cap-sep">/</span>');
  const capEl = document.getElementById('detail-struct-cap');
  if (capEl) capEl.innerHTML = posDesc;

  const rankEl = document.getElementById('detail-rank-pill');
  if (rankEl) {
    rankEl.className = `recipe-rank-pill rank-${c.rank}`;
    rankEl.textContent = `RANK ${c.rank}`;
    rankEl.onmouseenter = () => setDetailHelp(RANK_HELP[c.rank]);
    rankEl.onmouseleave = () => setDetailHelp();
  }

  const catEl = document.getElementById('detail-cat-badge');
  if (catEl) {
    catEl.textContent = c.cat;
    catEl.onmouseenter = () => setDetailHelp(`分類「${c.cat}」：置換基の数と有名度・難易度による区分です`);
    catEl.onmouseleave = () => setDetailHelp();
  }

  const nameEl = document.getElementById('detail-name');
  if (nameEl) nameEl.textContent = c.name;

  const scoreInline = document.getElementById('detail-score-inline');
  if (scoreInline) scoreInline.textContent = `${c.score.toLocaleString()} pt`;

  const iupacBox = document.getElementById('detail-iupac-box');
  const iupacText = document.getElementById('detail-iupac-text');
  if (iupacBox && iupacText) {
    if (c.iupac && c.iupac !== c.name) {
      iupacText.textContent = c.iupac;
      iupacBox.onmouseenter = () => setDetailHelp(`IUPAC正式名：慣用名「${c.name}」の体系的な化学名です`);
      iupacBox.onmouseleave = () => setDetailHelp();
    } else {
      iupacText.textContent = `${c.iupac}（慣用名と同一）`;
      iupacBox.onmouseenter = () => setDetailHelp('IUPAC命名法でもそのまま使われる正式名です');
      iupacBox.onmouseleave = () => setDetailHelp();
    }
  }

  // Collapse advanced score math section by default (progressive disclosure)
  const moreBox = document.getElementById('detail-more-box');
  if (moreBox) moreBox.open = false;

  const probEl = document.getElementById('detail-stat-prob');
  const hamEl = document.getElementById('detail-stat-hammett');
  if (probEl) {
    const pct = c.drawProb * 100;
    probEl.textContent = pct >= 1 ? `${pct.toFixed(1)}%` : `${pct.toFixed(2)}%`;
  }
  if (hamEl) {
    const sign = c.hammettSum > 0 ? '+' : '';
    hamEl.textContent = `${sign}${c.hammettSum.toFixed(2)}`;
  }

  const groupsWrap = document.getElementById('detail-groups');
  if (groupsWrap) {
    groupsWrap.innerHTML = '';
    const counts = {};
    c.pattern.forEach(g => { if (g !== 'H') counts[g] = (counts[g] || 0) + 1; });
    Object.entries(counts).forEach(([gKey, cnt]) => {
      const g = GROUPS[gKey];
      const pill = document.createElement('span');
      pill.className = 'detail-group-pill';
      pill.style.background = g.bg;
      pill.style.color = g.fg;
      pill.innerHTML = `
        <span>${g.html} ${g.name}${cnt > 1 ? ` ×${cnt}` : ''}</span>
        <span class="detail-dir-tag">${g.directing}</span>
      `;
      pill.onmouseenter = () => setDetailHelp(g.desc);
      pill.onmouseleave = () => setDetailHelp();
      groupsWrap.appendChild(pill);
    });
  }

  const triviaEl = document.getElementById('detail-trivia');
  if (triviaEl) triviaEl.textContent = c.trivia;

  setDetailHelp();
}

function renderRankingModal() {
  disarmRankingReset();
  const body = document.getElementById('ranking-body');
  const list = loadRanking();
  const resetBtn = document.getElementById('btn-ranking-reset');
  if (resetBtn) {
    resetBtn.disabled = list.length === 0;
    resetBtn.style.opacity = list.length === 0 ? '0.45' : '';
    resetBtn.style.cursor = list.length === 0 ? 'not-allowed' : '';
  }
  body.innerHTML = '';
  if (list.length === 0) {
    body.innerHTML = '<div style="text-align:center; padding:24px; font-weight:800; color:#64748b;">まだきろくがありません</div>';
    return;
  }
  list.forEach((r, i) => {
    const medalClass = i < 3 ? `rank-medal rank-${i + 1}` : 'rank-medal';
    const row = document.createElement('div');
    row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; padding:10px 14px; background:#f8fafc; border:2.5px solid #111827; border-radius:10px; font-weight:900;';
    row.innerHTML = `
      <span style="display:inline-flex; align-items:center;"><span class="${medalClass}">${i + 1}</span>${r.name}</span>
      <span style="color:#dc2626; font-size:16px;">${r.score.toLocaleString()} pt</span>
    `;
    body.appendChild(row);
  });
}
