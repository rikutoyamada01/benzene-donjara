// =========================================================================
// 3. CRISP POLYGON FX ENGINE (Sakurai #016, #056, #130: No blurry glow-only!)
//    Draws sharp black-outlined stars, impact spikes, smoke puffs, confetti
// =========================================================================
let fxCanvas = null;
let ctx = null;
let fxItems = [];
let fxRafId = null;
const fxTimers = new Set();

function resizeFx() {
  if (!fxCanvas) return;
  fxCanvas.width = window.innerWidth;
  fxCanvas.height = window.innerHeight;
}

function initFx() {
  if (fxCanvas) return;
  fxCanvas = document.getElementById('fx-canvas');
  if (!fxCanvas) return;
  ctx = fxCanvas.getContext('2d');
  window.addEventListener('resize', resizeFx);
  resizeFx();
}

function pushFxItem(item) {
  fxItems.push(item);
  if (!fxRafId && fxCanvas && ctx) {
    fxRafId = requestAnimationFrame(fxLoop);
  }
}

function scheduleFxTimer(fn, ms) {
  const id = setTimeout(() => {
    fxTimers.delete(id);
    fn();
  }, ms);
  fxTimers.add(id);
  return id;
}

function cancelAllFx(clearParticles = false) {
  fxTimers.forEach(id => clearTimeout(id));
  fxTimers.clear();
  const fl = document.getElementById('flash-layer');
  if (fl) fl.style.opacity = '0';
  if (clearParticles) {
    fxItems = [];
    if (fxCanvas && ctx) {
      ctx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    }
    if (fxRafId) {
      cancelAnimationFrame(fxRafId);
      fxRafId = null;
    }
  }
}

function spawnHitMark(x, y, accentColor = '#facc15', big = false) {
  // Expanding crisp shockwave ring (black outline + bright stroke)
  pushFxItem({
    kind: 'ring', x, y,
    r: big ? 28 : 14,
    maxR: big ? 240 : 72,
    color: accentColor,
    life: 1, decay: big ? 0.045 : 0.085
  });

  // Spiky comic stars & sparks with crisp dark borders (visible on bright AND dark!)
  const n = big ? 26 : 11;
  for (let i = 0; i < n; i++) {
    const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.35;
    const spd = (big ? 13 : 6.5) * (0.5 + Math.random() * 0.8);
    pushFxItem({
      kind: i % 3 === 0 ? 'star' : 'shard',
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      size: big ? (12 + Math.random() * 14) : (6 + Math.random() * 7),
      color: i % 2 === 0 ? accentColor : '#ffffff',
      rot: ang,
      vrot: (Math.random() - 0.5) * 0.25,
      life: 1,
      decay: big ? 0.025 : 0.055
    });
  }

  // Dark smoke puffs for Sakurai #056 contrast (Flash -> Flame -> Dark Smoke)
  if (big) {
    for (let i = 0; i < 12; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 3 + Math.random() * 6;
      pushFxItem({
        kind: 'smoke',
        x: x + Math.cos(ang) * 20,
        y: y + Math.sin(ang) * 20,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        size: 18 + Math.random() * 22,
        life: 1,
        decay: 0.022
      });
    }
  }
}

function spawnConfettiBurst(x, y, count = 65) {
  const cols = ['#facc15', '#ef4444', '#38bdf8', '#22c55e', '#f97316', '#ffffff'];
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 5 + Math.random() * 11;
    pushFxItem({
      kind: 'confetti',
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 4,
      size: 8 + Math.random() * 7,
      color: cols[i % cols.length],
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.3,
      life: 1,
      decay: 0.011 + Math.random() * 0.008
    });
  }
}

function drawStar(c, x, y, r) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.42;
    const a = (i * Math.PI) / 4;
    if (i === 0) c.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    else c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  c.closePath();
}

function fxLoop() {
  if (!fxCanvas || !ctx) { fxRafId = null; return; }
  ctx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
  for (let i = fxItems.length - 1; i >= 0; i--) {
    const p = fxItems[i];
    p.life -= p.decay;
    if (p.life <= 0) { fxItems.splice(i, 1); continue; }

    ctx.save();
    if (p.kind === 'ring') {
      const curR = p.r + (p.maxR - p.r) * (1 - p.life);
      ctx.globalAlpha = p.life;
      ctx.beginPath();
      ctx.arc(p.x, p.y, curR, 0, Math.PI * 2);
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 10 * p.life + 3;
      ctx.stroke();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 6 * p.life + 1;
      ctx.stroke();
    } else if (p.kind === 'smoke') {
      p.x += p.vx; p.y += p.vy; p.vx *= 0.94; p.vy *= 0.94;
      ctx.globalAlpha = p.life * 0.45;
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.3 - p.life * 0.3), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'star') {
      p.x += p.vx; p.y += p.vy; p.vx *= 0.92; p.vy *= 0.92; p.rot += p.vrot;
      ctx.globalAlpha = Math.min(1, p.life * 1.4);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      drawStar(ctx, 0, 0, p.size * p.life);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (p.kind === 'shard') {
      p.x += p.vx; p.y += p.vy; p.vx *= 0.91; p.vy *= 0.91;
      ctx.globalAlpha = Math.min(1, p.life * 1.3);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.size * 1.4, 0);
      ctx.lineTo(-p.size * 0.6, p.size * 0.45);
      ctx.lineTo(-p.size * 0.6, -p.size * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'confetti') {
      p.x += p.vx; p.y += p.vy; p.vy += 0.24; p.vx *= 0.985; p.rot += p.vrot;
      ctx.globalAlpha = Math.min(1, p.life * 1.5);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 1.8;
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
      ctx.strokeRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
    } else if (p.kind === 'bubble') {
      p.wobble += 0.14;
      p.x += p.vx + Math.sin(p.wobble) * 1.3;
      p.y += p.vy;
      ctx.globalAlpha = Math.min(1, p.life * 1.4);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x - p.size * 0.3, p.y - p.size * 0.3, p.size * 0.28, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'crystal') {
      p.x += p.vx + Math.sin(p.y * 0.03) * 0.9;
      p.y += p.vy;
      p.rot += p.vrot;
      ctx.globalAlpha = Math.min(1, p.life * 1.5);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        const px = Math.cos(a) * p.size, py = Math.sin(a) * p.size;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'hexring') {
      const curR = p.r + (p.maxR - p.r) * (1 - p.life);
      p.rot += p.vrot;
      ctx.globalAlpha = p.life;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        const px = Math.cos(a) * curR, py = Math.sin(a) * curR;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 10 * p.life + 4;
      ctx.stroke();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 5.5 * p.life + 1.5;
      ctx.stroke();
    } else if (p.kind === 'mist') {
      p.x += p.vx; p.y += p.vy; p.vx *= 0.98;
      ctx.globalAlpha = p.life * 0.55;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.6 - p.life * 0.6), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'splash') {
      p.x += p.vx; p.y += p.vy; p.vy += 0.16; p.vx *= 0.96;
      ctx.globalAlpha = Math.min(1, p.life * 1.4);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.45 + p.life * 0.55), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'laser') {
      ctx.globalAlpha = Math.min(1, p.life * 1.5);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = (p.width || 10) * p.life + 5;
      ctx.beginPath(); ctx.moveTo(p.x1, p.y1); ctx.lineTo(p.x2, p.y2); ctx.stroke();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = (p.width || 10) * p.life;
      ctx.beginPath(); ctx.moveTo(p.x1, p.y1); ctx.lineTo(p.x2, p.y2); ctx.stroke();
    } else if (p.kind === 'suck') {
      const t = 1 - p.life;
      const ease = t * t * t;
      const curX = p.sx + (p.tx - p.sx) * ease;
      const curY = p.sy + (p.ty - p.sy) * ease;
      ctx.globalAlpha = Math.min(1, p.life * 1.6);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(curX, curY, p.size * (0.35 + p.life * 0.65), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'screenTint') {
      ctx.globalAlpha = p.life * (p.maxAlpha || 0.45);
      ctx.fillStyle = p.color;
      ctx.fillRect(0, 0, fxCanvas.width, fxCanvas.height);
    } else if (p.kind === 'fireball') {
      // Sakurai #056: Flash (white) -> Flame (yellow/orange/red) -> Dark Smoke -> Fade
      const prog = 1 - p.life;
      p.x += p.vx; p.y += p.vy; p.vx *= 0.92; p.vy *= 0.92;
      const r = p.size * (0.35 + Math.sin(Math.min(1, prog * 1.4) * Math.PI * 0.5) * 1.15);
      let fill = '#ffffff', stroke = '#111827';
      if (prog < 0.18) { fill = '#ffffff'; }
      else if (prog < 0.42) { fill = p.coreColor || '#fde047'; }
      else if (prog < 0.68) { fill = p.flameColor || '#f97316'; }
      else { fill = '#1e293b'; }
      ctx.globalAlpha = Math.min(1, p.life * 1.6);
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = Math.max(2, 4.5 * p.life);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
  if (fxItems.length > 0) {
    fxRafId = requestAnimationFrame(fxLoop);
  } else {
    fxRafId = null;
  }
}

let reducedMotion = false;

function isReducedMotion() {
  return reducedMotion;
}

function setReducedMotion(enabled) {
  reducedMotion = Boolean(enabled);
  if (reducedMotion) triggerShake('stop');
  return reducedMotion;
}

// Black & White 2-frame impact flash (Sakurai #221: works on bright backgrounds!)
function impactFlash(mode = false) {
  const fl = document.getElementById('flash-layer');
  if (!fl) return;
  if (reducedMotion) {
    fl.style.background = '#ffffff';
    fl.style.opacity = mode ? '0.18' : '0.10';
    scheduleFxTimer(() => { fl.style.opacity = '0'; }, 55);
    return;
  }
  if (mode === 'yakuman') {
    // Sakurai #221: Black -> Pure White -> Blazing Yellow alternating contrast flash!
    fl.style.background = '#000000';
    fl.style.opacity = '0.88';
    scheduleFxTimer(() => {
      fl.style.background = '#ffffff';
      fl.style.opacity = '0.96';
      scheduleFxTimer(() => {
        fl.style.background = '#fde047';
        fl.style.opacity = '0.55';
        scheduleFxTimer(() => { fl.style.opacity = '0'; }, 110);
      }, 75);
    }, 45);
  } else if (mode) {
    fl.style.background = '#111827';
    fl.style.opacity = '0.75';
    scheduleFxTimer(() => {
      fl.style.background = '#ffffff';
      fl.style.opacity = '0.88';
      scheduleFxTimer(() => { fl.style.opacity = '0'; }, 85);
    }, 45);
  } else {
    fl.style.background = '#ffffff';
    fl.style.opacity = '0.35';
    scheduleFxTimer(() => { fl.style.opacity = '0'; }, 60);
  }
}

function triggerShake(mode = false) {
  const vp = document.getElementById('game-viewport');
  if (!vp) return;
  vp.classList.remove('shake-small', 'shake-big', 'shake-charge', 'shake-massive');
  if (mode === 'stop' || reducedMotion) return;
  void vp.offsetWidth;
  if (mode === 'charge') vp.classList.add('shake-charge');
  else if (mode === 'massive') vp.classList.add('shake-massive');
  else if (mode === true || mode === 'big') vp.classList.add('shake-big');
  else vp.classList.add('shake-small');
}
