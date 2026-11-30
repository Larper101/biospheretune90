"use client";

import { useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Html } from "@react-three/drei";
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
  getCapybaraFurTexture,
  getFrogSkinTexture,
  getJaguarCoatTexture,
  getLeafClusterTexture,
  getMorphoWingTexture,
  getToucanBeakTexture,
} from "@/lib/scene/proceduralTextures";
import type { SpeciesId, SpeciesState } from "@/types/ecosystem";

interface WildlifeProps {
  species: Record<SpeciesId, SpeciesState>;
  waterAvailability: number;
  selectedSpeciesId: SpeciesId | null;
  onSelectSpecies: (id: SpeciesId) => void;
  showLabels: boolean;
}

export function Wildlife({
  species,
  waterAvailability,
  selectedSpeciesId,
  onSelectSpecies,
  showLabels,
}: WildlifeProps) {
  const beeCount = Math.max(
    0,
    Math.min(24, Math.round((species["morpho-bees"].population / 180) * 15))
  );
  const birdCount = Math.max(
    0,
    Math.min(11, Math.round((species["canopy-birds"].population / 52) * 7))
  );
  const frogCount = Math.max(
    0,
    Math.min(14, Math.round((species["river-frogs"].population / 96) * 9))
  );
  const capyCount = Math.max(
    0,
    Math.min(8, Math.round((species.capybara.population / 64) * 4))
  );
  const jaguarCount = Math.max(
    0,
    Math.min(4, Math.round((species.jaguar.population / 14) * 2))
  );
  const invasiveCount =
    species["invasive-species"].population > 0
      ? Math.max(
          1,
          Math.min(7, Math.round(species["invasive-species"].population / 14))
        )
      : 0;

  return (
    <group>
      <MorphoAndBeesSwarm
        count={beeCount}
        selected={selectedSpeciesId === "morpho-bees"}
        onSelect={() => onSelectSpecies("morpho-bees")}
        showLabel={showLabels || selectedSpeciesId === "morpho-bees"}
        pop={species["morpho-bees"].population}
      />

      <MacawsAndToucans
        count={birdCount}
        selected={selectedSpeciesId === "canopy-birds"}
        onSelect={() => onSelectSpecies("canopy-birds")}
        showLabel={showLabels || selectedSpeciesId === "canopy-birds"}
        pop={species["canopy-birds"].population}
      />

      <RedEyedTreeFrogs
        count={frogCount}
        waterAvailability={waterAvailability}
        selected={selectedSpeciesId === "river-frogs"}
        onSelect={() => onSelectSpecies("river-frogs")}
        showLabel={showLabels || selectedSpeciesId === "river-frogs"}
        pop={species["river-frogs"].population}
      />

      <CapybaraHerd
        count={capyCount}
        selected={selectedSpeciesId === "capybara"}
        onSelect={() => onSelectSpecies("capybara")}
        showLabel={showLabels || selectedSpeciesId === "capybara"}
        pop={species.capybara.population}
      />

      <JaguarProwl
        count={jaguarCount}
        selected={selectedSpeciesId === "jaguar"}
        onSelect={() => onSelectSpecies("jaguar")}
        showLabel={showLabels || selectedSpeciesId === "jaguar"}
        pop={species.jaguar.population}
      />

      {invasiveCount > 0 && (
        <InvasiveMonitors
          count={invasiveCount}
          selected={selectedSpeciesId === "invasive-species"}
          onSelect={() => onSelectSpecies("invasive-species")}
          showLabel={showLabels || selectedSpeciesId === "invasive-species"}
          pop={species["invasive-species"].population}
        />
      )}
    </group>
  );
}

function SpeciesFloatBadge({
  name,
  pop,
  color,
}: {
  name: string;
  pop: number;
  color: string;
}) {
  return (
    <Html center distanceFactor={16} style={{ pointerEvents: "none" }}>
      <div className="whitespace-nowrap rounded-full border border-emerald-300/35 bg-[#08120e]/88 px-2.5 py-0.5 text-[11px] font-medium text-emerald-50 shadow-lg backdrop-blur-md">
        <span
          className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: color }}
        />
        {name} · <span className="font-mono-tabular text-emerald-300">{pop}</span>
      </div>
    </Html>
  );
}

/**
 * Blue Morpho Butterflies (Reference #4) + Orchid Bees fluttering around flowering plants.
 */
function MorphoAndBeesSwarm({
  count,
  selected,
  onSelect,
  showLabel,
  pop,
}: {
  count: number;
  selected: boolean;
  onSelect: () => void;
  showLabel: boolean;
  pop: number;
}) {
  const groupRefs = useRef<Array<THREE.Group | null>>([]);
  const leftWingRefs = useRef<Array<THREE.Mesh | null>>([]);
  const rightWingRefs = useRef<Array<THREE.Mesh | null>>([]);
  const morphoWingMap = useMemo(() => getMorphoWingTexture(), []);

  const seeds = useMemo(() => {
    const rand = seededRandom(1103);
    const result: Array<{
      cx: number;
      cz: number;
      rx: number;
      rz: number;
      speed: number;
      phase: number;
      baseY: number;
      scale: number;
      isBee: boolean;
    }> = [];
    let attempts = 0;
    while (result.length < 24 && attempts < 240) {
      attempts++;
      const idx = result.length;
      let cx: number;
      let cz: number;
      if (idx === 0) {
        cz = 3.4;
        cx = getRiverCenterX(3.4) - 4.9;
      } else if (idx === 1) {
        cz = 1.8;
        cx = getRiverCenterX(1.8) - 5.2;
      } else if (idx === 2) {
        cz = 3.2;
        cx = getRiverCenterX(3.2) + 5.1;
      } else {
        cx = (rand() - 0.5) * 24;
        cz = (rand() - 0.5) * 24;
        // Keep pollinators fluttering over flowering banks rather than open water
        if (Math.abs(cx - getRiverCenterX(cz)) < 5.1) continue;
      }
      result.push({
        cx,
        cz,
        rx: 0.45 + rand() * 0.9,
        rz: 0.45 + rand() * 0.9,
        speed: 0.65 + rand() * 0.55,
        phase: rand() * Math.PI * 2,
        baseY: 1.2 + rand() * 1.25,
        scale: 0.95 + rand() * 0.35,
        isBee: idx % 4 === 3,
      });
    }
    return result;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const grp = groupRefs.current[i];
      const s = seeds[i];
      if (!grp || !s) continue;

      // Irregular organic butterfly flight path with brief nectar dips
      const slowT = t * s.speed + s.phase;
      const x =
        s.cx +
        Math.sin(slowT) * s.rx +
        Math.sin(slowT * 2.3) * 0.28;
      const z =
        s.cz +
        Math.cos(slowT * 0.88) * s.rz +
        Math.cos(slowT * 1.9) * 0.25;
      const ground = getTerrainHeight(x, z);
      const bob = Math.sin(t * 2.4 + s.phase) * 0.24 + Math.cos(t * 1.1 + s.phase) * 0.12;
      const y = ground + s.baseY + bob;

      const dx = Math.cos(slowT) * s.rx * s.speed;
      const dz = -Math.sin(slowT * 0.88) * s.rz * s.speed * 0.88;
      grp.position.set(x, y, z);
      grp.rotation.y = Math.atan2(dx, dz);
      grp.rotation.x = 0.14;

      const flapFreq = s.isBee ? 24 : 9.5;
      const flap = Math.sin(t * flapFreq + s.phase) * (s.isBee ? 0.6 : 0.88);
      if (leftWingRefs.current[i]) leftWingRefs.current[i]!.rotation.z = flap;
      if (rightWingRefs.current[i]) rightWingRefs.current[i]!.rotation.z = -flap;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect();
  };

  return (
    <group>
      {seeds.slice(0, count).map((s, i) => (
        <group
          key={i}
          ref={(el) => {
            groupRefs.current[i] = el;
          }}
          scale={s.scale}
          onClick={handleClick}
          onPointerOver={() => {
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "auto";
          }}
        >
          <mesh visible={false}>
            <sphereGeometry args={[0.45, 6, 6]} />
            <meshBasicMaterial />
          </mesh>

          {s.isBee ? (
            <>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <capsuleGeometry args={[0.032, 0.085, 4, 6]} />
                <meshStandardMaterial color="#ca8a04" roughness={0.45} />
              </mesh>
              <mesh
                ref={(el) => {
                  leftWingRefs.current[i] = el;
                }}
                position={[-0.06, 0.025, 0]}
                rotation={[Math.PI / 2, 0, 0]}
              >
                <planeGeometry args={[0.11, 0.06]} />
                <meshStandardMaterial
                  color="#e2e8f0"
                  transparent
                  opacity={0.72}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh
                ref={(el) => {
                  rightWingRefs.current[i] = el;
                }}
                position={[0.06, 0.025, 0]}
                rotation={[Math.PI / 2, 0, 0]}
              >
                <planeGeometry args={[0.11, 0.06]} />
                <meshStandardMaterial
                  color="#e2e8f0"
                  transparent
                  opacity={0.72}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </>
          ) : (
            <>
              {/* Segmented Morpho Thorax & Abdomen */}
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <capsuleGeometry args={[0.022, 0.16, 4, 6]} />
                <meshStandardMaterial color="#18181b" roughness={0.7} />
              </mesh>
              {/* Delicate Antennae */}
              <mesh position={[-0.025, 0.03, 0.11]} rotation={[0.7, -0.25, 0]}>
                <cylinderGeometry args={[0.004, 0.004, 0.1, 4]} />
                <meshStandardMaterial color="#18181b" />
              </mesh>
              <mesh position={[0.025, 0.03, 0.11]} rotation={[0.7, 0.25, 0]}>
                <cylinderGeometry args={[0.004, 0.004, 0.1, 4]} />
                <meshStandardMaterial color="#18181b" />
              </mesh>
              {/* Sculpted Right Wing (UV textured with Morpho blue + dark spot margin) */}
              <mesh
                ref={(el) => {
                  rightWingRefs.current[i] = el;
                }}
                position={[0.16, 0.01, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <planeGeometry args={[0.32, 0.3]} />
                <meshStandardMaterial
                  map={morphoWingMap}
                  alphaTest={0.28}
                  side={THREE.DoubleSide}
                  roughness={0.28}
                  metalness={0.18}
                  emissive="#0284c7"
                  emissiveIntensity={selected ? 0.55 : 0.12}
                />
              </mesh>
              {/* Mirrored Left Wing */}
              <mesh
                ref={(el) => {
                  leftWingRefs.current[i] = el;
                }}
                position={[-0.16, 0.01, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                scale={[-1, 1, 1]}
              >
                <planeGeometry args={[0.32, 0.3]} />
                <meshStandardMaterial
                  map={morphoWingMap}
                  alphaTest={0.28}
                  side={THREE.DoubleSide}
                  roughness={0.28}
                  metalness={0.18}
                  emissive="#0284c7"
                  emissiveIntensity={selected ? 0.55 : 0.12}
                />
              </mesh>
            </>
          )}

          {i === 0 && showLabel && (
            <SpeciesFloatBadge name="Blue Morpho & Bees" pop={pop} color="#38bdf8" />
          )}
        </group>
      ))}
    </group>
  );
}

/**
 * Scarlet Macaws (Reference #2, flying & perched) + Perched Toco Toucans (Reference #6).
 */
function MacawsAndToucans({
  count,
  selected,
  onSelect,
  showLabel,
  pop,
}: {
  count: number;
  selected: boolean;
  onSelect: () => void;
  showLabel: boolean;
  pop: number;
}) {
  const flyerRefs = useRef<Array<THREE.Group | null>>([]);
  const leftWingRefs = useRef<Array<THREE.Group | null>>([]);
  const rightWingRefs = useRef<Array<THREE.Group | null>>([]);
  const perchHeadRefs = useRef<Array<THREE.Group | null>>([]);

  const toucanBeakMap = useMemo(() => getToucanBeakTexture(), []);
  const snagBarkTex = useMemo(() => getBarkTextures(), []);
  const snagLeafMap = useMemo(() => getLeafClusterTexture(), []);

  // Tapered curved Macaw wing blade geometry
  const macawWingGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.12);
    shape.bezierCurveTo(0.28, 0.18, 0.58, 0.12, 0.88, -0.06);
    shape.bezierCurveTo(0.68, -0.2, 0.34, -0.22, 0, -0.14);
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape, 10);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  const flightPaths = useMemo(() => {
    const rand = seededRandom(7741);
    return Array.from({ length: 8 }).map((_, i) => ({
      radiusX: 7.5 + rand() * 10,
      radiusZ: 6.5 + rand() * 10,
      altitude: 6.8 + (i % 3) * 1.4 + rand() * 0.8,
      speed: 0.24 + rand() * 0.12,
      phase: (i / 8) * Math.PI * 2,
    }));
  }, []);

  // Grounded mossy riverbank deadwood snags & anchored Macaw/Toucan perches
  const { snagSegments, snagFoliage, perchedPositions } = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    const makeSeg = (
      a: THREE.Vector3,
      b: THREE.Vector3,
      rTop: number,
      rBot: number
    ) => {
      const dir = b.clone().sub(a);
      const len = dir.length();
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const quat = new THREE.Quaternion().setFromUnitVectors(
        up,
        dir.clone().normalize()
      );
      return {
        mid: [mid.x, mid.y, mid.z] as [number, number, number],
        quat: [quat.x, quat.y, quat.z, quat.w] as [
          number,
          number,
          number,
          number
        ],
        len,
        rTop,
        rBot,
      };
    };

    const rx1 = getRiverCenterX(-3.4) + 5.1;
    const rz1 = -3.4;
    const ry1 = getTerrainHeight(rx1, rz1) - 0.3;
    const p0 = new THREE.Vector3(rx1, ry1, rz1);
    const p1 = new THREE.Vector3(rx1 - 0.85, ry1 + 2.45, rz1 + 0.08);
    const p2 = new THREE.Vector3(rx1 - 2.65, ry1 + 3.25, rz1 + 0.25);
    const p3 = new THREE.Vector3(rx1 - 1.35, ry1 + 3.85, rz1 - 0.55);

    const rx2 = getRiverCenterX(4.4) - 5.2;
    const rz2 = 4.4;
    const ry2 = getTerrainHeight(rx2, rz2) - 0.3;
    const q0 = new THREE.Vector3(rx2, ry2, rz2);
    const q1 = new THREE.Vector3(rx2 + 0.75, ry2 + 2.25, rz2 - 0.08);
    const q2 = new THREE.Vector3(rx2 + 2.1, ry2 + 2.95, rz2 + 0.08);
    const q3 = new THREE.Vector3(rx2 + 1.05, ry2 + 3.45, rz2 - 0.48);

    const macawPt = p1.clone().lerp(p2, 0.55);
    const toucan1Pt = p1.clone().lerp(p2, 0.88);
    const toucan2Pt = q1.clone().lerp(q2, 0.76);

    return {
      snagSegments: [
        makeSeg(p0, p1, 0.125, 0.19),
        makeSeg(p1, p2, 0.068, 0.11),
        makeSeg(p1, p3, 0.055, 0.095),
        makeSeg(q0, q1, 0.115, 0.175),
        makeSeg(q1, q2, 0.062, 0.1),
        makeSeg(q1, q3, 0.05, 0.088),
      ],
      snagFoliage: [
        [p3.x, p3.y + 0.1, p3.z] as [number, number, number],
        [p1.x, p1.y + 0.15, p1.z] as [number, number, number],
        [q3.x, q3.y + 0.1, q3.z] as [number, number, number],
      ],
      perchedPositions: [
        {
          kind: "macaw" as const,
          x: macawPt.x,
          y: macawPt.y + 0.26,
          z: macawPt.z,
          rotY: -0.75,
        },
        {
          kind: "toucan" as const,
          x: toucan1Pt.x,
          y: toucan1Pt.y + 0.26,
          z: toucan1Pt.z,
          rotY: -1.1,
        },
        {
          kind: "toucan" as const,
          x: toucan2Pt.x,
          y: toucan2Pt.y + 0.26,
          z: toucan2Pt.z,
          rotY: 1.05,
        },
      ],
    };
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const flyingCount = Math.max(0, count - 2);

    for (let i = 0; i < flyingCount && i < flightPaths.length; i++) {
      const grp = flyerRefs.current[i];
      const p = flightPaths[i];
      if (!grp || !p) continue;

      const x = Math.cos(t * p.speed + p.phase) * p.radiusX;
      const z = Math.sin(t * p.speed * 0.9 + p.phase) * p.radiusZ;
      const y = p.altitude + Math.sin(t * 0.85 + p.phase) * 0.55;
      const dx = -Math.sin(t * p.speed + p.phase) * p.radiusX * p.speed;
      const dz = Math.cos(t * p.speed * 0.9 + p.phase) * p.radiusZ * p.speed * 0.9;

      grp.position.set(x, y, z);
      grp.rotation.y = Math.atan2(dx, dz);
      grp.rotation.z = -0.16;

      // Natural wingbeat + occasional soaring glide pause
      const flapCycle = Math.sin(t * 0.65 + p.phase) > -0.35 ? Math.sin(t * 6.4 + p.phase) * 0.52 : 0.08;
      if (leftWingRefs.current[i]) leftWingRefs.current[i]!.rotation.z = flapCycle;
      if (rightWingRefs.current[i]) rightWingRefs.current[i]!.rotation.z = -flapCycle;
    }

    // Subtle curious head-turns for perched Macaw & Toucans
    for (let j = 0; j < perchedPositions.length; j++) {
      const head = perchHeadRefs.current[j];
      if (!head) continue;
      head.rotation.y = Math.sin(t * 0.95 + j * 2.1) * 0.34;
      head.rotation.x = Math.sin(t * 1.4 + j) * 0.08;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect();
  };

  const flyingCount = Math.max(0, count - 2);
  const perchedCount = count >= 1 ? Math.min(perchedPositions.length, count) : 0;

  return (
    <group>
      {/* Flying Scarlet Macaws */}
      {flightPaths.slice(0, flyingCount).map((_, i) => (
        <group
          key={`fly-${i}`}
          ref={(el) => {
            flyerRefs.current[i] = el;
          }}
          onClick={handleClick}
          onPointerOver={() => {
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "auto";
          }}
        >
          <mesh visible={false}>
            <sphereGeometry args={[0.85, 6, 6]} />
            <meshBasicMaterial />
          </mesh>

          {/* Scarlet Breast & Torso */}
          <mesh rotation={[Math.PI / 2, 0, 0]} scale={[0.9, 1.45, 0.85]} castShadow>
            <capsuleGeometry args={[0.14, 0.34, 6, 10]} />
            <meshStandardMaterial
              color="#dc2626"
              emissive="#991b1b"
              emissiveIntensity={selected ? 0.5 : 0.08}
              roughness={0.58}
            />
          </mesh>
          {/* Head & White Cheek Patch */}
          <mesh position={[0, 0.08, 0.32]} castShadow>
            <sphereGeometry args={[0.125, 10, 8]} />
            <meshStandardMaterial color="#dc2626" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.07, 0.36]} scale={[0.92, 0.68, 0.72]}>
            <sphereGeometry args={[0.095, 8, 6]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.6} />
          </mesh>
          {/* Curved Hooked Ivory Upper Beak & Dark Lower */}
          <mesh position={[0, 0.06, 0.45]} rotation={[Math.PI / 1.7, 0, 0]}>
            <coneGeometry args={[0.055, 0.16, 7]} />
            <meshStandardMaterial color="#f5e7c4" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.01, 0.42]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.036, 0.09, 6]} />
            <meshStandardMaterial color="#1f2937" roughness={0.5} />
          </mesh>

          {/* Long Graduated Scarlet + Cobalt Tail Feathers */}
          <mesh position={[0, -0.02, -0.62]} rotation={[-Math.PI / 2.08, 0, 0]}>
            <coneGeometry args={[0.07, 0.88, 6]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.03, -0.68]} rotation={[-Math.PI / 2.08, 0, 0]}>
            <coneGeometry args={[0.045, 0.92, 6]} />
            <meshStandardMaterial color="#2563eb" roughness={0.55} />
          </mesh>

          {/* Articulated Multi-Colored Right Wing (Red -> Gold -> Cobalt Blue) */}
          <group
            ref={(el) => {
              rightWingRefs.current[i] = el;
            }}
            position={[0.08, 0.04, 0.04]}
          >
            <mesh geometry={macawWingGeo} castShadow>
              <meshStandardMaterial color="#dc2626" side={THREE.DoubleSide} roughness={0.58} />
            </mesh>
            <mesh position={[0.36, 0.004, -0.02]} rotation={[-Math.PI / 2, 0, -0.14]}>
              <planeGeometry args={[0.36, 0.22]} />
              <meshStandardMaterial color="#facc15" side={THREE.DoubleSide} roughness={0.55} />
            </mesh>
            <mesh position={[0.64, -0.002, -0.06]} rotation={[-Math.PI / 2, 0, -0.22]}>
              <planeGeometry args={[0.38, 0.17]} />
              <meshStandardMaterial color="#1d4ed8" side={THREE.DoubleSide} roughness={0.52} />
            </mesh>
          </group>

          {/* Articulated Left Wing */}
          <group
            ref={(el) => {
              leftWingRefs.current[i] = el;
            }}
            position={[-0.08, 0.04, 0.04]}
            scale={[-1, 1, 1]}
          >
            <mesh geometry={macawWingGeo} castShadow>
              <meshStandardMaterial color="#dc2626" side={THREE.DoubleSide} roughness={0.58} />
            </mesh>
            <mesh position={[0.36, 0.004, -0.02]} rotation={[-Math.PI / 2, 0, -0.14]}>
              <planeGeometry args={[0.36, 0.22]} />
              <meshStandardMaterial color="#facc15" side={THREE.DoubleSide} roughness={0.55} />
            </mesh>
            <mesh position={[0.64, -0.002, -0.06]} rotation={[-Math.PI / 2, 0, -0.22]}>
              <planeGeometry args={[0.38, 0.17]} />
              <meshStandardMaterial color="#1d4ed8" side={THREE.DoubleSide} roughness={0.52} />
            </mesh>
          </group>

          {i === 0 && showLabel && (
            <SpeciesFloatBadge
              name="Macaws & Toucans"
              pop={pop}
              color="#f43f5e"
            />
          )}
        </group>
      ))}

      {/* Grounded Mossy Riverbank Perch Snags */}
      {snagSegments.map((seg, idx) => (
        <mesh
          key={`snag-${idx}`}
          position={seg.mid}
          quaternion={seg.quat}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[seg.rTop, seg.rBot, seg.len, 8]} />
          <meshStandardMaterial
            color="#9a8268"
            map={snagBarkTex.map}
            bumpMap={snagBarkTex.bumpMap}
            bumpScale={0.1}
            roughness={0.94}
          />
        </mesh>
      ))}
      {snagFoliage.map((pos, idx) => (
        <group key={`snag-leaf-${idx}`} position={pos}>
          {[0, 1.1, 2.2].map((ang, sIdx) => (
            <mesh
              key={sIdx}
              rotation={[0.45, ang, 0]}
              scale={0.82}
              castShadow
            >
              <planeGeometry args={[1.45, 1.45]} />
              <meshStandardMaterial
                map={snagLeafMap}
                color="#78a65a"
                alphaTest={0.38}
                side={THREE.DoubleSide}
                roughness={0.78}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Perched Scarlet Macaw & Toco Toucans on Grounded Riverbank Snags */}
      {perchedPositions.slice(0, perchedCount).map((bird, idx) => (
        <group
          key={`perch-${idx}`}
          position={[bird.x, bird.y, bird.z]}
          rotation={[0, bird.rotY, 0]}
          onClick={handleClick}
          onPointerOver={() => {
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "auto";
          }}
        >
          {bird.kind === "macaw" ? (
            <group scale={1.15}>
              {/* Gripping Feet */}
              {[-0.055, 0.055].map((fx, fIdx) => (
                <mesh key={fIdx} position={[fx, -0.17, 0.04]}>
                  <sphereGeometry args={[0.028, 6, 6]} />
                  <meshStandardMaterial color="#3f3f46" roughness={0.75} />
                </mesh>
              ))}
              {/* Upright Perched Scarlet Macaw */}
              <mesh position={[0, 0.12, 0]} rotation={[0.25, 0, 0]} castShadow>
                <capsuleGeometry args={[0.14, 0.34, 6, 10]} />
                <meshStandardMaterial color="#dc2626" roughness={0.55} />
              </mesh>
              {/* Folded Tricolor Wings */}
              <mesh position={[-0.12, 0.08, -0.06]} rotation={[0.35, 0, 0.12]} scale={[0.5, 1.4, 0.8]}>
                <sphereGeometry args={[0.14, 8, 8]} />
                <meshStandardMaterial color="#eab308" roughness={0.55} />
              </mesh>
              <mesh position={[0.12, 0.08, -0.06]} rotation={[0.35, 0, -0.12]} scale={[0.5, 1.4, 0.8]}>
                <sphereGeometry args={[0.14, 8, 8]} />
                <meshStandardMaterial color="#eab308" roughness={0.55} />
              </mesh>
              <mesh position={[0, -0.1, -0.16]} rotation={[0.45, 0, 0]} scale={[0.85, 1.6, 0.65]}>
                <coneGeometry args={[0.11, 0.34, 6]} />
                <meshStandardMaterial color="#1d4ed8" roughness={0.52} />
              </mesh>
              {/* Long Hanging Tail */}
              <mesh position={[0, -0.45, -0.25]} rotation={[2.75, 0, 0]}>
                <coneGeometry args={[0.065, 0.78, 6]} />
                <meshStandardMaterial color="#b91c1c" roughness={0.58} />
              </mesh>
              {/* Head */}
              <group
                ref={(el) => {
                  perchHeadRefs.current[idx] = el;
                }}
                position={[0, 0.38, 0.09]}
              >
                <mesh castShadow>
                  <sphereGeometry args={[0.12, 10, 8]} />
                  <meshStandardMaterial color="#dc2626" roughness={0.55} />
                </mesh>
                <mesh position={[0, -0.01, 0.04]} scale={[0.92, 0.68, 0.75]}>
                  <sphereGeometry args={[0.095, 8, 6]} />
                  <meshStandardMaterial color="#f8fafc" roughness={0.5} />
                </mesh>
                <mesh position={[0, -0.01, 0.14]} rotation={[Math.PI / 1.75, 0, 0]}>
                  <coneGeometry args={[0.052, 0.14, 7]} />
                  <meshStandardMaterial color="#f5e7c4" roughness={0.4} />
                </mesh>
                <mesh position={[-0.075, 0.03, 0.07]}>
                  <sphereGeometry args={[0.02, 6, 6]} />
                  <meshStandardMaterial color="#09090b" />
                </mesh>
                <mesh position={[0.075, 0.03, 0.07]}>
                  <sphereGeometry args={[0.02, 6, 6]} />
                  <meshStandardMaterial color="#09090b" />
                </mesh>
              </group>
            </group>
          ) : (
            <group scale={1.18}>
              {/* Toco Toucan (Reference #6) */}
              {[-0.052, 0.052].map((fx, fIdx) => (
                <mesh key={fIdx} position={[fx, -0.17, 0.03]}>
                  <sphereGeometry args={[0.026, 6, 6]} />
                  <meshStandardMaterial color="#3f3f46" roughness={0.75} />
                </mesh>
              ))}
              <mesh position={[0, 0.08, 0]} rotation={[0.34, 0, 0]} castShadow>
                <capsuleGeometry args={[0.135, 0.28, 6, 10]} />
                <meshStandardMaterial color="#151518" roughness={0.48} />
              </mesh>
              {/* Cream-Yellow Throat Bib */}
              <mesh position={[0, 0.17, 0.11]} rotation={[0.2, 0, 0]} scale={[0.82, 1.15, 0.6]}>
                <sphereGeometry args={[0.12, 8, 8]} />
                <meshStandardMaterial color="#fef3c7" roughness={0.6} />
              </mesh>
              {/* Red Undertail Covert & Black Tail */}
              <mesh position={[0, -0.14, -0.14]} rotation={[0.65, 0, 0]}>
                <coneGeometry args={[0.06, 0.18, 6]} />
                <meshStandardMaterial color="#dc2626" roughness={0.55} />
              </mesh>
              <mesh position={[0, -0.28, -0.26]} rotation={[2.55, 0, 0]}>
                <boxGeometry args={[0.11, 0.42, 0.03]} />
                <meshStandardMaterial color="#141417" roughness={0.5} />
              </mesh>
              {/* Head + Iconic Orange-to-Black-Tipped Curved Beak */}
              <group
                ref={(el) => {
                  perchHeadRefs.current[idx] = el;
                }}
                position={[0, 0.32, 0.08]}
              >
                <mesh castShadow>
                  <sphereGeometry args={[0.115, 10, 8]} />
                  <meshStandardMaterial color="#151518" roughness={0.48} />
                </mesh>
                {/* Blue Orbital Eye Rings */}
                <mesh position={[-0.082, 0.025, 0.055]}>
                  <sphereGeometry args={[0.032, 8, 8]} />
                  <meshStandardMaterial color="#38bdf8" roughness={0.4} />
                </mesh>
                <mesh position={[0.082, 0.025, 0.055]}>
                  <sphereGeometry args={[0.032, 8, 8]} />
                  <meshStandardMaterial color="#38bdf8" roughness={0.4} />
                </mesh>
                <mesh position={[-0.095, 0.025, 0.065]}>
                  <sphereGeometry args={[0.017, 6, 6]} />
                  <meshStandardMaterial color="#050505" />
                </mesh>
                <mesh position={[0.095, 0.025, 0.065]}>
                  <sphereGeometry args={[0.017, 6, 6]} />
                  <meshStandardMaterial color="#050505" />
                </mesh>
                {/* Signature Large Curved Toucan Beak */}
                <mesh
                  position={[0, 0.01, 0.28]}
                  rotation={[Math.PI / 1.9, 0, 0]}
                  scale={[0.62, 1.0, 0.85]}
                  castShadow
                >
                  <coneGeometry args={[0.095, 0.42, 10]} />
                  <meshStandardMaterial
                    map={toucanBeakMap}
                    roughness={0.32}
                    metalness={0.05}
                  />
                </mesh>
              </group>
            </group>
          )}
        </group>
      ))}
    </group>
  );
}

/**
 * Red-Eyed Tree Frogs (Reference #5):
 * Bright green back, cobalt-blue yellow-striped flanks, large ruby-red eyes,
 * folded muscular legs & bright orange toe pads perched on wet riverside leaves.
 */
function RedEyedTreeFrogs({
  count,
  waterAvailability,
  selected,
  onSelect,
  showLabel,
  pop,
}: {
  count: number;
  waterAvailability: number;
  selected: boolean;
  onSelect: () => void;
  showLabel: boolean;
  pop: number;
}) {
  const frogRefs = useRef<Array<THREE.Group | null>>([]);
  const frogSkinMap = useMemo(() => getFrogSkinTexture(), []);
  const leafPerchMap = useMemo(() => getBroadLeafTexture(), []);

  const spots = useMemo(() => {
    const rand = seededRandom(3412);
    return Array.from({ length: 14 }).map((_, i) => {
      const z = i === 0 ? -1.2 : i === 1 ? 2.4 : -11 + i * 2.1 + (rand() - 0.5) * 0.8;
      const side = i % 2 === 0 ? -1 : 1;
      const bankOffset = getRiverHalfWidth(z, 78) + 0.5 + rand() * 0.65;
      const x = getRiverCenterX(z) + side * bankOffset;
      const y = getTerrainHeight(x, z);
      return {
        x,
        y,
        z,
        rotY: rand() * Math.PI * 2,
        phase: rand() * 6.28,
        scale: i === 0 ? 1.35 : 1.08 + rand() * 0.24,
      };
    });
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const grp = frogRefs.current[i];
      const sp = spots[i];
      if (!grp || !sp) continue;

      const hopCycle = (t * 0.6 + sp.phase) % 6.5;
      const hopHeight =
        hopCycle < 0.5 ? Math.sin((hopCycle / 0.5) * Math.PI) * 0.26 : 0;
      const throatPulse = 1 + Math.sin(t * 3.8 + sp.phase) * 0.035;
      grp.position.set(sp.x, sp.y + 0.3 + hopHeight, sp.z);
      grp.scale.set(
        sp.scale * throatPulse,
        sp.scale / throatPulse,
        sp.scale * throatPulse
      );
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect();
  };

  void waterAvailability;

  return (
    <group>
      {/* Dedicated Broad Wet Tropical Leaves beneath Frog Perches (Reference #5) */}
      {spots.slice(0, count).map((sp, i) => (
        <mesh
          key={`leaf-${i}`}
          position={[sp.x, sp.y + 0.16, sp.z]}
          rotation={[-Math.PI / 2 + 0.16, sp.rotY, 0]}
          receiveShadow
          castShadow
        >
          <planeGeometry args={[0.78 * sp.scale, 0.92 * sp.scale]} />
          <meshStandardMaterial
            map={leafPerchMap}
            color="#9fd17b"
            alphaTest={0.35}
            side={THREE.DoubleSide}
            roughness={0.36}
          />
        </mesh>
      ))}
      {spots.slice(0, count).map((sp, i) => (
        <group
          key={i}
          ref={(el) => {
            frogRefs.current[i] = el;
          }}
          position={[sp.x, sp.y + 0.3, sp.z]}
          rotation={[0, sp.rotY, 0]}
          scale={sp.scale}
          onClick={handleClick}
          onPointerOver={() => {
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "auto";
          }}
        >
          <mesh visible={false}>
            <sphereGeometry args={[0.48, 6, 6]} />
            <meshBasicMaterial />
          </mesh>

          {/* Arched Streamlined Amphibian Torso (Green back + Blue-Yellow striped flanks) */}
          <mesh rotation={[Math.PI / 2.25, 0, 0]} scale={[0.85, 1.28, 0.72]} castShadow>
            <capsuleGeometry args={[0.11, 0.16, 6, 10]} />
            <meshStandardMaterial
              map={frogSkinMap}
              roughness={0.28}
              metalness={0.05}
              emissive="#15803d"
              emissiveIntensity={selected ? 0.55 : 0.06}
            />
          </mesh>

          {/* Tapered Frog Head */}
          <mesh position={[0, 0.07, 0.14]} scale={[1.1, 0.74, 1.15]} castShadow>
            <sphereGeometry args={[0.095, 10, 8]} />
            <meshStandardMaterial color="#56d42a" roughness={0.28} />
          </mesh>

          {/* Prominent Ruby-Red Bulging Eyes + Vertical Black Pupils */}
          {[-1, 1].map((side) => (
            <group key={side} position={[side * 0.075, 0.135, 0.165]}>
              <mesh>
                <sphereGeometry args={[0.042, 10, 10]} />
                <meshStandardMaterial
                  color="#ef4444"
                  emissive="#b91c1c"
                  emissiveIntensity={0.22}
                  roughness={0.14}
                />
              </mesh>
              <mesh position={[side * 0.02, 0.005, 0.03]} scale={[0.35, 0.85, 0.5]}>
                <sphereGeometry args={[0.022, 6, 6]} />
                <meshStandardMaterial color="#09090b" roughness={0.1} />
              </mesh>
            </group>
          ))}

          {/* Folded Muscular Hind Legs */}
          {[-1, 1].map((side) => (
            <group key={`hind-${side}`} position={[side * 0.12, -0.02, -0.06]}>
              <mesh rotation={[0.45, side * -0.45, side * 0.35]} castShadow>
                <capsuleGeometry args={[0.042, 0.15, 5, 8]} />
                <meshStandardMaterial color="#4ec924" roughness={0.3} />
              </mesh>
              {/* Bright Orange-Red Adhesive Toe Foot Pad */}
              <mesh position={[side * 0.06, -0.075, 0.08]} scale={[1.2, 0.35, 1.3]}>
                <sphereGeometry args={[0.048, 8, 6]} />
                <meshStandardMaterial color="#f97316" roughness={0.35} />
              </mesh>
            </group>
          ))}

          {/* Slender Forelimbs + Orange Webbed Feet */}
          {[-1, 1].map((side) => (
            <group key={`fore-${side}`} position={[side * 0.09, -0.02, 0.1]}>
              <mesh rotation={[-0.35, 0, side * 0.25]}>
                <cylinderGeometry args={[0.022, 0.018, 0.12, 6]} />
                <meshStandardMaterial color="#56d42a" roughness={0.3} />
              </mesh>
              <mesh position={[side * 0.025, -0.065, 0.05]} scale={[1.1, 0.35, 1.2]}>
                <sphereGeometry args={[0.036, 7, 6]} />
                <meshStandardMaterial color="#f97316" roughness={0.35} />
              </mesh>
            </group>
          ))}

          {selected && i === 0 && (
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}>
              <ringGeometry args={[0.36, 0.46, 24]} />
              <meshBasicMaterial color="#34d399" transparent opacity={0.9} />
            </mesh>
          )}
          {i === 0 && showLabel && (
            <SpeciesFloatBadge name="Red-Eyed Tree Frogs" pop={pop} color="#10b981" />
          )}
        </group>
      ))}
    </group>
  );
}

/**
 * Rainforest Capybaras (Reference #3):
 * Heavy barrel body, coarse brown fur texture, blocky flat-topped snout,
 * small rounded ears, sturdy short legs with dark feet, grazing calmly by the river.
 */
function CapybaraHerd({
  count,
  selected,
  onSelect,
  showLabel,
  pop,
}: {
  count: number;
  selected: boolean;
  onSelect: () => void;
  showLabel: boolean;
  pop: number;
}) {
  const refs = useRef<Array<THREE.Group | null>>([]);
  const legRefs = useRef<Array<THREE.Group | null>>([]);
  const headRefs = useRef<Array<THREE.Group | null>>([]);
  const capyFurMap = useMemo(() => getCapybaraFurTexture(), []);

  const herd = useMemo(() => {
    const rand = seededRandom(6109);
    const fixedSpots: Array<[number, number]> = [
      [-3.8, 4.2],
      [-7.2, 6.8],
      [-5.6, -2.5],
      [-9.2, 1.4],
      [-10.4, -7.2],
      [-6.4, 10.5],
      [-11.8, 4.8],
      [-8.5, -10.2],
    ];
    return Array.from({ length: 8 }).map((_, i) => ({
      cx: fixedSpots[i][0],
      cz: fixedSpots[i][1],
      rx: 1.0 + rand() * 1.1,
      rz: 0.9 + rand() * 1.1,
      speed: 0.12 + rand() * 0.07,
      phase: i * 1.4,
      scale: i === 0 ? 1.28 : 1.08 + rand() * 0.16,
    }));
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const grp = refs.current[i];
      const h = herd[i];
      if (!grp || !h) continue;

      const x = h.cx + Math.sin(t * h.speed + h.phase) * h.rx;
      const z = h.cz + Math.cos(t * h.speed * 0.78 + h.phase) * h.rz;
      const y = getTerrainHeight(x, z);
      const dx = Math.cos(t * h.speed + h.phase) * h.rx * h.speed;
      const dz = -Math.sin(t * h.speed * 0.78 + h.phase) * h.rz * h.speed * 0.78;
      const forwardPitch =
        (getTerrainHeight(x + dx * 0.5, z + dz * 0.5) - y) * 0.35;

      grp.position.set(x, y + 0.42 * h.scale, z);
      grp.rotation.y = Math.atan2(dx, dz);
      grp.rotation.x = -forwardPitch;

      const stride = Math.sin(t * 3.1 + h.phase) * 0.28;
      const legBase = i * 4;
      if (legRefs.current[legBase]) legRefs.current[legBase]!.rotation.x = stride;
      if (legRefs.current[legBase + 1]) legRefs.current[legBase + 1]!.rotation.x = -stride;
      if (legRefs.current[legBase + 2]) legRefs.current[legBase + 2]!.rotation.x = -stride;
      if (legRefs.current[legBase + 3]) legRefs.current[legBase + 3]!.rotation.x = stride;
      if (headRefs.current[i]) {
        headRefs.current[i]!.rotation.x = 0.08 + Math.sin(t * 1.3 + h.phase) * 0.1;
      }
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect();
  };

  return (
    <group>
      {herd.slice(0, count).map((h, i) => (
          <group
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            scale={h.scale}
            onClick={handleClick}
            onPointerOver={() => {
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              document.body.style.cursor = "auto";
            }}
          >
            {/* Smooth Rounded Capybara Barrel Torso */}
            <mesh rotation={[Math.PI / 2, 0, 0]} scale={[0.92, 1.45, 0.88]} castShadow>
              <capsuleGeometry args={[0.35, 0.36, 10, 14]} />
              <meshStandardMaterial
                map={capyFurMap}
                roughness={0.86}
                emissive="#451a03"
                emissiveIntensity={selected ? 0.35 : 0.02}
              />
            </mesh>

            {/* Smooth Neck Collar Connecting Torso & Head */}
            <mesh position={[0, 0.14, 0.44]} rotation={[Math.PI / 2.35, 0, 0]} castShadow>
              <cylinderGeometry args={[0.17, 0.23, 0.24, 10]} />
              <meshStandardMaterial map={capyFurMap} roughness={0.86} />
            </mesh>

            {/* Blocky Flat-Crowned Capybara Head */}
            <group
              ref={(el) => {
                headRefs.current[i] = el;
              }}
              position={[0, 0.22, 0.63]}
            >
              <mesh scale={[0.88, 0.88, 1.24]} castShadow>
                <boxGeometry args={[0.28, 0.25, 0.34]} />
                <meshStandardMaterial map={capyFurMap} roughness={0.84} />
              </mesh>
              {/* Rounded Muzzle & Dark Nose Pad */}
              <mesh position={[0, -0.02, 0.21]} scale={[0.82, 0.86, 0.72]}>
                <sphereGeometry args={[0.125, 8, 8]} />
                <meshStandardMaterial color="#4b3523" roughness={0.85} />
              </mesh>
              {/* High-Set Ears & Dark Eyes */}
              {[-1, 1].map((side) => (
                <group key={side}>
                  <mesh position={[side * 0.11, 0.15, -0.06]} scale={[0.65, 1.15, 0.85]}>
                    <sphereGeometry args={[0.044, 6, 6]} />
                    <meshStandardMaterial color="#3c2919" roughness={0.88} />
                  </mesh>
                  <mesh position={[side * 0.11, 0.075, 0.065]}>
                    <sphereGeometry args={[0.023, 6, 6]} />
                    <meshStandardMaterial color="#0f0a06" roughness={0.3} />
                  </mesh>
                </group>
              ))}
            </group>

            {/* Articulated Legs & Dark Paws */}
            {(
              [
                [-0.17, -0.18, 0.26],
                [0.17, -0.18, 0.26],
                [-0.17, -0.18, -0.26],
                [0.17, -0.18, -0.26],
              ] as Array<[number, number, number]>
            ).map((pos, lIdx) => (
              <group
                key={lIdx}
                ref={(el) => {
                  legRefs.current[i * 4 + lIdx] = el;
                }}
                position={pos}
              >
                <mesh position={[0, -0.1, 0]} castShadow>
                  <cylinderGeometry args={[0.068, 0.052, 0.24, 8]} />
                  <meshStandardMaterial map={capyFurMap} roughness={0.88} />
                </mesh>
                <mesh position={[0, -0.22, 0.02]} scale={[0.9, 0.55, 1.3]}>
                  <sphereGeometry args={[0.055, 7, 6]} />
                  <meshStandardMaterial color="#2f2217" roughness={0.9} />
                </mesh>
              </group>
            ))}

            {selected && i === 0 && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.38, 0]}>
                <ringGeometry args={[0.72, 0.86, 28]} />
                <meshBasicMaterial color="#f59e0b" transparent opacity={0.9} />
              </mesh>
            )}
            {i === 0 && showLabel && (
              <SpeciesFloatBadge name="Capybara" pop={pop} color="#d97706" />
            )}
          </group>
      ))}
    </group>
  );
}

/**
 * Amazonian Jaguar (Reference #1):
 * Muscular feline proportions, authentic rosette coat texture, sculpted skull & ears,
 * articulated thigh/forearm legs with paws, long curved tail, grounded walking gait.
 */
function JaguarProwl({
  count,
  selected,
  onSelect,
  showLabel,
  pop,
}: {
  count: number;
  selected: boolean;
  onSelect: () => void;
  showLabel: boolean;
  pop: number;
}) {
  const refs = useRef<Array<THREE.Group | null>>([]);
  const legRefs = useRef<Array<THREE.Group | null>>([]);
  const headRefs = useRef<Array<THREE.Group | null>>([]);
  const tailRefs = useRef<Array<THREE.Group | null>>([]);
  const jaguarCoatMap = useMemo(() => getJaguarCoatTexture(), []);

  const trails = useMemo(() => {
    const rand = seededRandom(9201);
    return Array.from({ length: 4 }).map((_, i) => ({
      cx: i === 0 ? -6.8 : (rand() - 0.5) * 18,
      cz: i === 0 ? -4.8 : (rand() - 0.5) * 18,
      rx: 2.8 + rand() * 2.2,
      rz: 2.4 + rand() * 2.2,
      speed: 0.2 + rand() * 0.08,
      phase: i * 1.7,
      scale: i === 0 ? 1.24 : 1.12,
    }));
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const grp = refs.current[i];
      const tr = trails[i];
      if (!grp || !tr) continue;

      const x = tr.cx + Math.cos(t * tr.speed + tr.phase) * tr.rx;
      const z = tr.cz + Math.sin(t * tr.speed + tr.phase) * tr.rz;
      const y = getTerrainHeight(x, z);
      const dx = -Math.sin(t * tr.speed + tr.phase) * tr.rx * tr.speed;
      const dz = Math.cos(t * tr.speed + tr.phase) * tr.rz * tr.speed;
      const slope = (getTerrainHeight(x + dx * 0.5, z + dz * 0.5) - y) * 0.35;

      grp.position.set(x, y + 0.52 * tr.scale, z);
      grp.rotation.y = Math.atan2(dx, dz);
      grp.rotation.x = -slope;

      const gait = Math.sin(t * 4.2 + tr.phase) * 0.36;
      const legBase = i * 4;
      if (legRefs.current[legBase]) legRefs.current[legBase]!.rotation.x = gait;
      if (legRefs.current[legBase + 1]) legRefs.current[legBase + 1]!.rotation.x = -gait;
      if (legRefs.current[legBase + 2]) legRefs.current[legBase + 2]!.rotation.x = -gait;
      if (legRefs.current[legBase + 3]) legRefs.current[legBase + 3]!.rotation.x = gait;
      if (headRefs.current[i]) {
        headRefs.current[i]!.rotation.y = Math.sin(t * 0.8 + tr.phase) * 0.18;
      }
      if (tailRefs.current[i]) {
        tailRefs.current[i]!.rotation.y = Math.sin(t * 2.1 + tr.phase) * 0.25;
      }
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect();
  };

  return (
    <group>
      {trails.slice(0, count).map((tr, i) => (
          <group
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            scale={tr.scale}
            onClick={handleClick}
            onPointerOver={() => {
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              document.body.style.cursor = "auto";
            }}
          >
            {/* Muscular Feline Chest & Torso */}
            <mesh position={[0, 0.04, 0.14]} rotation={[Math.PI / 2, 0, 0]} scale={[0.88, 1.1, 0.94]} castShadow>
              <capsuleGeometry args={[0.24, 0.36, 8, 12]} />
              <meshStandardMaterial
                map={jaguarCoatMap}
                roughness={0.7}
                emissive="#92400e"
                emissiveIntensity={selected ? 0.45 : 0.04}
              />
            </mesh>
            {/* Supple Narrow Waist & Haunches */}
            <mesh position={[0, 0.03, -0.26]} rotation={[Math.PI / 2, 0, 0]} scale={[0.78, 1.05, 0.88]} castShadow>
              <capsuleGeometry args={[0.21, 0.32, 8, 10]} />
              <meshStandardMaterial map={jaguarCoatMap} roughness={0.7} />
            </mesh>
            {/* Muscular Neck */}
            <mesh position={[0, 0.14, 0.44]} rotation={[0.55, 0, 0]} castShadow>
              <cylinderGeometry args={[0.14, 0.19, 0.32, 10]} />
              <meshStandardMaterial map={jaguarCoatMap} roughness={0.7} />
            </mesh>

            {/* Broad Jaguar Skull, Muzzle, Rounded Ears & Amber Eyes */}
            <group
              ref={(el) => {
                headRefs.current[i] = el;
              }}
              position={[0, 0.25, 0.6]}
            >
              <mesh scale={[1.05, 0.9, 1.0]} castShadow>
                <sphereGeometry args={[0.19, 12, 10]} />
                <meshStandardMaterial map={jaguarCoatMap} roughness={0.68} />
              </mesh>
              {/* Broad Snout & Pale Chin */}
              <mesh position={[0, -0.045, 0.15]} scale={[0.85, 0.68, 0.92]} castShadow>
                <sphereGeometry args={[0.115, 10, 8]} />
                <meshStandardMaterial color="#e0b069" roughness={0.72} />
              </mesh>
              <mesh position={[0, -0.025, 0.245]}>
                <sphereGeometry args={[0.028, 6, 6]} />
                <meshStandardMaterial color="#18120d" roughness={0.35} />
              </mesh>
              {/* Rounded Feline Ears + Golden Eyes */}
              {[-1, 1].map((side) => (
                <group key={side}>
                  <mesh position={[side * 0.135, 0.15, -0.02]} rotation={[0.2, 0, side * -0.35]} scale={[0.7, 0.9, 0.45]}>
                    <sphereGeometry args={[0.065, 8, 6]} />
                    <meshStandardMaterial color="#211710" roughness={0.75} />
                  </mesh>
                  <mesh position={[side * 0.08, 0.04, 0.145]}>
                    <sphereGeometry args={[0.022, 6, 6]} />
                    <meshStandardMaterial color="#fbbf24" roughness={0.2} />
                  </mesh>
                </group>
              ))}
            </group>

            {/* Long Sweeping Spotted Tail */}
            <group
              ref={(el) => {
                tailRefs.current[i] = el;
              }}
              position={[0, 0.11, -0.52]}
            >
              <mesh position={[0, -0.04, -0.26]} rotation={[1.15, 0, 0]} castShadow>
                <cylinderGeometry args={[0.036, 0.052, 0.56, 8]} />
                <meshStandardMaterial map={jaguarCoatMap} roughness={0.72} />
              </mesh>
              <mesh position={[0, -0.14, -0.52]} rotation={[1.65, 0, 0]}>
                <cylinderGeometry args={[0.026, 0.035, 0.22, 7]} />
                <meshStandardMaterial color="#19120c" roughness={0.75} />
              </mesh>
            </group>

            {/* Articulated Muscular Legs & Paws */}
            {(
              [
                [-0.14, -0.06, 0.3],
                [0.14, -0.06, 0.3],
                [-0.13, -0.06, -0.32],
                [0.13, -0.06, -0.32],
              ] as Array<[number, number, number]>
            ).map((pos, lIdx) => (
              <group
                key={lIdx}
                ref={(el) => {
                  legRefs.current[i * 4 + lIdx] = el;
                }}
                position={pos}
              >
                <mesh position={[0, -0.15, 0]} castShadow>
                  <capsuleGeometry args={[0.065, 0.22, 6, 8]} />
                  <meshStandardMaterial map={jaguarCoatMap} roughness={0.72} />
                </mesh>
                <mesh position={[0, -0.35, 0.015]} castShadow>
                  <cylinderGeometry args={[0.046, 0.042, 0.2, 8]} />
                  <meshStandardMaterial map={jaguarCoatMap} roughness={0.74} />
                </mesh>
                <mesh position={[0, -0.45, 0.045]} scale={[1.05, 0.52, 1.35]} castShadow>
                  <sphereGeometry args={[0.058, 8, 6]} />
                  <meshStandardMaterial color="#d89d4e" roughness={0.75} />
                </mesh>
              </group>
            ))}

            {selected && i === 0 && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.49, 0]}>
                <ringGeometry args={[0.9, 1.04, 28]} />
                <meshBasicMaterial color="#fbbf24" transparent opacity={0.95} />
              </mesh>
            )}
            {i === 0 && showLabel && (
              <SpeciesFloatBadge name="Amazonian Jaguar" pop={pop} color="#f59e0b" />
            )}
          </group>
      ))}
    </group>
  );
}

/**
 * Dynamic Invasive Monitor Lizards along disturbed riverbanks (active during invasive experiment).
 */
function InvasiveMonitors({
  count,
  selected,
  onSelect,
  showLabel,
  pop,
}: {
  count: number;
  selected: boolean;
  onSelect: () => void;
  showLabel: boolean;
  pop: number;
}) {
  const refs = useRef<Array<THREE.Group | null>>([]);
  const paths = useMemo(() => {
    const rand = seededRandom(5091);
    return Array.from({ length: 7 }).map((_, i) => ({
      cx: i === 0 ? 2.6 : (rand() - 0.5) * 14,
      cz: i === 0 ? -6.2 : (rand() - 0.5) * 16,
      rx: 1.5 + rand() * 1.3,
      rz: 1.5 + rand() * 1.3,
      speed: 0.36 + rand() * 0.14,
      phase: i * 0.9,
    }));
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const grp = refs.current[i];
      const p = paths[i];
      if (!grp || !p) continue;
      const x = p.cx + Math.sin(t * p.speed + p.phase) * p.rx;
      const z = p.cz + Math.cos(t * p.speed + p.phase) * p.rz;
      const y = getTerrainHeight(x, z);
      const dx = Math.cos(t * p.speed + p.phase) * p.rx * p.speed;
      const dz = -Math.sin(t * p.speed + p.phase) * p.rz * p.speed;
      grp.position.set(x, y + 0.19, z);
      grp.rotation.y = Math.atan2(dx, dz);
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect();
  };

  return (
    <group>
      {paths.slice(0, count).map((_, i) => (
        <group
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          onClick={handleClick}
          onPointerOver={() => {
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "auto";
          }}
        >
          <mesh rotation={[Math.PI / 2, 0, 0]} scale={[0.9, 1.3, 0.72]} castShadow>
            <capsuleGeometry args={[0.13, 0.48, 6, 8]} />
            <meshStandardMaterial
              color="#7f1d1d"
              emissive="#be123c"
              emissiveIntensity={selected ? 0.7 : 0.15}
              roughness={0.55}
            />
          </mesh>
          <mesh position={[0, 0.06, 0.38]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.09, 0.28, 6]} />
            <meshStandardMaterial color="#9f1239" roughness={0.58} />
          </mesh>
          <mesh position={[0, 0.01, -0.58]} rotation={[-Math.PI / 1.9, 0, 0]}>
            <coneGeometry args={[0.055, 0.72, 6]} />
            <meshStandardMaterial color="#4c0519" roughness={0.62} />
          </mesh>
          {[
            [-0.14, -0.08, 0.18],
            [0.14, -0.08, 0.18],
            [-0.14, -0.08, -0.18],
            [0.14, -0.08, -0.18],
          ].map((pos, lIdx) => (
            <mesh key={lIdx} position={pos as [number, number, number]} rotation={[0, 0, lIdx % 2 === 0 ? 0.5 : -0.5]}>
              <cylinderGeometry args={[0.028, 0.022, 0.18, 5]} />
              <meshStandardMaterial color="#7f1d1d" />
            </mesh>
          ))}
          {i === 0 && showLabel && (
            <SpeciesFloatBadge name="Invasive Monitor" pop={pop} color="#fb7185" />
          )}
        </group>
      ))}
    </group>
  );
}
