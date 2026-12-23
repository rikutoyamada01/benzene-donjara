// =========================================================================
// 8E. UNIFIED SPATIAL FOCUS NAVIGATION (Keyboard Arrows & Joy-Con Stick/SL/SR)
// Makes every button in Title, Modals, and Result Screen navigable without mouse.
// =========================================================================
(function (global) {
  'use strict';

  const FOCUSABLE_SELECTOR = [
    'button:not([disabled])',
    'summary',
    '[role="button"]:not([aria-disabled="true"])',
    '[tabindex="0"]',
  ].join(', ');

  let lastFocused = null;

  function enableFocusRing() {
    document.body.classList.add('focus-nav-active');
  }

  function disableFocusRing() {
    document.body.classList.remove('focus-nav-active');
  }

  // Hide focus ring when user switches back to mouse/touch
  window.addEventListener('pointerdown', disableFocusRing, { passive: true });

  function getActiveScope() {
    const openModal = document.querySelector('.game-modal.open');
    if (openModal) return openModal;

    const benOverlay = document.getElementById('ben-overlay');
    const resPanel = document.getElementById('result-panel');
    if (
      benOverlay &&
      benOverlay.classList.contains('show') &&
      resPanel &&
      resPanel.style.display !== 'none' &&
      !(typeof state !== 'undefined' && state.inCutin)
    ) {
      return resPanel;
    }

    const titleScreen = document.getElementById('title-screen');
    if (
      titleScreen &&
      !titleScreen.classList.contains('is-hidden') &&
      (typeof state === 'undefined' || state.screen === 'title')
    ) {
      return titleScreen;
    }

    return null;
  }

  function isMenuNavigationActive() {
    return Boolean(getActiveScope());
  }

  function isVisible(el) {
    if (!el || el.disabled) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function getFocusableElements(scope) {
    if (!scope) return [];
    return Array.from(scope.querySelectorAll(FOCUSABLE_SELECTOR)).filter(isVisible);
  }

  function applyFocus(el) {
    if (!el) return null;
    enableFocusRing();
    lastFocused = el;
    el.focus({ preventScroll: true });
    if (typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    return el;
  }

  function focusFirst(scopeOverride) {
    const scope = scopeOverride || getActiveScope();
    const list = getFocusableElements(scope);
    if (list.length === 0) return null;
    // Prefer primary action button on title / result screen if present
    const preferred =
      scope.querySelector('#btn-title-start, #btn-result-retry, .btn-joycon-connect, .seg-btn.is-active') ||
      list[0];
    return applyFocus(list.includes(preferred) ? preferred : list[0]);
  }

  function findSpatialNeighbor(current, list, dir) {
    const curRect = current.getBoundingClientRect();
    const cx = curRect.left + curRect.width / 2;
    const cy = curRect.top + curRect.height / 2;

    let bestEl = null;
    let bestScore = Infinity;

    for (const candidate of list) {
      if (candidate === current) continue;
      const r = candidate.getBoundingClientRect();
      const tx = r.left + r.width / 2;
      const ty = r.top + r.height / 2;
      const dx = tx - cx;
      const dy = ty - cy;

      let primary = 0;
      let cross = 0;
      if (dir === 'right') {
        if (dx <= 6) continue;
        primary = dx;
        cross = Math.abs(dy);
      } else if (dir === 'left') {
        if (dx >= -6) continue;
        primary = -dx;
        cross = Math.abs(dy);
      } else if (dir === 'down') {
        if (dy <= 6) continue;
        primary = dy;
        cross = Math.abs(dx);
      } else if (dir === 'up') {
        if (dy >= -6) continue;
        primary = -dy;
        cross = Math.abs(dx);
      }

      // Strongly prefer aligned elements along the movement axis
      const score = primary + cross * 2.4;
      if (score < bestScore) {
        bestScore = score;
        bestEl = candidate;
      }
    }
    return bestEl;
  }

  function move(dir) {
    const scope = getActiveScope();
    if (!scope) return false;
    const list = getFocusableElements(scope);
    if (list.length === 0) return false;

    const active = document.activeElement;
    const curIdx = list.indexOf(active);

    if (curIdx === -1) {
      focusFirst(scope);
      if (typeof SFX !== 'undefined' && SFX.cursor) SFX.cursor();
      return true;
    }

    let nextEl = null;
    if (dir === 'next') {
      nextEl = list[(curIdx + 1) % list.length];
    } else if (dir === 'prev') {
      nextEl = list[(curIdx - 1 + list.length) % list.length];
    } else {
      nextEl = findSpatialNeighbor(list[curIdx], list, dir);
      if (!nextEl) {
        // Fallback to linear step so user never gets stuck at an edge
        const step = (dir === 'right' || dir === 'down') ? 1 : -1;
        nextEl = list[(curIdx + step + list.length) % list.length];
      }
    }

    if (nextEl) {
      applyFocus(nextEl);
      if (typeof SFX !== 'undefined' && SFX.cursor) SFX.cursor();
      return true;
    }
    return false;
  }

  function activate() {
    const scope = getActiveScope();
    if (!scope) return false;
    const list = getFocusableElements(scope);
    if (list.length === 0) return false;

    const active = document.activeElement;
    const target = list.includes(active) ? active : focusFirst(scope);
    if (!target) return false;
    target.click();
    return true;
  }

  global.FocusNav = {
    getActiveScope,
    isMenuNavigationActive,
    focusFirst,
    move,
    activate,
  };
})(window);
