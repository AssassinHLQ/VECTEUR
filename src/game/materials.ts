import * as THREE from 'three';
import type { ArchitecturalTheme, DeckStyle, WallAccent } from './types';

/** Act I: Le Corbusier Purist Modernism — pure gallery white, azure pool, primary color planes */
export const CORBUSIER = {
  skyPaper: 0xdbeaf0,
  plasterWhite: 0xfaf9f5,
  warmStone: 0xeef1f2,
  concreteLight: 0xd6dbe0,
  concreteMid: 0xadb7c0,
  concreteDark: 0x7b8894,
  inkCharcoal: 0x1a222b,
  inkMuted: 0x527488,
  vermilion: 0xd23f2b,
  vermilionBright: 0xeb5640,
  cerulean: 0x1e5c9c,
  waterSurface: 0xa2cada,
  ochre: 0xe2a21e,
  ochreBright: 0xf4bd3b,
  sage: 0x3b7c63,
  brass: 0xc99a3c,
} as const;

/** Act II: Florentine Renaissance — warm golden-apricot Tuscan travertine, terracotta & green Prato marble */
export const RENAISSANCE = {
  skyPaper: 0xefd8b4,
  travertine: 0xf8e8ca,
  marbleLight: 0xedd5ae,
  pietraSerena: 0x9b8b76,
  pratoGreen: 0x3f6350,
  inkSepia: 0x2c1e16,
  inkMuted: 0x8f6f4b,
  terracotta: 0xc44e30,
  terracottaBright: 0xde6444,
  lapis: 0x264e82,
  piazzaGround: 0xdfb984,
  florentineGold: 0xdda22b,
  florentineGoldBright: 0xf6c44a,
  cypressSage: 0x2f5940,
} as const;

/** Act III: Gothic Cathedral Heights — bottomless midnight-indigo abyss, moonlit limestone & gilded trim */
export const GOTHIC = {
  skyVoid: 0x141827,
  limestoneTop: 0xd5dce6,
  limestoneMid: 0x8c96a8,
  slateDark: 0x3c4356,
  abyssStone: 0x23293a,
  inkObsidian: 0x0b0e16,
  inkSilver: 0x7d8aa8,
  gildedTrim: 0xedb847,
  crimsonGlass: 0xc93544,
  cobaltGlass: 0x3772c9,
  amberGlass: 0xf2b53c,
  emeraldGoal: 0x3ca37c,
} as const;

/** Act IV-A: Early Christian Basilica — pale ivory marble, rose-brick apse, warm morning light & muted olive-slate pool */
export const EARLY_CHRISTIAN = {
  skyWarm: 0xf1e6d2,
  basin: 0x67838a,
  marbleTop: 0xf9f3e6,
  marbleMid: 0xe6d8be,
  roseBrick: 0xc2725b,
  cedarRoof: 0xa6503a,
  mosaicGold: 0xe2b03f,
  mosaicGoldBright: 0xf7cf68,
  oliveGreen: 0x4b745d,
  lapisAccent: 0x3b6796,
  inkSepia: 0x2c221b,
  inkMuted: 0x7c8f92,
} as const;

/** Act IV-B: Classical Roman Architecture — sunlit travertine ivory, imperial terracotta, bright Mediterranean azure water */
export const ROMAN = {
  skyAzure: 0xcbe0f2,
  seaAzure: 0x3879a6,
  travertineTop: 0xf6ebd6,
  travertineMid: 0xdfd0b2,
  terracotta: 0xc75434,
  imperialRed: 0x9e3229,
  bronzeGold: 0xdaa02c,
  bronzeBright: 0xf5c84e,
  laurelGreen: 0x3a7a5c,
  cobaltAccent: 0x245a96,
  inkCharcoal: 0x21242b,
  inkSea: 0x5c8fb3,
} as const;

/** Act IV-C: Romanesque Fortress & Abbey — heavy weathered ashlar stone, charcoal slate roofs, misty mountain sky */
export const ROMANESQUE = {
  skyMist: 0xc7cfd6,
  moatSlate: 0x3b4e57,
  ashlarTop: 0xd8d1c5,
  ashlarMid: 0xb0a798,
  slateRoof: 0x48525e,
  ironBronze: 0x8f4e32,
  forgedGold: 0xcf9736,
  forgedBright: 0xebb950,
  abbeyMoss: 0x426e5a,
  deepSlateBlue: 0x35587c,
  inkIron: 0x1d2126,
  inkMist: 0x6f7f87,
} as const;

/** Act IV-D: Byzantine Imperial Constantinople — Aegean teal basin, striped opus mixtum brick-stone, imperial porphyry & Hagia Sophia gold domes */
export const BYZANTINE = {
  skyWarm: 0xd9cbb4,
  aegeanBasin: 0x244c59,
  sandstoneTop: 0xf2e4ca,
  sandstoneMid: 0xdcc59e,
  brickTerracotta: 0xb54e34,
  porphyry: 0x7c293a,
  mosaicGold: 0xe9b539,
  mosaicGoldBright: 0xfad261,
  emeraldMosaic: 0x2c7865,
  lapisByzantine: 0x28548a,
  inkUmber: 0x241914,
  inkTeal: 0x5c7c85,
} as const;

/** Act V-A: Ancient Greek Acropolis — Pentelic white marble, sapphire Aegean sea, bronze-gold laurel & terracotta frieze */
export const GREEK = {
  skyAegean: 0xd5ebf8,
  seaSapphire: 0x2462a2,
  marbleWhite: 0xfbfaf6,
  marbleWarm: 0xebe8df,
  terracottaPediment: 0xc5593c,
  bronzeLaurel: 0xdfa631,
  bronzeBright: 0xf8cc52,
  oliveLeaf: 0x3a7a5c,
  aegeanBlue: 0x1d589c,
  inkMarble: 0x1d2633,
  inkSea: 0x5689b8,
} as const;

/** Act V-B: Ancient Egyptian Giza & Karnak — sunlit Nubian sandstone, golden desert valley, pharaoh gold, lapis lazuli & carnelian */
export const EGYPTIAN = {
  skyDesert: 0xf3dbaa,
  desertFloor: 0xc79958,
  sandstoneTop: 0xf4dca8,
  sandstoneMid: 0xdcb878,
  carnelian: 0xb83c28,
  pharaohGold: 0xf0b82e,
  pharaohGoldBright: 0xffd75e,
  lapisNile: 0x1d5b8c,
  turquoiseNile: 0x26827c,
  inkObsidian: 0x261a10,
  inkSand: 0x8f6b3e,
} as const;

/** Act V-C: Ancient Imperial Rome — warm sunset Forum apricot-rose sky, travertine marble, imperial porphyry crimson & Colosseum stone */
export const ANCIENT_ROME = {
  skySunset: 0xe9c8ad,
  forumGround: 0x5c4c43,
  travertineTop: 0xf7ede1,
  travertineMid: 0xdfc9b0,
  porphyryCrimson: 0x8f2632,
  imperialGold: 0xe6ab2e,
  imperialGoldBright: 0xffcf54,
  laurelForest: 0x356b52,
  senateBlue: 0x2a5485,
  inkForum: 0x231915,
  inkBronze: 0x8a6d5a,
} as const;

export interface CorbusierMaterialKit {
  theme: ArchitecturalTheme;
  skyColorHex: number;
  fogNear: number;
  fogFar: number;
  toonGradient: THREE.DataTexture;
  deckGridTex: THREE.CanvasTexture;
  concreteTex: THREE.CanvasTexture;
  shadowDiscTex: THREE.CanvasTexture;
  stainedGlassLancetTex: THREE.CanvasTexture;
  stainedGlassRoseTex: THREE.CanvasTexture;
  byzantineWallTex: THREE.CanvasTexture;
  byzantineDomeTex: THREE.CanvasTexture;
  inkLine: THREE.LineBasicMaterial;
  inkLineFaint: THREE.LineBasicMaterial;
  curbTrimLine: THREE.LineBasicMaterial;
  arrowBodyMat: THREE.MeshToonMaterial;
  arrowSpineMat: THREE.MeshStandardMaterial;
  arrowNotchMat: THREE.MeshToonMaterial;
  trailRibbonMat: THREE.MeshToonMaterial;
  anchoredRibbonMat: THREE.MeshToonMaterial;
  trailOutlineMat: THREE.LineBasicMaterial;
  trailTickMat: THREE.MeshBasicMaterial;
  waterMat: THREE.MeshToonMaterial;
  windowGlassMat: THREE.MeshStandardMaterial;
  archRecessMat: THREE.MeshToonMaterial;
  domeTileMat: THREE.MeshToonMaterial;
  pratoBandMat: THREE.MeshToonMaterial;
  abyssTowerMat: THREE.MeshToonMaterial;
  byzantineWallMat: THREE.MeshToonMaterial;
  byzantineGoldDomeMat: THREE.MeshStandardMaterial;
  byzantinePorphyryMat: THREE.MeshToonMaterial;
  stainedGlassAmberMat: THREE.MeshBasicMaterial;
  stainedGlassCrimsonMat: THREE.MeshBasicMaterial;
  stainedGlassCobaltMat: THREE.MeshBasicMaterial;
  stainedGlassLancetMat: THREE.MeshBasicMaterial;
  stainedGlassRoseMat: THREE.MeshBasicMaterial;
  prismCoreMat: THREE.MeshStandardMaterial;
  prismRingMat: THREE.MeshToonMaterial;
  sanctuaryAccentMat: THREE.MeshToonMaterial;
  plateIdleMat: THREE.MeshToonMaterial;
  plateActiveMat: THREE.MeshToonMaterial;
  plateGoldIdleMat: THREE.MeshToonMaterial;
  plateGoldActiveMat: THREE.MeshToonMaterial;
  holdPlateIdleMat: THREE.MeshToonMaterial;
  holdPlateActiveMat: THREE.MeshToonMaterial;
  portalMirrorMat: THREE.MeshBasicMaterial;
  portalArchMat: THREE.MeshToonMaterial;
  deckMaterials: Record<DeckStyle, THREE.MeshToonMaterial>;
  wallMaterials: Record<WallAccent, THREE.MeshToonMaterial>;
  shadowDiscMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

function createToonGradientTexture(): THREE.DataTexture {
  const data = new Uint8Array([142, 142, 142, 255, 212, 212, 212, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function createArchitecturalGridTexture(
  theme: ArchitecturalTheme,
  variant: 'primary' | 'secondary',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (theme === 'corbusier') {
    // Pure bright gallery white / cool minimalist concrete grid
    ctx.fillStyle = variant === 'primary' ? '#faf9f5' : '#e4eaee';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(26, 34, 43, 0.11)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, 0);
    ctx.lineTo(size * 0.5, size);
    ctx.moveTo(0, size * 0.5);
    ctx.lineTo(size, size * 0.5);
    ctx.stroke();
  } else if (theme === 'renaissance') {
    // Rich golden Tuscan travertine with bold Florentine Prato-green & sienna geometric diamond inlay!
    ctx.fillStyle = variant === 'primary' ? '#f7e5c3' : '#e8cf9f';
    ctx.fillRect(0, 0, size, size);

    // Subtle warm travertine stone grain
    ctx.fillStyle = 'rgba(138, 92, 46, 0.045)';
    for (let i = 0; i < 360; i++) {
      const x = (i * 67) % size;
      const y = (i * 131) % size;
      ctx.fillRect(x, y, 4, 2);
    }

    // Prato-green inlaid border frame
    ctx.strokeStyle = 'rgba(63, 99, 80, 0.34)';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, size - 10, size - 10);

    // Warm sienna diagonal Florentine piazza diamond
    ctx.strokeStyle = 'rgba(155, 76, 46, 0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, 10);
    ctx.lineTo(size - 10, size * 0.5);
    ctx.lineTo(size * 0.5, size - 10);
    ctx.lineTo(10, size * 0.5);
    ctx.closePath();
    ctx.stroke();

    // Inner marble medallion star
    ctx.fillStyle = 'rgba(63, 99, 80, 0.14)';
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, 22, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme === 'early_christian') {
    // Early Christian Basilica: pale ivory marble nave tiles with subtle rose-terracotta cross borders & gold studs
    ctx.fillStyle = variant === 'primary' ? '#f9f2e4' : '#e8dac0';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(194, 114, 91, 0.32)';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, size - 16, size - 16);

    ctx.strokeStyle = 'rgba(226, 176, 63, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, 16);
    ctx.lineTo(size * 0.5, size - 16);
    ctx.moveTo(16, size * 0.5);
    ctx.lineTo(size - 16, size * 0.5);
    ctx.stroke();

    ctx.fillStyle = 'rgba(226, 176, 63, 0.35)';
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, 16, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme === 'roman') {
    // Classical Roman Travertine paving slabs with crisp Imperial square coffer border & bronze center rosette
    ctx.fillStyle = variant === 'primary' ? '#f6ebd5' : '#e2d2b3';
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = 'rgba(120, 96, 64, 0.045)';
    for (let i = 0; i < 320; i++) {
      ctx.fillRect((i * 59) % size, (i * 113) % size, 5, 2);
    }

    ctx.strokeStyle = 'rgba(33, 36, 43, 0.24)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, size - 8, size - 8);
    ctx.strokeStyle = 'rgba(199, 84, 52, 0.30)';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, size - 40, size - 40);

    ctx.strokeStyle = 'rgba(218, 160, 44, 0.44)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(size * 0.34, size * 0.34, size * 0.32, size * 0.32);
  } else if (theme === 'romanesque') {
    // Romanesque Abbey & Fortress: heavy buff-grey stone flagstones with thick ashlar seams & carved round arches
    ctx.fillStyle = variant === 'primary' ? '#d7d0c4' : '#b8afa0';
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = 'rgba(29, 33, 38, 0.06)';
    for (let i = 0; i < 400; i++) {
      ctx.fillRect((i * 83) % size, (i * 139) % size, 4, 3);
    }

    ctx.strokeStyle = 'rgba(29, 33, 38, 0.34)';
    ctx.lineWidth = 3.2;
    for (let row = 0; row < 4; row++) {
      const y = row * 64;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      const off = row % 2 === 0 ? 0 : 64;
      for (let col = 0; col < 2; col++) {
        const x = (off + col * 128) % size;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 64);
        ctx.stroke();
      }
    }

    ctx.strokeStyle = 'rgba(72, 82, 94, 0.32)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, 42, 0, Math.PI * 2);
    ctx.stroke();
  } else if (theme === 'byzantine') {
    // Cosmatesque Byzantine gold-and-porphyry geometric floor mosaic!
    ctx.fillStyle = variant === 'primary' ? '#f2e3c8' : '#dcc6a0';
    ctx.fillRect(0, 0, size, size);

    // Warm carved sandstone grain
    ctx.fillStyle = 'rgba(124, 41, 58, 0.04)';
    for (let i = 0; i < 300; i++) {
      const x = (i * 73) % size;
      const y = (i * 137) % size;
      ctx.fillRect(x, y, 4, 2);
    }

    // Double guilloche border (imperial porphyry + mosaic gold)
    ctx.strokeStyle = 'rgba(124, 41, 58, 0.34)';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, size - 12, size - 12);

    ctx.strokeStyle = 'rgba(218, 160, 42, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(15, 15, size - 30, size - 30);

    // Central Byzantine Cosmatesque concentric roundel + 8-point star
    const cx = size * 0.5;
    const cy = size * 0.5;
    ctx.strokeStyle = 'rgba(42, 85, 100, 0.36)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 52, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(124, 41, 58, 0.22)';
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(218, 160, 42, 0.48)';
    ctx.lineWidth = 2.5;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26);
      ctx.lineTo(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62);
      ctx.moveTo(cx - Math.cos(a) * 26, cy - Math.sin(a) * 26);
      ctx.lineTo(cx - Math.cos(a) * 62, cy - Math.sin(a) * 62);
      ctx.stroke();
    }
  } else if (theme === 'greek') {
    // Ancient Greek Pentelic white marble slabs with Aegean sapphire meander-key border & circular temple rosette
    ctx.fillStyle = variant === 'primary' ? '#fbfaf5' : '#ece8de';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(29, 88, 156, 0.30)';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, size - 16, size - 16);

    // Classic Greek key / meander notches along corners
    ctx.strokeStyle = 'rgba(223, 166, 49, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(20, 20, size - 40, size - 40);

    ctx.strokeStyle = 'rgba(29, 38, 51, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, 20);
    ctx.lineTo(size * 0.5, size - 20);
    ctx.moveTo(20, size * 0.5);
    ctx.lineTo(size - 20, size * 0.5);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(29, 88, 156, 0.24)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, 34, 0, Math.PI * 2);
    ctx.stroke();
  } else if (theme === 'egyptian') {
    // Ancient Egyptian golden Nubian sandstone paving with lapis-lazuli & turquoise cartouche trim
    ctx.fillStyle = variant === 'primary' ? '#f3daa5' : '#dfbe82';
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = 'rgba(143, 107, 62, 0.06)';
    for (let i = 0; i < 360; i++) {
      ctx.fillRect((i * 71) % size, (i * 127) % size, 5, 2);
    }

    // Lapis & carnelian temple floor border
    ctx.strokeStyle = 'rgba(29, 91, 140, 0.34)';
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, size - 12, size - 12);

    ctx.strokeStyle = 'rgba(184, 60, 40, 0.28)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(18, 18, size - 36, size - 36);

    // Solar Ra disc + cardinal lotus rays
    const cx = size * 0.5;
    const cy = size * 0.5;
    ctx.fillStyle = 'rgba(240, 184, 46, 0.28)';
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(38, 130, 124, 0.34)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 40, 0, Math.PI * 2);
    ctx.stroke();
  } else if (theme === 'ancient_rome') {
    // Imperial Roman Forum travertine & crimson-porphyry octagonal coffer floor
    ctx.fillStyle = variant === 'primary' ? '#f6ebe0' : '#e3ceb7';
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = 'rgba(92, 76, 67, 0.05)';
    for (let i = 0; i < 320; i++) {
      ctx.fillRect((i * 61) % size, (i * 109) % size, 5, 2);
    }

    // Imperial crimson porphyry border + golden laurel inner square
    ctx.strokeStyle = 'rgba(143, 38, 50, 0.36)';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, size - 12, size - 12);

    ctx.strokeStyle = 'rgba(230, 171, 46, 0.44)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const o = 24;
    const c = 68;
    ctx.moveTo(c, o);
    ctx.lineTo(size - c, o);
    ctx.lineTo(size - o, c);
    ctx.lineTo(size - o, size - c);
    ctx.lineTo(size - c, size - o);
    ctx.lineTo(c, size - o);
    ctx.lineTo(o, size - c);
    ctx.lineTo(o, c);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = 'rgba(143, 38, 50, 0.14)';
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, 24, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Gothic cathedral moonlit silver-limestone ashlar masonry with gothic stone cross-seams
    ctx.fillStyle = variant === 'primary' ? '#d4dbe6' : '#aeb8c9';
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = 'rgba(18, 24, 38, 0.05)';
    for (let i = 0; i < 420; i++) {
      const x = (i * 79) % size;
      const y = (i * 149) % size;
      ctx.fillRect(x, y, 3, 3);
    }

    // Running-bond gothic ashlar flagstones
    ctx.strokeStyle = 'rgba(18, 24, 38, 0.28)';
    ctx.lineWidth = 2.2;
    for (let row = 0; row < 4; row++) {
      const y = row * 64;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      const offset = row % 2 === 0 ? 0 : 64;
      for (let col = 0; col < 2; col++) {
        const x = (offset + col * 128) % size;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 64);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createRadialShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(15, 20, 30, 0.46)');
  grad.addColorStop(0.55, 'rgba(15, 20, 30, 0.2)');
  grad.addColorStop(1, 'rgba(15, 20, 30, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural jewel-toned Gothic Stained-Glass Lancet Window (Sainte-Chapelle style!) */
function createStainedGlassLancetTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Luminous sapphire-indigo glass backing gradient
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#ffd447');
  bg.addColorStop(0.22, '#ff4567');
  bg.addColorStop(0.55, '#2b7bff');
  bg.addColorStop(0.82, '#8b46ff');
  bg.addColorStop(1, '#1dc98c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Jewel-toned leaded diamond quarrel mosaic across the lancet body
  const palette = ['#ff3b5c', '#2e86ff', '#ffca3a', '#24d490', '#b45cff', '#ff7b3b', '#36c5f0'];
  const cellW = 32;
  const cellH = 40;
  for (let row = 0; row <= Math.ceil(h / cellH); row++) {
    for (let col = -1; col <= Math.ceil(w / cellW) + 1; col++) {
      const cx = col * cellW + (row % 2 === 0 ? 0 : cellW * 0.5);
      const cy = row * cellH;
      const color = palette[(row * 5 + col * 3 + 21) % palette.length];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(cx, cy - cellH * 0.52);
      ctx.lineTo(cx + cellW * 0.52, cy);
      ctx.lineTo(cx, cy + cellH * 0.52);
      ctx.lineTo(cx - cellW * 0.52, cy);
      ctx.closePath();
      ctx.fill();

      // Subtle inner sunlit glass highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - cellH * 0.28);
      ctx.lineTo(cx + cellW * 0.22, cy - cellH * 0.04);
      ctx.lineTo(cx, cy + cellH * 0.1);
      ctx.lineTo(cx - cellW * 0.22, cy - cellH * 0.04);
      ctx.closePath();
      ctx.fill();

      // Dark obsidian lead came borders
      ctx.strokeStyle = '#0c101a';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - cellH * 0.5);
      ctx.lineTo(cx + cellW * 0.5, cy);
      ctx.lineTo(cx, cy + cellH * 0.5);
      ctx.lineTo(cx - cellW * 0.5, cy);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Radiant golden-ruby circular medallion centerpiece in the upper arch
  const medY = h * 0.28;
  const medR = 54;
  ctx.fillStyle = '#0c101a';
  ctx.beginPath();
  ctx.arc(w * 0.5, medY, medR + 6, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 8; i++) {
    const a0 = (i * Math.PI) / 4;
    const a1 = a0 + Math.PI / 4;
    ctx.fillStyle = i % 2 === 0 ? '#ff3b5c' : '#ffca3a';
    ctx.beginPath();
    ctx.moveTo(w * 0.5, medY);
    ctx.arc(w * 0.5, medY, medR, a0, a1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0c101a';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(w * 0.5, medY, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0c101a';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Gothic vertical stone mullions & horizontal iron saddle bars
  ctx.strokeStyle = '#0c101a';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, medY + medR);
  ctx.lineTo(w * 0.5, h);
  ctx.stroke();

  for (const barY of [h * 0.52, h * 0.76]) {
    ctx.beginPath();
    ctx.moveTo(0, barY);
    ctx.lineTo(w, barY);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Procedural 12-petal Notre-Dame Cathedral Stained-Glass Rose Window */
function createStainedGlassRoseTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const rMax = size * 0.48;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Dark obsidian stone backing outside circle
  ctx.fillStyle = '#121724';
  ctx.fillRect(0, 0, size, size);

  const petals = 12;
  const outerColors = ['#ff3b5c', '#2e86ff', '#24d490', '#b45cff'];
  const midColors = ['#ffca3a', '#ff4d6d', '#3a9bff', '#ffa630'];

  // Outer 12-lobe jewel trefoil ring
  for (let i = 0; i < petals; i++) {
    const a0 = (i * Math.PI * 2) / petals;
    const a1 = ((i + 1) * Math.PI * 2) / petals;
    const am = (a0 + a1) * 0.5;

    ctx.fillStyle = outerColors[i % outerColors.length];
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, rMax, a0, a1);
    ctx.closePath();
    ctx.fill();

    // Bright jewel droplet near outer rim
    const dropR = rMax * 0.78;
    ctx.fillStyle = i % 2 === 0 ? '#ffe066' : '#63d2ff';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(am) * dropR, cy + Math.sin(am) * dropR, rMax * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0b0e16';
    ctx.lineWidth = 6;
    ctx.stroke();
  }

  // Middle 12-petal blazing stained-glass ring
  for (let i = 0; i < petals; i++) {
    const a0 = (i * Math.PI * 2) / petals;
    const a1 = ((i + 1) * Math.PI * 2) / petals;
    ctx.fillStyle = midColors[i % midColors.length];
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, rMax * 0.62, a0, a1);
    ctx.closePath();
    ctx.fill();
  }

  // Inner ruby/sapphire star core
  for (let i = 0; i < petals; i++) {
    const a0 = (i * Math.PI * 2) / petals;
    const a1 = ((i + 1) * Math.PI * 2) / petals;
    ctx.fillStyle = i % 2 === 0 ? '#ff3355' : '#2563eb';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, rMax * 0.34, a0, a1);
    ctx.closePath();
    ctx.fill();
  }

  // Concentric Gothic stone tracery rings
  ctx.strokeStyle = '#0b0e16';
  for (const [rad, lw] of [
    [rMax, 14],
    [rMax * 0.62, 11],
    [rMax * 0.34, 9],
  ] as const) {
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 12 radial tracery mullions
  ctx.lineWidth = 8;
  for (let i = 0; i < petals; i++) {
    const a = (i * Math.PI * 2) / petals;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rMax * 0.14, cy + Math.sin(a) * rMax * 0.14);
    ctx.lineTo(cx + Math.cos(a) * rMax, cy + Math.sin(a) * rMax);
    ctx.stroke();
  }

  // Glowing golden central rosette eye
  ctx.fillStyle = '#fff099';
  ctx.beginPath();
  ctx.arc(cx, cy, rMax * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#0b0e16';
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Procedural era masonry wall texture for Act IV's 4 architectural traditions */
function createByzantineWallTexture(
  theme: ArchitecturalTheme,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (theme === 'early_christian') {
    // Early Christian warm rose-terracotta basilica brick with pale cream mortar & ivory stone plinth bands
    ctx.fillStyle = '#cf836b';
    ctx.fillRect(0, 0, size, size);

    for (let row = 0; row < 16; row++) {
      const y = row * 16;
      ctx.fillStyle = row % 6 === 0 ? '#f4ead7' : row % 2 === 0 ? '#c8775e' : '#bc6c54';
      ctx.fillRect(0, y, size, 16);
      ctx.strokeStyle = 'rgba(248, 240, 224, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      const off = row % 2 === 0 ? 0 : 32;
      for (let c = 0; c < 4; c++) {
        const bx = (off + c * 64) % size;
        ctx.beginPath();
        ctx.moveTo(bx, y);
        ctx.lineTo(bx, y + 16);
        ctx.stroke();
      }
    }
  } else if (theme === 'roman') {
    // Classical Roman monumental travertine ashlar stone blocks with warm sunlit chamfer seams
    ctx.fillStyle = '#f2e4ca';
    ctx.fillRect(0, 0, size, size);

    for (let row = 0; row < 6; row++) {
      const y = Math.round((row * size) / 6);
      const h = Math.round(size / 6);
      ctx.fillStyle = row % 2 === 0 ? '#f4e8d1' : '#ead8b8';
      ctx.fillRect(0, y, size, h);
      ctx.strokeStyle = 'rgba(66, 52, 38, 0.34)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();

      const off = row % 2 === 0 ? 0 : 42;
      for (let c = 0; c < 3; c++) {
        const sx = (off + c * 85) % size;
        ctx.beginPath();
        ctx.moveTo(sx, y);
        ctx.lineTo(sx, y + h);
        ctx.stroke();
      }
    }
  } else if (theme === 'romanesque') {
    // Heavy weathered Romanesque fortress ashlar blocks (cool grey-buff stone with deep dark joints)
    ctx.fillStyle = '#c4bcb0';
    ctx.fillRect(0, 0, size, size);

    const tones = ['#cec7ba', '#b7afa1', '#c6beb1', '#aba395'];
    for (let row = 0; row < 6; row++) {
      const y = Math.round((row * size) / 6);
      const h = Math.round(size / 6);
      const off = row % 2 === 0 ? 0 : 32;
      for (let col = 0; col < 4; col++) {
        const x = (off + col * 64) % size;
        ctx.fillStyle = tones[(row * 3 + col) % tones.length];
        ctx.fillRect(x, y, 64, h);
        ctx.strokeStyle = 'rgba(29, 33, 38, 0.48)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, 64, h);
      }
    }
  } else if (theme === 'greek') {
    // Ancient Greek Pentelic white marble ashlar courses with crisp classical drafting joints & subtle gold frieze band
    ctx.fillStyle = '#faf9f3';
    ctx.fillRect(0, 0, size, size);

    for (let row = 0; row < 6; row++) {
      const y = Math.round((row * size) / 6);
      const h = Math.round(size / 6);
      ctx.fillStyle = row === 1 ? '#ebe5d5' : row % 2 === 0 ? '#faf9f3' : '#f2efe6';
      ctx.fillRect(0, y, size, h);
      ctx.strokeStyle = 'rgba(29, 38, 51, 0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      const off = row % 2 === 0 ? 0 : 42;
      for (let c = 0; c < 3; c++) {
        const sx = (off + c * 85) % size;
        ctx.beginPath();
        ctx.moveTo(sx, y);
        ctx.lineTo(sx, y + h);
        ctx.stroke();
      }
    }
    // Decorative triglyph notches along upper marble course
    ctx.fillStyle = 'rgba(29, 88, 156, 0.34)';
    for (let x = 10; x < size; x += 32) {
      ctx.fillRect(x, 46, 12, 32);
    }
  } else if (theme === 'egyptian') {
    // Ancient Egyptian golden sandstone monolith masonry with carved lapis & carnelian hieroglyphic frieze band
    ctx.fillStyle = '#efd298';
    ctx.fillRect(0, 0, size, size);

    for (let row = 0; row < 6; row++) {
      const y = Math.round((row * size) / 6);
      const h = Math.round(size / 6);
      ctx.fillStyle = row % 2 === 0 ? '#f2d7a0' : '#e4c281';
      ctx.fillRect(0, y, size, h);
      ctx.strokeStyle = 'rgba(84, 54, 24, 0.38)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      const off = row % 2 === 0 ? 0 : 32;
      for (let c = 0; c < 4; c++) {
        const sx = (off + c * 64) % size;
        ctx.beginPath();
        ctx.moveTo(sx, y);
        ctx.lineTo(sx, y + h);
        ctx.stroke();
      }
    }
    // Painted Egyptian lapis-and-carnelian cavetto frieze band across upper wall
    ctx.fillStyle = '#1d5b8c';
    ctx.fillRect(0, 26, size, 16);
    ctx.fillStyle = '#b83c28';
    for (let x = 8; x < size; x += 32) {
      ctx.fillRect(x, 28, 14, 12);
    }
  } else if (theme === 'ancient_rome') {
    // Imperial Roman Forum rusticated travertine blocks with deep porphyry-crimson entablature band
    ctx.fillStyle = '#f3e5d6';
    ctx.fillRect(0, 0, size, size);

    for (let row = 0; row < 6; row++) {
      const y = Math.round((row * size) / 6);
      const h = Math.round(size / 6);
      ctx.fillStyle = row === 1 ? '#8f2632' : row % 2 === 0 ? '#f4e8da' : '#e6d3bd';
      ctx.fillRect(0, y, size, h);
      ctx.strokeStyle = 'rgba(35, 25, 21, 0.34)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      if (row !== 1) {
        const off = row % 2 === 0 ? 0 : 42;
        for (let c = 0; c < 3; c++) {
          const sx = (off + c * 85) % size;
          ctx.beginPath();
          ctx.moveTo(sx, y);
          ctx.lineTo(sx, y + h);
          ctx.stroke();
        }
      }
    }
  } else {
    // Byzantine striped Opus Mixtum: alternating cream limestone courses and terracotta brick bands
    ctx.fillStyle = '#efe0c4';
    ctx.fillRect(0, 0, size, size);

    for (let row = 0; row < 8; row++) {
      const y = row * 32;
      const isBrickBand = row % 2 === 1;
      ctx.fillStyle = isBrickBand ? '#b54e34' : '#efe0c4';
      ctx.fillRect(0, y, size, 32);

      if (isBrickBand) {
        ctx.strokeStyle = 'rgba(242, 227, 200, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y + 16);
        ctx.lineTo(size, y + 16);
        ctx.stroke();
        for (let c = 0; c < 4; c++) {
          const bx = c * 64 + (row % 4 === 1 ? 0 : 32);
          ctx.beginPath();
          ctx.moveTo(bx, y);
          ctx.lineTo(bx, y + 16);
          ctx.moveTo((bx + 32) % size, y + 16);
          ctx.lineTo((bx + 32) % size, y + 32);
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = 'rgba(36, 25, 20, 0.22)';
        ctx.lineWidth = 2;
        for (let c = 0; c < 4; c++) {
          const sx = c * 64 + (row % 4 === 0 ? 16 : 48);
          ctx.beginPath();
          ctx.moveTo(sx % size, y);
          ctx.lineTo(sx % size, y + 32);
          ctx.stroke();
        }
      }

      ctx.strokeStyle = 'rgba(36, 25, 20, 0.35)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Procedural gilded Hagia Sophia / San Marco shimmering mosaic-tessera ribbed dome texture */
function createByzantineDomeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#ffe37a');
  grad.addColorStop(0.5, '#e5aa2e');
  grad.addColorStop(1, '#b87a1b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Shimmering gold tessera tiles
  for (let y = 0; y < size; y += 16) {
    for (let x = 0; x < size; x += 16) {
      const shade = ((x * 13 + y * 29) % 5) * 0.04;
      ctx.fillStyle = `rgba(255, 245, 195, ${0.08 + shade})`;
      ctx.fillRect(x + 1, y + 1, 13, 13);
    }
  }

  // Vertical golden structural dome ribs
  ctx.strokeStyle = 'rgba(84, 52, 14, 0.55)';
  ctx.lineWidth = 4;
  for (let x = 0; x < size; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createCorbusierMaterialKit(
  renderer: THREE.WebGLRenderer,
  theme: ArchitecturalTheme = 'corbusier',
): CorbusierMaterialKit {
  const isRen = theme === 'renaissance';
  const isGoth = theme === 'gothic';
  const isEC = theme === 'early_christian';
  const isRom = theme === 'roman';
  const isRmq = theme === 'romanesque';
  const isByz = theme === 'byzantine';
  const isGrk = theme === 'greek';
  const isEgy = theme === 'egyptian';
  const isImpRom = theme === 'ancient_rome';
  const isAct4 = isEC || isRom || isRmq || isByz;
  const isAct5 = isGrk || isEgy || isImpRom;
  const isElevated = isAct4 || isAct5;

  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const toonGradient = createToonGradientTexture();

  const deckGridTex = createArchitecturalGridTexture(theme, 'primary', maxAniso);
  const concreteTex = createArchitecturalGridTexture(theme, 'secondary', maxAniso);
  const shadowDiscTex = createRadialShadowTexture();
  const stainedGlassLancetTex = createStainedGlassLancetTexture(maxAniso);
  const stainedGlassRoseTex = createStainedGlassRoseTexture(maxAniso);
  const byzantineWallTex = createByzantineWallTexture(theme, maxAniso);
  const byzantineDomeTex = createByzantineDomeTexture(maxAniso);

  const inkHex = isGoth
    ? GOTHIC.inkObsidian
    : isGrk
      ? GREEK.inkMarble
      : isEgy
        ? EGYPTIAN.inkObsidian
        : isImpRom
          ? ANCIENT_ROME.inkForum
          : isByz
            ? BYZANTINE.inkUmber
            : isRmq
              ? ROMANESQUE.inkIron
              : isRom
                ? ROMAN.inkCharcoal
                : isEC
                  ? EARLY_CHRISTIAN.inkSepia
                  : isRen
                    ? RENAISSANCE.inkSepia
                    : CORBUSIER.inkCharcoal;

  const inkLine = new THREE.LineBasicMaterial({ color: inkHex });
  const inkLineFaint = new THREE.LineBasicMaterial({
    color: isGoth
      ? GOTHIC.inkSilver
      : isGrk
        ? GREEK.inkSea
        : isEgy
          ? EGYPTIAN.inkSand
          : isImpRom
            ? ANCIENT_ROME.inkBronze
            : isByz
              ? BYZANTINE.inkTeal
              : isRmq
                ? ROMANESQUE.inkMist
                : isRom
                  ? ROMAN.inkSea
                  : isEC
                    ? EARLY_CHRISTIAN.inkMuted
                    : isRen
                      ? RENAISSANCE.inkMuted
                      : CORBUSIER.inkMuted,
    transparent: true,
    opacity: isGoth ? 0.35 : 0.44,
  });
  const curbTrimLine = new THREE.LineBasicMaterial({
    color: isGoth
      ? GOTHIC.gildedTrim
      : isGrk
        ? GREEK.bronzeLaurel
        : isEgy
          ? EGYPTIAN.pharaohGold
          : isImpRom
            ? ANCIENT_ROME.imperialGold
            : isByz
              ? BYZANTINE.mosaicGold
              : isRmq
                ? ROMANESQUE.forgedGold
                : isRom
                  ? ROMAN.bronzeGold
                  : isEC
                    ? EARLY_CHRISTIAN.mosaicGold
                    : inkHex,
  });

  const arrowBodyMat = new THREE.MeshToonMaterial({
    color: isGoth ? 0xe03e44 : isElevated ? 0xcf382b : CORBUSIER.vermilion,
    gradientMap: toonGradient,
  });
  const arrowSpineMat = new THREE.MeshStandardMaterial({
    color: isGoth
      ? GOTHIC.gildedTrim
      : isGrk
        ? GREEK.bronzeBright
        : isEgy
          ? EGYPTIAN.pharaohGoldBright
          : isImpRom
            ? ANCIENT_ROME.imperialGoldBright
            : isByz
              ? BYZANTINE.mosaicGoldBright
              : isRmq
                ? ROMANESQUE.forgedBright
                : isRom
                  ? ROMAN.bronzeBright
                  : isEC
                    ? EARLY_CHRISTIAN.mosaicGoldBright
                    : isRen
                      ? RENAISSANCE.florentineGoldBright
                      : CORBUSIER.ochreBright,
    metalness: 0.72,
    roughness: 0.22,
  });
  const arrowNotchMat = new THREE.MeshToonMaterial({
    color: isGoth
      ? GOTHIC.limestoneTop
      : isGrk
        ? GREEK.marbleWhite
        : isEgy
          ? EGYPTIAN.sandstoneTop
          : isImpRom
            ? ANCIENT_ROME.travertineTop
            : isEC
              ? EARLY_CHRISTIAN.marbleTop
              : isRom
                ? ROMAN.travertineTop
                : isRmq
                  ? ROMANESQUE.ashlarTop
                  : isByz
                    ? BYZANTINE.sandstoneTop
                    : isRen
                      ? RENAISSANCE.travertine
                      : CORBUSIER.plasterWhite,
    gradientMap: toonGradient,
  });

  const trailRibbonMat = new THREE.MeshToonMaterial({
    color: isGoth ? 0xe03e44 : isElevated ? 0xcf382b : CORBUSIER.vermilion,
    gradientMap: toonGradient,
    side: THREE.DoubleSide,
  });
  const anchoredRibbonMat = new THREE.MeshToonMaterial({
    color: isGoth
      ? GOTHIC.gildedTrim
      : isGrk
        ? GREEK.bronzeLaurel
        : isEgy
          ? EGYPTIAN.pharaohGold
          : isImpRom
            ? ANCIENT_ROME.imperialGold
            : isByz
              ? BYZANTINE.mosaicGold
              : isRmq
                ? ROMANESQUE.forgedGold
                : isRom
                  ? ROMAN.bronzeGold
                  : isEC
                    ? EARLY_CHRISTIAN.mosaicGold
                    : isRen
                      ? RENAISSANCE.florentineGold
                      : CORBUSIER.ochre,
    gradientMap: toonGradient,
    side: THREE.DoubleSide,
  });
  const trailOutlineMat = new THREE.LineBasicMaterial({ color: inkHex });
  const trailTickMat = new THREE.MeshBasicMaterial({
    color: isGoth || isElevated ? 0xfff5d6 : CORBUSIER.plasterWhite,
  });

  const waterMat = new THREE.MeshToonMaterial({
    color: isGrk
      ? GREEK.seaSapphire
      : isEgy
        ? EGYPTIAN.desertFloor
        : isImpRom
          ? ANCIENT_ROME.forumGround
          : isByz
            ? BYZANTINE.aegeanBasin
            : isRmq
              ? ROMANESQUE.moatSlate
              : isRom
                ? ROMAN.seaAzure
                : isEC
                  ? EARLY_CHRISTIAN.basin
                  : isRen
                    ? RENAISSANCE.piazzaGround
                    : CORBUSIER.waterSurface,
    gradientMap: toonGradient,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 2,
  });

  const windowGlassMat = new THREE.MeshStandardMaterial({
    color: isGoth
      ? 0x26395c
      : isGrk
        ? 0x1d589c
        : isEgy
          ? 0x1f5a8c
          : isImpRom
            ? 0x3b262a
            : isRom
              ? 0x285a87
              : isRmq
                ? 0x2f3b44
                : isByz
                  ? 0x214a5c
                  : isRen
                    ? 0x3b4d44
                    : 0x1e5c9c,
    metalness: 0.58,
    roughness: 0.2,
  });

  const archRecessMat = new THREE.MeshToonMaterial({
    color: isGoth
      ? 0x191f2e
      : isGrk
        ? 0x2d3f54
        : isEgy
          ? 0x452b17
          : isImpRom
            ? 0x3d2324
            : isRmq
              ? 0x24292e
              : isRom
                ? 0x3a2e24
                : isByz
                  ? 0x3b241c
                  : isEC
                    ? 0x4a3529
                    : isRen
                      ? 0x4c3424
                      : 0x3c4b59,
    gradientMap: toonGradient,
  });

  const domeTileMat = new THREE.MeshToonMaterial({
    color: isGrk
      ? GREEK.terracottaPediment
      : isEgy
        ? EGYPTIAN.carnelian
        : isImpRom
          ? ANCIENT_ROME.porphyryCrimson
          : isRmq
            ? ROMANESQUE.slateRoof
            : isEC
              ? EARLY_CHRISTIAN.cedarRoof
              : isRom
                ? ROMAN.terracotta
                : isByz
                  ? BYZANTINE.brickTerracotta
                  : RENAISSANCE.terracotta,
    gradientMap: toonGradient,
  });

  const pratoBandMat = new THREE.MeshToonMaterial({
    color: isGrk
      ? GREEK.aegeanBlue
      : isEgy
        ? EGYPTIAN.lapisNile
        : isImpRom
          ? ANCIENT_ROME.porphyryCrimson
          : isByz
            ? BYZANTINE.porphyry
            : isRmq
              ? ROMANESQUE.slateRoof
              : isRom
                ? ROMAN.imperialRed
                : isEC
                  ? EARLY_CHRISTIAN.roseBrick
                  : RENAISSANCE.pratoGreen,
    gradientMap: toonGradient,
  });

  const abyssTowerMat = new THREE.MeshToonMaterial({
    color: isGrk
      ? 0xcbd2db
      : isEgy
        ? 0xa87e45
        : isImpRom
          ? 0x735b4c
          : isRmq
            ? 0x5c5852
            : isAct4
              ? 0x6f5b48
              : GOTHIC.abyssStone,
    gradientMap: toonGradient,
  });

  const byzantineWallMat = new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: byzantineWallTex,
    gradientMap: toonGradient,
  });
  const byzantineGoldDomeMat = new THREE.MeshStandardMaterial({
    color: isGrk
      ? 0xf4cf64
      : isEgy
        ? 0xffcf40
        : isImpRom
          ? 0xf0be4a
          : isRom
            ? 0xe5c48c
            : isRmq
              ? 0x6b7685
              : 0xffdc70,
    map: byzantineDomeTex,
    emissive: isEgy ? 0x805608 : isByz || isImpRom ? 0x6b460a : isEC ? 0x593c0e : 0x261d0e,
    emissiveIntensity: isEgy ? 0.28 : isByz || isImpRom ? 0.24 : isEC ? 0.16 : 0.1,
    metalness: isEgy || isByz || isImpRom ? 0.68 : isRmq ? 0.22 : 0.45,
    roughness: isEgy || isByz || isImpRom ? 0.22 : 0.4,
  });
  const byzantinePorphyryMat = new THREE.MeshToonMaterial({
    color: isGrk
      ? GREEK.aegeanBlue
      : isEgy
        ? EGYPTIAN.lapisNile
        : isImpRom
          ? ANCIENT_ROME.porphyryCrimson
          : isRmq
            ? ROMANESQUE.slateRoof
            : isRom
              ? ROMAN.imperialRed
              : isEC
                ? EARLY_CHRISTIAN.roseBrick
                : BYZANTINE.porphyry,
    gradientMap: toonGradient,
  });

  const stainedGlassAmberMat = new THREE.MeshBasicMaterial({
    color: GOTHIC.amberGlass,
    side: THREE.DoubleSide,
  });
  const stainedGlassCrimsonMat = new THREE.MeshBasicMaterial({
    color: GOTHIC.crimsonGlass,
    side: THREE.DoubleSide,
  });
  const stainedGlassCobaltMat = new THREE.MeshBasicMaterial({
    color: GOTHIC.cobaltGlass,
    side: THREE.DoubleSide,
  });
  const stainedGlassLancetMat = new THREE.MeshBasicMaterial({
    map: stainedGlassLancetTex,
    side: THREE.DoubleSide,
  });
  const stainedGlassRoseMat = new THREE.MeshBasicMaterial({
    map: stainedGlassRoseTex,
    side: THREE.DoubleSide,
  });

  const prismCoreMat = new THREE.MeshStandardMaterial({
    color: isGoth
      ? GOTHIC.amberGlass
      : isGrk
        ? GREEK.bronzeBright
        : isEgy
          ? EGYPTIAN.pharaohGoldBright
          : isImpRom
            ? ANCIENT_ROME.imperialGoldBright
            : isByz
              ? BYZANTINE.mosaicGoldBright
              : isRmq
                ? ROMANESQUE.forgedBright
                : isRom
                  ? ROMAN.bronzeBright
                  : isEC
                    ? EARLY_CHRISTIAN.mosaicGoldBright
                    : isRen
                      ? RENAISSANCE.florentineGoldBright
                      : CORBUSIER.ochreBright,
    emissive: isGoth ? 0x8f5d10 : isElevated ? 0x7a4e0c : 0x5c3c08,
    emissiveIntensity: isGoth ? 0.55 : isElevated ? 0.46 : 0.35,
    metalness: 0.68,
    roughness: 0.2,
  });
  const prismRingMat = new THREE.MeshToonMaterial({
    color: isGoth
      ? 0xf5f7fa
      : isGrk
        ? GREEK.marbleWhite
        : isEgy
          ? EGYPTIAN.sandstoneTop
          : isImpRom
            ? ANCIENT_ROME.travertineTop
            : isEC
              ? EARLY_CHRISTIAN.marbleTop
              : isRom
                ? ROMAN.travertineTop
                : isRmq
                  ? ROMANESQUE.ashlarTop
                  : isByz
                    ? BYZANTINE.sandstoneTop
                    : isRen
                      ? RENAISSANCE.travertine
                      : CORBUSIER.plasterWhite,
    gradientMap: toonGradient,
  });

  const sanctuaryAccentMat = new THREE.MeshToonMaterial({
    color: isGoth
      ? GOTHIC.emeraldGoal
      : isGrk
        ? GREEK.oliveLeaf
        : isEgy
          ? EGYPTIAN.turquoiseNile
          : isImpRom
            ? ANCIENT_ROME.laurelForest
            : isByz
              ? BYZANTINE.emeraldMosaic
              : isRmq
                ? ROMANESQUE.abbeyMoss
                : isRom
                  ? ROMAN.laurelGreen
                  : isEC
                    ? EARLY_CHRISTIAN.oliveGreen
                    : isRen
                      ? RENAISSANCE.cypressSage
                      : CORBUSIER.sage,
    gradientMap: toonGradient,
  });

  const plateIdleMat = new THREE.MeshToonMaterial({
    color: isGoth
      ? GOTHIC.cobaltGlass
      : isGrk
        ? GREEK.aegeanBlue
        : isEgy
          ? EGYPTIAN.lapisNile
          : isImpRom
            ? ANCIENT_ROME.senateBlue
            : isByz
              ? BYZANTINE.lapisByzantine
              : isRmq
                ? ROMANESQUE.deepSlateBlue
                : isRom
                  ? ROMAN.cobaltAccent
                  : isEC
                    ? EARLY_CHRISTIAN.lapisAccent
                    : isRen
                      ? RENAISSANCE.lapis
                      : CORBUSIER.cerulean,
    gradientMap: toonGradient,
  });
  const plateActiveMat = new THREE.MeshToonMaterial({
    color: CORBUSIER.vermilionBright,
    gradientMap: toonGradient,
  });
  const plateGoldIdleMat = new THREE.MeshToonMaterial({
    color: 0x8f7438,
    gradientMap: toonGradient,
  });
  const plateGoldActiveMat = new THREE.MeshToonMaterial({
    color: CORBUSIER.ochreBright,
    gradientMap: toonGradient,
  });

  const holdPlateIdleMat = new THREE.MeshToonMaterial({
    color: isGoth
      ? 0x9c3543
      : isGrk
        ? GREEK.terracottaPediment
        : isEgy
          ? EGYPTIAN.carnelian
          : isImpRom
            ? ANCIENT_ROME.porphyryCrimson
            : isByz
              ? BYZANTINE.porphyry
              : isRmq
                ? ROMANESQUE.ironBronze
                : isRom
                  ? ROMAN.imperialRed
                  : isEC
                    ? EARLY_CHRISTIAN.cedarRoof
                    : 0xb04832,
    gradientMap: toonGradient,
  });
  const holdPlateActiveMat = new THREE.MeshToonMaterial({
    color: 0xf4b33c,
    gradientMap: toonGradient,
  });

  const portalMirrorMat = new THREE.MeshBasicMaterial({
    color: isGoth
      ? 0x5c97eb
      : isGrk
        ? 0x3b9ae8
        : isEgy
          ? 0x2fb5ad
          : isImpRom
            ? 0x4889d6
            : isRom
              ? 0x489fd6
              : isRmq
                ? 0x628ea6
                : isByz
                  ? 0x4ca6ba
                  : 0x3d79b3,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const portalArchMat = new THREE.MeshToonMaterial({
    color: isGoth
      ? GOTHIC.cobaltGlass
      : isGrk
        ? GREEK.aegeanBlue
        : isEgy
          ? EGYPTIAN.lapisNile
          : isImpRom
            ? ANCIENT_ROME.senateBlue
            : isByz
              ? BYZANTINE.lapisByzantine
              : isRmq
                ? ROMANESQUE.deepSlateBlue
                : isRom
                  ? ROMAN.cobaltAccent
                  : isEC
                    ? EARLY_CHRISTIAN.lapisAccent
                    : RENAISSANCE.lapis,
    gradientMap: toonGradient,
  });

  const deckMaterials: Record<DeckStyle, THREE.MeshToonMaterial> = {
    plaster: new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: deckGridTex,
      gradientMap: toonGradient,
    }),
    concrete: new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: concreteTex,
      gradientMap: toonGradient,
    }),
    terrace: new THREE.MeshToonMaterial({
      color: isGoth
        ? 0xcad3e3
        : isGrk
          ? 0xfcfbf7
          : isEgy
            ? 0xf6e0b3
            : isImpRom
              ? 0xf9f0e6
              : isEC
                ? 0xfbf5e8
                : isRom
                  ? 0xf9efd9
                  : isRmq
                    ? 0xdcd6cb
                    : isByz
                      ? 0xf6e6c6
                      : isRen
                        ? 0xf5dfb8
                        : 0xf4f6f7,
      map: deckGridTex,
      gradientMap: toonGradient,
      polygonOffset: true,
      polygonOffsetFactor: 0.5,
      polygonOffsetUnits: 0.5,
    }),
    bridge: new THREE.MeshToonMaterial({
      color: isGoth
        ? 0xdde3ee
        : isGrk
          ? 0xf0ece2
          : isEgy
            ? 0xe8c78a
            : isImpRom
              ? 0xead5be
              : isEC
                ? 0xeddcc0
                : isRom
                  ? 0xebdab9
                  : isRmq
                    ? 0xc8c0b2
                    : isByz
                      ? 0xe7cfa8
                      : isRen
                        ? 0xebcfa0
                        : 0xe9eef2,
      map: concreteTex,
      gradientMap: toonGradient,
      polygonOffset: true,
      polygonOffsetFactor: 1.5,
      polygonOffsetUnits: 1.5,
    }),
  };

  const wallMaterials: Record<WallAccent, THREE.MeshToonMaterial> = {
    white: new THREE.MeshToonMaterial({
      color: isGoth
        ? GOTHIC.limestoneMid
        : isGrk
          ? GREEK.marbleWhite
          : isEgy
            ? EGYPTIAN.sandstoneTop
            : isImpRom
              ? ANCIENT_ROME.travertineTop
              : isEC
                ? EARLY_CHRISTIAN.marbleTop
                : isRom
                  ? ROMAN.travertineTop
                  : isRmq
                    ? ROMANESQUE.ashlarTop
                    : isByz
                      ? BYZANTINE.sandstoneTop
                      : isRen
                        ? RENAISSANCE.travertine
                        : CORBUSIER.plasterWhite,
      gradientMap: toonGradient,
    }),
    concrete: new THREE.MeshToonMaterial({
      color: isGoth
        ? GOTHIC.slateDark
        : isGrk
          ? GREEK.marbleWarm
          : isEgy
            ? EGYPTIAN.sandstoneMid
            : isImpRom
              ? ANCIENT_ROME.travertineMid
              : isEC
                ? EARLY_CHRISTIAN.marbleMid
                : isRom
                  ? ROMAN.travertineMid
                  : isRmq
                    ? ROMANESQUE.ashlarMid
                    : isByz
                      ? BYZANTINE.sandstoneMid
                      : isRen
                        ? RENAISSANCE.pietraSerena
                        : CORBUSIER.concreteMid,
      gradientMap: toonGradient,
    }),
    vermilion: new THREE.MeshToonMaterial({
      color: isGoth
        ? GOTHIC.crimsonGlass
        : isGrk
          ? GREEK.terracottaPediment
          : isEgy
            ? EGYPTIAN.carnelian
            : isImpRom
              ? ANCIENT_ROME.porphyryCrimson
              : isEC
                ? EARLY_CHRISTIAN.roseBrick
                : isRom
                  ? ROMAN.terracotta
                  : isRmq
                    ? ROMANESQUE.ironBronze
                    : isByz
                      ? BYZANTINE.porphyry
                      : isRen
                        ? RENAISSANCE.terracotta
                        : CORBUSIER.vermilion,
      gradientMap: toonGradient,
    }),
    cerulean: new THREE.MeshToonMaterial({
      color: isGoth
        ? GOTHIC.cobaltGlass
        : isGrk
          ? GREEK.aegeanBlue
          : isEgy
            ? EGYPTIAN.lapisNile
            : isImpRom
              ? ANCIENT_ROME.senateBlue
              : isEC
                ? EARLY_CHRISTIAN.lapisAccent
                : isRom
                  ? ROMAN.cobaltAccent
                  : isRmq
                    ? ROMANESQUE.deepSlateBlue
                    : isByz
                      ? BYZANTINE.lapisByzantine
                      : isRen
                        ? RENAISSANCE.lapis
                        : CORBUSIER.cerulean,
      gradientMap: toonGradient,
      polygonOffset: true,
      polygonOffsetFactor: 1.5,
      polygonOffsetUnits: 1.5,
    }),
    ochre: new THREE.MeshToonMaterial({
      color: isGoth
        ? GOTHIC.gildedTrim
        : isGrk
          ? GREEK.bronzeLaurel
          : isEgy
            ? EGYPTIAN.pharaohGold
            : isImpRom
              ? ANCIENT_ROME.imperialGold
              : isEC
                ? EARLY_CHRISTIAN.mosaicGold
                : isRom
                  ? ROMAN.bronzeGold
                  : isRmq
                    ? ROMANESQUE.forgedGold
                    : isByz
                      ? BYZANTINE.mosaicGold
                      : isRen
                        ? RENAISSANCE.florentineGold
                        : CORBUSIER.ochre,
      gradientMap: toonGradient,
      polygonOffset: true,
      polygonOffsetFactor: 1.5,
      polygonOffsetUnits: 1.5,
    }),
    sage: new THREE.MeshToonMaterial({
      color: isGoth
        ? GOTHIC.emeraldGoal
        : isGrk
          ? GREEK.oliveLeaf
          : isEgy
            ? EGYPTIAN.turquoiseNile
            : isImpRom
              ? ANCIENT_ROME.laurelForest
              : isEC
                ? EARLY_CHRISTIAN.oliveGreen
                : isRom
                  ? ROMAN.laurelGreen
                  : isRmq
                    ? ROMANESQUE.abbeyMoss
                    : isByz
                      ? BYZANTINE.emeraldMosaic
                      : isRen
                        ? RENAISSANCE.cypressSage
                        : CORBUSIER.sage,
      gradientMap: toonGradient,
    }),
  };

  const shadowDiscMat = new THREE.MeshBasicMaterial({
    map: shadowDiscTex,
    transparent: true,
    depthWrite: false,
    opacity: isGoth ? 0.55 : 0.72,
  });

  const allDisposables: Array<{ dispose: () => void }> = [
    toonGradient,
    deckGridTex,
    concreteTex,
    shadowDiscTex,
    stainedGlassLancetTex,
    stainedGlassRoseTex,
    byzantineWallTex,
    byzantineDomeTex,
    inkLine,
    inkLineFaint,
    curbTrimLine,
    arrowBodyMat,
    arrowSpineMat,
    arrowNotchMat,
    trailRibbonMat,
    anchoredRibbonMat,
    trailOutlineMat,
    trailTickMat,
    waterMat,
    windowGlassMat,
    archRecessMat,
    domeTileMat,
    pratoBandMat,
    abyssTowerMat,
    byzantineWallMat,
    byzantineGoldDomeMat,
    byzantinePorphyryMat,
    stainedGlassAmberMat,
    stainedGlassCrimsonMat,
    stainedGlassCobaltMat,
    stainedGlassLancetMat,
    stainedGlassRoseMat,
    prismCoreMat,
    prismRingMat,
    sanctuaryAccentMat,
    plateIdleMat,
    plateActiveMat,
    plateGoldIdleMat,
    plateGoldActiveMat,
    holdPlateIdleMat,
    holdPlateActiveMat,
    portalMirrorMat,
    portalArchMat,
    shadowDiscMat,
    ...Object.values(deckMaterials),
    ...Object.values(wallMaterials),
  ];

  return {
    theme,
    skyColorHex: isGoth
      ? GOTHIC.skyVoid
      : isGrk
        ? GREEK.skyAegean
        : isEgy
          ? EGYPTIAN.skyDesert
          : isImpRom
            ? ANCIENT_ROME.skySunset
            : isByz
              ? BYZANTINE.skyWarm
              : isRmq
                ? ROMANESQUE.skyMist
                : isRom
                  ? ROMAN.skyAzure
                  : isEC
                    ? EARLY_CHRISTIAN.skyWarm
                    : isRen
                      ? RENAISSANCE.skyPaper
                      : CORBUSIER.skyPaper,
    fogNear: isGoth ? 28 : isAct5 ? 44 : 34,
    fogFar: isGoth ? 68 : isAct5 ? 112 : 76,
    toonGradient,
    deckGridTex,
    concreteTex,
    shadowDiscTex,
    stainedGlassLancetTex,
    stainedGlassRoseTex,
    byzantineWallTex,
    byzantineDomeTex,
    inkLine,
    inkLineFaint,
    curbTrimLine,
    arrowBodyMat,
    arrowSpineMat,
    arrowNotchMat,
    trailRibbonMat,
    anchoredRibbonMat,
    trailOutlineMat,
    trailTickMat,
    waterMat,
    windowGlassMat,
    archRecessMat,
    domeTileMat,
    pratoBandMat,
    abyssTowerMat,
    byzantineWallMat,
    byzantineGoldDomeMat,
    byzantinePorphyryMat,
    stainedGlassAmberMat,
    stainedGlassCrimsonMat,
    stainedGlassCobaltMat,
    stainedGlassLancetMat,
    stainedGlassRoseMat,
    prismCoreMat,
    prismRingMat,
    sanctuaryAccentMat,
    plateIdleMat,
    plateActiveMat,
    plateGoldIdleMat,
    plateGoldActiveMat,
    holdPlateIdleMat,
    holdPlateActiveMat,
    portalMirrorMat,
    portalArchMat,
    deckMaterials,
    wallMaterials,
    shadowDiscMat,
    dispose: () => {
      for (const d of allDisposables) {
        d.dispose();
      }
    },
  };
}
