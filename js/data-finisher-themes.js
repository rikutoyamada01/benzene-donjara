// =========================================================================
// Compound-specific Mahjong-style "BEN!!" Finisher Themes
// - None (unregistered): NO finisher FX
// - Rank B (1-sub): brisk, single-layer (0.92s)
// - Rank A (2-sub): layered multi-feature stacking (1.28s)
// - Rank S (3-4-sub, 5 compounds): bespoke high-rank animations (1.52s)
// - Rank SS (Yakuman, Picric Acid & TNT): bespoke multi-stage yakuman (1.85s)
// =========================================================================
function getCompoundFinisherTheme(comp) {
  const n = comp.name;
  const ring = comp.pattern;
  const rank = comp.rank;

  // --- SS YAKUMAN (Bespoke) ---
  if (n === 'ピクリン酸') {
    return {
      special: 'picric_yakuman', layers: [], intensity: 1.35, sfx: 'yakuman_triple',
      word: '役満ベン！！', wordColor: '#fde047',
      ribbon: '💥 2,4,6-三連起爆＆強酸!! PICRIC YAKUMAN!!',
      ribbonColor: '#fde047', borderColor: '#ef4444', burstColor: 'rgba(250, 204, 21, 0.40)', duration: 1850
    };
  }
  if (n === 'TNT') {
    return {
      special: 'tnt_yakuman', layers: [], intensity: 1.35, sfx: 'yakuman_tnt',
      word: '役満ベン！！', wordColor: '#fb923c',
      ribbon: '💣 LOCK-ON DETONATION!! TNT火薬合成!!',
      ribbonColor: '#fde047', borderColor: '#ef4444', burstColor: 'rgba(239, 68, 68, 0.38)', duration: 1850
    };
  }

  // --- S HIGH-RANK (Bespoke) ---
  if (n === '2,4,6-トリブロモアニリン' || n === '2,4,6-トリブロモフェノール') {
    return {
      special: 'tribromo_decolor', layers: [], intensity: 1.2, sfx: 'crystal',
      word: '大役ベン！！', wordColor: '#ffffff',
      ribbon: '❄️ 臭素水脱色 → 白色沈殿!! WHITE PRECIPITATE!',
      ribbonColor: '#e0f2fe', borderColor: '#38bdf8', burstColor: 'rgba(224, 242, 254, 0.34)', duration: 1520
    };
  }
  if (n === '1,3,5-トリニトロベンゼン') {
    return {
      special: 'trinitro_tri', layers: [], intensity: 1.2, sfx: 'yakuman_triple',
      word: '大役ベン！！', wordColor: '#fdba74',
      ribbon: '🔺 1,3,5-メタ三点起爆!! TRINITRO TRIANGLE!',
      ribbonColor: '#fde047', borderColor: '#f97316', burstColor: 'rgba(249, 115, 22, 0.34)', duration: 1520
    };
  }
  if (n === 'ピロガロール') {
    return {
      special: 'pyrogallol_o2', layers: [], intensity: 1.2, sfx: 'suction',
      word: '大役ベン！！', wordColor: '#e9d5ff',
      ribbon: '🌀 酸素(O₂)急速吸収!! PYROGALLOL ABSORB!',
      ribbonColor: '#d8b4fe', borderColor: '#a855f7', burstColor: 'rgba(168, 85, 247, 0.34)', duration: 1520
    };
  }
  if (n === 'メシチレン') {
    return {
      special: 'mesitylene_c3', layers: [], intensity: 1.2, sfx: 'normal',
      word: '大役ベン！！', wordColor: '#fde047',
      ribbon: '✨ 完全3回対称!! C₃ SYMMETRY PERFECT!',
      ribbonColor: '#fef08a', borderColor: '#facc15', burstColor: 'rgba(250, 204, 21, 0.34)', duration: 1500
    };
  }

  // --- A / B RANKS: Multi-feature layer stacking from actual functional groups ---
  const hasOH = ring.includes('OH');
  const hasAcid = ring.includes('COOH') || ring.includes('SO3H');
  const hasNH2 = ring.includes('NH2');
  const hasNO2 = ring.includes('NO2');
  const hasCl = ring.includes('Cl');
  const hasBr = ring.includes('Br');

  const layers = [];
  if (hasOH) layers.push('phenol_purple');
  if (hasAcid) layers.push('acid_fizz');
  if (hasNH2) layers.push('dye_splash');
  if (hasNO2) layers.push('nitro_spark');
  if (hasBr) layers.push('precipitate');
  if (hasCl) layers.push('sublimation');
  if (layers.length === 0) layers.push('aromatic_spark');

  const isB = rank === 'B';
  const intensity = isB ? 0.65 : 1.0;
  const duration = isB ? 920 : 1280;

  // Compound-aware ribbon & accent styling (highlighting multi-feature combos!)
  let ribbon = '⚡ 芳香族合成!! AROMATIC SYNTHESIS!';
  let wordColor = '#fde047', ribbonColor = '#fef08a', borderColor = '#facc15', burstColor = 'rgba(250, 204, 21, 0.28)';

  if (hasOH && hasAcid) {
    ribbon = n === 'サリチル酸' ? '🟣×🫧 フェノール呈色 ＋ カルボン酸発泡!! (アスピリン原料)' : '🟣×🫧 フェノール ＋ 強酸 複合発動!!';
    wordColor = '#e9d5ff'; ribbonColor = '#bae6fd'; borderColor = '#a855f7'; burstColor = 'rgba(168, 85, 247, 0.30)';
  } else if (hasNH2 && hasAcid) {
    ribbon = n === 'スルファニル酸' ? '🎨×🫧 両性イオン!! アミン ＋ スルホ基 複合発動!' : '🎨×🫧 アミン染料 ＋ カルボン酸 複合発動!';
    wordColor = '#f9a8d4'; ribbonColor = '#bae6fd'; borderColor = '#ec4899'; burstColor = 'rgba(236, 72, 153, 0.28)';
  } else if (hasOH && hasNO2) {
    ribbon = '🟣×🔥 フェノール呈色 ＋ ニトロ指示薬フラッシュ!!';
    wordColor = '#fde047'; ribbonColor = '#e9d5ff'; borderColor = '#a855f7'; burstColor = 'rgba(250, 204, 21, 0.30)';
  } else if (hasAcid) {
    ribbon = n === 'テレフタル酸' ? '🫧 PET樹脂の原料!! CO₂ FIZZ!' :
             n === 'フタル酸' ? '🫧 加熱で無水フタル酸!! CO₂ FIZZ!' : '🫧 強酸発泡!! CO₂ FIZZ!';
    wordColor = '#7dd3fc'; ribbonColor = '#bae6fd'; borderColor = '#38bdf8'; burstColor = 'rgba(56, 189, 248, 0.28)';
  } else if (hasOH) {
    ribbon = '🟣 FeCl₃呈色!! PHENOL PURPLE!';
    wordColor = '#e9d5ff'; ribbonColor = '#d8b4fe'; borderColor = '#a855f7'; burstColor = 'rgba(168, 85, 247, 0.28)';
  } else if (hasNH2) {
    ribbon = '🎨 呈色＆染料合成!! DYE SPLASH!';
    wordColor = '#f9a8d4'; ribbonColor = '#fbcfe8'; borderColor = '#ec4899'; burstColor = 'rgba(236, 72, 153, 0.28)';
  } else if (hasNO2) {
    ribbon = '🔥 混酸ニトロ化!! NITRO SPARK!';
    wordColor = '#fdba74'; ribbonColor = '#fde047'; borderColor = '#f97316'; burstColor = 'rgba(249, 115, 22, 0.28)';
  } else if (hasCl) {
    ribbon = n === 'p-ジクロロベンゼン' ? '🌫️ 昇華性結晶!! SUBLIMATION!' : '🌫️ 塩素置換!! CHLORO SYNTHESIS!';
    wordColor = '#6ee7b7'; ribbonColor = '#a7f3d0'; borderColor = '#10b981'; burstColor = 'rgba(16, 185, 129, 0.26)';
  } else if (hasBr) {
    ribbon = '❄️ 臭素置換!! BROMO SYNTHESIS!';
    wordColor = '#e0f2fe'; ribbonColor = '#ffffff'; borderColor = '#38bdf8'; burstColor = 'rgba(186, 230, 253, 0.26)';
  }

  return {
    special: null, layers, intensity, sfx: 'normal',
    word: 'ベン！！', wordColor, ribbon, ribbonColor, borderColor, burstColor, duration
  };
}
