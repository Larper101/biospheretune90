"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import type { CameraPreset } from "@/types/ecosystem";

interface CameraRigProps {
  preset: CameraPreset;
  presetTrigger: number;
  focusTarget: [number, number, number] | null;
  focusTrigger: number;
}

const PRESET_VIEWS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [12.5, 4.3, 14.6], target: [-0.8, 3.15, -3.5] },
  riverbank: { pos: [6.8, 2.75, 7.2], target: [-1.4, 1.55, -1.8] },
  canopy: { pos: [12.2, 9.6, 11.5], target: [-0.5, 5.2, -3.0] },
  "forest-floor": { pos: [7.8, 2.45, 8.6], target: [2.2, 1.45, 1.8] },
};

export function CameraRig({
  preset,
  presetTrigger,
  focusTarget,
  focusTrigger,
}: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();
  const desiredPos = useRef<THREE.Vector3 | null>(null);
  const desiredTarget = useRef<THREE.Vector3 | null>(null);
  const isAnimating = useRef(false);

  // Trigger camera glide on preset selection
  useEffect(() => {
    const view = PRESET_VIEWS[preset];
    desiredPos.current = new THREE.Vector3(...view.pos);
    desiredTarget.current = new THREE.Vector3(...view.target);
    isAnimating.current = true;
  }, [preset, presetTrigger]);

  // Trigger camera glide to selected species
  useEffect(() => {
    if (!focusTarget || focusTrigger === 0) return;
    desiredTarget.current = new THREE.Vector3(...focusTarget);
    desiredPos.current = new THREE.Vector3(
      focusTarget[0] + 6.5,
      Math.max(3.2, focusTarget[1] + 3.4),
      focusTarget[2] + 6.5
    );
    isAnimating.current = true;
  }, [focusTarget, focusTrigger]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (isAnimating.current && desiredPos.current && desiredTarget.current) {
      const alpha = Math.min(1, delta * 3.4);
      camera.position.lerp(desiredPos.current, alpha);
      controls.target.lerp(desiredTarget.current, alpha);

      if (
        camera.position.distanceTo(desiredPos.current) < 0.08 &&
        controls.target.distanceTo(desiredTarget.current) < 0.08
      ) {
        isAnimating.current = false;
      }
    }
    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.06}
      minDistance={5.0}
      maxDistance={42}
      maxPolarAngle={Math.PI * 0.485}
      minPolarAngle={0.16}
      onStart={() => {
        // Cancel automatic glide immediately when the user grabs the camera
        isAnimating.current = false;
      }}
    />
  );
}
