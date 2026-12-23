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

const SETTINGS_KEY = 'benzene_arcade_settings_v1';
function normalizeStoredBenMode(mode) {
  if (window.JoyConBridge && typeof window.JoyConBridge.normalizeBenMode === 'function') {
    return window.JoyConBridge.normalizeBenMode(mode);
  }
  return 'hold';
}

const DEFAULT_SETTINGS = {
  drawMode: 'single',
  maxTurns: 6,
  soundOn: true,
  reducedMotion: false,
  joyconBenMode: normalizeStoredBenMode(),
};

function loadSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS, joyconBenMode: normalizeStoredBenMode() };
    return {
      drawMode: raw.drawMode === 'draft' ? 'draft' : 'single',
      maxTurns: [6, 8, 10].includes(raw.maxTurns) ? raw.maxTurns : 6,
      soundOn: typeof raw.soundOn === 'boolean' ? raw.soundOn : true,
      reducedMotion: typeof raw.reducedMotion === 'boolean' ? raw.reducedMotion : false,
      joyconBenMode: normalizeStoredBenMode(raw.joyconBenMode),
    };
  } catch {
    return { ...DEFAULT_SETTINGS, joyconBenMode: normalizeStoredBenMode() };
  }
}

function saveSettings(settings) {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch {}
}
