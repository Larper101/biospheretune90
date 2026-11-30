import * as THREE from "three";

type TextureCache = {
  barkMap?: THREE.CanvasTexture;
  barkBump?: THREE.CanvasTexture;
  leafClusterMap?: THREE.CanvasTexture;
  fernFrondMap?: THREE.CanvasTexture;
  broadLeafMap?: THREE.CanvasTexture;
  terrainMap?: THREE.CanvasTexture;
  terrainBump?: THREE.CanvasTexture;
  rockMap?: THREE.CanvasTexture;
  rockBump?: THREE.CanvasTexture;
  jaguarCoatMap?: THREE.CanvasTexture;
  capybaraFurMap?: THREE.CanvasTexture;
  morphoWingMap?: THREE.CanvasTexture;
  frogSkinMap?: THREE.CanvasTexture;
  toucanBeakMap?: THREE.CanvasTexture;
  cloudMap?: THREE.CanvasTexture;
};

const cache: TextureCache = {};

function makeCanvas(width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function pseudoRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Furrowed tropical bark diffuse + mossy highlights, plus matching bump map.
 */
export function getBarkTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  if (cache.barkMap && cache.barkBump) {
    return { map: cache.barkMap, bumpMap: cache.barkBump };
  }
  const cDiff = makeCanvas(256, 256);
  const cBump = makeCanvas(256, 256);
  if (!cDiff || !cBump) return { map: null, bumpMap: null };

  const ctx = cDiff.getContext("2d")!;
  const bCtx = cBump.getContext("2d")!;
  const rand = pseudoRand(2041);

  ctx.fillStyle = "#3f3023";
  ctx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = "#7a7a7a";
  bCtx.fillRect(0, 0, 256, 256);

  // Vertical fibrous bark ridges
  for (let i = 0; i < 180; i++) {
    const x = rand() * 256;
    const w = 2 + rand() * 7;
    const tone = rand();
    ctx.fillStyle =
      tone > 0.65
        ? "rgba(86, 67, 49, 0.52)"
        : tone > 0.28
          ? "rgba(37, 26, 18, 0.55)"
          : "rgba(58, 72, 42, 0.35)"; // subtle mossy lichen
    ctx.fillRect(x, 0, w, 256);

    const bVal = Math.floor(60 + tone * 150);
    bCtx.fillStyle = `rgba(${bVal},${bVal},${bVal},0.5)`;
    bCtx.fillRect(x, 0, w, 256);
  }

  // Horizontal bark knots and lenticels
  for (let i = 0; i < 240; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const w = 6 + rand() * 18;
    const h = 1.5 + rand() * 3;
    ctx.fillStyle = rand() > 0.5 ? "rgba(26,18,12,0.42)" : "rgba(96,86,62,0.28)";
    ctx.fillRect(x, y, w, h);
  }

  const map = new THREE.CanvasTexture(cDiff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 4);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 4);

  cache.barkMap = map;
  cache.barkBump = bumpMap;
  return { map, bumpMap };
}

/**
 * Alpha-cutout tropical leaf cluster card for layered, airy tree canopies.
 */
export function getLeafClusterTexture(): THREE.CanvasTexture | null {
  if (cache.leafClusterMap) return cache.leafClusterMap;
  const canvas = makeCanvas(512, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext("2d")!;
  const rand = pseudoRand(9012);

  ctx.clearRect(0, 0, 512, 512);

  // Draw a radiating botanical spray of 36 overlapping tropical leaves
  const drawLeaf = (
    cx: number,
    cy: number,
    len: number,
    wid: number,
    ang: number,
    hueShift: number
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);

    const g = Math.floor(92 + hueShift * 54);
    const r = Math.floor(34 + hueShift * 26);
    const b = Math.floor(30 + hueShift * 18);
    const grad = ctx.createLinearGradient(-len * 0.4, 0, len * 0.6, 0);
    grad.addColorStop(0, `rgb(${r - 10}, ${g - 22}, ${b})`);
    grad.addColorStop(0.55, `rgb(${r}, ${g}, ${b + 6})`);
    grad.addColorStop(1, `rgb(${r + 22}, ${g + 26}, ${b + 8})`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-len * 0.45, 0);
    ctx.bezierCurveTo(-len * 0.1, -wid, len * 0.3, -wid * 0.85, len * 0.58, 0);
    ctx.bezierCurveTo(len * 0.3, wid * 0.85, -len * 0.1, wid, -len * 0.45, 0);
    ctx.closePath();
    ctx.fill();

    // Central midrib vein
    ctx.strokeStyle = "rgba(174, 214, 128, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-len * 0.4, 0);
    ctx.lineTo(len * 0.5, 0);
    ctx.stroke();

    ctx.restore();
  };

  for (let i = 0; i < 42; i++) {
    const rad = 28 + rand() * 145;
    const theta = rand() * Math.PI * 2;
    const cx = 256 + Math.cos(theta) * rad * 0.85;
    const cy = 256 + Math.sin(theta) * rad * 0.85;
    const len = 85 + rand() * 75;
    const wid = 24 + rand() * 22;
    drawLeaf(cx, cy, len, wid, theta + (rand() - 0.5) * 0.9, rand());
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.leafClusterMap = tex;
  return tex;
}

/**
 * Pinnate tropical fern frond texture with alpha cutouts.
 */
export function getFernFrondTexture(): THREE.CanvasTexture | null {
  if (cache.fernFrondMap) return cache.fernFrondMap;
  const canvas = makeCanvas(256, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 512);

  // Central rachis stem
  ctx.strokeStyle = "#3f6b2e";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 505);
  ctx.quadraticCurveTo(132, 260, 128, 18);
  ctx.stroke();

  // Paired pinnae leaflets tapering toward tip
  for (let i = 0; i < 22; i++) {
    const t = i / 21;
    const y = 475 - t * 435;
    const span = Math.sin(Math.pow(1 - t, 0.72) * Math.PI * 0.85) * 104 + 12;
    const leafletW = 9 + (1 - t) * 7;

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(128, y);
      ctx.rotate(side * (-0.32 + t * 0.14));
      const grad = ctx.createLinearGradient(0, 0, side * span, 0);
      grad.addColorStop(0, "#245526");
      grad.addColorStop(0.65, "#3a7d34");
      grad.addColorStop(1, "#559a42");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -leafletW * 0.4);
      ctx.quadraticCurveTo(side * span * 0.55, -leafletW, side * span, 0);
      ctx.quadraticCurveTo(side * span * 0.55, leafletW * 0.6, 0, leafletW * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.fernFrondMap = tex;
  return tex;
}

/**
 * Broad glossy rainforest elephant-ear / philodendron leaf texture (used as frog perches & understory).
 */
export function getBroadLeafTexture(): THREE.CanvasTexture | null {
  if (cache.broadLeafMap) return cache.broadLeafMap;
  const canvas = makeCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 256);

  const grad = ctx.createLinearGradient(128, 12, 128, 244);
  grad.addColorStop(0, "#2f7432");
  grad.addColorStop(0.5, "#3b8a3a");
  grad.addColorStop(1, "#225a27");
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(128, 244);
  ctx.bezierCurveTo(38, 210, 14, 105, 68, 44);
  ctx.quadraticCurveTo(116, 12, 128, 10);
  ctx.quadraticCurveTo(140, 12, 188, 44);
  ctx.bezierCurveTo(242, 105, 218, 210, 128, 244);
  ctx.closePath();
  ctx.fill();

  // Veins
  ctx.strokeStyle = "rgba(176, 224, 134, 0.42)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(128, 240);
  ctx.lineTo(128, 20);
  ctx.stroke();

  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    const y = 205 - i * 28;
    const span = 62 - i * 5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(128, y);
      ctx.quadraticCurveTo(128 + side * span * 0.55, y - 10, 128 + side * span, y - 28);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.broadLeafMap = tex;
  return tex;
}

/**
 * Rich rainforest humus, moss, and fallen leaf-litter tiling texture for terrain.
 */
export function getTerrainTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  if (cache.terrainMap && cache.terrainBump) {
    return { map: cache.terrainMap, bumpMap: cache.terrainBump };
  }
  const cDiff = makeCanvas(512, 512);
  const cBump = makeCanvas(512, 512);
  if (!cDiff || !cBump) return { map: null, bumpMap: null };

  const ctx = cDiff.getContext("2d")!;
  const bCtx = cBump.getContext("2d")!;
  const rand = pseudoRand(7331);

  // Fertile mossy forest-green neutral base so vertexColors keep ground lush & varied
  ctx.fillStyle = "#b4d298";
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, 512, 512);

  // Layered moss, clover grass, and rich dark-soil pockets
  for (let i = 0; i < 480; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 6 + rand() * 24;
    const t = rand();
    ctx.fillStyle =
      t > 0.62
        ? "rgba(128, 186, 94, 0.38)"
        : t > 0.24
          ? "rgba(86, 146, 70, 0.36)"
          : "rgba(116, 100, 68, 0.24)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bv = Math.floor(80 + t * 110);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Scattered mossy organic clutter & a few fallen leaves
  for (let i = 0; i < 260; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const ang = rand() * Math.PI * 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle =
      rand() > 0.3
        ? "rgba(104, 162, 74, 0.42)"
        : "rgba(164, 128, 78, 0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 4 + rand() * 5, 1.8 + rand() * 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const map = new THREE.CanvasTexture(cDiff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(16, 16);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(16, 16);

  cache.terrainMap = map;
  cache.terrainBump = bumpMap;
  return { map, bumpMap };
}

/**
 * Weathered mossy basalt/granite river rock texture + bump map.
 */
export function getRockTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  if (cache.rockMap && cache.rockBump) {
    return { map: cache.rockMap, bumpMap: cache.rockBump };
  }
  const cDiff = makeCanvas(256, 256);
  const cBump = makeCanvas(256, 256);
  if (!cDiff || !cBump) return { map: null, bumpMap: null };

  const ctx = cDiff.getContext("2d")!;
  const bCtx = cBump.getContext("2d")!;
  const rand = pseudoRand(6188);

  ctx.fillStyle = "#8c9188";
  ctx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 320; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 4 + rand() * 18;
    const t = rand();
    ctx.fillStyle =
      t > 0.68
        ? "rgba(88, 114, 72, 0.38)"
        : t > 0.34
          ? "rgba(96, 98, 94, 0.42)"
          : "rgba(155, 152, 144, 0.34)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bv = Math.floor(65 + t * 130);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.45)`;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.9, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Natural rock cracks
  ctx.strokeStyle = "rgba(42, 44, 40, 0.45)";
  bCtx.strokeStyle = "rgba(25, 25, 25, 0.65)";
  for (let i = 0; i < 24; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const dx = (rand() - 0.5) * 65;
    const dy = (rand() - 0.5) * 65;
    ctx.lineWidth = 1.4;
    bCtx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + dx, y + dy);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(cDiff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  cache.rockMap = map;
  cache.rockBump = bumpMap;
  return { map, bumpMap };
}

/**
 * Jaguar coat texture matching Reference #1: warm golden-ochre pelage with dark broken rosettes.
 */
export function getJaguarCoatTexture(): THREE.CanvasTexture | null {
  if (cache.jaguarCoatMap) return cache.jaguarCoatMap;
  const canvas = makeCanvas(512, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext("2d")!;
  const rand = pseudoRand(4419);

  // Golden-amber dorsal to pale cream ventral gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#c88632");
  grad.addColorStop(0.55, "#dfa047");
  grad.addColorStop(0.84, "#ebd0a0");
  grad.addColorStop(1, "#f3e5cc");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle fur grain
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(130,80,25,0.12)" : "rgba(255,235,195,0.1)";
    ctx.fillRect(rand() * 512, rand() * 512, 5, 1.5);
  }

  // Characteristic jaguar rosettes (broken black rings with central spots)
  const cols = 10;
  const rows = 9;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = (c + 0.5 + (rand() - 0.5) * 0.45) * (512 / cols);
      const cy = (r + 0.5 + (rand() - 0.5) * 0.45) * (512 / rows);
      const rad = 11 + rand() * 9;

      if (cy > 420) {
        // Belly solid dark spots
        ctx.fillStyle = "#1c140e";
        ctx.beginPath();
        ctx.arc(cx, cy, rad * 0.42, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      // Inner warm tawny patch inside rosette
      ctx.fillStyle = "#a86420";
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 0.72, 0, Math.PI * 2);
      ctx.fill();

      // Broken dark outer rosette segments
      ctx.strokeStyle = "#19120c";
      ctx.lineWidth = 4.2 + rand() * 2;
      const petals = 4 + Math.floor(rand() * 2);
      const baseAngle = rand() * Math.PI * 2;
      for (let p = 0; p < petals; p++) {
        const a0 = baseAngle + (p / petals) * Math.PI * 2 + 0.14;
        const a1 = a0 + (Math.PI * 2) / petals - 0.34;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, a0, a1);
        ctx.stroke();
      }

      // Central 1-2 dark jaguar spots inside ring
      ctx.fillStyle = "#19120c";
      ctx.beginPath();
      ctx.arc(cx + (rand() - 0.5) * 5, cy + (rand() - 0.5) * 5, 2.8 + rand() * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.jaguarCoatMap = tex;
  return tex;
}

/**
 * Capybara coarse brown pelage texture matching Reference #3.
 */
export function getCapybaraFurTexture(): THREE.CanvasTexture | null {
  if (cache.capybaraFurMap) return cache.capybaraFurMap;
  const canvas = makeCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext("2d")!;
  const rand = pseudoRand(3118);

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#9e7550");
  grad.addColorStop(0.55, "#b3875e");
  grad.addColorStop(1, "#7c5b3d");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Coarse bristled hair strokes
  for (let i = 0; i < 1600; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const len = 5 + rand() * 9;
    ctx.strokeStyle =
      rand() > 0.45 ? "rgba(76, 52, 32, 0.34)" : "rgba(210, 174, 132, 0.28)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rand() - 0.5) * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.capybaraFurMap = tex;
  return tex;
}

/**
 * Blue Morpho butterfly wing texture matching Reference #4:
 * Iridescent cerulean-to-cobalt gradient, dark scalloped border, white marginal spots, wing veins.
 */
export function getMorphoWingTexture(): THREE.CanvasTexture | null {
  if (cache.morphoWingMap) return cache.morphoWingMap;
  const canvas = makeCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 256);

  // Draw right-wing silhouette filling [0..256, 0..256] (inner hinge on left x=8)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(10, 118);
  ctx.bezierCurveTo(60, 16, 195, 10, 240, 56);
  ctx.bezierCurveTo(250, 102, 218, 134, 182, 146);
  ctx.bezierCurveTo(214, 168, 200, 238, 112, 242);
  ctx.bezierCurveTo(52, 242, 18, 198, 10, 140);
  ctx.closePath();

  // Dark velvety outer margin
  ctx.fillStyle = "#161217";
  ctx.fill();
  ctx.clip();

  // Iridescent Morpho blue core
  const blueGrad = ctx.createRadialGradient(42, 132, 10, 128, 128, 185);
  blueGrad.addColorStop(0, "#1d4ed8");
  blueGrad.addColorStop(0.32, "#0ea5e9");
  blueGrad.addColorStop(0.68, "#38bdf8");
  blueGrad.addColorStop(0.84, "#0284c7");
  blueGrad.addColorStop(0.95, "#161217");
  ctx.fillStyle = blueGrad;
  ctx.beginPath();
  ctx.moveTo(10, 120);
  ctx.bezierCurveTo(55, 42, 170, 34, 210, 74);
  ctx.bezierCurveTo(214, 110, 185, 132, 155, 142);
  ctx.bezierCurveTo(182, 166, 164, 216, 98, 222);
  ctx.bezierCurveTo(46, 222, 18, 188, 10, 140);
  ctx.closePath();
  ctx.fill();

  // Fine dark wing veins
  ctx.strokeStyle = "rgba(15, 23, 42, 0.58)";
  ctx.lineWidth = 2;
  const veins: Array<[number, number, number, number]> = [
    [16, 115, 196, 62],
    [18, 122, 212, 92],
    [18, 128, 186, 122],
    [18, 144, 174, 165],
    [18, 150, 148, 204],
    [18, 156, 96, 218],
  ];
  for (const [x1, y1, x2, y2] of veins) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) * 0.5, (y1 + y2) * 0.5 - 6, x2, y2);
    ctx.stroke();
  }

  // White marginal spots along dark outer border
  ctx.fillStyle = "rgba(248, 250, 252, 0.88)";
  const spots: Array<[number, number]> = [
    [206, 52],
    [226, 70],
    [232, 94],
    [222, 116],
    [194, 168],
    [182, 194],
    [156, 218],
    [122, 230],
  ];
  for (const [sx, sy] of spots) {
    ctx.beginPath();
    ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.morphoWingMap = tex;
  return tex;
}

/**
 * Red-eyed tree frog skin texture matching Reference #5:
 * Vibrant lime-green dorsum with cobalt-blue flanks and yellow vertical bars.
 */
export function getFrogSkinTexture(): THREE.CanvasTexture | null {
  if (cache.frogSkinMap) return cache.frogSkinMap;
  const canvas = makeCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#4ec924");
  grad.addColorStop(0.48, "#56d42a");
  grad.addColorStop(0.56, "#1e6bd6");
  grad.addColorStop(0.84, "#257be8");
  grad.addColorStop(0.92, "#e5efd8");
  grad.addColorStop(1, "#e5efd8");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Yellow vertical flank stripes along blue band
  ctx.fillStyle = "#facc15";
  for (let i = 0; i < 6; i++) {
    const x = 36 + i * 36;
    ctx.beginPath();
    ctx.roundRect(x, 146, 10, 62, 5);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.frogSkinMap = tex;
  return tex;
}

/**
 * Toco Toucan beak gradient matching Reference #6:
 * Saffron-yellow base transitioning to rich orange-red with distinct black tip oval.
 */
export function getToucanBeakTexture(): THREE.CanvasTexture | null {
  if (cache.toucanBeakMap) return cache.toucanBeakMap;
  const canvas = makeCanvas(256, 128);
  if (!canvas) return null;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, "#fbbf24");
  grad.addColorStop(0.25, "#f97316");
  grad.addColorStop(0.75, "#ea580c");
  grad.addColorStop(0.84, "#dc2626");
  grad.addColorStop(0.86, "#141414");
  grad.addColorStop(1, "#141414");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Thin dark base collar line
  ctx.fillStyle = "#18181b";
  ctx.fillRect(0, 0, 8, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.toucanBeakMap = tex;
  return tex;
}

/**
 * Feathered multi-lobe cumulus cloud sprite with sunlit upper billow & soft atmospheric base shading.
 */
export function getCloudTexture(): THREE.CanvasTexture | null {
  if (cache.cloudMap) return cache.cloudMap;
  const canvas = makeCanvas(256, 160);
  if (!canvas) return null;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 160);

  const puffs: Array<{ x: number; y: number; r: number; shade: number; a: number }> = [
    { x: 128, y: 74, r: 58, shade: 255, a: 0.72 },
    { x: 86, y: 84, r: 44, shade: 250, a: 0.65 },
    { x: 170, y: 82, r: 46, shade: 250, a: 0.65 },
    { x: 56, y: 96, r: 32, shade: 242, a: 0.48 },
    { x: 200, y: 95, r: 34, shade: 242, a: 0.48 },
    { x: 108, y: 58, r: 38, shade: 255, a: 0.68 },
    { x: 148, y: 60, r: 36, shade: 255, a: 0.66 },
    // Soft cool-toned lower cloud belly
    { x: 128, y: 102, r: 52, shade: 226, a: 0.44 },
    { x: 90, y: 104, r: 38, shade: 224, a: 0.36 },
    { x: 166, y: 104, r: 38, shade: 224, a: 0.36 },
  ];

  for (const p of puffs) {
    const grad = ctx.createRadialGradient(p.x, p.y - p.r * 0.14, p.r * 0.1, p.x, p.y, p.r);
    grad.addColorStop(0, `rgba(${p.shade}, ${p.shade + 0 > 255 ? 255 : p.shade}, 255, ${p.a})`);
    grad.addColorStop(
      0.52,
      `rgba(${Math.max(210, p.shade - 10)}, ${Math.max(222, p.shade - 4)}, 250, ${p.a * 0.58})`
    );
    grad.addColorStop(1, "rgba(235, 244, 255, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.cloudMap = tex;
  return tex;
}
