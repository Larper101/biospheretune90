"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import {
  getRiverCenterX,
  getRiverHalfWidth,
  getTerrainHeight,
  seededRandom,
} from "@/lib/scene/terrainMath";
import {
  getBarkTextures,
  getBroadLeafTexture,
  getFernFrondTexture,
  getLeafClusterTexture,
} from "@/lib/scene/proceduralTextures";
import type { SpeciesId } from "@/types/ecosystem";

interface VegetationProps {
  heliconiaPopulation: number;
  plantHealth: number;
  waterAvailability: number;
  selectedSpeciesId: SpeciesId | null;
  onSelectSpecies: (id: SpeciesId) => void;
  quality: "balanced" | "high";
}

// Shared organic curved leaf blade geometry for palms, grasses, and Heliconia
function createCurvedBladeGeometry(length: number, width: number, curve: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, 2, 6);
  geo.translate(0, length / 2, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = y / length;
    const taper = Math.sin(Math.pow(t, 0.7) * Math.PI * 0.92);
    pos.setX(i, pos.getX(i) * (0.25 + taper * 0.85));
    pos.setZ(i, Math.pow(t, 1.75) * curve);
  }
  geo.computeVertexNormals();
  return geo;
}

function createGrassTuftGeometry(): THREE.BufferGeometry {
  const blades = [
    { rotY: 0, tiltX: 0.24, len: 0.62, wid: 0.065, curve: 0.2 },
    { rotY: 2.1, tiltX: 0.3, len: 0.54, wid: 0.055, curve: 0.18 },
    { rotY: 4.2, tiltX: 0.22, len: 0.58, wid: 0.06, curve: 0.22 },
  ];
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vertOffset = 0;

  for (const b of blades) {
    const g = createCurvedBladeGeometry(b.len, b.wid, b.curve);
    g.rotateX(b.tiltX);
    g.rotateY(b.rotY);
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i), p.getY(i), p.getZ(i));
      normals.push(n.getX(i), n.getY(i), n.getZ(i));
      uvs.push(uv.getX(i), uv.getY(i));
    }
    const idx = g.index!;
    for (let i = 0; i < idx.count; i++) {
      indices.push(idx.getX(i) + vertOffset);
    }
    vertOffset += p.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  merged.setIndex(indices);
  return merged;
}

function isNearCameraRay(px: number, pz: number, clearance: number): boolean {
  const ax = 12.5;
  const az = 14.6;
  const bx = 3.2;
  const bz = 2.0;
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  const t = Math.max(
    0,
    Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq)
  );
  return Math.hypot(px - (ax + t * abx), pz - (az + t * abz)) < clearance;
}

export function Vegetation({
  heliconiaPopulation,
  plantHealth,
  waterAvailability,
  selectedSpeciesId,
  onSelectSpecies,
  quality,
}: VegetationProps) {
  const trunkRef = useRef<THREE.InstancedMesh | null>(null);
  const buttressRef = useRef<THREE.InstancedMesh | null>(null);
  const branchRef = useRef<THREE.InstancedMesh | null>(null);
  const leafCardRef = useRef<THREE.InstancedMesh | null>(null);
  const bushCardRef = useRef<THREE.InstancedMesh | null>(null);
  const vineRef = useRef<THREE.InstancedMesh | null>(null);

  const palmTrunkRef = useRef<THREE.InstancedMesh | null>(null);
  const palmFrondRef = useRef<THREE.InstancedMesh | null>(null);

  const fernFrondRef = useRef<THREE.InstancedMesh | null>(null);
  const broadLeafRef = useRef<THREE.InstancedMesh | null>(null);
  const grassRef = useRef<THREE.InstancedMesh | null>(null);

  const barkTex = useMemo(() => getBarkTextures(), []);
  const leafClusterMap = useMemo(() => getLeafClusterTexture(), []);
  const fernFrondMap = useMemo(() => getFernFrondTexture(), []);
  const broadLeafMap = useMemo(() => getBroadLeafTexture(), []);

  const grassBladeGeo = useMemo(() => createGrassTuftGeometry(), []);
  const palmFrondGeo = useMemo(() => createCurvedBladeGeometry(2.3, 0.85, 0.95), []);
  const fernGeo = useMemo(() => createCurvedBladeGeometry(1.15, 0.54, 0.45), []);
  const broadLeafGeo = useMemo(() => createCurvedBladeGeometry(1.05, 0.72, 0.28), []);

  // 1. Canopy & Understory Trees (buttresses, branches, irregular leafy sprays, vines)
  const trees = useMemo(() => {
    const rand = seededRandom(8812);
    const list: Array<{
      x: number;
      y: number;
      z: number;
      height: number;
      trunkRadius: number;
      crownRadius: number;
      leanX: number;
      leanZ: number;
      rotY: number;
      hueShift: number;
      branchCount: number;
      isRiverLeaner: boolean;
    }> = [];

    // Background riverbank framing tree behind overhanging snag
    const heroX = getRiverCenterX(-6.2) + 5.2;
    list.push({
      x: heroX,
      y: getTerrainHeight(heroX, -6.2),
      z: -6.2,
      height: 6.4,
      trunkRadius: 0.42,
      crownRadius: 2.6,
      leanX: -0.14,
      leanZ: 0.04,
      rotY: 0.4,
      hueShift: 0.52,
      branchCount: 4,
      isRiverLeaner: true,
    });

    let attempts = 0;
    while (list.length < 126 && attempts < 2200) {
      attempts++;
      const x = (rand() - 0.5) * 82;
      const z = (rand() - 0.5) * 82;
      const riverDist = Math.abs(x - getRiverCenterX(z));
      const bankMin = Math.abs(z) > 22 ? 3.4 : 4.5;
      if (riverDist < bankMin) continue;
      // Keep camera foreground sightline, jaguar/capybara meadow & snag perches unobstructed
      if (isNearCameraRay(x, z, 3.8)) continue;
      if (Math.hypot(x - 0.6, z - 1.8) < 5.4) continue;
      if (Math.hypot(x + 2.0, z + 0.2) < 4.4) continue;
      if (Math.hypot(x - 4.6, z + 3.4) < 3.4) continue;
      if (Math.hypot(x + 4.2, z - 4.4) < 3.0) continue;
      const minSpacing = Math.hypot(x, z) > 15 ? 2.25 : 3.4;
      if (list.some((t) => Math.hypot(t.x - x, t.z - z) < minSpacing)) continue;

      const y = getTerrainHeight(x, z);
      const tier = rand();
      const height =
        tier < 0.28
          ? 3.6 + rand() * 1.8
          : tier < 0.78
            ? 5.6 + rand() * 3.2
            : 9.2 + rand() * 4.4;
      const trunkRadius =
        tier < 0.28
          ? 0.18 + rand() * 0.1
          : tier < 0.78
            ? 0.28 + rand() * 0.16
            : 0.44 + rand() * 0.2;
      const crownRadius =
        tier < 0.28
          ? 1.7 + rand() * 0.7
          : tier < 0.78
            ? 2.4 + rand() * 1.15
            : 3.3 + rand() * 1.15;

      list.push({
        x,
        y,
        z,
        height,
        trunkRadius,
        crownRadius,
        leanX: (rand() - 0.5) * 0.12,
        leanZ: (rand() - 0.5) * 0.12,
        rotY: rand() * Math.PI * 2,
        hueShift: rand(),
        branchCount: 4,
        isRiverLeaner: false,
      });
    }
    return list;
  }, []);

  // 2. Tropical Rainforest Palms
  const palms = useMemo(() => {
    const rand = seededRandom(4291);
    const list: Array<{
      x: number;
      y: number;
      z: number;
      height: number;
      lean: number;
      rotY: number;
    }> = [];
    for (let i = 0; i < 420 && list.length < 34; i++) {
      const x = (rand() - 0.5) * 62;
      const z = (rand() - 0.5) * 62;
      const riverDist = Math.abs(x - getRiverCenterX(z));
      if (riverDist < 3.6 || riverDist > 22) continue;
      if (isNearCameraRay(x, z, 3.8)) continue;
      if (Math.hypot(x - 0.8, z - 2.0) < 5.2) continue;
      if (Math.hypot(x + 2.0, z + 0.2) < 4.0) continue;
      if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < 2.2)) continue;
      list.push({
        x,
        y: getTerrainHeight(x, z),
        z,
        height: 3.2 + rand() * 3.6,
        lean: 0.08 + rand() * 0.16,
        rotY: rand() * Math.PI * 2,
      });
    }
    return list;
  }, [trees]);

  // 2b. Dense Tropical Understory Bushes & Riverbank Shrubs
  const bushes = useMemo(() => {
    const rand = seededRandom(5193);
    const list: Array<{
      x: number;
      y: number;
      z: number;
      scale: number;
      rotY: number;
      hue: number;
    }> = [];
    for (let i = 0; i < 520 && list.length < 118; i++) {
      const z = (rand() - 0.5) * 72;
      // Bias riverbanks & distant hillside horizon plus interior clearings
      const x =
        i % 3 === 0
          ? getRiverCenterX(z) + (rand() > 0.5 ? 1 : -1) * (3.1 + rand() * 5.8)
          : (rand() - 0.5) * 72;
      const riverDist = Math.abs(x - getRiverCenterX(z));
      if (riverDist < 3.05) continue;
      if (Math.hypot(x - 12.5, z - 14.6) < 3.4) continue;
      if (Math.hypot(x - 0.5, z - 1.5) < 3.2) continue;
      list.push({
        x,
        y: getTerrainHeight(x, z),
        z,
        scale: 0.72 + rand() * 0.65,
        rotY: rand() * Math.PI * 2,
        hue: rand(),
      });
    }
    return list;
  }, []);

  // 3. Multi-frond Pinnate Ferns (5 fronds per fern rosette)
  const ferns = useMemo(() => {
    const rand = seededRandom(3307);
    const count = quality === "high" ? 185 : 130;
    const list: Array<{ x: number; y: number; z: number; scale: number; rotY: number }> = [];
    for (let i = 0; i < count * 3 && list.length < count; i++) {
      const z = (rand() - 0.5) * 52;
      const x =
        i % 3 === 0
          ? getRiverCenterX(z) + (rand() > 0.5 ? 1 : -1) * (3.0 + rand() * 4.2)
          : (rand() - 0.5) * 52;
      if (Math.abs(x - getRiverCenterX(z)) < 2.95) continue;
      list.push({
        x,
        y: getTerrainHeight(x, z),
        z,
        scale: 0.72 + rand() * 0.7,
        rotY: rand() * Math.PI * 2,
      });
    }
    return list;
  }, [quality]);

  // 4. Broad Wet Elephant-Ear / Philodendron Leaves along Riverbanks (Frog Habitats!)
  const broadLeafClusters = useMemo(() => {
    const rand = seededRandom(6421);
    const list: Array<{
      x: number;
      y: number;
      z: number;
      scale: number;
      rotY: number;
    }> = [];
    for (let i = 0; i < 78; i++) {
      const z = i === 0 ? -1.2 : (rand() - 0.5) * 44;
      const side = i % 2 === 0 ? -1 : 1;
      const offset = getRiverHalfWidth(z, 78) + 0.14 + rand() * 2.1;
      const x = getRiverCenterX(z) + side * offset;
      list.push({
        x,
        y: getTerrainHeight(x, z),
        z,
        scale: 0.68 + rand() * 0.62,
        rotY: rand() * Math.PI * 2,
      });
    }
    return list;
  }, []);

  // 5. Forest Floor Grasses & Riverside Sedges
  const grasses = useMemo(() => {
    const rand = seededRandom(9941);
    const count = quality === "high" ? 1550 : 950;
    const list: Array<{
      x: number;
      y: number;
      z: number;
      scale: number;
      rotY: number;
      phase: number;
    }> = [];
    for (let i = 0; i < count * 2 && list.length < count; i++) {
      const x = (rand() - 0.5) * 54;
      const z = (rand() - 0.5) * 54;
      if (Math.abs(x - getRiverCenterX(z)) < 2.6) continue;
      list.push({
        x,
        y: getTerrainHeight(x, z),
        z,
        scale: 0.55 + rand() * 0.9,
        rotY: rand() * Math.PI * 2,
        phase: rand() * Math.PI * 2,
      });
    }
    return list;
  }, [quality]);

  const CARDS_PER_TREE = 16;
  const CARDS_PER_BUSH = 7;
  const BRANCHES_PER_TREE = 4;
  const BUTTRESSES_PER_TREE = 3;
  const FRONDS_PER_PALM = 8;
  const FRONDS_PER_FERN = 5;
  const LEAVES_PER_BROAD_CLUSTER = 4;

  // Populate trees, branches, buttresses, leafy canopies, shrubs, vines, palms, ferns & broadleaves
  useEffect(() => {
    const trunkM = trunkRef.current;
    const buttressM = buttressRef.current;
    const branchM = branchRef.current;
    const leafM = leafCardRef.current;
    const bushM = bushCardRef.current;
    const vineM = vineRef.current;
    const palmTM = palmTrunkRef.current;
    const palmFM = palmFrondRef.current;
    const fernM = fernFrondRef.current;
    const broadM = broadLeafRef.current;

    if (
      !trunkM ||
      !buttressM ||
      !branchM ||
      !leafM ||
      !bushM ||
      !vineM ||
      !palmTM ||
      !palmFM ||
      !fernM ||
      !broadM
    ) {
      return;
    }

    const rand = seededRandom(1409);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const healthT = Math.max(0.28, Math.min(1.12, plantHealth / 100));
    const moistureT = Math.max(0, Math.min(1, waterAvailability / 100));
    const foliageScale = 0.72 + healthT * 0.34;

    const baseLeaf = new THREE.Color("#63a354");
    const sunlitLeaf = new THREE.Color("#9fd976");
    const dryLeaf = new THREE.Color("#b09a60");

    trees.forEach((t, idx) => {
      // Tapered trunk
      dummy.position.set(t.x, t.y + t.height * 0.48, t.z);
      dummy.rotation.set(t.leanX, t.rotY, t.leanZ);
      dummy.scale.set(t.trunkRadius, t.height, t.trunkRadius);
      dummy.updateMatrix();
      trunkM.setMatrixAt(idx, dummy.matrix);

      // 3 Buttress root fins at base
      for (let b = 0; b < BUTTRESSES_PER_TREE; b++) {
        const ang = t.rotY + (b / BUTTRESSES_PER_TREE) * Math.PI * 2;
        const bx = t.x + Math.cos(ang) * t.trunkRadius * 0.95;
        const bz = t.z + Math.sin(ang) * t.trunkRadius * 0.95;
        dummy.position.set(bx, t.y + 0.55 * t.trunkRadius * 2.2, bz);
        dummy.rotation.set(0, -ang, 0.36);
        dummy.scale.set(
          t.trunkRadius * 0.35,
          t.trunkRadius * 3.1,
          t.trunkRadius * 1.4
        );
        dummy.updateMatrix();
        buttressM.setMatrixAt(idx * BUTTRESSES_PER_TREE + b, dummy.matrix);
      }

      // Upper trunk top coordinates
      const topX = t.x + Math.sin(t.leanZ) * -t.height * 0.55;
      const topZ = t.z + Math.sin(t.leanX) * t.height * 0.55;
      const topY = t.y + t.height * 0.84;

      // 4 Primary angled branches
      for (let br = 0; br < BRANCHES_PER_TREE; br++) {
        const ang = t.rotY + (br / BRANCHES_PER_TREE) * Math.PI * 2 + rand() * 0.4;
        const len = t.crownRadius * (0.72 + rand() * 0.35);
        const tilt = 0.72 + rand() * 0.3;
        dummy.position.set(
          topX + Math.cos(ang) * len * 0.45,
          topY + Math.cos(tilt) * len * 0.42,
          topZ + Math.sin(ang) * len * 0.45
        );
        dummy.rotation.set(
          Math.sin(ang) * tilt,
          0,
          -Math.cos(ang) * tilt
        );
        dummy.scale.set(t.trunkRadius * 0.36, len, t.trunkRadius * 0.36);
        dummy.updateMatrix();
        branchM.setMatrixAt(idx * BRANCHES_PER_TREE + br, dummy.matrix);
      }

      // 14 Irregular overlapping botanical leaf-card sprays forming realistic layered crown
      for (let lc = 0; lc < CARDS_PER_TREE; lc++) {
        const phi = (lc / CARDS_PER_TREE) * Math.PI * 2 + t.rotY;
        const ring = lc < 6 ? 0.88 : lc < 11 ? 0.52 : 0.16;
        const lift = lc < 6 ? -0.15 : lc < 11 ? 0.48 : 0.95;
        const rad = t.crownRadius * ring * (0.8 + rand() * 0.38);
        const cardScale =
          (1.65 + t.crownRadius * 0.55 + rand() * 0.65) * foliageScale;

        dummy.position.set(
          topX + Math.cos(phi) * rad,
          topY + lift * t.crownRadius * 0.68 + (rand() - 0.5) * 0.4,
          topZ + Math.sin(phi) * rad
        );
        dummy.rotation.set(
          (rand() - 0.5) * 0.85,
          rand() * Math.PI * 2,
          (rand() - 0.5) * 0.85
        );
        dummy.scale.set(cardScale, cardScale * (0.85 + rand() * 0.25), cardScale);
        dummy.updateMatrix();
        const cardIdx = idx * CARDS_PER_TREE + lc;
        leafM.setMatrixAt(cardIdx, dummy.matrix);

        color
          .copy(baseLeaf)
          .lerp(sunlitLeaf, (lc / CARDS_PER_TREE) * 0.72 * moistureT + rand() * 0.22)
          .lerp(dryLeaf, Math.max(0, 1 - healthT) * 0.7);
        leafM.setColorAt(cardIdx, color);
      }

      // Hanging liana vine on each tree
      const vineAng = t.rotY + 1.2;
      const vineLen = 1.6 + rand() * 2.4;
      dummy.position.set(
        topX + Math.cos(vineAng) * t.crownRadius * 0.62,
        topY - vineLen * 0.5,
        topZ + Math.sin(vineAng) * t.crownRadius * 0.62
      );
      dummy.rotation.set(0.03, 0, 0.04);
      dummy.scale.set(0.025, vineLen, 0.025);
      dummy.updateMatrix();
      vineM.setMatrixAt(idx, dummy.matrix);
    });

    trunkM.instanceMatrix.needsUpdate = true;
    buttressM.instanceMatrix.needsUpdate = true;
    branchM.instanceMatrix.needsUpdate = true;
    leafM.instanceMatrix.needsUpdate = true;
    vineM.instanceMatrix.needsUpdate = true;
    if (leafM.instanceColor) leafM.instanceColor.needsUpdate = true;

    // Palms
    palms.forEach((p, idx) => {
      dummy.position.set(p.x, p.y + p.height * 0.5, p.z);
      dummy.rotation.set(p.lean * 0.4, p.rotY, p.lean);
      dummy.scale.set(0.14, p.height, 0.14);
      dummy.updateMatrix();
      palmTM.setMatrixAt(idx, dummy.matrix);

      const crownX = p.x - Math.sin(p.lean) * p.height * 0.48;
      const crownY = p.y + p.height * 0.96;
      const crownZ = p.z + Math.sin(p.lean * 0.4) * p.height * 0.48;

      for (let f = 0; f < FRONDS_PER_PALM; f++) {
        const yaw = p.rotY + (f / FRONDS_PER_PALM) * Math.PI * 2;
        dummy.position.set(crownX, crownY, crownZ);
        dummy.rotation.set(0, yaw, 0);
        dummy.rotateX(0.65 + (f % 2) * 0.22);
        dummy.scale.setScalar((0.85 + (f % 3) * 0.12) * foliageScale);
        dummy.updateMatrix();
        const fi = idx * FRONDS_PER_PALM + f;
        palmFM.setMatrixAt(fi, dummy.matrix);
        color
          .set("#9ec27e")
          .lerp(new THREE.Color("#c0de9c"), (f % 3) * 0.2)
          .lerp(dryLeaf, Math.max(0, 1 - healthT) * 0.65);
        palmFM.setColorAt(fi, color);
      }
    });
    palmTM.instanceMatrix.needsUpdate = true;
    palmFM.instanceMatrix.needsUpdate = true;
    if (palmFM.instanceColor) palmFM.instanceColor.needsUpdate = true;

    // Pinnate Ferns (5 arched fronds per cluster)
    ferns.forEach((f, idx) => {
      for (let b = 0; b < FRONDS_PER_FERN; b++) {
        const yaw = f.rotY + (b / FRONDS_PER_FERN) * Math.PI * 2 + (b % 2) * 0.18;
        dummy.position.set(f.x, f.y + 0.04, f.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.rotateX(0.74 + (b % 2) * 0.18);
        dummy.scale.setScalar(f.scale * foliageScale);
        dummy.updateMatrix();
        const fi = idx * FRONDS_PER_FERN + b;
        fernM.setMatrixAt(fi, dummy.matrix);
        color
          .set("#99c27c")
          .lerp(new THREE.Color("#bfdf9a"), (b % 3) * 0.2 * moistureT)
          .lerp(dryLeaf, Math.max(0, 1 - healthT) * 0.68);
        fernM.setColorAt(fi, color);
      }
    });
    fernM.instanceMatrix.needsUpdate = true;
    if (fernM.instanceColor) fernM.instanceColor.needsUpdate = true;

    // Broad Tropical Leaves along Riverbanks
    broadLeafClusters.forEach((bl, idx) => {
      for (let l = 0; l < LEAVES_PER_BROAD_CLUSTER; l++) {
        const yaw = bl.rotY + (l / LEAVES_PER_BROAD_CLUSTER) * Math.PI * 2;
        dummy.position.set(bl.x, bl.y + 0.12, bl.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.rotateX(1.02 + (l % 2) * 0.16);
        dummy.scale.setScalar(bl.scale * foliageScale);
        dummy.updateMatrix();
        const bi = idx * LEAVES_PER_BROAD_CLUSTER + l;
        broadM.setMatrixAt(bi, dummy.matrix);
        color
          .set("#98bf7c")
          .lerp(new THREE.Color("#bddb9a"), (l % 3) * 0.18)
          .lerp(dryLeaf, Math.max(0, 1 - healthT) * 0.6);
        broadM.setColorAt(bi, color);
      }
    });
    broadM.instanceMatrix.needsUpdate = true;
    if (broadM.instanceColor) broadM.instanceColor.needsUpdate = true;

    // Understory Leafy Rainforest Shrubs & Bushes
    const shrubBase = new THREE.Color("#56964a");
    const shrubTip = new THREE.Color("#96d46c");
    bushes.forEach((bu, idx) => {
      for (let c = 0; c < CARDS_PER_BUSH; c++) {
        const ang = bu.rotY + (c / CARDS_PER_BUSH) * Math.PI * 2 + rand() * 0.4;
        const dist = (c === 0 ? 0.08 : 0.35 + rand() * 0.35) * bu.scale;
        const height = (c === 0 ? 0.56 : 0.32 + rand() * 0.25) * bu.scale;
        const cardS = (1.15 + rand() * 0.45) * bu.scale * foliageScale;

        dummy.position.set(
          bu.x + Math.cos(ang) * dist,
          bu.y + height,
          bu.z + Math.sin(ang) * dist
        );
        dummy.rotation.set(
          (rand() - 0.5) * 0.85,
          ang + rand() * 0.9,
          (rand() - 0.5) * 0.75
        );
        dummy.scale.set(cardS, cardS * 0.85, cardS);
        dummy.updateMatrix();
        const bi = idx * CARDS_PER_BUSH + c;
        bushM.setMatrixAt(bi, dummy.matrix);
        color
          .copy(shrubBase)
          .lerp(shrubTip, (bu.hue * 0.55 + c / CARDS_PER_BUSH * 0.45) * moistureT)
          .lerp(dryLeaf, Math.max(0, 1 - healthT) * 0.65);
        bushM.setColorAt(bi, color);
      }
    });
    bushM.instanceMatrix.needsUpdate = true;
    if (bushM.instanceColor) bushM.instanceColor.needsUpdate = true;
  }, [trees, palms, bushes, ferns, broadLeafClusters, plantHealth, waterAvailability]);

  // Grass wind sway
  const grassDummy = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    const mesh = grassRef.current;
    if (!mesh) return;
    const c = new THREE.Color();
    const healthT = Math.max(0.25, Math.min(1, plantHealth / 100));
    grasses.forEach((g, idx) => {
      grassDummy.position.set(g.x, g.y, g.z);
      grassDummy.rotation.set(0, g.rotY, 0);
      grassDummy.scale.set(g.scale, g.scale * (0.65 + healthT * 0.35), g.scale);
      grassDummy.updateMatrix();
      mesh.setMatrixAt(idx, grassDummy.matrix);
      c.set("#367d30")
        .lerp(new THREE.Color("#6cb54a"), (idx % 5) * 0.14)
        .lerp(new THREE.Color("#8f7c38"), (1 - healthT) * 0.65);
      mesh.setColorAt(idx, c);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [grasses, grassDummy, plantHealth]);

  useFrame(({ clock }) => {
    const mesh = grassRef.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    const healthScale = 0.65 + Math.max(0.25, Math.min(1, plantHealth / 100)) * 0.35;
    for (let i = 0; i < grasses.length; i++) {
      const g = grasses[i];
      const sway = Math.sin(t * 1.45 + g.phase + g.x * 0.22) * 0.14;
      grassDummy.position.set(g.x, g.y, g.z);
      grassDummy.rotation.set(sway * 0.45, g.rotY, sway);
      grassDummy.scale.set(g.scale, g.scale * healthScale, g.scale);
      grassDummy.updateMatrix();
      mesh.setMatrixAt(i, grassDummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  // Sculpted Heliconia Rostrata Flowering Clusters
  const flowerClusters = useMemo(() => {
    const rand = seededRandom(5523);
    const list: Array<{
      x: number;
      y: number;
      z: number;
      rotY: number;
      scale: number;
      isHero: boolean;
    }> = [];
    const heroZ = 3.4;
    const heroBankX = getRiverCenterX(heroZ) - 4.8;
    list.push({
      x: heroBankX,
      y: getTerrainHeight(heroBankX, heroZ),
      z: heroZ,
      rotY: 0.5,
      scale: 1.25,
      isHero: true,
    });
    for (let i = 0; i < 120 && list.length < 38; i++) {
      const x = (rand() - 0.5) * 32;
      const z = (rand() - 0.5) * 32;
      if (Math.abs(x - getRiverCenterX(z)) < 4.2) continue;
      if (Math.hypot(x - heroBankX, z - heroZ) < 1.5) continue;
      list.push({
        x,
        y: getTerrainHeight(x, z),
        z,
        rotY: rand() * Math.PI * 2,
        scale: 0.85 + rand() * 0.45,
        isHero: false,
      });
    }
    return list;
  }, []);

  const activeFlowerCount = Math.max(
    0,
    Math.min(flowerClusters.length, Math.round((heliconiaPopulation / 280) * 24))
  );

  const handleSelectFlowers = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelectSpecies("heliconia");
  };

  return (
    <group>
      {/* Furrowed Tree Trunks */}
      <instancedMesh
        ref={trunkRef}
        args={[undefined, undefined, trees.length]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.38, 0.9, 1, 10]} />
        <meshStandardMaterial
          color="#bda284"
          map={barkTex.map}
          bumpMap={barkTex.bumpMap}
          bumpScale={0.14}
          roughness={0.94}
        />
      </instancedMesh>

      {/* Buttress Roots */}
      <instancedMesh
        ref={buttressRef}
        args={[undefined, undefined, trees.length * BUTTRESSES_PER_TREE]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#aa8f73"
          map={barkTex.map}
          roughness={0.95}
        />
      </instancedMesh>

      {/* Primary Upper Tree Limbs */}
      <instancedMesh
        ref={branchRef}
        args={[undefined, undefined, trees.length * BRANCHES_PER_TREE]}
        castShadow
      >
        <cylinderGeometry args={[0.28, 0.62, 1, 7]} />
        <meshStandardMaterial color="#b09476" map={barkTex.map} roughness={0.92} />
      </instancedMesh>

      {/* Alpha-Cutout Tropical Canopy Leaf Sprays (Airy Organic Crowns) */}
      <instancedMesh
        ref={leafCardRef}
        args={[undefined, undefined, trees.length * CARDS_PER_TREE]}
        castShadow
        receiveShadow
      >
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial
          map={leafClusterMap}
          alphaTest={0.38}
          side={THREE.DoubleSide}
          roughness={0.76}
        />
      </instancedMesh>

      {/* Dense Rainforest Shrubs & Understory Bushes */}
      <instancedMesh
        ref={bushCardRef}
        args={[undefined, undefined, bushes.length * CARDS_PER_BUSH]}
        castShadow
        receiveShadow
      >
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial
          map={leafClusterMap}
          alphaTest={0.36}
          side={THREE.DoubleSide}
          roughness={0.74}
        />
      </instancedMesh>

      {/* Hanging Liana Vines */}
      <instancedMesh
        ref={vineRef}
        args={[undefined, undefined, trees.length]}
      >
        <cylinderGeometry args={[0.8, 0.6, 1, 5]} />
        <meshStandardMaterial color="#3c522c" roughness={0.9} />
      </instancedMesh>

      {/* Rainforest Palm Trunks */}
      <instancedMesh
        ref={palmTrunkRef}
        args={[undefined, undefined, palms.length]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.62, 1.0, 1, 8]} />
        <meshStandardMaterial color="#b89e82" map={barkTex.map} roughness={0.92} />
      </instancedMesh>

      {/* Arching Palm Fronds */}
      <instancedMesh
        ref={palmFrondRef}
        args={[palmFrondGeo, undefined, palms.length * FRONDS_PER_PALM]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          map={fernFrondMap}
          alphaTest={0.35}
          side={THREE.DoubleSide}
          roughness={0.68}
        />
      </instancedMesh>

      {/* Pinnate Forest Ferns */}
      <instancedMesh
        ref={fernFrondRef}
        args={[fernGeo, undefined, ferns.length * FRONDS_PER_FERN]}
        receiveShadow
      >
        <meshStandardMaterial
          map={fernFrondMap}
          alphaTest={0.36}
          side={THREE.DoubleSide}
          roughness={0.72}
        />
      </instancedMesh>

      {/* Broad Riverside Elephant-Ear Leaves */}
      <instancedMesh
        ref={broadLeafRef}
        args={[broadLeafGeo, undefined, broadLeafClusters.length * LEAVES_PER_BROAD_CLUSTER]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          map={broadLeafMap}
          alphaTest={0.35}
          side={THREE.DoubleSide}
          roughness={0.42}
          metalness={0.04}
        />
      </instancedMesh>

      {/* Swaying Ground Grass & Sedges */}
      <instancedMesh
        ref={grassRef}
        args={[grassBladeGeo, undefined, grasses.length]}
      >
        <meshStandardMaterial side={THREE.DoubleSide} roughness={0.78} />
      </instancedMesh>

      {/* Sculpted Hanging Heliconia Rostrata Flowering Clusters */}
      <group>
        {flowerClusters.slice(0, activeFlowerCount).map((fl, idx) => (
          <group
            key={idx}
            position={[fl.x, fl.y, fl.z]}
            rotation={[0, fl.rotY, 0]}
            scale={fl.scale}
            onClick={handleSelectFlowers}
            onPointerOver={() => {
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              document.body.style.cursor = "auto";
            }}
          >
            {/* Paddle Banana-Style Heliconia Foliage */}
            {[0, 2.1, 4.2].map((ang, li) => (
              <mesh
                key={li}
                geometry={broadLeafGeo}
                position={[0, 0.04, 0]}
                rotation={[0.58 + li * 0.06, ang, 0]}
                scale={[0.85, 0.95, 0.85]}
                castShadow
              >
                <meshStandardMaterial
                  map={broadLeafMap}
                  color="#8ab86c"
                  alphaTest={0.35}
                  side={THREE.DoubleSide}
                  roughness={0.62}
                />
              </mesh>
            ))}

            {/* Slender Arching Inflorescence Stalk */}
            <mesh position={[0.04, 0.52, 0]} rotation={[0.12, 0, -0.14]} castShadow>
              <cylinderGeometry args={[0.018, 0.032, 1.04, 6]} />
              <meshStandardMaterial color="#4b7b32" roughness={0.65} />
            </mesh>

            {/* Alternating Scarlet & Gold Lobster-Claw Bracts */}
            {[
              { y: 0.92, side: 1 },
              { y: 0.8, side: -1 },
              { y: 0.68, side: 1 },
              { y: 0.56, side: -1 },
            ].map((b, bi) => (
              <group
                key={bi}
                position={[0.08 + b.side * 0.07, b.y, 0]}
                rotation={[0, 0, b.side * -0.92]}
              >
                <mesh scale={[0.7, 1.45, 0.55]} castShadow>
                  <capsuleGeometry args={[0.048, 0.14, 4, 7]} />
                  <meshStandardMaterial
                    color="#d93829"
                    emissive="#991b1b"
                    emissiveIntensity={selectedSpeciesId === "heliconia" ? 0.65 : 0.1}
                    roughness={0.38}
                  />
                </mesh>
                <mesh position={[0, 0.12, 0]} scale={[0.55, 0.75, 0.45]}>
                  <coneGeometry args={[0.042, 0.1, 6]} />
                  <meshStandardMaterial color="#eab308" roughness={0.38} />
                </mesh>
              </group>
            ))}

            {fl.isHero && selectedSpeciesId === "heliconia" && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
                <ringGeometry args={[0.85, 0.98, 28]} />
                <meshBasicMaterial color="#ec4899" transparent opacity={0.9} />
              </mesh>
            )}
          </group>
        ))}
      </group>
    </group>
  );
}
