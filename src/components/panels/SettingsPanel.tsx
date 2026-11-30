"use client";

import {
  CloudRain,
  Cpu,
  Database,
  Eye,
  Sun,
  Trash2,
  Volume2,
} from "lucide-react";
import type { UserSettings } from "@/types/ecosystem";

interface SettingsPanelProps {
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  savedReportCount: number;
  onClearSavedReports: () => void;
  onRequestResetEcosystem: () => void;
}

export function SettingsPanel({
  settings,
  onUpdateSettings,
  savedReportCount,
  onClearSavedReports,
  onRequestResetEcosystem,
}: SettingsPanelProps) {
  return (
    <div className="bio-scroll h-full space-y-6 p-4 sm:p-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-300/75">
          Platform Preferences
        </span>
        <h1 className="mt-1 text-2xl font-bold text-emerald-50">
          Observatory Settings
        </h1>
        <p className="mt-1 text-sm text-emerald-100/75">
          Configure 3D graphics performance, atmospheric cycles, spoken audio,
          and browser persistence. Preferences save automatically.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Simulation & Atmosphere */}
        <section className="bio-glass space-y-4 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-emerald-100">
            Simulation &amp; Atmosphere
          </h2>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-emerald-400/15 bg-emerald-950/45 p-3">
            <span className="flex items-center gap-2.5 text-xs">
              <Sun className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span>
                <strong className="block text-emerald-50">
                  Automatic Day &amp; Night Cycle
                </strong>
                <span className="text-emerald-200/65">
                  Advance sunlight angle as simulated days progress
                </span>
              </span>
            </span>
            <input
              type="checkbox"
              checked={settings.autoDayNightCycle}
              onChange={(e) =>
                onUpdateSettings({ autoDayNightCycle: e.target.checked })
              }
              className="bio-switch"
              {...({ switch: "" } as Record<string, string>)}
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-emerald-400/15 bg-emerald-950/45 p-3">
            <span className="flex items-center gap-2.5 text-xs">
              <CloudRain className="h-4 w-4 text-sky-300" aria-hidden="true" />
              <span>
                <strong className="block text-emerald-50">
                  Dynamic Rain &amp; Mist Effects
                </strong>
                <span className="text-emerald-200/65">
                  Render raindrop particles during monsoon or high rainfall
                </span>
              </span>
            </span>
            <input
              type="checkbox"
              checked={settings.weatherEffects}
              onChange={(e) =>
                onUpdateSettings({ weatherEffects: e.target.checked })
              }
              className="bio-switch"
              {...({ switch: "" } as Record<string, string>)}
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-emerald-400/15 bg-emerald-950/45 p-3">
            <span className="flex items-center gap-2.5 text-xs">
              <Eye className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              <span>
                <strong className="block text-emerald-50">
                  Floating 3D Species Labels
                </strong>
                <span className="text-emerald-200/65">
                  Always show population callouts over all wildlife
                </span>
              </span>
            </span>
            <input
              type="checkbox"
              checked={settings.show3DLabels}
              onChange={(e) =>
                onUpdateSettings({ show3DLabels: e.target.checked })
              }
              className="bio-switch"
              {...({ switch: "" } as Record<string, string>)}
            />
          </label>
        </section>

        {/* Graphics & Voice */}
        <section className="bio-glass space-y-4 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-emerald-100">
            Graphics &amp; Narration
          </h2>

          <div className="space-y-2 rounded-xl border border-emerald-400/15 bg-emerald-950/45 p-3 text-xs">
            <div className="flex items-center gap-2 font-semibold text-emerald-50">
              <Cpu className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              <span>3D Rendering Quality</span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              {(["balanced", "high"] as const).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onUpdateSettings({ graphicsQuality: q })}
                  className={`rounded-lg border px-3 py-1.5 font-medium capitalize transition-colors ${
                    settings.graphicsQuality === q
                      ? "border-emerald-400/50 bg-emerald-500/25 text-emerald-50"
                      : "border-emerald-400/15 bg-emerald-950/60 text-emerald-200/75"
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-emerald-400/15 bg-emerald-950/45 p-3">
            <span className="flex items-center gap-2.5 text-xs">
              <Volume2 className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              <span>
                <strong className="block text-emerald-50">
                  Spoken Science Lab Explanations
                </strong>
                <span className="text-emerald-200/65">
                  Automatically read Research Lab answers aloud via Speech Synthesis
                </span>
              </span>
            </span>
            <input
              type="checkbox"
              checked={settings.spokenResponses}
              onChange={(e) =>
                onUpdateSettings({ spokenResponses: e.target.checked })
              }
              className="bio-switch"
              {...({ switch: "" } as Record<string, string>)}
            />
          </label>
        </section>

        {/* Deterministic Engine & Storage */}
        <section className="bio-glass space-y-3 rounded-2xl p-5 md:col-span-2">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-emerald-100">
              Simulation Engine &amp; Browser Storage
            </h2>
          </div>

          <p className="text-xs leading-relaxed text-emerald-100/80">
            Engine status:{" "}
            <strong className="text-emerald-200">
              Active (Self-Contained Deterministic Ecosystem Model)
            </strong>
            . Experiments, Research Lab Q&amp;A, Analytics charts, and scientific
            reports run locally in real time with no external API key required.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onClearSavedReports}
              disabled={savedReportCount === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/20 bg-emerald-950/60 px-3.5 py-2 text-xs font-medium text-emerald-100 transition-colors hover:border-amber-400/40 disabled:opacity-45"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear Saved Reports ({savedReportCount})</span>
            </button>

            <button
              type="button"
              onClick={onRequestResetEcosystem}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-950/45 px-3.5 py-2 text-xs font-medium text-rose-100 transition-colors hover:bg-rose-900/50"
            >
              <span>Reset Entire Simulation</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
