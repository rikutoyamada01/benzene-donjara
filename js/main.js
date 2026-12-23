// =========================================================================
// 9. KEYBOARD CONTROLS (Fast Skip & Instant Retry — Sakurai #178, #209)
// =========================================================================
window.addEventListener('keydown', (e) => {
  const recipeModal = document.getElementById('recipe-modal');
  const isDetailOpen = recipeModal && recipeModal.classList.contains('open') && recipeModal.classList.contains('is-detail');
  const anyModal = document.querySelector('.game-modal.open');
  if (e.key === 'Escape') {
    if (e.repeat) return;
    if (isDetailOpen) {
      closeRecipeDetail();
      return;
    }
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
  if (isDetailOpen) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); stepRecipeDetail(-1); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); stepRecipeDetail(1); return; }
    return;
  }
  if (e.key === 'r' || e.key === 'R') {
    if (e.repeat) return;
    if (anyModal) {
      if (anyModal.id === 'recipe-modal') closeModals();
    } else {
      openModal('recipe-modal');
    }
    return;
  }
  if (e.key === '?' || e.key === 'h' || e.key === 'H') {
    if (e.repeat) return;
    if (anyModal) {
      if (anyModal.id === 'guide-modal') closeModals();
    } else {
      openModal('guide-modal');
    }
    return;
  }
  if (anyModal) return;

  if (state.screen === 'title') {
    if (e.repeat) return;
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
      if (e.repeat) return;
      if (state.inCutin) {
        skipBenCutin(); // Instant skip (preserves replay vs initial callback)!
      } else if (performance.now() - resultPanelOpenedAt >= 350) {
        handleResultRetry(); // Instant retry (or exit tutorial to real game) after short guard!
      }
    }
    return;
  }

  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); selectVertex(state.selectedVertex + 1); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); selectVertex(state.selectedVertex - 1); }
  else if (e.key >= '1' && e.key <= '3') {
    if (state.drawMode === 'draft') selectDraft(Number(e.key) - 1);
  }
  else if (e.key === 'Enter' || e.key === 'z' || e.key === 'Z') {
    e.preventDefault();
    if (!e.repeat) actionPlace();
  }
  else if (e.key === 'x' || e.key === 'X') { if (!e.repeat) actionPass(); }
  else if (e.key === 'd' || e.key === 'D' || e.key === 'Backspace') {
    e.preventDefault();
    if (!e.repeat) actionRemoveToH();
  }
  else if (e.key === ' ') {
    e.preventDefault();
    if (!e.repeat) triggerBen(false);
  }
  else if (e.key === 'q' || e.key === 'Q') { selectDraft(state.selectedDraftIdx - 1); }
  else if (e.key === 'e' || e.key === 'E') { selectDraft(state.selectedDraftIdx + 1); }
});

// =========================================================================
// 9B. JOY-CON SIDEWAYS CONTROLS (R / L Horizontal Hold — WebHID)
// =========================================================================
function initJoyConControls() {
  if (!window.JoyConBridge) return;

  let lastStickMoveAt = 0;
  let lastStickVertex = -1;
  const STICK_DEADZONE = 0.55;
  const STICK_COOLDOWN_MS = 140;

  window.JoyConBridge.on('connect', () => {
    if (typeof renderJoyConSettings === 'function') renderJoyConSettings();
  });

  window.JoyConBridge.on('disconnect', () => {
    if (typeof renderJoyConSettings === 'function') renderJoyConSettings();
  });

  window.JoyConBridge.on('buttondown', ({ side, button }) => {
    if (typeof highlightJoyConGuideFromHardware === 'function' && highlightJoyConGuideFromHardware(side, button)) {
      return;
    }

    const recipeModal = document.getElementById('recipe-modal');
    const isDetailOpen = recipeModal && recipeModal.classList.contains('open') && recipeModal.classList.contains('is-detail');
    const anyModal = document.querySelector('.game-modal.open');

    // Horizontal (sideways) button mapping for both Joy-Con (R) and Joy-Con (L)
    const isRight  = (side === 'R' && button === 'x') || (side === 'L' && button === 'down');
    const isBottom = (side === 'R' && button === 'a') || (side === 'L' && button === 'left');
    const isLeft   = (side === 'R' && button === 'b') || (side === 'L' && button === 'up');
    const isTop    = (side === 'R' && button === 'y') || (side === 'L' && button === 'right');
    const isMenu   = button === 'plus' || button === 'minus';

    if (isMenu) {
      if (isDetailOpen) {
        closeRecipeDetail();
      } else if (anyModal) {
        if (anyModal.id === 'settings-modal') cancelSettingsChanges();
        else closeModals();
      } else if (!state.inCutin) {
        openSettingsModal();
      }
      return;
    }

    if (isTop) {
      if (anyModal) {
        if (anyModal.id === 'recipe-modal') closeModals();
      } else {
        openModal('recipe-modal');
      }
      return;
    }

    if (isDetailOpen) {
      if (button === 'sl') stepRecipeDetail(-1);
      else if (button === 'sr') stepRecipeDetail(1);
      else if (isBottom) closeRecipeDetail();
      return;
    }

    if (anyModal) {
      if (isBottom) {
        if (anyModal.id === 'settings-modal') cancelSettingsChanges();
        else closeModals();
      }
      return;
    }

    if (state.screen === 'title') {
      if (isRight) startGameFromTitle();
      return;
    }

    if (state.gameOver) {
      if (isRight) {
        if (state.inCutin) {
          skipBenCutin();
        } else if (performance.now() - resultPanelOpenedAt >= 350) {
          handleResultRetry();
        }
      }
      return;
    }

    // Playing state
    if (button === 'sl') {
      if (state.drawMode === 'draft') selectDraft(state.selectedDraftIdx - 1);
      else selectVertex(state.selectedVertex - 1);
    } else if (button === 'sr') {
      if (state.drawMode === 'draft') selectDraft(state.selectedDraftIdx + 1);
      else selectVertex(state.selectedVertex + 1);
    } else if (isRight) {
      actionPlace();
      window.JoyConBridge.rumble(260, 520, 0.28, 70);
    } else if (isBottom) {
      actionPass();
    } else if (isLeft) {
      actionRemoveToH();
    }
  });

  // 6-way direct vertex selection from sideways analog stick (90 deg rotated)
  window.JoyConBridge.on('input', ({ side, detail }) => {
    if (state.screen !== 'playing' || state.gameOver) return;
    if (document.querySelector('.game-modal.open')) return;

    const raw = side === 'L' ? detail.analogStickLeft : detail.analogStickRight;
    if (!raw) return;

    const rx = Number(raw.horizontal);
    const ry = Number(raw.vertical);
    if (!Number.isFinite(rx) || !Number.isFinite(ry)) return;

    // Convert raw stick axes to horizontal hold screen space (+hx right, +hy down)
    const hx = side === 'R' ? -ry : ry;
    const hy = side === 'R' ? rx : -rx;
    const mag = Math.hypot(hx, hy);
    if (mag < STICK_DEADZONE) {
      lastStickVertex = -1;
      return;
    }

    const deg = Math.atan2(hy, hx) * (180 / Math.PI) + 90;
    const targetIdx = ((Math.round(deg / 60) % 6) + 6) % 6;
    const now = performance.now();
    if (targetIdx !== lastStickVertex && now - lastStickMoveAt >= STICK_COOLDOWN_MS) {
      lastStickVertex = targetIdx;
      lastStickMoveAt = now;
      if (state.selectedVertex !== targetIdx) {
        selectVertex(targetIdx);
      }
    }
  });

  // Mahjong-tile forward-tip ("カタッと奥に倒す") triggers "ベン!!" ONLY when a Yaku is formed
  window.JoyConBridge.on('benflip', ({ side, holdingShoulder }) => {
    if (typeof highlightJoyConGuideFromHardware === 'function' && highlightJoyConGuideFromHardware(side, 'shake')) {
      window.JoyConBridge.rumble(220, 580, 0.45, 95);
      return;
    }
    if (state.screen !== 'playing' || state.gameOver) return;
    if (document.querySelector('.game-modal.open')) return;

    const benMode = typeof getJoyConBenMode === 'function' ? getJoyConBenMode() : 'tilt';
    if (benMode === 'off') return;
    if (benMode === 'hold' && !holdingShoulder) return;

    // Guard against accidental 0pt game over: require an active compound (Yaku)
    if (!lookupCompound(state.ring)) return;

    // Crisp mahjong-tile-flip tactile rumble ("カタッ！")
    window.JoyConBridge.rumble(220, 580, 0.55, 95);
    triggerBen(false);
  });
}

// Boot
function bootApp() {
  initFx();
  initJoyConControls();

  const saved = loadSettings();
  state.drawMode = saved.drawMode;
  state.maxTurns = saved.maxTurns;
  setSoundEnabled(saved.soundOn, false);
  setReducedMotion(saved.reducedMotion);
  if (typeof setJoyConBenMode === 'function') setJoyConBenMode(saved.joyconBenMode);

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
