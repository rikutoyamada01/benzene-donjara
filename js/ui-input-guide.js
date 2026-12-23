// =========================================================================
// 8D. INPUT GUIDE CONTROLLER (Dependency Injection / Provider Pattern)
// Decouples footer guide rendering from concrete input devices (Keyboard / Joy-Con).
// =========================================================================
(function (global) {
  'use strict';

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Concrete Provider 1: Keyboard
  function createKeyboardHintProvider() {
    return {
      id: 'keyboard',
      getBadgeLabel() {
        return 'キーボード';
      },
      getPlayHints(ctx) {
        const items = [
          { keys: ['←', '→'], label: '場所えらび' },
        ];
        if (ctx && ctx.drawMode === 'draft') {
          items.push({ keys: ['Q', 'E'], label: '牌えらび' });
        }
        items.push(
          { keys: ['Enter'], label: 'おく' },
          { keys: ['X'], label: 'パス' },
          { keys: ['D'], label: 'Hにもどす' },
          { keys: ['Space'], label: 'ベン！！' },
          { keys: ['R'], label: '役一覧' },
        );
        return items;
      },
      getTitleDefaultHelp() {
        return '官能基をくみあわせて有名化合物をつくるゲームです（Enter / Space でスタート）';
      },
      getRecipeDefaultHelp(ctx) {
        if (ctx && ctx.isDetailOpen) {
          return '← →：前後の役へ ／ Esc：一覧にもどる';
        }
        return 'カードをクリック：くわしく見る ／ 置換基チップ：絞り込み ／ R・Esc：とじる';
      },
    };
  }

  // Concrete Provider 2: Joy-Con (injects joyConBridge for single-source labels & modes)
  function createJoyConHintProvider(joyConBridge) {
    function getActiveSide() {
      if (!joyConBridge || typeof joyConBridge.getConnectedDevices !== 'function') return 'R';
      const devices = joyConBridge.getConnectedDevices();
      const first = devices.find((d) => d.side === 'R' || d.side === 'L');
      return first ? first.side : 'R';
    }

    function labelFor(key, side) {
      if (!joyConBridge || typeof joyConBridge.getControlSpec !== 'function') return key;
      const spec = joyConBridge.getControlSpec(key);
      if (!spec || !spec.svgLabel) return key;
      return spec.svgLabel[side] || spec.svgLabel.R || key;
    }

    return {
      id: 'joycon',
      getBadgeLabel() {
        return `Joy-Con (${getActiveSide()})`;
      },
      getPlayHints(ctx) {
        const side = getActiveSide();
        const rightLbl = labelFor('btnRight', side);
        const bottomLbl = labelFor('btnBottom', side);
        const leftLbl = labelFor('btnLeft', side);
        const topLbl = labelFor('btnTop', side);
        const benSpec = joyConBridge && typeof joyConBridge.getBenModeSpec === 'function'
          ? joyConBridge.getBenModeSpec(ctx && ctx.benMode)
          : { label: 'SL+SR＋倒す' };

        const items = [
          { keys: ['Stick'], label: '場所えらび' },
        ];
        if (ctx && ctx.drawMode === 'draft') {
          items.push({ keys: ['SL', 'SR'], label: '牌えらび' });
        }
        items.push(
          { keys: [rightLbl], label: 'おく' },
          { keys: [bottomLbl], label: 'パス' },
          { keys: [leftLbl], label: 'Hにもどす' },
          { keys: [benSpec.label], label: 'ベン！！' },
          { keys: [topLbl], label: '役一覧' },
        );
        return items;
      },
      getTitleDefaultHelp() {
        const side = getActiveSide();
        const rightLbl = labelFor('btnRight', side);
        return `Joy-Con (${side}) 接続中：右ボタン（${rightLbl}）でスタート ／ 上ボタンで役一覧`;
      },
      getRecipeDefaultHelp(ctx) {
        const side = getActiveSide();
        const bottomLbl = labelFor('btnBottom', side);
        const topLbl = labelFor('btnTop', side);
        if (ctx && ctx.isDetailOpen) {
          return `SL / SR：前後の役へ ／ 下ボタン（${bottomLbl}）：一覧にもどる`;
        }
        return `上ボタン（${topLbl}）・下ボタン（${bottomLbl}）：とじる`;
      },
    };
  }

  // Renderer Controller — depends ONLY on the injected provider & DOM/context adapters
  function createInputGuideController({ getFooterEl, getContext, initialProvider }) {
    let activeProvider = initialProvider;

    function render() {
      const footer = typeof getFooterEl === 'function' ? getFooterEl() : null;
      if (!footer || !activeProvider) return;

      const ctx = typeof getContext === 'function' ? getContext() : {};
      const badge = activeProvider.getBadgeLabel(ctx);
      const items = activeProvider.getPlayHints(ctx) || [];

      const badgeHtml = `<span class="help-device-badge ${activeProvider.id === 'joycon' ? 'is-joycon' : ''}">${escapeHtml(badge)}</span>`;
      const itemsHtml = items
        .map((item) => {
          const caps = (item.keys || [])
            .map((k) => `<span class="key-cap">${escapeHtml(k)}</span>`)
            .join('');
          return `<span class="help-item">${caps}${escapeHtml(item.label)}</span>`;
        })
        .join('');

      footer.innerHTML = badgeHtml + itemsHtml;
    }

    function setProvider(provider) {
      if (!provider) return;
      activeProvider = provider;
      render();
    }

    function getProvider() {
      return activeProvider;
    }

    function getTitleDefaultHelp() {
      if (!activeProvider || typeof activeProvider.getTitleDefaultHelp !== 'function') return '';
      const ctx = typeof getContext === 'function' ? getContext() : {};
      return activeProvider.getTitleDefaultHelp(ctx);
    }

    function getRecipeDefaultHelp() {
      if (!activeProvider || typeof activeProvider.getRecipeDefaultHelp !== 'function') return '';
      const ctx = typeof getContext === 'function' ? getContext() : {};
      return activeProvider.getRecipeDefaultHelp(ctx);
    }

    return {
      setProvider,
      getProvider,
      render,
      getTitleDefaultHelp,
      getRecipeDefaultHelp,
    };
  }

  global.InputGuide = {
    createKeyboardHintProvider,
    createJoyConHintProvider,
    createInputGuideController,
  };
})(window);
