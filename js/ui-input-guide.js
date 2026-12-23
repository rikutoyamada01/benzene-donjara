// =========================================================================
// 8D. INPUT GUIDE CONTROLLER & KEYBOARD SSOT (Dependency Injection Pattern)
// Decouples all UI control hints (footer, title, modals, tutorial) from
// concrete input devices (Keyboard / Joy-Con).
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

  // Single Source of Truth: Keyboard bindings & display labels
  const KEYBOARD_CONTROLS = Object.freeze({
    nextVertex:    Object.freeze({ keys: ['ArrowRight', 'ArrowDown'], display: ['←', '→'] }),
    prevVertex:    Object.freeze({ keys: ['ArrowLeft', 'ArrowUp'],    display: ['←', '→'] }),
    place:         Object.freeze({ keys: ['Enter', 'z', 'Z'],         display: ['Enter'] }),
    pass:          Object.freeze({ keys: ['x', 'X'],                  display: ['X'] }),
    remove:        Object.freeze({ keys: ['d', 'D', 'Backspace'],     display: ['D'] }),
    ben:           Object.freeze({ keys: [' '],                       display: ['Space'] }),
    recipe:        Object.freeze({ keys: ['r', 'R'],                  display: ['R'] }),
    guide:         Object.freeze({ keys: ['?', 'h', 'H'],             display: ['H'] }),
    settings:      Object.freeze({ keys: ['Escape'],                  display: ['Esc'] }),
    titleSettings: Object.freeze({ keys: ['s', 'S'],                  display: ['S'] }),
    draftPrev:     Object.freeze({ keys: ['q', 'Q'],                  display: ['Q', 'E'] }),
    draftNext:     Object.freeze({ keys: ['e', 'E'],                  display: ['Q', 'E'] }),
  });

  function resolveKeyboardAction(rawKey) {
    for (const [action, spec] of Object.entries(KEYBOARD_CONTROLS)) {
      if (spec.keys.includes(rawKey)) return action;
    }
    return null;
  }

  // Concrete Provider 1: Keyboard (reads labels from KEYBOARD_CONTROLS SSOT)
  function createKeyboardHintProvider() {
    const placeKey = KEYBOARD_CONTROLS.place.display[0];
    const passKey = KEYBOARD_CONTROLS.pass.display[0];
    const removeKey = KEYBOARD_CONTROLS.remove.display[0];
    const benKey = KEYBOARD_CONTROLS.ben.display[0];
    const recipeKey = KEYBOARD_CONTROLS.recipe.display[0];
    const escKey = KEYBOARD_CONTROLS.settings.display[0];

    return {
      id: 'keyboard',
      getBadgeLabel() {
        return 'キーボード';
      },
      getPlayHints(ctx) {
        const items = [
          { keys: KEYBOARD_CONTROLS.nextVertex.display, label: '場所えらび' },
        ];
        if (ctx && ctx.drawMode === 'draft') {
          items.push({ keys: KEYBOARD_CONTROLS.draftPrev.display, label: '牌えらび' });
        }
        items.push(
          { keys: [placeKey], label: 'おく' },
          { keys: [passKey], label: 'パス' },
          { keys: [removeKey], label: 'Hにもどす' },
          { keys: [benKey], label: 'ベン！！' },
          { keys: [recipeKey], label: '役一覧' },
        );
        return items;
      },
      getTitleDefaultHelp() {
        return `官能基をくみあわせて有名化合物をつくるゲームです（${placeKey} / ${benKey} でスタート）`;
      },
      getRecipeDefaultHelp(ctx) {
        if (ctx && ctx.isDetailOpen) {
          return `← →：前後の役へ ／ ${escKey}：一覧にもどる`;
        }
        return `カードをクリック：くわしく見る ／ 置換基チップ：絞り込み ／ ${recipeKey}・${escKey}：とじる`;
      },
      getGuideDefaultHelp() {
        return `はじめての方は左下の「チュートリアルで体験する」がおすすめです（${escKey} でとじる）`;
      },
      getGuideStep1Html() {
        return `ひいたパーツを6角形のすきな場所（1〜6位）に<strong>「おく！」</strong>（${placeKey} / ダブルクリックOK）。`;
      },
      getMolDragHint() {
        return 'ドラッグ回転（中停止） / ホイール拡大';
      },
      getTutorialHint(kind, params = {}) {
        switch (kind) {
          case 'place_first':
            return `「おく！」を押す（${placeKey} / 頂点ダブルクリックでもOK）`;
          case 'nudge_place_first':
            return `まずは「おく！」（${placeKey} または頂点ダブルクリック）で OH をおいてみよう！`;
          case 'pass':
            return `「パス」（${passKey}キー）を押す → ボーナスの変化に注目！`;
          case 'nudge_pass':
            return `ここでは「パス」（${passKey}キー）を押して Cl をやり過ごしてみよう！`;
          case 'select_pos':
            return `「ここ！」の ${params.label} をクリック（または ← → で選択）`;
          case 'place_selected':
            return `「${params.pos}位 におく！」（${placeKey}）を押そう！`;
          case 'remove_selected':
            return `「Hにもどす」（${removeKey}キー）を押そう！`;
          case 'ben':
            return `右下の黄色い「ベン！！」（${benKey}）を押す！`;
          case 'nudge_ben':
            return `右下の黄色い「ベン！！」（${benKey}）を押してアガってみよう！`;
          default:
            return '';
        }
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

    function benLabelFor(ctx) {
      if (!joyConBridge || typeof joyConBridge.getBenModeSpec !== 'function') return 'SL+SR＋倒す';
      return joyConBridge.getBenModeSpec(ctx && ctx.benMode).label;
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
          { keys: [benLabelFor(ctx)], label: 'ベン！！' },
          { keys: [topLbl], label: '役一覧' },
          { keys: ['Stick押込'], label: '右上メニュー' },
        );
        return items;
      },
      getTitleDefaultHelp() {
        const side = getActiveSide();
        const rightLbl = labelFor('btnRight', side);
        const topLbl = labelFor('btnTop', side);
        return `Joy-Con (${side}) 接続中：右ボタン（${rightLbl}）でスタート ／ 上ボタン（${topLbl}）で役一覧`;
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
      getGuideDefaultHelp() {
        const side = getActiveSide();
        const bottomLbl = labelFor('btnBottom', side);
        return `Joy-Con (${side}) 接続中：下ボタン（${bottomLbl}）でとじる`;
      },
      getGuideStep1Html() {
        const side = getActiveSide();
        const rightLbl = labelFor('btnRight', side);
        return `Stick で6角形のすきな場所（1〜6位）をえらび、<strong>右ボタン（${escapeHtml(rightLbl)}）</strong>でおく！`;
      },
      getMolDragHint() {
        const side = getActiveSide();
        const rightLbl = labelFor('btnRight', side);
        return `マウスで回転・拡大 ／ 右ボタン（${rightLbl}）でもう一回`;
      },
      getTutorialHint(kind, params = {}, ctx = {}) {
        const side = getActiveSide();
        const rightLbl = labelFor('btnRight', side);
        const bottomLbl = labelFor('btnBottom', side);
        const leftLbl = labelFor('btnLeft', side);
        const benLbl = benLabelFor(ctx);
        switch (kind) {
          case 'place_first':
            return `右ボタン（${rightLbl}）でおく！（Stick で場所も変更OK）`;
          case 'nudge_place_first':
            return `まずは右ボタン（${rightLbl}）で OH をおいてみよう！`;
          case 'pass':
            return `下ボタン（${bottomLbl}）でパス → ボーナスの変化に注目！`;
          case 'nudge_pass':
            return `ここでは下ボタン（${bottomLbl}）を押して Cl をパスしてみよう！`;
          case 'select_pos':
            return `Stick を倒して「ここ！」の ${params.label} をえらぼう`;
          case 'place_selected':
            return `右ボタン（${rightLbl}）で ${params.pos}位 におこう！`;
          case 'remove_selected':
            return `左ボタン（${leftLbl}）で H にもどそう！`;
          case 'ben':
            return `${benLbl} で「ベン！！」を発動しよう！`;
          case 'nudge_ben':
            return `${benLbl} で「ベン！！」を発動してアガってみよう！`;
          default:
            return '';
        }
      },
    };
  }

  // Renderer Controller — depends ONLY on the injected provider & DOM/context adapters
  function createInputGuideController({ getFooterEl, getGuideStep1El, getMolHintEl, getContext, initialProvider }) {
    let activeProvider = initialProvider;

    function ctxNow() {
      return typeof getContext === 'function' ? getContext() : {};
    }

    function render() {
      if (!activeProvider) return;
      const ctx = ctxNow();

      const footer = typeof getFooterEl === 'function' ? getFooterEl() : null;
      if (footer) {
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

      const step1El = typeof getGuideStep1El === 'function' ? getGuideStep1El() : null;
      if (step1El && typeof activeProvider.getGuideStep1Html === 'function') {
        step1El.innerHTML = activeProvider.getGuideStep1Html(ctx);
      }

      const molHintEl = typeof getMolHintEl === 'function' ? getMolHintEl() : null;
      if (molHintEl && typeof activeProvider.getMolDragHint === 'function') {
        molHintEl.textContent = activeProvider.getMolDragHint(ctx);
      }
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
      return activeProvider && activeProvider.getTitleDefaultHelp ? activeProvider.getTitleDefaultHelp(ctxNow()) : '';
    }

    function getRecipeDefaultHelp() {
      return activeProvider && activeProvider.getRecipeDefaultHelp ? activeProvider.getRecipeDefaultHelp(ctxNow()) : '';
    }

    function getGuideDefaultHelp() {
      return activeProvider && activeProvider.getGuideDefaultHelp ? activeProvider.getGuideDefaultHelp(ctxNow()) : '';
    }

    function getTutorialHint(kind, params) {
      return activeProvider && activeProvider.getTutorialHint ? activeProvider.getTutorialHint(kind, params, ctxNow()) : '';
    }

    return {
      setProvider,
      getProvider,
      render,
      getTitleDefaultHelp,
      getRecipeDefaultHelp,
      getGuideDefaultHelp,
      getTutorialHint,
    };
  }

  global.InputGuide = {
    KEYBOARD_CONTROLS,
    resolveKeyboardAction,
    createKeyboardHintProvider,
    createJoyConHintProvider,
    createInputGuideController,
  };
})(window);
