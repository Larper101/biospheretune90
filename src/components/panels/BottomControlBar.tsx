"use client";

import {
  Camera,
  CloudRain,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  Sun,
} from "lucide-react";
import type {
  CameraPreset,
  EnvironmentState,
  SimulationSpeed,
} from "@/types/ecosystem";

interface BottomControlBarProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  speed: SimulationSpeed;
  onChangeSpeed: (speed: SimulationSpeed) => void;
  day: number;
  onAdvanceDays: (days: number) => void;
  onRequestReset: () => void;
  environment: EnvironmentState;
  onUpdateEnvironment: (
    patch: Partial<Pick<EnvironmentState, "rainfall" | "sunlight" | "timeOfDay">>
  ) => void;
  cameraPreset: CameraPreset;
  onSelectCameraPreset: (preset: CameraPreset) => void;
}

export function BottomControlBar({
  isPlaying,
  onTogglePlay,
  speed,
  onChangeSpeed,
  day,
  onAdvanceDays,
  onRequestReset,
  environment,
  onUpdateEnvironment,
  cameraPreset,
  onSelectCameraPreset,
}: BottomControlBarProps) {
  return (
    <section
      aria-label="Simulation time and environment controls"
      className="no-print bio-glass z-20 flex flex-wrap items-center justify-between gap-3 border-t border-emerald-400/15 px-3 py-2.5 sm:px-5"
    >
      {/* Left: Playback, Speed & Reset */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onTogglePlay}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-all ${
            isPlaying
              ? "border-amber-400/40 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30"
              : "border-emerald-400/45 bg-emerald-500/25 text-emerald-50 hover:bg-emerald-500/35"
          }`}
        >
          {isPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Play</span>
            </>
          )}
        </button>

        <div
          role="group"
          aria-label="Simulation speed"
          className="inline-flex items-center rounded-xl border border-emerald-400/15 bg-emerald-950/60 p-0.5"
        >
          {([1, 2, 5] as SimulationSpeed[]).map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => onChangeSpeed(spd)}
              aria-pressed={speed === spd}
              className={`rounded-lg px-2.5 py-1 font-mono-tabular text-xs font-medium transition-colors ${
                speed === spd
                  ? "bg-emerald-500/30 text-emerald-100"
                  : "text-emerald-200/65 hover:text-emerald-100"
              }`}
            >
              {spd}x
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onRequestReset}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-emerald-400/20 bg-emerald-950/60 px-3 py-1.5 text-xs font-medium text-emerald-100 transition-colors hover:border-rose-400/40 hover:bg-rose-950/40 hover:text-rose-100"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      {/* Center: Time Machine Progression */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-300/75">
          <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Time Machine</span>
          <span className="font-mono-tabular text-emerald-200">
            (Day {day})
          </span>
        </span>
        <div className="flex items-center gap-1">
          {[1, 7, 30, 100].map((jump) => (
            <button
              key={jump}
              type="button"
              onClick={() => onAdvanceDays(jump)}
              className="rounded-lg border border-emerald-400/20 bg-emerald-950/65 px-2.5 py-1 font-mono-tabular text-xs font-medium text-emerald-100 transition-colors hover:border-emerald-400/45 hover:bg-emerald-500/20"
            >
              +{jump}d
            </button>
          ))}
        </div>
      </div>

      {/* Right: Environmental Conditions & Camera */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label
            htmlFor="ctrl-rain"
            className="inline-flex items-center gap-1 text-xs text-sky-200"
          >
            <CloudRain className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            <span className="hidden lg:inline">Rain</span>
          </label>
          <input
            id="ctrl-rain"
            type="range"
            min={5}
            max={100}
            value={Math.round(environment.rainfall)}
            onChange={(e) =>
              onUpdateEnvironment({ rainfall: Number(e.target.value) })
            }
            aria-valuetext={`${Math.round(environment.rainfall)} percent rainfall`}
            className="bio-slider w-20"
          />
          <span className="font-mono-tabular w-8 text-[11px] text-sky-200/85">
            {Math.round(environment.rainfall)}%
          </span>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="ctrl-sun"
            className="inline-flex items-center gap-1 text-xs text-amber-200"
          >
            <Sun className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span className="hidden lg:inline">Time</span>
          </label>
          <input
            id="ctrl-sun"
            type="range"
            min={0}
            max={100}
            value={Math.round(environment.timeOfDay * 100)}
            onChange={(e) =>
              onUpdateEnvironment({ timeOfDay: Number(e.target.value) / 100 })
            }
            aria-valuetext={`Time of day ${Math.round(environment.timeOfDay * 24)} hours`}
            className="bio-slider w-20"
          />
        </div>

        <div className="flex items-center gap-1">
          <Camera
            className="mr-0.5 h-3.5 w-3.5 text-emerald-300/75"
            aria-hidden="true"
          />
          {(
            [
              { id: "overview", label: "Reset View" },
              { id: "riverbank", label: "River" },
              { id: "canopy", label: "Canopy" },
            ] as Array<{ id: CameraPreset; label: string }>
          ).map((cam) => (
            <button
              key={cam.id}
              type="button"
              onClick={() => onSelectCameraPreset(cam.id)}
              className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                cameraPreset === cam.id
                  ? "border-emerald-400/45 bg-emerald-500/20 text-emerald-100"
                  : "border-emerald-400/15 bg-emerald-950/60 text-emerald-200/75 hover:border-emerald-400/35"
              }`}
            >
              {cam.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
