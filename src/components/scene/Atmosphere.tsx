"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { seededRandom } from "@/lib/scene/terrainMath";
import { getCloudTexture } from "@/lib/scene/proceduralTextures";

interface AtmosphereProps {
  timeOfDay: number; // 0..1 (0.5 = noon, 0/1 = midnight)
  rainfall: number; // 0..100
  sunlight: number; // 0..100
  weatherEffects: boolean;
  quality: "balanced" | "high";
}

export function Atmosphere({
  timeOfDay,
  rainfall,
  sunlight,
  weatherEffects,
  quality,
}: AtmosphereProps) {
  const dirLightRef = useRef<THREE.DirectionalLight | null>(null);
  const rainRef = useRef<THREE.Points | null>(null);
  const motesRef = useRef<THREE.Points | null>(null);
  const skyMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const cloudMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const cloudMatRef = useRef<THREE.MeshBasicMaterial | null>(null);

  const cloudMap = useMemo(() => getCloudTexture(), []);

  // Natural diurnal lighting curve (bright, welcoming tropical daytime floor)
  const angle = timeOfDay * Math.PI * 2;
  const sunHeight = -Math.cos(angle); // -1 midnight, 0 dawn/dusk, +1 noon
  const daylight = Math.max(0.32, Math.min(1, (sunHeight + 0.48) / 1.25));
  const duskness = Math.max(0, 1 - Math.abs(sunHeight) * 2.2);

  const rainStrength = weatherEffects ? Math.max(0, (rainfall - 68) / 32) : 0;
  const effectiveDay =
    daylight * (1 - rainStrength * 0.25) * (0.68 + (sunlight / 100) * 0.32);

  const skyPalette = useMemo(() => {
    const dayHorizon = new THREE.Color("#c8eaf9");
    const dayMid = new THREE.Color("#6bb5ed");
    const dayZenith = new THREE.Color("#246ac2");
    const dayFog = new THREE.Color("#a8d6ee");

    const duskHorizon = new THREE.Color("#f0ae78");
    const duskMid = new THREE.Color("#8898be");
    const duskZenith = new THREE.Color("#335384");

    const nightHorizon = new THREE.Color("#1c344d");
    const nightMid = new THREE.Color("#13263d");
    const nightZenith = new THREE.Color("#0b182a");

    const rainTint = new THREE.Color("#7f97a3");

    const horizon = new THREE.Color()
      .copy(nightHorizon)
      .lerp(dayHorizon, daylight)
      .lerp(duskHorizon, duskness * 0.55)
      .lerp(rainTint, rainStrength * 0.58);

    const mid = new THREE.Color()
      .copy(nightMid)
      .lerp(dayMid, daylight)
      .lerp(duskMid, duskness * 0.48)
      .lerp(rainTint, rainStrength * 0.62);

    const zenith = new THREE.Color()
      .copy(nightZenith)
      .lerp(dayZenith, daylight)
      .lerp(duskZenith, duskness * 0.42)
      .lerp(new THREE.Color("#566d78"), rainStrength * 0.6);

    const fog = new THREE.Color()
      .copy(nightHorizon)
      .lerp(dayFog, daylight)
      .lerp(duskHorizon, duskness * 0.45)
      .lerp(rainTint, rainStrength * 0.62);

    return {
      horizonHex: `#${horizon.getHexString()}`,
      midHex: `#${mid.getHexString()}`,
      zenithHex: `#${zenith.getHexString()}`,
      fogHex: `#${fog.getHexString()}`,
    };
  }, [daylight, duskness, rainStrength]);

  const sunColor = useMemo(() => {
    const moon = new THREE.Color("#9bc2e6");
    const golden = new THREE.Color("#ffd28a");
    const morning = new THREE.Color("#fff7e2");
    const col = new THREE.Color().copy(moon).lerp(morning, daylight);
    col.lerp(golden, duskness * 0.58);
    return `#${col.getHexString()}`;
  }, [daylight, duskness]);

  const sunPos = useMemo<[number, number, number]>(
    () => [Math.sin(angle) * 26 + 10, Math.max(11, sunHeight * 26 + 8), 14],
    [angle, sunHeight]
  );

  // Procedural tropical atmospheric sky shader with Rayleigh gradient, cirrus wisps & solar glow
  const skyShaderArgs = useMemo(
    () => ({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uHorizonColor: { value: new THREE.Color("#c8eaf9") },
        uMidColor: { value: new THREE.Color("#6bb5ed") },
        uZenithColor: { value: new THREE.Color("#246ac2") },
        uSunDir: { value: new THREE.Vector3(0.45, 0.72, 0.35).normalize() },
        uSunGlowColor: { value: new THREE.Color("#fff3c9") },
        uTime: { value: 0 },
        uDaylight: { value: 1 },
        uRain: { value: 0 },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(worldPos.xyz - vec3(0.0, -6.0, 0.0));
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldDir;
        uniform vec3 uHorizonColor;
        uniform vec3 uMidColor;
        uniform vec3 uZenithColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunGlowColor;
        uniform float uTime;
        uniform float uDaylight;
        uniform float uRain;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 3; i++) {
            v += a * noise(p);
            p *= 2.07;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.32, h));
          sky = mix(sky, uZenithColor, smoothstep(0.28, 0.92, h));

          // Subtle upper-troposphere cirrus cloud veils
          vec2 skyUv = dir.xz / max(0.09, h + 0.08);
          float wisp = fbm(skyUv * 0.42 + vec2(uTime * 0.008, uTime * 0.004));
          float cirrus = smoothstep(0.52, 0.84, wisp) * smoothstep(0.04, 0.24, h) * (1.0 - uRain * 0.45);
          vec3 cirrusCol = mix(vec3(0.45, 0.56, 0.72), vec3(0.98, 0.99, 1.0), uDaylight);
          sky = mix(sky, cirrusCol, cirrus * 0.28);

          // Soft atmospheric sun halo & warm horizon scatter
          float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
          float halo = pow(sunAmt, 10.0) * 0.26 * uDaylight * (1.0 - uRain * 0.8);
          float disc = pow(sunAmt, 140.0) * 0.75 * uDaylight * (1.0 - uRain * 0.9);
          sky += uSunGlowColor * (halo + disc);

          gl_FragColor = vec4(sky, 1.0);
        }
      `,
    }),
    []
  );

  // Sync sky uniforms cleanly in effect / frame
  useEffect(() => {
    const mat = skyMatRef.current;
    if (!mat) return;
    mat.uniforms.uHorizonColor.value.set(skyPalette.horizonHex);
    mat.uniforms.uMidColor.value.set(skyPalette.midHex);
    mat.uniforms.uZenithColor.value.set(skyPalette.zenithHex);
    mat.uniforms.uSunDir.value.set(...sunPos).normalize();
    mat.uniforms.uSunGlowColor.value.set(sunColor);
    mat.uniforms.uDaylight.value = daylight;
    mat.uniforms.uRain.value = rainStrength;
  }, [skyPalette, sunPos, sunColor, daylight, rainStrength]);

  // Multi-lobe drifting soft cumulus cloud formations (1 instanced draw call)
  const cloudPuffs = useMemo(() => {
    const rand = seededRandom(8247);
    const items: Array<{
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      speed: number;
    }> = [];

    // 18 organic cloud clusters x 4 overlapping soft puffs = 72 instances
    for (let c = 0; c < 18; c++) {
      // Bias front half of clusters along scenic north-west sky arc while keeping full 360 sky coverage
      const ang =
        c < 11
          ? -Math.PI * 0.9 + (c / 10) * Math.PI * 0.85 + (rand() - 0.5) * 0.2
          : rand() * Math.PI * 2;
      const dist = 48 + rand() * 44;
      const cx = Math.cos(ang) * dist;
      const cz = Math.sin(ang) * dist;
      const cy = 14.2 + rand() * 11.5;
      const clusterScale = 1.0 + rand() * 0.75;
      const speed = 0.28 + rand() * 0.26;

      for (let p = 0; p < 4; p++) {
        items.push({
          x: cx + (rand() - 0.5) * 9.5 * clusterScale,
          y: cy + (p === 0 ? 0.9 : (rand() - 0.5) * 1.4),
          z: cz + (rand() - 0.5) * 6.5 * clusterScale,
          sx: (12.5 + rand() * 8.5) * clusterScale,
          sy: (5.2 + rand() * 3.4) * clusterScale,
          speed,
        });
      }
    }
    return items;
  }, []);

  const cloudPositionsX = useRef<Float32Array | null>(null);
  const cloudDummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    cloudPositionsX.current = Float32Array.from(cloudPuffs.map((p) => p.x));
    const mesh = cloudMeshRef.current;
    if (!mesh) return;
    cloudPuffs.forEach((p, idx) => {
      cloudDummy.position.set(p.x, p.y, p.z);
      cloudDummy.rotation.set(0, 0, 0);
      cloudDummy.scale.set(p.sx, p.sy, 1);
      cloudDummy.updateMatrix();
      mesh.setMatrixAt(idx, cloudDummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [cloudPuffs, cloudDummy]);

  const cloudTint = useMemo(() => {
    const dayCol = new THREE.Color("#ffffff");
    const duskCol = new THREE.Color("#ffdcc0");
    const nightCol = new THREE.Color("#3b5575");
    const rainCol = new THREE.Color("#b4c4d0");
    const col = new THREE.Color()
      .copy(nightCol)
      .lerp(dayCol, daylight)
      .lerp(duskCol, duskness * 0.42)
      .lerp(rainCol, rainStrength * 0.6);
    return `#${col.getHexString()}`;
  }, [daylight, duskness, rainStrength]);

  // Rain particle buffer
  const rainCount = quality === "high" ? 720 : 400;
  const rainPositions = useMemo(() => {
    const rand = seededRandom(1729);
    const arr = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      arr[i * 3] = (rand() - 0.5) * 44;
      arr[i * 3 + 1] = rand() * 20;
      arr[i * 3 + 2] = (rand() - 0.5) * 44;
    }
    return arr;
  }, [rainCount]);

  // Pollen / Fireflies buffer
  const moteCount = quality === "high" ? 130 : 80;
  const moteBase = useMemo(() => {
    const rand = seededRandom(6061);
    const arr = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      arr[i * 3] = (rand() - 0.5) * 32;
      arr[i * 3 + 1] = 0.6 + rand() * 5.8;
      arr[i * 3 + 2] = (rand() - 0.5) * 32;
    }
    return arr;
  }, [moteCount]);

  const moteRenderArray = useMemo(() => new Float32Array(moteBase), [moteBase]);

  useFrame(({ clock, camera }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;

    if (skyMatRef.current) {
      skyMatRef.current.uniforms.uTime.value = t;
    }

    if (cloudMeshRef.current && cloudPositionsX.current) {
      const xs = cloudPositionsX.current;
      const mesh = cloudMeshRef.current;
      for (let i = 0; i < cloudPuffs.length; i++) {
        const p = cloudPuffs[i];
        let x = xs[i] + p.speed * dt;
        if (x > 96) x = -96;
        xs[i] = x;

        const yaw = Math.atan2(camera.position.x - x, camera.position.z - p.z);
        cloudDummy.position.set(x, p.y, p.z);
        cloudDummy.rotation.set(0.08, yaw, 0);
        cloudDummy.scale.set(p.sx, p.sy, 1);
        cloudDummy.updateMatrix();
        mesh.setMatrixAt(i, cloudDummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }

    if (rainRef.current && rainStrength > 0.04) {
      const pos = rainRef.current.geometry.attributes
        .position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      const speed = 18 + rainStrength * 14;
      for (let i = 0; i < rainCount; i++) {
        let y = arr[i * 3 + 1] - speed * dt;
        if (y < 0) y = 19 + (i % 5) * 0.4;
        arr[i * 3 + 1] = y;
      }
      pos.needsUpdate = true;
    }

    if (motesRef.current) {
      const pos = motesRef.current.geometry.attributes
        .position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      for (let i = 0; i < moteCount; i++) {
        arr[i * 3] = moteBase[i * 3] + Math.sin(t * 0.48 + i) * 0.55;
        arr[i * 3 + 1] =
          moteBase[i * 3 + 1] + Math.cos(t * 0.72 + i * 0.7) * 0.35;
        arr[i * 3 + 2] =
          moteBase[i * 3 + 2] + Math.cos(t * 0.45 + i * 1.1) * 0.55;
      }
      pos.needsUpdate = true;
    }
  });

  const sunBeamOpacity = Math.max(0, (effectiveDay - 0.36) * 0.055);
  const shadowSize = quality === "high" ? 2048 : 1024;

  return (
    <>
      <color attach="background" args={[skyPalette.fogHex]} />
      <fogExp2 attach="fog" args={[skyPalette.fogHex, 0.0068 + rainStrength * 0.009]} />

      {/* Atmospheric Daytime Sky Dome */}
      <mesh renderOrder={-2}>
        <sphereGeometry args={[135, 32, 24]} />
        <shaderMaterial ref={skyMatRef} args={[skyShaderArgs]} />
      </mesh>

      {/* Soft Drifting Cumulus Clouds */}
      <instancedMesh
        ref={cloudMeshRef}
        args={[undefined, undefined, cloudPuffs.length]}
        frustumCulled={false}
        renderOrder={-1}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          ref={cloudMatRef}
          map={cloudMap}
          color={cloudTint}
          transparent
          opacity={0.88 - rainStrength * 0.12}
          depthWrite={false}
          side={THREE.DoubleSide}
          fog={false}
        />
      </instancedMesh>

      {/* Bright Sky-Blue Overhead + Lush Green Canopy Floor Bounce Light */}
      <hemisphereLight
        args={[
          daylight > 0.45 ? "#cbeaff" : "#6495ba",
          "#446e38",
          1.05 + effectiveDay * 0.85,
        ]}
      />

      {/* Warm Tropical Sunlight Key Light */}
      <directionalLight
        ref={dirLightRef}
        position={sunPos}
        color={sunColor}
        intensity={1.15 + effectiveDay * 2.35}
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-near={2}
        shadow-camera-far={78}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />

      {/* Cool Foliage & Sky Rim Fill Light */}
      <directionalLight
        position={[-16, 11, -15]}
        color={daylight > 0.45 ? "#8edbb9" : "#3a5f8a"}
        intensity={0.92}
      />
      <ambientLight intensity={0.44} color="#e8f8ee" />

      {/* Gentle Morning Sunlight Filtering Through Canopy Gaps */}
      {sunBeamOpacity > 0.005 && (
        <group>
          {[
            [-3.5, 8.8, -2.5],
            [4.8, 9.2, 3.8],
            [-7.2, 8.6, 5.5],
          ].map((pos, idx) => (
            <mesh
              key={idx}
              position={pos as [number, number, number]}
              rotation={[0.18, 0, -0.24]}
            >
              <coneGeometry args={[3.2, 18, 12, 1, true]} />
              <meshBasicMaterial
                color="#fef3c7"
                transparent
                opacity={sunBeamOpacity}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Subtle Pollen Spores / Nocturnal Fireflies */}
      <points ref={motesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[moteRenderArray, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={daylight < 0.4 ? 0.16 : 0.085}
          color={daylight < 0.4 ? "#bef264" : "#fef08a"}
          transparent
          opacity={daylight < 0.4 ? 0.72 : 0.34}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Dynamic Rainforest Rain */}
      {rainStrength > 0.04 && (
        <points ref={rainRef}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[rainPositions, 3]}
            />
          </bufferGeometry>
          <pointsMaterial
            size={0.13}
            color="#cbd5e1"
            transparent
            opacity={0.35 + rainStrength * 0.38}
            depthWrite={false}
          />
        </points>
      )}
    </>
  );
}
