// =========================================================================
// 3B. COMPOUND FINISHER FX (Bespoke & Layered Chemical Finisher Animations)
// =========================================================================
function spawnFeatureLayer(layer, intensity) {
  const W = window.innerWidth, H = window.innerHeight;
  const cx = W / 2, cy = H / 2;
  const n = (base) => Math.max(8, Math.round(base * intensity));

  if (layer === 'phenol_purple') {
    ['#a855f7', '#818cf8'].forEach((col, k) => {
      scheduleFxTimer(() => {
        pushFxItem({ kind: 'ring', x: cx, y: cy, r: 22, maxR: Math.max(W, H) * (0.44 + k * 0.14), color: col, life: 1, decay: 0.03 });
      }, k * 100);
    });
    for (let i = 0; i < n(48); i++) {
      const ang = Math.random() * Math.PI * 2, spd = 5 + Math.random() * 13;
      pushFxItem({
        kind: 'star', x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        size: 9 + Math.random() * 12, color: ['#c084fc', '#a855f7', '#818cf8', '#f5f3ff'][i % 4],
        rot: ang, vrot: (Math.random() - 0.5) * 0.25, life: 1, decay: 0.017
      });
    }
  } else if (layer === 'acid_fizz') {
    pushFxItem({ kind: 'ring', x: cx, y: cy, r: 20, maxR: Math.max(W, H) * 0.48, color: '#38bdf8', life: 1, decay: 0.034 });
    for (let i = 0; i < n(76); i++) {
      pushFxItem({
        kind: 'bubble', x: Math.random() * W, y: H + Math.random() * H * 0.4,
        vx: (Math.random() - 0.5) * 1.6, vy: -(6.5 + Math.random() * 10),
        wobble: Math.random() * Math.PI * 2, size: 7 + Math.random() * 15, life: 1, decay: 0.012
      });
    }
  } else if (layer === 'dye_splash') {
    pushFxItem({ kind: 'ring', x: cx, y: cy, r: 22, maxR: Math.max(W, H) * 0.5, color: '#ec4899', life: 1, decay: 0.032 });
    const dyeCols = ['#ec4899', '#06b6d4', '#facc15', '#a855f7', '#ffffff'];
    for (let i = 0; i < n(60); i++) {
      const ang = Math.random() * Math.PI * 2, spd = 5 + Math.random() * 14;
      pushFxItem({
        kind: 'splash', x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 3,
        size: 7 + Math.random() * 14, color: dyeCols[i % dyeCols.length], life: 1, decay: 0.016
      });
    }
  } else if (layer === 'nitro_spark') {
    pushFxItem({ kind: 'screenTint', color: '#fde047', maxAlpha: 0.28, life: 1, decay: 0.05 });
    pushFxItem({ kind: 'ring', x: cx, y: cy, r: 22, maxR: Math.max(W, H) * 0.52, color: '#f97316', life: 1, decay: 0.032 });
    for (let i = 0; i < n(44); i++) {
      const ang = Math.random() * Math.PI * 2, spd = 6 + Math.random() * 15;
      pushFxItem({
        kind: 'shard', x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        size: 10 + Math.random() * 13, color: ['#fde047', '#f97316', '#ef4444', '#ffffff'][i % 4],
        rot: ang, vrot: 0.2, life: 1, decay: 0.02
      });
    }
  } else if (layer === 'precipitate') {
    pushFxItem({ kind: 'ring', x: cx, y: cy, r: 20, maxR: Math.max(W, H) * 0.5, color: '#e0f2fe', life: 1, decay: 0.032 });
    for (let i = 0; i < n(64); i++) {
      pushFxItem({
        kind: 'crystal', x: Math.random() * W, y: -Math.random() * H * 0.45,
        vx: (Math.random() - 0.5) * 2.2, vy: 5.5 + Math.random() * 7.5,
        size: 6 + Math.random() * 9, color: i % 3 === 0 ? '#bae6fd' : '#ffffff',
        rot: Math.random() * Math.PI, vrot: (Math.random() - 0.5) * 0.14, life: 1, decay: 0.013
      });
    }
  } else if (layer === 'sublimation') {
    pushFxItem({ kind: 'hexring', x: cx, y: cy, r: 24, maxR: Math.max(W, H) * 0.5, color: '#34d399', rot: 0, vrot: 0.02, life: 1, decay: 0.03 });
    for (let i = 0; i < n(36); i++) {
      pushFxItem({
        kind: 'mist', x: cx + (Math.random() - 0.5) * W * 0.65, y: H * 0.65 + Math.random() * H * 0.35,
        vx: (Math.random() - 0.5) * 2, vy: -(3 + Math.random() * 4.8),
        size: 22 + Math.random() * 30, color: i % 2 === 0 ? '#6ee7b7' : '#e2e8f0', life: 1, decay: 0.015
      });
    }
  } else {
    ['#facc15', '#38bdf8'].forEach((col, k) => {
      scheduleFxTimer(() => {
        pushFxItem({ kind: 'hexring', x: cx, y: cy, r: 24, maxR: Math.max(W, H) * (0.42 + k * 0.14), color: col, rot: k * 0.4, vrot: (k % 2 ? 1 : -1) * 0.024, life: 1, decay: 0.028 });
      }, k * 90);
    });
    for (let i = 0; i < n(42); i++) {
      const ang = Math.random() * Math.PI * 2, spd = 5 + Math.random() * 12;
      pushFxItem({
        kind: 'star', x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        size: 8 + Math.random() * 12, color: ['#facc15', '#fde047', '#38bdf8', '#ffffff'][i % 4],
        rot: ang, vrot: 0.2, life: 1, decay: 0.018
      });
    }
  }
}

function spawnYakumanChargeFx(isSS) {
  const W = window.innerWidth, H = window.innerHeight;
  const cx = W / 2, cy = H / 2;
  const R = Math.max(W, H) * 0.65;
  const count = isSS ? 65 : 34;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const dist = R * (0.4 + Math.random() * 0.6);
    pushFxItem({
      kind: 'suck',
      sx: cx + Math.cos(a) * dist, sy: cy + Math.sin(a) * dist,
      tx: cx, ty: cy,
      size: isSS ? (6 + Math.random() * 11) : (5 + Math.random() * 7),
      color: isSS ? (i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#ef4444' : '#ffffff') : '#38bdf8',
      life: 1, decay: isSS ? (0.022 + Math.random() * 0.012) : (0.048 + Math.random() * 0.015)
    });
  }
  if (isSS) {
    // Second wave of tight inward convergence right before detonation!
    scheduleFxTimer(() => {
      for (let i = 0; i < 48; i++) {
        const a = Math.random() * Math.PI * 2;
        const dist = R * (0.3 + Math.random() * 0.5);
        pushFxItem({
          kind: 'suck',
          sx: cx + Math.cos(a) * dist, sy: cy + Math.sin(a) * dist,
          tx: cx, ty: cy,
          size: 8 + Math.random() * 12,
          color: i % 2 === 0 ? '#fde047' : '#f97316',
          life: 1, decay: 0.042 + Math.random() * 0.015
        });
      }
    }, 380);
  }
}

function spawnExplosionCluster(px, py, scale, coreColor, flameColor) {
  // Sakurai #056: Flash -> Fireball -> Dark Smoke -> Embers
  for (let i = 0; i < Math.round(14 * scale); i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (2.2 + Math.random() * 8.5) * scale;
    pushFxItem({
      kind: 'fireball',
      x: px + Math.cos(a) * 16, y: py + Math.sin(a) * 16,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.2,
      size: (28 + Math.random() * 38) * scale,
      coreColor, flameColor,
      life: 1, decay: 0.016 + Math.random() * 0.01
    });
  }
  for (let i = 0; i < Math.round(28 * scale); i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (7 + Math.random() * 19) * scale;
    pushFxItem({
      kind: i % 3 === 0 ? 'star' : 'shard',
      x: px, y: py,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      size: (11 + Math.random() * 16) * scale,
      color: ['#ffffff', coreColor, flameColor, '#ef4444'][i % 4],
      rot: a, vrot: (Math.random() - 0.5) * 0.3,
      life: 1, decay: 0.015 + Math.random() * 0.01
    });
  }
}

function spawnCompoundFinisherFx(theme) {
  const W = window.innerWidth, H = window.innerHeight;
  const cx = W / 2, cy = H / 2;

  // 1. Bespoke SS / S Yakuman & High-Rank Finishers
  if (theme.special === 'picric_yakuman') {
    // 2,4,6-position 3-stage nitro fireballs + giant central picric yellow blast + crystal blizzard!
    const pts = [
      [cx + W * 0.24, cy - H * 0.16],
      [cx - W * 0.24, cy - H * 0.16],
      [cx, cy + H * 0.12],
    ];
    pts.forEach(([px, py], idx) => {
      scheduleFxTimer(() => {
          triggerShake(idx === 2 ? 'massive' : 'big');
        impactFlash(idx === 2 ? 'yakuman' : true);
        pushFxItem({ kind: 'ring', x: px, y: py, r: 20, maxR: Math.max(W, H) * (0.48 + idx * 0.1), color: idx === 2 ? '#fde047' : '#ef4444', life: 1, decay: 0.028 });
        spawnExplosionCluster(px, py, idx === 2 ? 1.35 : 0.9, '#fde047', '#f97316');
      }, idx * 170);
    });
    scheduleFxTimer(() => {
      pushFxItem({ kind: 'screenTint', color: '#fde047', maxAlpha: 0.42, life: 1, decay: 0.03 });
      pushFxItem({ kind: 'hexring', x: cx, y: cy, r: 28, maxR: Math.max(W, H) * 0.72, color: '#fde047', rot: 0, vrot: 0.02, life: 1, decay: 0.02 });
      for (let i = 0; i < 65; i++) {
        pushFxItem({ kind: 'crystal', x: Math.random() * W, y: -Math.random() * H * 0.35, vx: (Math.random() - 0.5) * 3.2, vy: 5 + Math.random() * 8, size: 8 + Math.random() * 11, color: i % 2 ? '#fde047' : '#fef08a', rot: Math.random() * 3, vrot: 0.14, life: 1, decay: 0.01 });
      }
    }, 420);
    return;
  }

  if (theme.special === 'tnt_yakuman') {
    // 3 red lock-on laser crosshairs -> colossal central TNT fireball detonation + mushroom smoke!
    const R = Math.max(W, H) * 0.65;
    [0, 1, 2].forEach(k => {
      const a = (k * 120 - 90) * Math.PI / 180;
      scheduleFxTimer(() => {
          pushFxItem({ kind: 'laser', x1: cx + Math.cos(a) * R, y1: cy + Math.sin(a) * R, x2: cx, y2: cy, color: '#ef4444', width: 12, life: 1, decay: 0.04 });
      }, k * 65);
    });
    scheduleFxTimer(() => {
      triggerShake('massive');
      impactFlash('yakuman');
      pushFxItem({ kind: 'screenTint', color: '#f97316', maxAlpha: 0.48, life: 1, decay: 0.03 });
      ['#ffffff', '#fde047', '#f97316', '#ef4444'].forEach((col, k) => {
        scheduleFxTimer(() => pushFxItem({ kind: 'ring', x: cx, y: cy, r: 26, maxR: Math.max(W, H) * (0.52 + k * 0.12), color: col, life: 1, decay: 0.025 }), k * 60);
      });
      spawnExplosionCluster(cx, cy, 1.55, '#fde047', '#ef4444');
      for (let i = 0; i < 36; i++) {
        const a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 11;
        pushFxItem({ kind: 'smoke', x: cx + Math.cos(a) * 40, y: cy + Math.sin(a) * 40, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 3, size: 34 + Math.random() * 44, life: 1, decay: 0.012 });
      }
    }, 210);
    return;
  }

  if (theme.special === 'tribromo_decolor') {
    // Stage 1: Reddish-brown Bromine wave -> Stage 2: Instant decolorization flash -> White precipitate blizzard!
    pushFxItem({ kind: 'screenTint', color: '#9a3412', maxAlpha: 0.45, life: 1, decay: 0.065 });
    pushFxItem({ kind: 'ring', x: cx, y: cy, r: 20, maxR: Math.max(W, H) * 0.55, color: '#c2410c', life: 1, decay: 0.045 });
    scheduleFxTimer(() => {
      pushFxItem({ kind: 'screenTint', color: '#ffffff', maxAlpha: 0.55, life: 1, decay: 0.04 });
      pushFxItem({ kind: 'ring', x: cx, y: cy, r: 24, maxR: Math.max(W, H) * 0.65, color: '#ffffff', life: 1, decay: 0.028 });
      for (let i = 0; i < 115; i++) {
        pushFxItem({
          kind: 'crystal', x: Math.random() * W, y: -Math.random() * H * 0.55,
          vx: (Math.random() - 0.5) * 2.8, vy: 6 + Math.random() * 9,
          size: 7 + Math.random() * 12, color: i % 3 === 0 ? '#bae6fd' : '#ffffff',
          rot: Math.random() * Math.PI, vrot: (Math.random() - 0.5) * 0.18, life: 1, decay: 0.01
        });
      }
    }, 200);
    return;
  }

  if (theme.special === 'trinitro_tri') {
    // Equilateral triangle laser (1,3,5 positions) -> 3-point simultaneous detonation!
    const triR = Math.min(W, H) * 0.32;
    const v = [0, 1, 2].map(k => {
      const a = (k * 120 - 90) * Math.PI / 180;
      return [cx + Math.cos(a) * triR, cy + Math.sin(a) * triR];
    });
    for (let k = 0; k < 3; k++) {
      const [x1, y1] = v[k], [x2, y2] = v[(k + 1) % 3];
      pushFxItem({ kind: 'laser', x1, y1, x2, y2, color: '#fb923c', width: 10, life: 1, decay: 0.03 });
    }
    scheduleFxTimer(() => {
      triggerShake(true);
      v.forEach(([px, py]) => {
        pushFxItem({ kind: 'ring', x: px, y: py, r: 16, maxR: Math.max(W, H) * 0.4, color: '#f97316', life: 1, decay: 0.032 });
        for (let i = 0; i < 24; i++) {
          const a = Math.random() * Math.PI * 2, sp = 5 + Math.random() * 14;
          pushFxItem({ kind: 'shard', x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, size: 10 + Math.random() * 14, color: ['#fde047', '#f97316', '#ef4444'][i % 3], rot: a, vrot: 0.2, life: 1, decay: 0.018 });
        }
      });
    }, 180);
    return;
  }

  if (theme.special === 'pyrogallol_o2') {
    // Blue O2 particles sucked rapidly into center -> deep purple flash!
    const R = Math.max(W, H) * 0.65;
    for (let i = 0; i < 75; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = R * (0.45 + Math.random() * 0.55);
      pushFxItem({ kind: 'suck', sx: cx + Math.cos(a) * dist, sy: cy + Math.sin(a) * dist, tx: cx, ty: cy, size: 7 + Math.random() * 10, color: i % 2 ? '#38bdf8' : '#e0f2fe', life: 1, decay: 0.032 + Math.random() * 0.015 });
    }
    scheduleFxTimer(() => {
      pushFxItem({ kind: 'screenTint', color: '#7e22ce', maxAlpha: 0.42, life: 1, decay: 0.035 });
      spawnFeatureLayer('phenol_purple', 1.2);
    }, 280);
    return;
  }

  if (theme.special === 'mesitylene_c3') {
    // Perfect 3-fold symmetry: 3 rotating propeller beams + triple golden hexagons
    const R = Math.max(W, H) * 0.62;
    [0, 1, 2].forEach(k => {
      const a = (k * 120 - 90) * Math.PI / 180;
      pushFxItem({ kind: 'laser', x1: cx, y1: cy, x2: cx + Math.cos(a) * R, y2: cy + Math.sin(a) * R, color: '#facc15', width: 11, life: 1, decay: 0.028 });
    });
    ['#fde047', '#38bdf8', '#facc15'].forEach((col, k) => {
      scheduleFxTimer(() => {
        pushFxItem({ kind: 'hexring', x: cx, y: cy, r: 22, maxR: Math.max(W, H) * (0.42 + k * 0.15), color: col, rot: k * (Math.PI / 6), vrot: (k % 2 ? 1 : -1) * 0.03, life: 1, decay: 0.022 });
      }, k * 90);
    });
    spawnFeatureLayer('aromatic_spark', 1.15);
    return;
  }

  // 2. Rank A / B: Stack all active chemical feature layers with slight stagger!
  theme.layers.forEach((layer, idx) => {
    if (idx === 0) spawnFeatureLayer(layer, theme.intensity);
    else scheduleFxTimer(() => spawnFeatureLayer(layer, theme.intensity * 0.85), idx * 110);
  });
}
