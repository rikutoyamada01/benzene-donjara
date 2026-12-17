// =========================================================================
// 10. 3D MOLECULAR VIEWER (3Dmol.js + PubChem MMFF94s 3D SDF)
//     & QUALITATIVE REAGENT LAB (FeCl3 / NaHCO3 / Br2 Emphasized FX)
// =========================================================================
const ATOM_MASS = {
  C: 12.011, H: 1.008, O: 15.999, N: 14.007, Cl: 35.45, Br: 79.904, S: 32.06
};

const SUB_DIGITS = ['₀','₁','₂','₃','₄','₅','₆','₇','₈','₉'];
function toSub(n) {
  return n <= 1 ? '' : String(n).split('').map(d => SUB_DIGITS[Number(d)]).join('');
}

// Fallback 3D geometry -> V2000 SDF builder for unregistered custom compounds
function buildFallbackSdfAndMeta(ring6) {
  const atoms = [];
  const bonds = [];
  const addAtom = (el, x, y, z) => {
    const idx = atoms.length;
    atoms.push({ el, x, y, z });
    return idx;
  };

  const R = 1.40;
  for (let i = 0; i < 6; i++) {
    const ang = (i * 60 - 90) * (Math.PI / 180);
    addAtom('C', Math.cos(ang) * R, Math.sin(ang) * R, 0);
  }
  for (let i = 0; i < 6; i++) {
    bonds.push({ a: i, b: (i + 1) % 6, order: i % 2 === 0 ? 2 : 1 });
  }

  for (let i = 0; i < 6; i++) {
    const ang = (i * 60 - 90) * (Math.PI / 180);
    const ux = Math.cos(ang), uy = Math.sin(ang);
    const tx = -uy, ty = ux;
    const cx = ux * R, cy = uy * R;
    const g = ring6[i];

    if (g === 'H') {
      bonds.push({ a: i, b: addAtom('H', cx + ux * 1.09, cy + uy * 1.09, 0), order: 1 });
    } else if (g === 'CH3') {
      const c = addAtom('C', cx + ux * 1.51, cy + uy * 1.51, 0);
      bonds.push({ a: i, b: c, order: 1 });
      for (let k = 0; k < 3; k++) {
        const phi = (k * 120 + 30) * (Math.PI / 180);
        const h = addAtom('H',
          cx + ux * 1.92 + tx * Math.cos(phi) * 0.96,
          cy + uy * 1.92 + ty * Math.cos(phi) * 0.96,
          Math.sin(phi) * 0.96
        );
        bonds.push({ a: c, b: h, order: 1 });
      }
    } else if (g === 'OH') {
      const o = addAtom('O', cx + ux * 1.38, cy + uy * 1.38, 0);
      bonds.push({ a: i, b: o, order: 1 });
      bonds.push({ a: o, b: addAtom('H', cx + ux * 1.76 + tx * 0.85, cy + uy * 1.76 + ty * 0.85, 0.28), order: 1 });
    } else if (g === 'Cl') {
      bonds.push({ a: i, b: addAtom('Cl', cx + ux * 1.74, cy + uy * 1.74, 0), order: 1 });
    } else if (g === 'Br') {
      bonds.push({ a: i, b: addAtom('Br', cx + ux * 1.90, cy + uy * 1.90, 0), order: 1 });
    } else if (g === 'NH2') {
      const n = addAtom('N', cx + ux * 1.40, cy + uy * 1.40, 0);
      bonds.push({ a: i, b: n, order: 1 });
      bonds.push({ a: n, b: addAtom('H', cx + ux * 1.85 + tx * 0.78, cy + uy * 1.85 + ty * 0.78, 0.42), order: 1 });
      bonds.push({ a: n, b: addAtom('H', cx + ux * 1.85 - tx * 0.78, cy + uy * 1.85 - ty * 0.78, 0.42), order: 1 });
    } else if (g === 'NO2') {
      const n = addAtom('N', cx + ux * 1.47, cy + uy * 1.47, 0);
      bonds.push({ a: i, b: n, order: 1 });
      bonds.push({ a: n, b: addAtom('O', cx + ux * 2.08 + tx * 1.05, cy + uy * 2.08 + ty * 1.05, 0.22), order: 2 });
      bonds.push({ a: n, b: addAtom('O', cx + ux * 2.08 - tx * 1.05, cy + uy * 2.08 - ty * 1.05, -0.22), order: 1 });
    } else if (g === 'COOH') {
      const c = addAtom('C', cx + ux * 1.50, cy + uy * 1.50, 0);
      bonds.push({ a: i, b: c, order: 1 });
      const o1 = addAtom('O', cx + ux * 2.12 + tx * 1.04, cy + uy * 2.12 + ty * 1.04, 0.14);
      const o2 = addAtom('O', cx + ux * 2.16 - tx * 1.04, cy + uy * 2.16 - ty * 1.04, -0.14);
      const h  = addAtom('H', cx + ux * 2.85 - tx * 0.85, cy + uy * 2.85 - ty * 0.85, -0.35);
      bonds.push({ a: c, b: o1, order: 2 }, { a: c, b: o2, order: 1 }, { a: o2, b: h, order: 1 });
    } else if (g === 'SO3H') {
      const s = addAtom('S', cx + ux * 1.76, cy + uy * 1.76, 0);
      bonds.push({ a: i, b: s, order: 1 });
      const o1 = addAtom('O', cx + ux * 2.35 + tx * 1.08, cy + uy * 2.35 + ty * 1.08, 0.65);
      const o2 = addAtom('O', cx + ux * 2.35 - tx * 1.08, cy + uy * 2.35 - ty * 1.08, 0.65);
      const o3 = addAtom('O', cx + ux * 2.42, cy + uy * 2.42, -1.12);
      const h  = addAtom('H', cx + ux * 3.15, cy + uy * 3.15, -1.35);
      bonds.push({ a: s, b: o1, order: 2 }, { a: s, b: o2, order: 2 }, { a: s, b: o3, order: 1 }, { a: o3, b: h, order: 1 });
    }
  }

  const counts = {};
  let mass = 0;
  atoms.forEach(a => {
    counts[a.el] = (counts[a.el] || 0) + 1;
    mass += ATOM_MASS[a.el] || 12;
  });
  const order = ['C', 'H', ...Object.keys(counts).filter(k => k !== 'C' && k !== 'H').sort()];
  const formula = order.filter(k => counts[k]).map(k => `${k}${toSub(counts[k])}`).join('');

  const pad = (v, w) => String(v).padStart(w, ' ');
  const f10 = (n) => n.toFixed(4).padStart(10, ' ');
  const lines = [
    'CustomRing',
    '  BenjaraGen',
    '',
    `${pad(atoms.length, 3)}${pad(bonds.length, 3)}  0  0  0  0  0  0  0  0999 V2000`,
  ];
  atoms.forEach(a => {
    lines.push(`${f10(a.x)}${f10(a.y)}${f10(a.z)} ${a.el.padEnd(3, ' ')} 0  0  0  0  0  0  0  0  0  0  0  0`);
  });
  bonds.forEach(b => {
    lines.push(`${pad(b.a + 1, 3)}${pad(b.b + 1, 3)}${pad(b.order, 3)}  0  0  0  0`);
  });
  lines.push('M  END');
  return { sdf: lines.join('\n') + '\n', formula, mass };
}

const molLab = {
  viewer: null,
  ring6: null,
  comp: null,
  viewMode: 'stick',
  showLabels: true,
  autoSpin: true,
  isDragging: false,
  dragBound: false,
};

function applyMolLabels() {
  const v = molLab.viewer;
  if (!v) return;
  v.removeAllLabels();
  if (!molLab.showLabels) return;
  const model = v.getModel();
  if (!model) return;
  const atoms = model.selectedAtoms({});
  atoms.forEach(atom => {
    if (!atom || atom.elem === 'H') return;
    v.addLabel(atom.elem, {
      position: { x: atom.x, y: atom.y, z: atom.z },
      fontColor: '#ffffff',
      fontSize: 12,
      font: 'sans-serif',
      backgroundColor: 'rgba(15, 23, 42, 0.82)',
      backgroundOpacity: 0.82,
      borderThickness: 1.5,
      borderColor: '#38bdf8',
      inFront: true,
      showBackground: true,
      alignment: 'center',
    });
  });
}

function applyMolViewStyle() {
  const v = molLab.viewer;
  if (!v) return;
  v.removeAllSurfaces();
  if (molLab.viewMode === 'cpk') {
    v.setStyle({}, { sphere: { scale: 0.92, colorscheme: 'Jmol' } });
  } else if (molLab.viewMode === 'surface') {
    v.setStyle({}, { stick: { radius: 0.14, colorscheme: 'Jmol' }, sphere: { scale: 0.24, colorscheme: 'Jmol' } });
    v.addSurface($3Dmol.SurfaceType.VDW, { opacity: 0.62, colorscheme: 'Jmol' });
  } else {
    v.setStyle({}, { stick: { radius: 0.16, colorscheme: 'Jmol' }, sphere: { scale: 0.28, colorscheme: 'Jmol' } });
  }
  applyMolLabels();
  v.render();
}

function setMolViewMode(mode) {
  molLab.viewMode = mode;
  ['stick', 'cpk', 'surface'].forEach(m => {
    const id = m === 'surface' ? 'btn-view-surf' : `btn-view-${m}`;
    const btn = document.getElementById(id);
    if (btn) btn.classList.toggle('is-active', m === mode);
  });
  applyMolViewStyle();
  SFX.cursor();
}

function toggleMolLabels() {
  molLab.showLabels = !molLab.showLabels;
  const btn = document.getElementById('btn-mol-labels');
  if (btn) btn.classList.toggle('is-active', molLab.showLabels);
  applyMolLabels();
  if (molLab.viewer) molLab.viewer.render();
  SFX.cursor();
}

function toggleMolSpin() {
  molLab.autoSpin = !molLab.autoSpin;
  const btn = document.getElementById('btn-mol-spin');
  if (btn) btn.classList.toggle('is-active', molLab.autoSpin);
  if (molLab.viewer) {
    molLab.viewer.spin(molLab.autoSpin && !molLab.isDragging ? 'y' : false, 0.45);
  }
  SFX.cursor();
}

function bindMolDragPause(stage) {
  if (molLab.dragBound || !stage) return;
  molLab.dragBound = true;
  const pauseDrag = () => {
    molLab.isDragging = true;
    if (molLab.viewer) molLab.viewer.spin(false);
  };
  const resumeDrag = () => {
    if (!molLab.isDragging) return;
    molLab.isDragging = false;
    const panel = document.getElementById('result-panel');
    const visible = panel && panel.style.display !== 'none';
    if (visible && molLab.autoSpin && molLab.viewer) {
      molLab.viewer.spin('y', 0.45);
    }
  };
  stage.addEventListener('pointerdown', pauseDrag);
  stage.addEventListener('mousedown', pauseDrag);
  stage.addEventListener('touchstart', pauseDrag, { passive: true });
  window.addEventListener('pointerup', resumeDrag);
  window.addEventListener('pointercancel', resumeDrag);
  window.addEventListener('mouseup', resumeDrag);
  window.addEventListener('touchend', resumeDrag, { passive: true });
}

function startMolSim(ring6, comp) {
  stopMolSim();
  molLab.ring6 = [...ring6];
  molLab.comp = comp || null;
  molLab.viewMode = 'stick';
  molLab.isDragging = false;

  ['stick', 'cpk', 'surface'].forEach(m => {
    const id = m === 'surface' ? 'btn-view-surf' : `btn-view-${m}`;
    const btn = document.getElementById(id);
    if (btn) btn.classList.toggle('is-active', m === 'stick');
  });
  const labelBtn = document.getElementById('btn-mol-labels');
  if (labelBtn) labelBtn.classList.toggle('is-active', molLab.showLabels);
  const spinBtn = document.getElementById('btn-mol-spin');
  if (spinBtn) spinBtn.classList.toggle('is-active', molLab.autoSpin);

  const replayBtn = document.getElementById('btn-replay-finisher');
  if (replayBtn) replayBtn.style.display = comp ? 'inline-flex' : 'none';

  const fallback = buildFallbackSdfAndMeta(ring6);
  const meta = document.getElementById('mol-meta-txt');
  if (meta) meta.textContent = `${fallback.formula} · ${fallback.mass.toFixed(1)} g/mol`;

  // Lookup official NIH PubChem 3D (MMFF94s) SDF if known compound or pure benzene
  const isPureBenzene = ring6.every(g => g === 'H');
  const lookupKey = comp ? comp.name : (isPureBenzene ? 'ベンゼン' : null);
  const pubchemSdf = (lookupKey && window.PUBCHEM_3D_SDFS) ? window.PUBCHEM_3D_SDFS[lookupKey] : null;
  const sdf = pubchemSdf || fallback.sdf;

  const srcBadge = document.getElementById('mol-src-badge');
  if (srcBadge) {
    srcBadge.textContent = pubchemSdf ? 'PubChem 3D (MMFF94s)' : '簡易生成モデル (未登録)';
  }

  const stage = document.getElementById('mol-3dmol-stage');
  if (stage && window.$3Dmol) {
    if (!molLab.viewer) {
      molLab.viewer = $3Dmol.createViewer(stage, {
        backgroundColor: '#0f172a',
        antialias: true,
      });
    }
    bindMolDragPause(stage);
    const v = molLab.viewer;
    v.resize();
    v.removeAllModels();
    v.removeAllSurfaces();
    v.removeAllLabels();
    v.addModel(sdf, 'sdf');
    applyMolViewStyle();
    v.zoomTo({}, 0);
    v.zoom(0.88);
    v.spin(molLab.autoSpin ? 'y' : false, 0.45);
    v.render();
  } else if (stage) {
    stage.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#94a3b8;font-size:12px;font-weight:800;padding:12px;text-align:center;">3Dビューアを読み込めませんでした</div>';
  }
}

function stopMolSim() {
  molLab.isDragging = false;
  if (molLab.viewer) {
    molLab.viewer.spin(false);
  }
}
