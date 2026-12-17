// =========================================================================
// 8. MODALS (2-Layer Interactive Recipe Book + Hover 1-Line Help — Sakurai #018, #227)
// =========================================================================
const recipeUi = {
  selectedGroups: new Set(),
  filteredList: [],
  detailIdx: -1,
};

const RECIPE_DEFAULT_HELP = 'カードをクリック：くわしく見る ／ 置換基チップ：複数えらんで絞り込み ／ Esc：とじる';
const DETAIL_DEFAULT_HELP = '属性や置換基にカーソルを合わせると1行解説が出ます ／ ←→：前後の役 ／ Esc：一覧へもどる';

const RANK_HELP = {
  SS: 'ランク SS（2,500 pt〜）：最高難易度の伝説の大役！専用役満演出が発動します',
  S:  'ランク S（1,500〜2,490 pt）：3〜4置換の大役！専用の強演出が発動します',
  A:  'ランク A（500〜1,490 pt）：2置換の定番・有名化合物。狙いやすさと点数のバランスが◎',
  B:  'ランク B（〜490 pt）：1置換の基本役。手早くアガって早上がりボーナスも狙えます',
};

function setRecipeHelp(text) {
  const el = document.getElementById('recipe-help-text');
  if (el) el.textContent = text || RECIPE_DEFAULT_HELP;
}

function setDetailHelp(text) {
  const el = document.getElementById('detail-help-text');
  if (el) el.textContent = text || DETAIL_DEFAULT_HELP;
}

function openModal(id) {
  if (id === 'recipe-modal') renderRecipeModal();
  if (id === 'ranking-modal') renderRankingModal();
  document.getElementById(id).classList.add('open');
  SFX.cursor();
}

function closeModals() {
  document.querySelectorAll('.game-modal').forEach(m => m.classList.remove('open'));
  recipeUi.detailIdx = -1;
}

function handleClearRanking() {
  clearRanking();
  renderRankingModal();
}

// Mini Benzene Ring SVG for Scannable Recipe Cards (Sakurai #238)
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
    const gKey = pattern[i];
    if (gKey !== 'H') {
      const sx = cx + Math.cos(rad) * rSub;
      const sy = cy + Math.sin(rad) * rSub;
      const g = GROUPS[gKey];
      lines.push(`<line x1="${hx.toFixed(1)}" y1="${hy.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${sy.toFixed(1)}" stroke="#111827" stroke-width="2.2" stroke-linecap="round"/>`);
      dots.push(`<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="5.2" fill="${g.bg}" stroke="#111827" stroke-width="2"/>`);
    }
  }
  return `
    <svg class="recipe-mini-svg" viewBox="0 0 60 60" aria-hidden="true">
      ${lines.join('')}
      <polygon points="${hexPts.join(' ')}" fill="#ffffff" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="${cx}" cy="${cy}" r="8.2" fill="none" stroke="#0284c7" stroke-width="2" stroke-dasharray="4 3"/>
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
    sticks.push(`<line x1="${hx.toFixed(1)}" y1="${hy.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${sy.toFixed(1)}" stroke="${isH ? '#94a3b8' : '#111827'}" stroke-width="${isH ? 2 : 4}" stroke-linecap="round"/>`);

    const labelText = gKey.replace('CH3', 'CH₃').replace('NH2', 'NH₂').replace('NO2', 'NO₂').replace('SO3H', 'SO₃H');
    const helpMsg = isH
      ? `${i + 1}位：H（すいそ・未置換の位置）`
      : `${i + 1}位：${g.desc}`;
    const safeHelp = helpMsg.replace(/'/g, '&#39;');
    const rNode = isH ? 13 : 20;
    nodes.push(`
      <g class="detail-node-hit"
         onmouseenter="setDetailHelp('${safeHelp}')"
         onmouseleave="setDetailHelp()">
        <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${rNode}"
          fill="${g.bg}" stroke="${isH ? '#94a3b8' : '#111827'}" stroke-width="${isH ? 2 : 3}"
          ${isH ? 'stroke-dasharray="3 2"' : ''}/>
        <text x="${sx.toFixed(1)}" y="${(sy + (isH ? 4 : 4)).toFixed(1)}"
          text-anchor="middle" font-size="${isH ? 10 : (labelText.length >= 4 ? 9.5 : 11.5)}"
          font-weight="900" fill="${g.fg}">${labelText}</text>
        <text x="${(cx + Math.cos(rad) * (rHex - 11)).toFixed(1)}" y="${(cy + Math.sin(rad) * (rHex - 11) + 3.5).toFixed(1)}"
          text-anchor="middle" font-size="9.5" font-weight="900" fill="#64748b">${i + 1}</text>
      </g>
    `);
  }
  return `
    <svg class="detail-struct-svg" viewBox="0 0 200 200" aria-label="化合物の2D構造図">
      ${sticks.join('')}
      <polygon points="${hexPts.join(' ')}" fill="#ffffff" stroke="#111827" stroke-width="4.5" stroke-linejoin="round"/>
      <circle cx="${cx}" cy="${cy}" r="22" fill="none" stroke="#0284c7" stroke-width="3.5" stroke-dasharray="8 5"/>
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
      btn.style.background = g.bg;
      btn.style.color = g.fg;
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

  list.forEach((c, idx) => {
    const uniqSubs = [...new Set(c.pattern.filter(g => g !== 'H'))];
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
          <span class="recipe-rank-pill rank-${c.rank}" data-rank="${c.rank}">RANK ${c.rank}</span>
          <span class="recipe-card-pt">${c.score.toLocaleString()} pt</span>
        </div>
        <div class="recipe-card-name">${c.name}</div>
        <div class="recipe-card-dots">
          ${uniqSubs.map(gKey => {
            const g = GROUPS[gKey];
            const cnt = c.pattern.filter(x => x === gKey).length;
            return `<span class="recipe-sub-mini" data-group="${gKey}" style="background:${g.bg}; color:${g.fg};">${g.html}${cnt > 1 ? `×${cnt}` : ''}</span>`;
          }).join('')}
        </div>
      </div>
    `;

    // Interactive inner badges update the 1-line bottom help bar on hover
    const rankEl = card.querySelector('.recipe-rank-pill');
    if (rankEl) {
      rankEl.onmouseenter = (ev) => { ev.stopPropagation(); setRecipeHelp(RANK_HELP[c.rank]); };
      rankEl.onmouseleave = () => setRecipeHelp(cardHelp);
    }
    card.querySelectorAll('.recipe-sub-mini').forEach(subEl => {
      const gKey = subEl.dataset.group;
      subEl.onmouseenter = (ev) => { ev.stopPropagation(); setRecipeHelp(GROUPS[gKey].desc); };
      subEl.onmouseleave = () => setRecipeHelp(cardHelp);
    });

    grid.appendChild(card);
  });

  setRecipeHelp();
}

function openRecipeDetail(idx) {
  const list = recipeUi.filteredList;
  if (!list || idx < 0 || idx >= list.length) return;
  recipeUi.detailIdx = idx;
  renderRecipeDetail();
  document.getElementById('recipe-detail-modal').classList.add('open');
  SFX.cursor();
}

function closeRecipeDetail() {
  const m = document.getElementById('recipe-detail-modal');
  if (m) m.classList.remove('open');
  recipeUi.detailIdx = -1;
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
    .map((g, i) => g !== 'H' ? `${i + 1}位:${GROUPS[g].html}` : null)
    .filter(Boolean)
    .join(' / ');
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

  const iupacBox = document.getElementById('detail-iupac-box');
  const iupacText = document.getElementById('detail-iupac-text');
  if (iupacBox && iupacText) {
    if (c.iupac && c.iupac !== c.name) {
      iupacBox.style.display = 'inline-flex';
      iupacText.textContent = c.iupac;
      iupacBox.onmouseenter = () => setDetailHelp(`IUPAC正式名：慣用名「${c.name}」の体系的な化学名です`);
      iupacBox.onmouseleave = () => setDetailHelp();
    } else {
      iupacBox.style.display = 'inline-flex';
      iupacText.textContent = `${c.iupac}（慣用名と同一）`;
      iupacBox.onmouseenter = () => setDetailHelp('IUPAC命名法でもそのまま使われる正式名です');
      iupacBox.onmouseleave = () => setDetailHelp();
    }
  }

  const scoreEl = document.getElementById('detail-stat-score');
  const probEl = document.getElementById('detail-stat-prob');
  const hamEl = document.getElementById('detail-stat-hammett');
  if (scoreEl) scoreEl.textContent = `${c.score.toLocaleString()} pt`;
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
  if (triviaEl) triviaEl.textContent = `🧪 ${c.trivia}`;

  setDetailHelp();
}

function renderRankingModal() {
  const body = document.getElementById('ranking-body');
  const list = loadRanking();
  body.innerHTML = '';
  if (list.length === 0) {
    body.innerHTML = '<div style="text-align:center; padding:24px; font-weight:800; color:#64748b;">まだきろくがありません</div>';
    return;
  }
  list.forEach((r, i) => {
    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}位`;
    const row = document.createElement('div');
    row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; padding:10px 14px; background:#f8fafc; border:2.5px solid #111827; border-radius:10px; font-weight:900;';
    row.innerHTML = `
      <span>${medal}　${r.name}</span>
      <span style="color:#dc2626; font-size:16px;">${r.score.toLocaleString()} pt</span>
    `;
    body.appendChild(row);
  });
}
