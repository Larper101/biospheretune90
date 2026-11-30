"use client";

import {
  Component,
  Suspense,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Canvas } from "@react-three/fiber";
import { AlertTriangle, RotateCcw, Trees } from "lucide-react";
import * as THREE from "three";
import type {
  CameraPreset,
  SimulationState,
  SpeciesId,
  UserSettings,
} from "@/types/ecosystem";
import { Atmosphere } from "./Atmosphere";
import { TerrainAndRiver } from "./TerrainAndRiver";
import { Vegetation } from "./Vegetation";
import { Wildlife } from "./Wildlife";
import { CameraRig } from "./CameraRig";

interface RainforestCanvasProps {
  simState: SimulationState;
  selectedSpeciesId: SpeciesId | null;
  onSelectSpecies: (id: SpeciesId | null) => void;
  cameraPreset: CameraPreset;
  presetTrigger: number;
  focusTarget: [number, number, number] | null;
  focusTrigger: number;
  settings: UserSettings;
  onSceneReady?: () => void;
  onSceneFallback?: (reason: string) => void;
}

interface ErrorBoundaryProps {
  onError: (error: Error) => void;
  fallback: ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    this.props.onError(error);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

const emptySubscribe = () => () => {};

function detectWebGLSupport(): boolean {
  if (typeof document === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("experimental-webgl");
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function RainforestCanvas({
  simState,
  selectedSpeciesId,
  onSelectSpecies,
  cameraPreset,
  presetTrigger,
  focusTarget,
  focusTrigger,
  settings,
  onSceneReady,
  onSceneFallback,
}: RainforestCanvasProps) {
  const [isRenderPaused, setIsRenderPaused] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const webglSupported = useSyncExternalStore(
    emptySubscribe,
    detectWebGLSupport,
    () => true
  );

  // Pause background WebGL work only when the browser tab is hidden
  useEffect(() => {
    const onVisibility = () => {
      setIsRenderPaused(document.hidden);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // Notify parent immediately if WebGL is unavailable so splash screen never blocks
  useEffect(() => {
    if (!webglSupported) {
      onSceneFallback?.(
        "WebGL 3D acceleration is unavailable in this browser session."
      );
    }
  }, [webglSupported, onSceneFallback]);

  const fallbackReason =
    webglError ||
    (!webglSupported
      ? "WebGL could not be initialized on this device or browser profile."
      : null);

  if (fallbackReason) {
    return (
      <div
        className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.16),_#070c0a_70%)] p-6"
        aria-label="3D rainforest fallback status"
      >
        <div className="bio-glass-elevated max-w-md space-y-4 rounded-2xl p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-500/15 text-amber-300">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-emerald-50">
              3D WebGL Viewport Unavailable
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/80">
              {fallbackReason} All ecosystem simulations, species inspection,
              Experiment Lab options, Science Lab Q&amp;A, Analytics charts, and
              Reports remain fully operational.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-950/70 px-3 py-1 text-emerald-200">
              <Trees className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              Day {simState.day} · Stability {simState.metrics.ecosystemStability}%
            </span>
            <button
              type="button"
              onClick={() => {
                setWebglError(null);
                setRetryKey((k) => k + 1);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3.5 py-1.5 font-medium text-emerald-50 hover:bg-emerald-500/30"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry 3D Canvas</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleBoundaryError = (error: Error) => {
    const msg =
      error.message || "Unable to initialize the 3D WebGL rainforest context.";
    setWebglError(msg);
    onSceneFallback?.(msg);
  };

  return (
    <div
      className="relative h-full w-full select-none"
      aria-label="Interactive 3D tropical rainforest ecosystem viewport"
    >
      <WebGLErrorBoundary
        key={retryKey}
        onError={handleBoundaryError}
        fallback={null}
      >
        <Canvas
          shadows
          dpr={settings.graphicsQuality === "high" ? [1, 2] : [1, 1.5]}
          frameloop={isRenderPaused ? "demand" : "always"}
          camera={{ position: [12.5, 4.3, 14.6], fov: 48, near: 0.2, far: 260 }}
          gl={{
            antialias: true,
            powerPreference: "default",
            failIfMajorPerformanceCaveat: false,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const onLost = (e: Event) => {
              e.preventDefault();
              const msg = "WebGL graphics context was interrupted by the browser.";
              setWebglError(msg);
              onSceneFallback?.(msg);
            };
            canvas.addEventListener("webglcontextlost", onLost, { once: true });
            onSceneReady?.();
          }}
          onPointerMissed={() => {
            // Keep existing selection intact unless explicitly closed
          }}
        >
          <Suspense fallback={null}>
            <Atmosphere
              timeOfDay={simState.environment.timeOfDay}
              rainfall={simState.environment.rainfall}
              sunlight={simState.environment.sunlight}
              weatherEffects={settings.weatherEffects}
              quality={settings.graphicsQuality}
            />

            <TerrainAndRiver
              waterAvailability={simState.environment.waterAvailability}
              rainfall={simState.environment.rainfall}
              plantHealth={simState.metrics.plantHealth}
              fungiPopulation={simState.species["fungi-decomposers"].population}
              timeOfDay={simState.environment.timeOfDay}
              selectedSpeciesId={selectedSpeciesId}
              onSelectSpecies={(id) => onSelectSpecies(id)}
            />

            <Vegetation
              heliconiaPopulation={simState.species.heliconia.population}
              plantHealth={simState.metrics.plantHealth}
              waterAvailability={simState.environment.waterAvailability}
              selectedSpeciesId={selectedSpeciesId}
              onSelectSpecies={(id) => onSelectSpecies(id)}
              quality={settings.graphicsQuality}
            />

            <Wildlife
              species={simState.species}
              waterAvailability={simState.environment.waterAvailability}
              selectedSpeciesId={selectedSpeciesId}
              onSelectSpecies={(id) => onSelectSpecies(id)}
              showLabels={settings.show3DLabels}
            />

            <CameraRig
              preset={cameraPreset}
              presetTrigger={presetTrigger}
              focusTarget={focusTarget}
              focusTrigger={focusTrigger}
            />
          </Suspense>
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
