"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Sparkles } from "lucide-react";
import { TopNavBar } from "./layout/TopNavBar";
import { LeftSidebar } from "./layout/LeftSidebar";
import { BottomControlBar } from "./panels/BottomControlBar";
import { SpeciesInspectorPanel } from "./panels/SpeciesInspectorPanel";
import { BioDialog } from "./ui/BioDialog";
import { BrandMark } from "./ui/BrandMark";
import { PolyfillLoader } from "./ui/PolyfillLoader";
import { useVoiceInteraction } from "@/hooks/useVoiceInteraction";
import {
  advanceSimulationDays,
  applyExperimentToState,
  createInitialSimulationState,
  stepSimulationDay,
  updateEnvironmentControl,
} from "@/lib/simulation/engine";
import type {
  AppliedExperiment,
  CameraPreset,
  EnvironmentState,
  ExperimentPlan,
  ExperimentReportData,
  NavSection,
  SimulationSpeed,
  SimulationState,
  SpeciesId,
  UserSettings,
} from "@/types/ecosystem";

const RainforestCanvas = dynamic(
  () => import("./scene/RainforestCanvas").then((m) => m.RainforestCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#070c0a] text-xs text-emerald-200/70">
        Loading 3D Rainforest WebGL Scene...
      </div>
    ),
  }
);

const SpeciesPanel = dynamic(
  () => import("./panels/SpeciesPanel").then((m) => m.SpeciesPanel),
  { ssr: false }
);
const ExperimentsPanel = dynamic(
  () => import("./panels/ExperimentsPanel").then((m) => m.ExperimentsPanel),
  { ssr: false }
);
const ResearchLabPanel = dynamic(
  () => import("./panels/ResearchLabPanel").then((m) => m.ResearchLabPanel),
  { ssr: false }
);
const ReportsAndAnalyticsPanel = dynamic(
  () =>
    import("./panels/ReportsAndAnalyticsPanel").then(
      (m) => m.ReportsAndAnalyticsPanel
    ),
  { ssr: false }
);
const SettingsPanel = dynamic(
  () => import("./panels/SettingsPanel").then((m) => m.SettingsPanel),
  { ssr: false }
);

const SETTINGS_STORAGE_KEY = "biosphere_ai_settings_v1";
const REPORTS_STORAGE_KEY = "biosphere_ai_reports_v1";

const DEFAULT_SETTINGS: UserSettings = {
  autoDayNightCycle: true,
  weatherEffects: true,
  graphicsQuality: "high",
  spokenResponses: false,
  show3DLabels: false,
};

export function BiosphereWorkspace() {
  const [simState, setSimState] = useState<SimulationState>(() =>
    createInitialSimulationState()
  );
  const [activeSection, setActiveSection] = useState<NavSection>("ecosystem");
  const [reportsInitialTab, setReportsInitialTab] = useState<
    "analytics" | "reports"
  >("analytics");
  const [focusExperimentForReport, setFocusExperimentForReport] =
    useState<AppliedExperiment | null>(null);

  const [selectedSpeciesId, setSelectedSpeciesId] = useState<SpeciesId | null>(
    null
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<SimulationSpeed>(1);

  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("overview");
  const [presetTrigger, setPresetTrigger] = useState(0);
  const [focusTarget, setFocusTarget] = useState<[number, number, number] | null>(
    null
  );
  const [focusTrigger, setFocusTrigger] = useState(0);

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [savedReports, setSavedReports] = useState<ExperimentReportData[]>([]);

  const [showSplash, setShowSplash] = useState(true);
  const [splashProgress, setSplashProgress] = useState(25);
  const [sceneReady, setSceneReady] = useState(false);
  const [sceneFallback, setSceneFallback] = useState(false);

  const voice = useVoiceInteraction();

  const handleDismissSplash = useCallback(() => {
    setSplashProgress(100);
    setShowSplash(false);
  }, []);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const handleSceneFallback = useCallback(() => {
    setSceneFallback(true);
  }, []);

  // Load persisted user preferences & saved reports safely after mount
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        const rawSettings = localStorage.getItem(SETTINGS_STORAGE_KEY);
        if (rawSettings) {
          const parsed = JSON.parse(rawSettings) as Partial<UserSettings>;
          setSettings((prev) => ({ ...prev, ...parsed }));
        }
        const rawReports = localStorage.getItem(REPORTS_STORAGE_KEY);
        if (rawReports) {
          const parsedReports = JSON.parse(rawReports) as ExperimentReportData[];
          if (Array.isArray(parsedReports)) {
            setSavedReports(parsedReports.slice(0, 12));
          }
        }
      } catch {
        // Ignore malformed local storage
      }
    });

    return () => window.cancelAnimationFrame(raf);
  }, []);

  // Advance progress smoothly and never block entry behind WebGL initialization
  useEffect(() => {
    if (!showSplash) return;

    if (sceneReady || sceneFallback) {
      const completeRaf = window.requestAnimationFrame(() => {
        setSplashProgress(100);
      });
      const hideTimer = window.setTimeout(() => {
        setShowSplash(false);
      }, 320);
      return () => {
        window.cancelAnimationFrame(completeRaf);
        window.clearTimeout(hideTimer);
      };
    }

    const tick = window.setInterval(() => {
      setSplashProgress((prev) => (prev < 88 ? Math.min(88, prev + 9) : prev));
    }, 140);

    // Guarantee entry within 2.1s even if WebGL takes extra time
    const safetyTimer = window.setTimeout(() => {
      setSplashProgress(100);
      window.setTimeout(() => setShowSplash(false), 250);
    }, 1850);

    return () => {
      window.clearInterval(tick);
      window.clearTimeout(safetyTimer);
    };
  }, [showSplash, sceneReady, sceneFallback]);

  // Deterministic playback loop
  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = speed === 1 ? 1400 : speed === 2 ? 700 : 280;
    const timer = window.setInterval(() => {
      setSimState((prev) =>
        stepSimulationDay(prev, settings.autoDayNightCycle)
      );
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, speed, settings.autoDayNightCycle]);

  const handleUpdateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const handleSaveReport = useCallback((report: ExperimentReportData) => {
    setSavedReports((prev) => {
      const next = [report, ...prev.filter((r) => r.id !== report.id)].slice(
        0,
        10
      );
      try {
        localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const handleClearSavedReports = useCallback(() => {
    setSavedReports([]);
    try {
      localStorage.removeItem(REPORTS_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const handleSelectCameraPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setPresetTrigger((n) => n + 1);
  }, []);

  const handleFocusSpecies = useCallback(
    (id: SpeciesId) => {
      const target = simState.species[id]?.cameraTarget ?? [0, 1.5, 0];
      setSelectedSpeciesId(id);
      setFocusTarget(target);
      setFocusTrigger((n) => n + 1);
      setActiveSection("ecosystem");
    },
    [simState.species]
  );

  const handleAdvanceDays = useCallback(
    (days: number) => {
      setSimState((prev) =>
        advanceSimulationDays(prev, days, settings.autoDayNightCycle)
      );
    },
    [settings.autoDayNightCycle]
  );

  const handleUpdateEnvironment = useCallback(
    (patch: Partial<Pick<EnvironmentState, "rainfall" | "sunlight" | "timeOfDay">>) => {
      setSimState((prev) => updateEnvironmentControl(prev, patch));
    },
    []
  );

  const handleLaunchExperiment = useCallback((plan: ExperimentPlan) => {
    setSimState((prev) => applyExperimentToState(prev, plan));
    setIsPlaying(true);
  }, []);

  const handleConfirmReset = useCallback(() => {
    setIsPlaying(false);
    setSimState(createInitialSimulationState());
    setSelectedSpeciesId(null);
    setCameraPreset("overview");
    setPresetTrigger((n) => n + 1);
    setResetDialogOpen(false);
  }, []);

  const isSplitOverlay =
    activeSection === "experiments" || activeSection === "research-lab";
  const isFullOverlay =
    activeSection === "species" ||
    activeSection === "reports" ||
    activeSection === "settings";

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#070c0a]">
      <PolyfillLoader />

      {/* Introductory Atmospheric Loading Screen */}
      {showSplash && (
        <div
          data-splash-overlay="true"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#060b09] px-6 text-center transition-opacity duration-300"
        >
          <div className="relative mb-6 flex items-center justify-center">
            <div className="bio-spin-slow absolute h-24 w-24 rounded-full border border-dashed border-emerald-400/35" />
            <BrandMark className="h-14 w-14" />
          </div>
          <h1 className="text-2xl font-bold tracking-[0.2em] text-emerald-50 sm:text-3xl">
            BIOSPHERE <span className="text-emerald-400">AI</span>
          </h1>
          <p className="mt-2 max-w-md text-xs text-emerald-200/75 sm:text-sm">
            {sceneReady
              ? "3D Tropical Rainforest Canopy Ready"
              : sceneFallback
                ? "Observatory Engine Ready (2D Telemetry Fallback Active)"
                : "Initializing 3D Tropical Rainforest Canopy & Deterministic Ecosystem Engine..."}
          </p>
          <div className="mt-5 flex w-56 flex-col items-center gap-1.5">
            <progress
              aria-label="Loading Biosphere AI"
              value={splashProgress}
              max={100}
              className="bio-progress h-2 w-full overflow-hidden rounded-full"
            />
            <span className="font-mono-tabular text-[11px] text-emerald-300/75">
              {splashProgress}%
            </span>
          </div>
          <button
            type="button"
            onClick={handleDismissSplash}
            className="mt-5 cursor-pointer rounded-full border border-emerald-400/35 bg-emerald-500/20 px-5 py-2 text-xs font-semibold text-emerald-50 transition-colors hover:bg-emerald-500/30"
          >
            Enter Observatory
          </button>
        </div>
      )}

      {/* Top Navigation Bar */}
      <TopNavBar
        ecosystemName={simState.ecosystemName}
        day={simState.day}
        timeOfDay={simState.environment.timeOfDay}
        stability={simState.metrics.ecosystemStability}
        activeSection={activeSection}
        onSelectSection={(sec) => setActiveSection(sec)}
        onOpenAnalytics={() => {
          setReportsInitialTab("analytics");
          setActiveSection("reports");
        }}
        onRequestReset={() => setResetDialogOpen(true)}
        onToggleMobileNav={() => setMobileNavOpen((o) => !o)}
      />

      {/* Main Content Area: Left Sidebar + Center 3D Sanctuary + Contextual Panels */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <LeftSidebar
          activeSection={activeSection}
          onSelectSection={(sec) => setActiveSection(sec)}
          activeExperiments={simState.activeExperiments}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
        />

        <main id="main-workspace" className="relative min-w-0 flex-1 overflow-hidden">
          {/* Persistent Live 3D Rainforest Viewport (Always mounted & reactive) */}
          <div className="absolute inset-0">
            <RainforestCanvas
              simState={simState}
              selectedSpeciesId={selectedSpeciesId}
              onSelectSpecies={(id) => {
                setSelectedSpeciesId(id);
                if (activeSection !== "ecosystem") {
                  setActiveSection("ecosystem");
                }
              }}
              cameraPreset={cameraPreset}
              presetTrigger={presetTrigger}
              focusTarget={focusTarget}
              focusTrigger={focusTrigger}
              settings={settings}
              onSceneReady={handleSceneReady}
              onSceneFallback={handleSceneFallback}
            />
          </div>

          {/* Ecosystem View HUD Overlays (Leaves ~75%+ center 3D rainforest open) */}
          {activeSection === "ecosystem" && (
            <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between p-3 sm:flex-row sm:items-start sm:justify-between sm:p-4">
              {/* Top-left subtle telemetry ribbon */}
              <div className="pointer-events-auto flex max-w-sm flex-col gap-2">
                <div className="bio-glass inline-flex flex-wrap items-center gap-3 rounded-2xl px-3.5 py-2 text-xs">
                  <span>
                    <span className="text-emerald-300/70">Flora: </span>
                    <strong className="font-mono-tabular text-emerald-100">
                      {simState.metrics.plantHealth}%
                    </strong>
                  </span>
                  <span>
                    <span className="text-emerald-300/70">Biodiversity: </span>
                    <strong className="font-mono-tabular text-emerald-200">
                      {simState.metrics.biodiversityIndex}
                    </strong>
                  </span>
                  <span>
                    <span className="text-emerald-300/70">Water: </span>
                    <strong className="font-mono-tabular text-sky-200">
                      {simState.metrics.waterAvailability}%
                    </strong>
                  </span>
                </div>

                {simState.activeExperiments.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveSection("experiments")}
                    className="bio-glass inline-flex items-center gap-2 self-start rounded-xl border border-amber-400/35 px-3 py-1.5 text-xs text-amber-100 hover:border-amber-400/60"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    <span>
                      Running:{" "}
                      <strong>
                        {
                          simState.activeExperiments[
                            simState.activeExperiments.length - 1
                          ].plan.title
                        }
                      </strong>
                    </span>
                  </button>
                )}
              </div>

              {/* Right Species Information Panel */}
              <div className="mt-auto sm:mt-0">
                <SpeciesInspectorPanel
                  simState={simState}
                  selectedSpeciesId={selectedSpeciesId}
                  onSelectSpecies={(id) => setSelectedSpeciesId(id)}
                  onFocusIn3D={handleFocusSpecies}
                />
              </div>
            </div>
          )}

          {/* Split-Pane Side Panel for Experiments & Research Lab (3D forest stays visible!) */}
          {isSplitOverlay && (
            <div className="pointer-events-none relative z-20 flex h-full">
              <div className="bio-glass-elevated pointer-events-auto h-full w-full border-r border-emerald-400/20 lg:w-[490px] xl:w-[530px]">
                {activeSection === "experiments" ? (
                  <ExperimentsPanel
                    simState={simState}
                    onLaunchExperiment={handleLaunchExperiment}
                    onAdvanceDays={handleAdvanceDays}
                    onOpenReportForExperiment={(exp) => {
                      setFocusExperimentForReport(exp ?? null);
                      setReportsInitialTab("reports");
                      setActiveSection("reports");
                    }}
                    onOpenResearchLab={() => setActiveSection("research-lab")}
                  />
                ) : (
                  <ResearchLabPanel
                    simState={simState}
                    spokenResponses={settings.spokenResponses}
                    voice={voice}
                  />
                )}
              </div>
            </div>
          )}

          {/* Full Glass Overlay Workspace for Species, Analytics & Reports, Settings */}
          {isFullOverlay && (
            <div className="relative z-20 h-full w-full bg-[#070c0a]/85 backdrop-blur-md">
              {activeSection === "species" && (
                <SpeciesPanel
                  simState={simState}
                  onInspectIn3D={handleFocusSpecies}
                />
              )}
              {activeSection === "reports" && (
                <ReportsAndAnalyticsPanel
                  key={`${reportsInitialTab}-${focusExperimentForReport?.plan.id ?? "latest"}`}
                  simState={simState}
                  initialTab={reportsInitialTab}
                  focusExperiment={focusExperimentForReport}
                  savedReports={savedReports}
                  onSaveReport={handleSaveReport}
                />
              )}
              {activeSection === "settings" && (
                <SettingsPanel
                  settings={settings}
                  onUpdateSettings={handleUpdateSettings}
                  savedReportCount={savedReports.length}
                  onClearSavedReports={handleClearSavedReports}
                  onRequestResetEcosystem={() => setResetDialogOpen(true)}
                />
              )}
            </div>
          )}
        </main>
      </div>

      {/* Bottom Time & Environmental Control Dock */}
      <BottomControlBar
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        speed={speed}
        onChangeSpeed={setSpeed}
        day={simState.day}
        onAdvanceDays={handleAdvanceDays}
        onRequestReset={() => setResetDialogOpen(true)}
        environment={simState.environment}
        onUpdateEnvironment={handleUpdateEnvironment}
        cameraPreset={cameraPreset}
        onSelectCameraPreset={handleSelectCameraPreset}
      />

      {/* Native Modal Reset Confirmation Dialog */}
      <BioDialog
        open={resetDialogOpen}
        onClose={() => setResetDialogOpen(false)}
        title="Reset Ecosystem Simulation?"
      >
        <div className="space-y-4 text-sm text-emerald-100/85">
          <div className="flex items-start gap-3 rounded-xl border border-amber-400/25 bg-amber-950/35 p-3 text-xs text-amber-100">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            <p>
              This restores all species populations, rainfall, water level, and
              simulated day back to Day 1 baseline equilibrium. Saved reports in
              your browser archive will remain intact.
            </p>
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              autoFocus
              onClick={() => setResetDialogOpen(false)}
              className="rounded-xl border border-emerald-400/25 bg-emerald-950/70 px-4 py-2 text-xs font-medium text-emerald-100 hover:border-emerald-400/45"
            >
              Keep Current Simulation
            </button>
            <button
              type="button"
              onClick={handleConfirmReset}
              className="rounded-xl border border-rose-400/50 bg-rose-500/25 px-4 py-2 text-xs font-semibold text-rose-50 hover:bg-rose-500/35"
            >
              Reset to Day 1
            </button>
          </div>
        </div>
      </BioDialog>
    </div>
  );
}
