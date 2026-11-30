"use client";

import { useState } from "react";
import {
  CheckCircle2,
  FastForward,
  FileText,
  FlaskConical,
  HelpCircle,
  Play,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { PRESET_EXPERIMENTS } from "@/lib/experiments/presets";
import type {
  AppliedExperiment,
  ExperimentPlan,
  SimulationState,
} from "@/types/ecosystem";

interface ExperimentsPanelProps {
  simState: SimulationState;
  onLaunchExperiment: (plan: ExperimentPlan) => void;
  onAdvanceDays: (days: number) => void;
  onOpenReportForExperiment: (exp?: AppliedExperiment) => void;
  onOpenResearchLab: () => void;
}

const QUESTION_LABELS: Record<string, string> = {
  "preset-remove-pollinators":
    "What would happen if bees and butterflies disappeared for 30 days?",
  "preset-drought-20":
    "What happens during a severe dry-season drought?",
  "preset-introduce-predator":
    "What happens if we introduce more apex jaguars into the rainforest?",
  "preset-monsoon-rain":
    "How do heavy monsoon rains affect tree frogs and soil fungi?",
  "preset-increase-vegetation":
    "What happens if flowering tropical plants increase by +40%?",
  "preset-reduce-vegetation":
    "What is the cascade if rainforest canopy vegetation drops sharply?",
  "preset-invasive-species":
    "What happens when an invasive monitor species enters the riverbank?",
  "preset-restore-habitat":
    "How can we restore ecosystem balance after environmental stress?",
};

const DURATION_OPTIONS = [14, 20, 30, 45];
const INTENSITY_OPTIONS = [
  { label: "Mild (50%)", value: 0.5 },
  { label: "Strong (80%)", value: 0.8 },
  { label: "Extreme (95%)", value: 0.95 },
];

let experimentSeq = 0;

function createPlannedExperiment(preset: ExperimentPlan): ExperimentPlan {
  experimentSeq += 1;
  const questionText = QUESTION_LABELS[preset.id] ?? preset.title;
  return {
    ...preset,
    id: `${preset.id}-${experimentSeq}`,
    userPrompt: questionText,
    source: "guided-question",
  };
}

export function ExperimentsPanel({
  simState,
  onLaunchExperiment,
  onAdvanceDays,
  onOpenReportForExperiment,
  onOpenResearchLab,
}: ExperimentsPanelProps) {
  const [plannedExperiment, setPlannedExperiment] =
    useState<ExperimentPlan | null>(null);

  const selectQuestionOption = (preset: ExperimentPlan) => {
    setPlannedExperiment(createPlannedExperiment(preset));
  };

  return (
    <div className="bio-scroll h-full space-y-5 p-4 sm:p-5">
      <div>
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300/75">
          Environmental Perturbation Lab
        </span>
        <h1 className="mt-0.5 text-xl font-bold text-emerald-50">
          Experiment Lab
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-emerald-100/75">
          Choose a scientific question below to test how perturbations ripple
          through the rainforest food web in real time.
        </p>
      </div>

      {/* Particular Selectable Experiment Question Options */}
      <section className="space-y-2.5 rounded-2xl border border-emerald-400/20 bg-emerald-950/55 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-xs font-semibold text-emerald-100">
            <HelpCircle className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
            <span>Ask an Experiment Question (Select Option)</span>
          </h2>
          <span className="text-[11px] text-emerald-300/70">
            8 Scenarios Ready
          </span>
        </div>

        <div className="grid gap-2">
          {PRESET_EXPERIMENTS.map((preset) => {
            const questionText = QUESTION_LABELS[preset.id] ?? preset.title;
            const isSelected =
              plannedExperiment?.operation === preset.operation;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectQuestionOption(preset)}
                className={`flex items-start justify-between gap-2.5 rounded-xl border p-3 text-left transition-all ${
                  isSelected
                    ? "border-emerald-400/60 bg-emerald-500/20 shadow-[0_0_18px_-8px_rgba(16,185,129,0.7)]"
                    : "border-emerald-400/15 bg-[#08130f] hover:border-emerald-400/40 hover:bg-emerald-900/35"
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-semibold leading-snug text-emerald-50">
                    &ldquo;{questionText}&rdquo;
                  </p>
                  <p className="text-[11px] text-emerald-200/70">
                    {preset.title} · {preset.summary}
                  </p>
                </div>
                <span className="font-mono-tabular shrink-0 rounded-md border border-emerald-400/20 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-200">
                  {preset.durationDays}d
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Confirmation, Parameter Tweaking & Hypothesis Preview Card */}
      {plannedExperiment && (
        <section
          aria-label="Planned experiment confirmation"
          className="bio-glass-elevated space-y-3 rounded-2xl border border-emerald-400/45 p-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-200">
                <FlaskConical className="h-3 w-3" aria-hidden="true" />
                Selected Experiment Question
              </span>
              <h2 className="mt-1.5 text-base font-bold text-emerald-50">
                {plannedExperiment.title}
              </h2>
            </div>
            <span className="font-mono-tabular rounded-lg border border-emerald-400/25 bg-emerald-950/70 px-2 py-1 text-xs text-emerald-200">
              {plannedExperiment.durationDays}d ·{" "}
              {Math.round(plannedExperiment.intensity * 100)}%
            </span>
          </div>

          {plannedExperiment.userPrompt && (
            <p className="text-xs italic text-emerald-200/85">
              &ldquo;{plannedExperiment.userPrompt}&rdquo;
            </p>
          )}

          {/* Optional Duration & Intensity Options */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="space-y-1">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-emerald-300/75">
                Duration
              </span>
              <div className="flex flex-wrap gap-1">
                {DURATION_OPTIONS.map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() =>
                      setPlannedExperiment((prev) =>
                        prev ? { ...prev, durationDays: days } : null
                      )
                    }
                    className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                      plannedExperiment.durationDays === days
                        ? "border-emerald-400/60 bg-emerald-500/25 text-emerald-50"
                        : "border-emerald-400/15 bg-emerald-950/60 text-emerald-200/75 hover:border-emerald-400/35"
                    }`}
                  >
                    {days}d
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-emerald-300/75">
                Strength
              </span>
              <div className="flex flex-wrap gap-1">
                {INTENSITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setPlannedExperiment((prev) =>
                        prev ? { ...prev, intensity: opt.value } : null
                      )
                    }
                    className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                      Math.abs(plannedExperiment.intensity - opt.value) < 0.08
                        ? "border-emerald-400/60 bg-emerald-500/25 text-emerald-50"
                        : "border-emerald-400/15 bg-emerald-950/60 text-emerald-200/75 hover:border-emerald-400/35"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1.5 rounded-xl border border-emerald-400/15 bg-emerald-950/50 p-3 text-xs">
            <p>
              <strong className="text-emerald-200">Hypothesis: </strong>
              <span className="text-emerald-100/80">
                {plannedExperiment.hypothesis}
              </span>
            </p>
            <p>
              <strong className="text-emerald-200">Mechanism: </strong>
              <span className="text-emerald-100/80">
                {plannedExperiment.ecologicalMechanism}
              </span>
            </p>
          </div>

          {plannedExperiment.expectedImpacts.length > 0 && (
            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-300/75">
                Projected Directional Effects
              </span>
              <div className="space-y-1">
                {plannedExperiment.expectedImpacts.map((imp, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 rounded-lg bg-emerald-950/45 px-2.5 py-1.5 text-xs"
                  >
                    {imp.direction === "increase" ? (
                      <TrendingUp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
                    ) : (
                      <TrendingDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300" aria-hidden="true" />
                    )}
                    <div>
                      <span className="font-semibold text-emerald-100">
                        {imp.speciesName}:{" "}
                      </span>
                      <span className="text-emerald-100/75">{imp.reason}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onLaunchExperiment(plannedExperiment);
                setPlannedExperiment(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/30 px-4 py-2 text-xs font-semibold text-emerald-50 transition-colors hover:bg-emerald-500/40"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Confirm &amp; Launch Experiment</span>
            </button>
            <button
              type="button"
              onClick={() => setPlannedExperiment(null)}
              className="rounded-xl border border-emerald-400/20 bg-emerald-950/60 px-3 py-2 text-xs font-medium text-emerald-200 hover:border-emerald-400/40"
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      {/* Active & Recent Experiments */}
      {(simState.activeExperiments.length > 0 ||
        simState.completedExperiments.length > 0) && (
        <section className="space-y-2.5 border-t border-emerald-400/15 pt-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-300/80">
            Active &amp; Completed Runs
          </h2>

          <div className="space-y-2">
            {simState.activeExperiments.map((exp) => {
              const elapsed = Math.max(0, simState.day - exp.startedAtDay);
              const pct = Math.min(
                100,
                Math.round((elapsed / Math.max(1, exp.plan.durationDays)) * 100)
              );
              return (
                <div
                  key={exp.plan.id}
                  className="space-y-2 rounded-xl border border-emerald-400/25 bg-emerald-950/60 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-emerald-100">
                      {exp.plan.title}
                    </span>
                    <span className="font-mono-tabular text-[11px] text-emerald-300">
                      Day {simState.day} / {exp.endsAtDay}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-emerald-950">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onAdvanceDays(7)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/20 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-100 hover:bg-emerald-500/25"
                    >
                      <FastForward className="h-3 w-3" aria-hidden="true" />
                      <span>+7d</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAdvanceDays(30)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/20 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-100 hover:bg-emerald-500/25"
                    >
                      <FastForward className="h-3 w-3" aria-hidden="true" />
                      <span>+30d</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenResearchLab()}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/20 bg-emerald-950 px-2.5 py-1 text-[11px] font-medium text-emerald-200 hover:border-emerald-400/40"
                    >
                      <span>Ask Science Lab</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenReportForExperiment(exp)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/20 bg-emerald-950 px-2.5 py-1 text-[11px] font-medium text-emerald-200 hover:border-emerald-400/40"
                    >
                      <FileText className="h-3 w-3" aria-hidden="true" />
                      <span>Report</span>
                    </button>
                  </div>
                </div>
              );
            })}

            {simState.completedExperiments.slice(-3).map((exp) => (
              <div
                key={exp.plan.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-emerald-400/15 bg-emerald-950/35 px-3 py-2 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
                  <span className="truncate text-emerald-100">
                    {exp.plan.title}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenReportForExperiment(exp)}
                  className="shrink-0 rounded-lg border border-emerald-400/25 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-100 hover:bg-emerald-500/25"
                >
                  Generate Report
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
