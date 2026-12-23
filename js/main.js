// =========================================================================
// 9. KEYBOARD CONTROLS (driven by InputGuide.KEYBOARD_CONTROLS SSOT + FocusNav)
// =========================================================================
function closeActiveModalCleanly() {
  const recipeModal = document.getElementById('recipe-modal');
  const isDetailOpen = recipeModal && recipeModal.classList.contains('open') && recipeModal.classList.contains('is-detail');
  if (isDetailOpen) {
    closeRecipeDetail();
    return true;
  }
  const anyModal = document.querySelector('.game-modal.open');
  if (!anyModal) return false;
  if (anyModal.id === 'joycon-guide-modal') closeJoyConGuideToSettings();
  else if (anyModal.id === 'settings-modal') cancelSettingsChanges();
  else closeModals();
  return true;
}

const CUTIN_IGNORED_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'NumLock', 'ScrollLock']);

window.addEventListener('keydown', (e) => {
  const anyModal = document.querySelector('.game-modal.open');

  // While BEN!! cut-in is active, any non-modifier key advances once ready (#29)
  if (state.inCutin && !anyModal) {
    if (e.repeat || CUTIN_IGNORED_KEYS.has(e.key)) return;
    e.preventDefault();
    if (typeof proceedFromBenCutin === 'function') proceedFromBenCutin();
    return;
  }

  const action = window.InputGuide && typeof window.InputGuide.resolveKeyboardAction === 'function'
    ? window.InputGuide.resolveKeyboardAction(e.key)
    : null;
  const inMenuNav = window.FocusNav && window.FocusNav.isMenuNavigationActive();

  if (action === 'settings') {
    if (e.repeat) return;
    if (window.FocusNav && window.FocusNav.isHudToolsModeActive()) {
      window.FocusNav.exitHudToolsMode(true);
      SFX.cursor();
      return;
    }
    if (closeActiveModalCleanly()) return;
    if (state.screen === 'playing' && !state.inCutin && !state.gameOver) {
      openSettingsModal();
      return;
    }
  }

  if (action === 'recipe') {
    if (e.repeat) return;
    if (anyModal) {
      if (anyModal.id === 'recipe-modal') closeModals();
    } else if (!state.inCutin) {
      openModal('recipe-modal');
    }
    return;
  }

  if (action === 'guide') {
    if (e.repeat) return;
    if (anyModal) {
      if (anyModal.id === 'guide-modal') closeModals();
    } else if (!state.inCutin) {
      openModal('guide-modal');
    }
    return;
  }

  // Unified Arrow / Enter navigation for Title Screen, Modals, HUD Tools, and Result Screen
  if (inMenuNav) {
    const dirMap = {
      ArrowUp: 'up',
      ArrowDown: 'down',
      ArrowLeft: 'left',
      ArrowRight: 'right',
    };
    if (dirMap[e.key]) {
      e.preventDefault();
      window.FocusNav.move(dirMap[e.key]);
      return;
    }
    if (action === 'place' || action === 'ben') {
      e.preventDefault();
      if (e.repeat) return;
      if (state.gameOver && !anyModal && performance.now() - resultPanelOpenedAt < 350) return;
      window.FocusNav.activate();
      return;
    }
    if (state.screen === 'title' && !anyModal && action === 'titleSettings') {
      openSettingsModal();
    }
    return;
  }

  if (state.gameOver) return;

  // Gameplay board controls
  if (action === 'nextVertex') { e.preventDefault(); selectVertex(state.selectedVertex + 1); }
  else if (action === 'prevVertex') { e.preventDefault(); selectVertex(state.selectedVertex - 1); }
  else if (e.key >= '1' && e.key <= '3') {
    if (state.drawMode === 'draft') selectDraft(Number(e.key) - 1);
  }
  else if (action === 'place') {
    e.preventDefault();
    if (!e.repeat) actionPlace();
  }
  else if (action === 'pass') { if (!e.repeat) actionPass(); }
  else if (action === 'remove') {
    e.preventDefault();
    if (!e.repeat) actionRemoveToH();
  }
  else if (action === 'ben') {
    e.preventDefault();
    if (!e.repeat) triggerBen(false);
  }
  else if (action === 'draftPrev') { selectDraft(state.selectedDraftIdx - 1); }
  else if (action === 'draftNext') { selectDraft(state.selectedDraftIdx + 1); }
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
    getGuideStep1El: () => document.getElementById('guide-step1-desc'),
    getMolHintEl: () => document.getElementById('mol-drag-hint'),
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
  if (typeof setGuideHelp === 'function') setGuideHelp();
  if (typeof renderTutorialHud === 'function') renderTutorialHud();
}

function initJoyConControls() {
  if (!window.JoyConBridge) return;

  let lastStickMoveAt = 0;
  let lastStickVertex = -1;
  let lastMenuStickDir = '';
  const STICK_DEADZONE = 0.55;
  const STICK_COOLDOWN_MS = 140;
  const MENU_STICK_COOLDOWN_MS = 190;

  window.JoyConBridge.on('connect', () => {
    if (typeof renderJoyConSettings === 'function') renderJoyConSettings();
    syncActiveInputGuideProvider();
    if (window.FocusNav && window.FocusNav.isMenuNavigationActive()) {
      window.FocusNav.focusFirst();
    }
  });

  window.JoyConBridge.on('disconnect', () => {
    if (typeof renderJoyConSettings === 'function') renderJoyConSettings();
    syncActiveInputGuideProvider();
  });

  window.JoyConBridge.on('buttondown', ({ side, button, bothShoulders }) => {
    if (typeof highlightJoyConGuideFromHardware === 'function' && highlightJoyConGuideFromHardware(side, button)) {
      return;
    }

    const anyModal = document.querySelector('.game-modal.open');

    // While BEN!! cut-in is active, any Joy-Con button advances once ready (#29)
    if (state.inCutin && !anyModal) {
      if (typeof proceedFromBenCutin === 'function') proceedFromBenCutin();
      return;
    }

    const inMenuNav = window.FocusNav && window.FocusNav.isMenuNavigationActive();

    // Resolve logical sideways key from single source of truth
    const key = window.JoyConBridge.resolveSidewaysKey(side, button);
    const isRight  = key === 'btnRight';
    const isBottom = key === 'btnBottom';
    const isLeft   = key === 'btnLeft';
    const isTop    = key === 'btnTop';
    const isStickPress = key === 'stick';
    const isMenu   = button === 'plus' || button === 'minus';

    // Stick click toggles top-right HUD tool focus (あそびかた / 役一覧 / メニュー) during gameplay (#31)
    if (isStickPress && !anyModal && state.screen === 'playing' && !state.gameOver && !state.inCutin) {
      if (window.FocusNav) {
        window.FocusNav.toggleHudToolsMode();
        SFX.cursor();
        window.JoyConBridge.rumble(240, 480, 0.2, 45);
      }
      return;
    }

    if (isMenu) {
      if (window.FocusNav && window.FocusNav.isHudToolsModeActive()) {
        window.FocusNav.exitHudToolsMode(true);
        SFX.cursor();
        return;
      }
      if (closeActiveModalCleanly()) return;
      if (!state.inCutin && !state.gameOver) {
        openSettingsModal();
        if (window.FocusNav) window.FocusNav.focusFirst();
      }
      return;
    }

    if (isTop) {
      if (anyModal) {
        if (anyModal.id === 'recipe-modal') closeModals();
      } else if (!state.inCutin) {
        openModal('recipe-modal');
        if (window.FocusNav) window.FocusNav.focusFirst();
      }
      return;
    }

    // Unified Joy-Con navigation for Title Screen, Modals, HUD Tools, and Result Screen
    if (inMenuNav) {
      if (key === 'sl') {
        window.FocusNav.move('prev');
        return;
      }
      if (key === 'sr') {
        window.FocusNav.move('next');
        return;
      }
      if (isRight) {
        if (state.gameOver && !anyModal && performance.now() - resultPanelOpenedAt < 350) return;
        window.FocusNav.activate();
        return;
      }
      if (isBottom) {
        if (anyModal) {
          closeActiveModalCleanly();
          return;
        }
        if (window.FocusNav.isHudToolsModeActive()) {
          window.FocusNav.exitHudToolsMode(true);
          SFX.cursor();
          return;
        }
      }
      return;
    }

    if (state.gameOver) return;

    // Gameplay board controls (skip single SL/SR step if both shoulders are pressed together)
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
      window.JoyConBridge.rumble(200, 420, 0.22, 55);
    } else if (isLeft) {
      actionRemoveToH();
      window.JoyConBridge.rumble(240, 460, 0.24, 65);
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

  // Sideways analog stick: 4-way FocusNav in menus/modals/HUD tools/result, 6-way ring snap in gameplay
  window.JoyConBridge.on('input', ({ side, detail }) => {
    const raw = side === 'L' ? detail.analogStickLeft : detail.analogStickRight;
    if (!raw) return;

    const rx = Number(raw.horizontal);
    const ry = Number(raw.vertical);
    if (!Number.isFinite(rx) || !Number.isFinite(ry)) return;

    const { hx, hy } = window.JoyConBridge.mapSidewaysStick(side, rx, ry);
    const mag = Math.hypot(hx, hy);
    const now = performance.now();

    if (window.FocusNav && window.FocusNav.isMenuNavigationActive()) {
      if (mag < STICK_DEADZONE) {
        lastMenuStickDir = '';
        return;
      }
      const dir = Math.abs(hx) >= Math.abs(hy)
        ? (hx > 0 ? 'right' : 'left')
        : (hy > 0 ? 'down' : 'up');
      if (dir !== lastMenuStickDir || now - lastStickMoveAt >= MENU_STICK_COOLDOWN_MS) {
        lastMenuStickDir = dir;
        lastStickMoveAt = now;
        window.FocusNav.move(dir);
      }
      return;
    }

    if (state.screen !== 'playing' || state.gameOver) return;
    if (document.querySelector('.game-modal.open')) return;

    if (mag < STICK_DEADZONE) {
      lastStickVertex = -1;
      return;
    }

    const targetIdx = typeof getNearestVertexIndex === 'function' ? getNearestVertexIndex(hx, hy) : 0;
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
