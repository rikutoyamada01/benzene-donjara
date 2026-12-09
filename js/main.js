// =========================================================================
// 9. KEYBOARD CONTROLS (Fast Skip & Instant Retry — Sakurai #178, #209)
// =========================================================================
window.addEventListener('keydown', (e) => {
  const anyModal = document.querySelector('.game-modal.open');
  if (e.key === 'Escape') {
    if (anyModal) {
      if (anyModal.id === 'settings-modal') cancelSettingsChanges();
      else closeModals();
      return;
    }
    if (state.screen === 'playing' && !state.inCutin) {
      openSettingsModal();
      return;
    }
  }
  if (e.key === 'r' || e.key === 'R') {
    if (anyModal) {
      if (anyModal.id === 'recipe-modal') closeModals();
    } else {
      openModal('recipe-modal');
    }
    return;
  }
  if (anyModal) return;

  if (state.screen === 'title') {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      startGameFromTitle();
    } else if (e.key === 's' || e.key === 'S') {
      openSettingsModal();
    }
    return;
  }

  if (state.gameOver) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (state.inCutin) skipBenCutin(); // Instant skip (preserves replay vs initial callback)!
      else resetGame(); // Instant retry!
    }
    return;
  }

  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); selectVertex(state.selectedVertex + 1); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); selectVertex(state.selectedVertex - 1); }
  else if (e.key >= '1' && e.key <= '6') { selectVertex(Number(e.key) - 1); }
  else if (e.key === 'Enter' || e.key === 'z' || e.key === 'Z') { e.preventDefault(); actionPlace(); }
  else if (e.key === 'x' || e.key === 'X') { actionPass(); }
  else if (e.key === 'd' || e.key === 'D' || e.key === 'Backspace') { e.preventDefault(); actionRemoveToH(); }
  else if (e.key === ' ') { e.preventDefault(); triggerBen(false); }
  else if (e.key === 'q' || e.key === 'Q') { selectDraft(state.selectedDraftIdx - 1); }
  else if (e.key === 'e' || e.key === 'E') { selectDraft(state.selectedDraftIdx + 1); }
});

// Boot
function bootApp() {
  initFx();

  const saved = loadSettings();
  state.drawMode = saved.drawMode;
  state.maxTurns = saved.maxTurns;
  setSoundEnabled(saved.soundOn, false);
  setReducedMotion(saved.reducedMotion);

  const qs = new URLSearchParams(location.search);
  const demo = qs.get('demo');
  if (demo) {
    const titleEl = document.getElementById('title-screen');
    if (titleEl) titleEl.classList.add('is-hidden');
    state.screen = 'playing';
    resetGame();
    const comp = COMPOUNDS.find(c => c.name === demo) || COMPOUNDS[0];
    state.ring = [...comp.pattern];
    renderAll();
    triggerBen(false);
  } else {
    showTitleScreen(false);
  }
  hideBootLoader();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootApp);
} else {
  bootApp();
}
