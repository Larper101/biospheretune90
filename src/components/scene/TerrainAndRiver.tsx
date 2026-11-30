"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import {
  fbm2D,
  getRiverCenterX,
  getRiverHalfWidth,
  getTerrainHeight,
  getWaterSurfaceY,
  seededRandom,
} from "@/lib/scene/terrainMath";
import {
  getBarkTextures,
  getRockTextures,
  getTerrainTextures,
} from "@/lib/scene/proceduralTextures";
import type { SpeciesId } from "@/types/ecosystem";

interface TerrainAndRiverProps {
  waterAvailability: number;
  rainfall: number;
  plantHealth: number;
  fungiPopulation: number;
  timeOfDay: number;
  selectedSpeciesId: SpeciesId | null;
  onSelectSpecies: (id: SpeciesId) => void;
}

function createAndPaintTerrainGeometry(
  plantHealth: number,
  waterAvailability: number
): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(82, 82, 112, 112);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, getTerrainHeight(pos.getX(i), pos.getZ(i)));
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  paintTerrainVertexColors(geo, plantHealth, waterAvailability);
  return geo;
}

function paintTerrainVertexColors(
  geo: THREE.BufferGeometry,
  plantHealth: number,
  waterAvailability: number
): void {
  const pos = geo.attributes.position;
  const colorAttr = geo.attributes.color as THREE.BufferAttribute | undefined;
  if (!pos || !colorAttr) return;

  const healthT = Math.max(0, Math.min(1, plantHealth / 100));
  const waterT = Math.max(0, Math.min(1, waterAvailability / 100));

  // Lush tropical green palette with organic moss, emerald meadow & subtle humid soil variation
  const lushMoss = new THREE.Color("#4f9440").lerp(
    new THREE.Color("#9e9454"),
    1 - healthT * 0.88
  );
  const sunlitMeadow = new THREE.Color("#6db352").lerp(
    new THREE.Color("#afa05b"),
    1 - healthT * 0.85
  );
  const humusFloor = new THREE.Color("#437c39").lerp(
    new THREE.Color("#8d7b52"),
    1 - healthT * 0.82
  );
  const loamSoil = new THREE.Color("#736044").lerp(
    new THREE.Color("#9b815b"),
    1 - waterT * 0.8
  );
  const sandyShore = new THREE.Color("#7e7454").lerp(
    new THREE.Color("#a8966e"),
    1 - waterT * 0.72
  );
  const mossyRidge = new THREE.Color("#4e8c43");
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const riverDist = Math.abs(x - getRiverCenterX(z));
    const n1 = fbm2D(x * 0.16 + 2.1, z * 0.16 - 1.3) * 0.5 + 0.5;
    const n2 = fbm2D(x * 0.42 - 3.4, z * 0.42 + 1.8) * 0.5 + 0.5;

    if (riverDist < 2.25) {
      tmp.copy(loamSoil).lerp(sandyShore, n2 * 0.55);
    } else if (riverDist < 3.95) {
      const bankMix = (riverDist - 2.25) / 1.7;
      tmp.copy(sandyShore).lerp(lushMoss, bankMix * (0.72 + n1 * 0.28));
    } else if (y > 2.45) {
      const ridgeMix = Math.min(1, (y - 2.45) / 2.2);
      tmp.copy(humusFloor).lerp(mossyRidge, ridgeMix * 0.72).lerp(sunlitMeadow, n1 * 0.28);
    } else {
      tmp.copy(humusFloor).lerp(lushMoss, n1 * 0.65).lerp(sunlitMeadow, n2 * 0.42);
      if (n2 < 0.24) {
        tmp.lerp(loamSoil, (0.24 - n2) * 2.1);
      }
    }

    colorAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
  }
  colorAttr.needsUpdate = true;
}

export function TerrainAndRiver({
  waterAvailability,
  rainfall,
  plantHealth,
  fungiPopulation,
  timeOfDay,
  selectedSpeciesId,
  onSelectSpecies,
}: TerrainAndRiverProps) {
  const riverMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const terrainMeshRef = useRef<THREE.Mesh | null>(null);

  const terrainTextures = useMemo(() => getTerrainTextures(), []);
  const barkTextures = useMemo(() => getBarkTextures(), []);
  const rockTextures = useMemo(() => getRockTextures(), []);

  useEffect(() => {
    const mesh = terrainMeshRef.current;
    if (!mesh) return;
    if (!mesh.userData.terrainBuilt) {
      mesh.geometry = createAndPaintTerrainGeometry(
        plantHealth,
        waterAvailability
      );
      mesh.userData.terrainBuilt = true;
    } else {
      paintTerrainVertexColors(mesh.geometry, plantHealth, waterAvailability);
    }
  }, [plantHealth, waterAvailability]);

  // Curved organic river ribbon following river centerline
  const riverGeometry = useMemo(() => {
    const lengthSegs = 110;
    const widthSegs = 16;
    const zMin = -40;
    const zMax = 40;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let iz = 0; iz <= lengthSegs; iz++) {
      const v = iz / lengthSegs;
      const z = zMin + v * (zMax - zMin);
      const cx = getRiverCenterX(z);
      const halfW = getRiverHalfWidth(z, 84) + 1.15;

      for (let ix = 0; ix <= widthSegs; ix++) {
        const u = ix / widthSegs;
        const x = cx + (u - 0.5) * 2 * halfW;
        positions.push(x, 0, z);
        uvs.push(u, v * 14);
      }
    }

    const row = widthSegs + 1;
    for (let iz = 0; iz < lengthSegs; iz++) {
      for (let ix = 0; ix < widthSegs; ix++) {
        const a = iz * row + ix;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Organic Amazonian river shader with domain-warped fBm currents and Fresnel reflections
  const riverShaderArgs = useMemo(
    () => ({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uFlowSpeed: { value: 0.42 },
        uShallowColor: { value: new THREE.Color("#267063") },
        uDeepColor: { value: new THREE.Color("#0d363d") },
        uSkyReflect: { value: new THREE.Color("#93d4f7") },
        uNightFactor: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        uniform float uTime;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float swell = sin(pos.z * 0.85 - uTime * 1.8 + pos.x * 1.4) * 0.015
                      + cos(pos.z * 2.1 - uTime * 2.5 - pos.x * 1.9) * 0.009;
          pos.y += swell;
          vec4 worldPos = modelMatrix * vec4(pos, 1.0);
          vWorldPos = worldPos.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        uniform float uTime;
        uniform float uFlowSpeed;
        uniform vec3 uShallowColor;
        uniform vec3 uDeepColor;
        uniform vec3 uSkyReflect;
        uniform float uNightFactor;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p *= 2.05;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          float flow = uTime * uFlowSpeed;
          vec2 worldFlow = vec2(vWorldPos.x * 0.65, vWorldPos.z * 0.55 - flow * 1.15);

          float warp = fbm(worldFlow * 0.9 + vec2(0.0, flow * 0.4));
          float rippleA = fbm(worldFlow * 1.85 + vec2(warp * 1.6, -flow * 0.6));
          float rippleB = fbm(worldFlow * 3.1 - vec2(warp * 1.1, flow * 0.9));
          float surfaceDetail = rippleA * 0.6 + rippleB * 0.4;

          // Approximate perturbed surface normal for natural sunlight specular glints
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          vec3 surfNorm = normalize(vec3((rippleA - 0.5) * 0.42, 1.0, (rippleB - 0.5) * 0.42));
          float fresnel = pow(1.0 - max(dot(viewDir, surfNorm), 0.0), 3.2);

          vec3 sunDir = normalize(vec3(0.55, 0.72, 0.35));
          vec3 halfVec = normalize(sunDir + viewDir);
          float spec = pow(max(dot(surfNorm, halfVec), 0.0), 56.0) * (1.0 - uNightFactor * 0.75);

          float edgeDist = abs(vUv.x - 0.5) * 2.0;
          float depthMask = 1.0 - smoothstep(0.22, 0.96, edgeDist);
          float bankRipple = smoothstep(0.68, 0.92, edgeDist + (surfaceDetail - 0.5) * 0.22);

          vec3 waterCol = mix(uShallowColor, uDeepColor, depthMask * 0.85);
          waterCol = mix(waterCol, uSkyReflect * (1.0 - uNightFactor * 0.65), fresnel * 0.62);
          waterCol += vec3(0.98, 0.95, 0.82) * spec * 0.75;
          waterCol = mix(waterCol, vec3(0.75, 0.88, 0.84), bankRipple * 0.18 * (1.0 - uNightFactor * 0.5));

          float alpha = mix(0.42, 0.92, depthMask) * (1.0 - smoothstep(0.9, 1.0, edgeDist));
          gl_FragColor = vec4(waterCol, alpha);
        }
      `,
    }),
    []
  );

  useFrame((_, delta) => {
    const mat = riverMatRef.current;
    if (!mat) return;
    const dt = Math.min(delta, 0.05);
    mat.uniforms.uTime.value += dt;
    mat.uniforms.uFlowSpeed.value =
      0.34 + (rainfall / 100) * 0.45 + (waterAvailability / 100) * 0.22;
    const sunElevation = Math.sin(timeOfDay * Math.PI);
    const night = Math.max(0, Math.min(1, 1 - sunElevation * 1.6));
    mat.uniforms.uNightFactor.value = night;
    mat.uniforms.uSkyReflect.value.set(
      night > 0.5 ? "#35556e" : "#93d4f7"
    );
  });

  // Procedural riverbank boulders & wet river cobbles
  const rockMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const pebbleMeshRef = useRef<THREE.InstancedMesh | null>(null);

  const rockTransforms = useMemo(() => {
    const rand = seededRandom(4021);
    const items: Array<{
      pos: [number, number, number];
      scale: [number, number, number];
      rot: [number, number, number];
    }> = [];
    for (let i = 0; i < 62; i++) {
      const z = (rand() - 0.5) * 64;
      const riverX = getRiverCenterX(z);
      const side = rand() > 0.5 ? 1 : -1;
      const isMidStream = i % 9 === 0;
      const offset = isMidStream
        ? (rand() - 0.5) * 2.2
        : 2.1 + rand() * 3.8 + (i % 6 === 0 ? rand() * 9 : 0);
      const x = isMidStream ? riverX + offset : riverX + side * offset;
      const y = getTerrainHeight(x, z) - 0.06;
      const sx = 0.35 + rand() * 0.95;
      const sy = 0.22 + rand() * 0.48;
      const sz = 0.38 + rand() * 0.85;
      items.push({
        pos: [x, y, z],
        scale: [sx, sy, sz],
        rot: [rand() * 0.35, rand() * Math.PI * 2, rand() * 0.35],
      });
    }
    return items;
  }, []);

  const pebbleTransforms = useMemo(() => {
    const rand = seededRandom(7731);
    const items: Array<{
      pos: [number, number, number];
      scale: [number, number, number];
      rot: [number, number, number];
    }> = [];
    for (let i = 0; i < 95; i++) {
      const z = (rand() - 0.5) * 48;
      const riverX = getRiverCenterX(z);
      const side = rand() > 0.5 ? 1 : -1;
      const offset = 1.6 + rand() * 2.1;
      const x = riverX + side * offset;
      const y = getTerrainHeight(x, z) - 0.02;
      const s = 0.1 + rand() * 0.2;
      items.push({
        pos: [x, y, z],
        scale: [s * 1.3, s * 0.6, s],
        rot: [rand() * 0.2, rand() * Math.PI * 2, rand() * 0.2],
      });
    }
    return items;
  }, []);

  useEffect(() => {
    const mesh = rockMeshRef.current;
    if (mesh) {
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      rockTransforms.forEach((item, idx) => {
        dummy.position.set(...item.pos);
        dummy.scale.set(...item.scale);
        dummy.rotation.set(...item.rot);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);
        const shade = 0.68 + (idx % 5) * 0.08;
        const mossy = idx % 2 === 0 ? 0.14 : 0.04;
        color.setRGB(0.52 * shade, (0.64 + mossy) * shade, 0.48 * shade);
        mesh.setColorAt(idx, color);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }

    const pMesh = pebbleMeshRef.current;
    if (pMesh) {
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      pebbleTransforms.forEach((item, idx) => {
        dummy.position.set(...item.pos);
        dummy.scale.set(...item.scale);
        dummy.rotation.set(...item.rot);
        dummy.updateMatrix();
        pMesh.setMatrixAt(idx, dummy.matrix);
        const shade = 0.68 + (idx % 4) * 0.08;
        color.setRGB(0.58 * shade, 0.56 * shade, 0.51 * shade);
        pMesh.setColorAt(idx, color);
      });
      pMesh.instanceMatrix.needsUpdate = true;
      if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
    }
  }, [rockTransforms, pebbleTransforms]);

  // Water lily pads floating gently in calm river eddies
  const lilyPads = useMemo(() => {
    const rand = seededRandom(5591);
    return Array.from({ length: 18 }).map((_, i) => {
      const z = -12 + i * 1.45 + (rand() - 0.5) * 0.6;
      const side = i % 2 === 0 ? -1 : 1;
      const x = getRiverCenterX(z) + side * (1.2 + rand() * 0.7);
      return {
        x,
        z,
        radius: 0.22 + rand() * 0.16,
        rot: rand() * Math.PI * 2,
      };
    });
  }, []);

  const waterY = getWaterSurfaceY(waterAvailability);
  const waterScaleX = 0.68 + (waterAvailability / 100) * 0.4;

  return (
    <group>
      {/* Textured Organic Rainforest Terrain */}
      <mesh ref={terrainMeshRef} receiveShadow>
        <meshStandardMaterial
          vertexColors
          map={terrainTextures.map}
          bumpMap={terrainTextures.bumpMap}
          bumpScale={0.14}
          roughness={0.94}
          metalness={0.02}
        />
      </mesh>

      {/* Flowing Domain-Warped Rainforest River */}
      <mesh
        geometry={riverGeometry}
        position={[0, waterY, 0]}
        scale={[waterScaleX, 1, 1]}
      >
        <shaderMaterial ref={riverMatRef} args={[riverShaderArgs]} />
      </mesh>

      {/* Calm Eddy Lily Pads & Amazonian Water-Lily Blossoms */}
      <group position={[0, waterY + 0.02, 0]}>
        {lilyPads.map((pad, idx) => (
          <group key={idx} position={[pad.x, 0, pad.z]} rotation={[0, pad.rot, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <circleGeometry args={[pad.radius, 12, 0.25, Math.PI * 1.84]} />
              <meshStandardMaterial
                color={idx % 3 === 0 ? "#487c3a" : "#366831"}
                roughness={0.58}
                side={THREE.DoubleSide}
              />
            </mesh>
            {idx % 4 === 1 && (
              <group position={[0.04, 0.025, 0.02]}>
                <mesh rotation={[-0.25, 0.2, 0]}>
                  <coneGeometry args={[0.085, 0.09, 6]} />
                  <meshStandardMaterial color="#fce7f3" roughness={0.5} />
                </mesh>
                <mesh position={[0, 0.025, 0]}>
                  <sphereGeometry args={[0.032, 6, 6]} />
                  <meshStandardMaterial color="#f59e0b" roughness={0.45} />
                </mesh>
              </group>
            )}
          </group>
        ))}
      </group>

      {/* Riverbank Boulders & Mossy Stones */}
      <instancedMesh
        ref={rockMeshRef}
        args={[undefined, undefined, rockTransforms.length]}
        castShadow
        receiveShadow
      >
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial
          map={rockTextures.map}
          bumpMap={rockTextures.bumpMap}
          bumpScale={0.14}
          roughness={0.92}
          metalness={0.03}
          flatShading
        />
      </instancedMesh>

      {/* Shoreline Cobbles & Pebbles */}
      <instancedMesh
        ref={pebbleMeshRef}
        args={[undefined, undefined, pebbleTransforms.length]}
        receiveShadow
      >
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial
          map={rockTextures.map}
          roughness={0.82}
          metalness={0.04}
        />
      </instancedMesh>

      {/* Fallen Mossy Timber + Shelf Fungi Habitat (Clickable Decomposers) */}
      <DecomposerLogs
        fungiPopulation={fungiPopulation}
        timeOfDay={timeOfDay}
        isSelected={selectedSpeciesId === "fungi-decomposers"}
        onSelect={() => onSelectSpecies("fungi-decomposers")}
        barkMap={barkTextures.map}
        barkBump={barkTextures.bumpMap}
      />
    </group>
  );
}

function DecomposerLogs({
  fungiPopulation,
  timeOfDay,
  isSelected,
  onSelect,
  barkMap,
  barkBump,
}: {
  fungiPopulation: number;
  timeOfDay: number;
  isSelected: boolean;
  onSelect: () => void;
  barkMap: THREE.CanvasTexture | null;
  barkBump: THREE.CanvasTexture | null;
}) {
  const glowRef = useRef<THREE.Group | null>(null);
  const logY1 = getTerrainHeight(6.8, -4.4);
  const logY2 = getTerrainHeight(-8.6, 8.2);
  const visibleClusters = Math.max(
    0,
    Math.min(14, Math.round((fungiPopulation / 140) * 10))
  );

  const sunElev = Math.sin(timeOfDay * Math.PI);
  const nightGlow = Math.max(0.18, 1.0 - sunElev * 0.85);

  useFrame(({ clock }) => {
    if (!glowRef.current) return;
    const pulse = 1 + Math.sin(clock.elapsedTime * 1.8) * 0.035;
    glowRef.current.scale.setScalar(pulse);
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect();
  };

  return (
    <group>
      {/* Primary Fallen Rainforest Trunk with Root Flare & Broken Limb */}
      <group
        position={[6.8, logY1 + 0.24, -4.4]}
        rotation={[0.04, 0.65, Math.PI / 2 - 0.06]}
        onClick={handleClick}
        onPointerOver={() => {
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      >
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.32, 0.48, 4.6, 12]} />
          <meshStandardMaterial
            color="#8a7054"
            map={barkMap}
            bumpMap={barkBump}
            bumpScale={0.12}
            roughness={0.94}
          />
        </mesh>
        {/* Broken branch stub */}
        <mesh position={[0.45, -0.7, 0.25]} rotation={[0.35, 0, -0.72]} castShadow>
          <cylinderGeometry args={[0.08, 0.16, 1.15, 8]} />
          <meshStandardMaterial color="#7d6449" map={barkMap} roughness={0.95} />
        </mesh>
        {/* Natural Moss Cushions */}
        <mesh position={[0.24, 0.35, 0.12]} scale={[0.75, 1.35, 0.9]}>
          <sphereGeometry args={[0.32, 10, 8]} />
          <meshStandardMaterial color="#4b833c" roughness={0.9} />
        </mesh>
        <mesh position={[0.21, -0.9, -0.08]} scale={[0.7, 1.1, 0.85]}>
          <sphereGeometry args={[0.28, 10, 8]} />
          <meshStandardMaterial color="#589444" roughness={0.9} />
        </mesh>
      </group>

      {/* Secondary Fallen Mossy Branch near West Clearing */}
      <group
        position={[-8.6, logY2 + 0.2, 8.2]}
        rotation={[-0.03, -0.45, Math.PI / 2 + 0.05]}
        onClick={handleClick}
      >
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.24, 0.36, 3.6, 10]} />
          <meshStandardMaterial
            color="#82684d"
            map={barkMap}
            bumpMap={barkBump}
            bumpScale={0.1}
            roughness={0.95}
          />
        </mesh>
      </group>

      {/* Bracket Shelf Fungi & Woodland Mushrooms */}
      <group
        ref={glowRef}
        position={[6.8, logY1 + 0.54, -4.4]}
        onClick={handleClick}
        onPointerOver={() => {
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      >
        {Array.from({ length: visibleClusters }).map((_, i) => {
          const angle = i * 1.18;
          const dist = 0.18 + (i % 3) * 0.28;
          const x = Math.cos(angle) * dist;
          const z = (i - visibleClusters / 2) * 0.28;
          const y = 0.05 + (i % 2) * 0.11;
          const isShelf = i % 3 === 0;
          return (
            <group key={i} position={[x, y, z]} rotation={[0, angle, 0]}>
              {isShelf ? (
                <mesh scale={[1.2, 0.3, 0.9]} castShadow>
                  <cylinderGeometry args={[0.14, 0.08, 0.08, 9, 1, false, 0, Math.PI]} />
                  <meshStandardMaterial
                    color="#c4a47c"
                    emissive="#4ade80"
                    emissiveIntensity={nightGlow * (isSelected ? 0.95 : 0.28)}
                    roughness={0.65}
                  />
                </mesh>
              ) : (
                <>
                  <mesh position={[0, -0.06, 0]}>
                    <cylinderGeometry args={[0.018, 0.028, 0.16, 7]} />
                    <meshStandardMaterial color="#dfd6c5" roughness={0.7} />
                  </mesh>
                  <mesh scale={[1, 0.65, 1]}>
                    <sphereGeometry args={[0.09 + (i % 3) * 0.025, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
                    <meshStandardMaterial
                      color="#9fb8ad"
                      emissive="#34d399"
                      emissiveIntensity={nightGlow * (isSelected ? 1.3 : 0.45)}
                      roughness={0.45}
                    />
                  </mesh>
                </>
              )}
            </group>
          );
        })}
        {isSelected && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.35, 0]}>
            <ringGeometry args={[1.25, 1.42, 32]} />
            <meshBasicMaterial color="#a78bfa" transparent opacity={0.85} />
          </mesh>
        )}
      </group>
    </group>
  );
}
