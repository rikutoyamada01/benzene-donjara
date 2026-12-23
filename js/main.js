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
// 9B. INPUT GUIDE DI COMPOSITION ROOT & JOY-CON SIDEWAYS CONTROLS
// =========================================================================
let keyboardHintProvider = null;
let joyconHintProvider = null;

function initInputGuide() {
  if (!window.InputGuide) return;
  keyboardHintProvider = window.InputGuide.createKeyboardHintProvider();
  joyconHintProvider = window.InputGuide.createJoyConHintProvider(window.JoyConBridge);

  window.inputGuide = window.InputGuide.createInputGuideController({
    getFooterEl: () => document.getElementById('play-help-footer'),
    getContext: () => {
      const recipeModal = document.getElementById('recipe-modal');
      return {
        drawMode: state.drawMode,
        benMode: typeof getJoyConBenMode === 'function' ? getJoyConBenMode() : undefined,
        isDetailOpen: Boolean(recipeModal && recipeModal.classList.contains('open') && recipeModal.classList.contains('is-detail')),
      };
    },
    initialProvider: keyboardHintProvider,
  });
  window.inputGuide.render();
}

function syncActiveInputGuideProvider() {
  if (!window.inputGuide) return;
  const hasJoyCon = Boolean(
    window.JoyConBridge &&
    typeof window.JoyConBridge.getConnectedDevices === 'function' &&
    window.JoyConBridge.getConnectedDevices().length > 0
  );
  window.inputGuide.setProvider(hasJoyCon ? joyconHintProvider : keyboardHintProvider);
  if (typeof setTitleHelp === 'function') setTitleHelp();
  if (typeof setRecipeHelp === 'function') setRecipeHelp();
}

function initJoyConControls() {
  if (!window.JoyConBridge) return;

  let lastStickMoveAt = 0;
  let lastStickVertex = -1;
  const STICK_DEADZONE = 0.55;
  const STICK_COOLDOWN_MS = 140;

  window.JoyConBridge.on('connect', () => {
    if (typeof renderJoyConSettings === 'function') renderJoyConSettings();
    syncActiveInputGuideProvider();
  });

  window.JoyConBridge.on('disconnect', () => {
    if (typeof renderJoyConSettings === 'function') renderJoyConSettings();
    syncActiveInputGuideProvider();
  });

  window.JoyConBridge.on('buttondown', ({ side, button, bothShoulders }) => {
    if (typeof highlightJoyConGuideFromHardware === 'function' && highlightJoyConGuideFromHardware(side, button)) {
      return;
    }

    const recipeModal = document.getElementById('recipe-modal');
    const isDetailOpen = recipeModal && recipeModal.classList.contains('open') && recipeModal.classList.contains('is-detail');
    const anyModal = document.querySelector('.game-modal.open');

    // Resolve logical sideways key from single source of truth
    const key = window.JoyConBridge.resolveSidewaysKey(side, button);
    const isRight  = key === 'btnRight';
    const isBottom = key === 'btnBottom';
    const isLeft   = key === 'btnLeft';
    const isTop    = key === 'btnTop';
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
      if (key === 'sl') stepRecipeDetail(-1);
      else if (key === 'sr') stepRecipeDetail(1);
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

    // Playing state (skip single SL/SR step if both shoulders are pressed together)
    if (key === 'sl') {
      if (bothShoulders) return;
      if (state.drawMode === 'draft') selectDraft(state.selectedDraftIdx - 1);
      else selectVertex(state.selectedVertex - 1);
    } else if (key === 'sr') {
      if (bothShoulders) return;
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

  // SL + SR simultaneous press: triggers "ベン!!" in button-only mode
  window.JoyConBridge.on('bothshoulders', () => {
    if (state.screen !== 'playing' || state.gameOver) return;
    if (document.querySelector('.game-modal.open')) return;
    const benMode = typeof getJoyConBenMode === 'function' ? getJoyConBenMode() : window.JoyConBridge.DEFAULT_BEN_MODE;
    if (benMode !== 'button') return;

    if (!lookupCompound(state.ring)) {
      window.JoyConBridge.playBenRumble('NONE');
      return;
    }
    triggerBen(false);
  });

  // Direct vertex selection from sideways analog stick (shares geometry with ui-render.js)
  window.JoyConBridge.on('input', ({ side, detail }) => {
    if (state.screen !== 'playing' || state.gameOver) return;
    if (document.querySelector('.game-modal.open')) return;

    const raw = side === 'L' ? detail.analogStickLeft : detail.analogStickRight;
    if (!raw) return;

    const rx = Number(raw.horizontal);
    const ry = Number(raw.vertical);
    if (!Number.isFinite(rx) || !Number.isFinite(ry)) return;

    const hx = side === 'R' ? -ry : ry;
    const hy = side === 'R' ? rx : -rx;
    if (Math.hypot(hx, hy) < STICK_DEADZONE) {
      lastStickVertex = -1;
      return;
    }

    const targetIdx = typeof getNearestVertexIndex === 'function' ? getNearestVertexIndex(hx, hy) : 0;
    const now = performance.now();
    if (targetIdx !== lastStickVertex && now - lastStickMoveAt >= STICK_COOLDOWN_MS) {
      lastStickVertex = targetIdx;
      lastStickMoveAt = now;
      if (state.selectedVertex !== targetIdx) {
        selectVertex(targetIdx);
      }
    }
  });

  // Mahjong-tile forward-tip ("カタッと奥に倒す") triggers "ベン!!"
  window.JoyConBridge.on('benflip', ({ side, holdingBothShoulders }) => {
    if (typeof highlightJoyConGuideFromHardware === 'function' && highlightJoyConGuideFromHardware(side, 'benflip')) {
      window.JoyConBridge.playBenRumble('NONE');
      return;
    }
    if (state.screen !== 'playing' || state.gameOver) return;
    if (document.querySelector('.game-modal.open')) return;

    const benMode = typeof getJoyConBenMode === 'function' ? getJoyConBenMode() : window.JoyConBridge.DEFAULT_BEN_MODE;
    if (benMode === 'button') return;
    if (benMode === 'hold' && !holdingBothShoulders) return;

    if (!lookupCompound(state.ring)) {
      window.JoyConBridge.playBenRumble('NONE');
      return;
    }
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
  initInputGuide();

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
