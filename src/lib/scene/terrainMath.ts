/**
 * Shared deterministic terrain and river geometry utilities so terrain vertices,
 * the flowing river surface, vegetation instances, rocks, logs, and wildlife
 * align cleanly on the rainforest basin floor.
 */

export function getRiverCenterX(z: number): number {
  return Math.sin(z * 0.115) * 4.4 + Math.cos(z * 0.055) * 1.4;
}

export function getRiverHalfWidth(z: number, waterAvailability = 78): number {
  const base = 2.6 + Math.sin(z * 0.17 + 0.8) * 0.55;
  const waterScale = 0.52 + (Math.max(5, Math.min(100, waterAvailability)) / 100) * 0.65;
  return base * waterScale;
}

function hash2D(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;

  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2D(x: number, z: number): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  for (let i = 0; i < 4; i++) {
    value += amplitude * (valueNoise2D(x * frequency, z * frequency) * 2 - 1);
    frequency *= 2.04;
    amplitude *= 0.5;
  }
  return value;
}

export function getTerrainHeight(x: number, z: number): number {
  const riverX = getRiverCenterX(z);
  const distToRiver = Math.abs(x - riverX);
  const channelHalfWidth = 3.1 + Math.sin(z * 0.17 + 0.8) * 0.45;

  // Natural rolling rainforest topography
  const baseHills = fbm2D(x * 0.048 + 4.2, z * 0.048 - 2.7) * 2.15;
  const microBumps = fbm2D(x * 0.19 - 1.5, z * 0.19 + 3.1) * 0.28;

  // Outer basin amphitheater rim rises softly near edges
  const radial = Math.hypot(x, z);
  const rim = Math.max(0, (radial - 18) * 0.18);

  let height = 0.72 + baseHills * 0.65 + microBumps + rim;

  // Smoothly carve river valley channel
  const bankBlend = Math.min(1, Math.max(0, (distToRiver - channelHalfWidth * 0.55) / 4.2));
  const smoothBank = bankBlend * bankBlend * (3 - 2 * bankBlend);
  const riverBed = -0.62 + microBumps * 0.25;

  height = riverBed + (height - riverBed) * smoothBank;
  return height;
}

export function getWaterSurfaceY(waterAvailability = 78): number {
  const normalized = Math.max(0, Math.min(100, waterAvailability)) / 100;
  return -0.26 + normalized * 0.34; // Ranges from -0.26 (drought) to +0.08 (monsoon)
}

export function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
