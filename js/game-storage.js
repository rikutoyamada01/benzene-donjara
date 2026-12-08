// =========================================================================
// 6. RANKING STORAGE
// =========================================================================
const RANK_KEY = 'benzene_arcade_rank_v2';
function loadRanking() {
  try {
    const parsed = JSON.parse(localStorage.getItem(RANK_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
function saveScore(name, score, rank) {
  if (score <= 0) return false;
  const list = loadRanking();
  const best = list.length ? list[0].score : 0;
  list.push({ name, score, rank });
  list.sort((a, b) => b.score - a.score);
  try { localStorage.setItem(RANK_KEY, JSON.stringify(list.slice(0, 8))); } catch {}
  return score > best;
}
function clearRanking() {
  try { localStorage.removeItem(RANK_KEY); } catch {}
}
