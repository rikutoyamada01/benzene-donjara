// =========================================================================
// 8. MODALS
// =========================================================================
function openModal(id) {
  if (id === 'recipe-modal') renderRecipeModal();
  if (id === 'ranking-modal') renderRankingModal();
  document.getElementById(id).classList.add('open');
  SFX.cursor();
}
function closeModals() {
  document.querySelectorAll('.game-modal').forEach(m => m.classList.remove('open'));
}
function handleClearRanking() {
  clearRanking();
  renderRankingModal();
}

function renderRecipeModal() {
  const countEl = document.getElementById('recipe-count');
  if (countEl) countEl.textContent = `全${COMPOUNDS.length}種`;
  const grid = document.getElementById('recipe-grid');
  grid.innerHTML = '';
  COMPOUNDS.forEach(c => {
    const desc = c.pattern.map((g, i) => g !== 'H' ? `${i + 1}位:${GROUPS[g].html}` : null).filter(Boolean).join(' / ');
    const el = document.createElement('div');
    el.className = 'recipe-item';
    el.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
        <span style="font-size:13px; font-weight:900; color:#111827;">${c.name}</span>
        <span style="font-size:13px; font-weight:900; color:#dc2626;">${c.score}pt</span>
      </div>
      <div style="font-size:11px; font-weight:800; color:#0284c7; margin:3px 0;">${desc}</div>
      <div style="font-size:11px; color:#475569; line-height:1.4;">${c.trivia}</div>
    `;
    grid.appendChild(el);
  });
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
