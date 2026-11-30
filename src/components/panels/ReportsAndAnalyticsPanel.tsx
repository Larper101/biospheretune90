"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  BarChart3,
  Bug,
  Droplets,
  FileText,
  Leaf,
  Printer,
  Shield,
  Sparkles,
  Trees,
  Users,
} from "lucide-react";
import { buildLocalExperimentReport } from "@/lib/experiments/reportBuilder";
import { SPECIES_ORDER } from "@/lib/simulation/speciesData";
import type {
  AppliedExperiment,
  ExperimentReportData,
  SimulationState,
} from "@/types/ecosystem";

interface ReportsAndAnalyticsPanelProps {
  simState: SimulationState;
  initialTab?: "analytics" | "reports";
  focusExperiment?: AppliedExperiment | null;
  savedReports: ExperimentReportData[];
  onSaveReport: (report: ExperimentReportData) => void;
}

export function ReportsAndAnalyticsPanel({
  simState,
  initialTab = "analytics",
  focusExperiment,
  savedReports,
  onSaveReport,
}: ReportsAndAnalyticsPanelProps) {
  const [tab, setTab] = useState<"analytics" | "reports">(initialTab);
  const [reportNote, setReportNote] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<ExperimentReportData>(() =>
    buildLocalExperimentReport(
      simState,
      focusExperiment ??
        simState.activeExperiments[simState.activeExperiments.length - 1] ??
        simState.completedExperiments[simState.completedExperiments.length - 1]
    )
  );

  // Build real chart series directly from simulation snapshots
  const timeSeries = simState.history.map((snap) => ({
    day: `D${snap.day}`,
    dayNum: snap.day,
    flora: snap.populations.heliconia,
    pollinators: snap.populations["morpho-bees"],
    herbivores: snap.populations.capybara,
    frogs: snap.populations["river-frogs"],
    birds: snap.populations["canopy-birds"],
    jaguars: snap.populations.jaguar,
    fungi: snap.populations["fungi-decomposers"],
    plantHealth: snap.metrics.plantHealth,
    water: Math.round(snap.environment.waterAvailability),
    nutrients: Math.round(snap.environment.soilNutrients),
    biodiversity: snap.metrics.biodiversityIndex,
    stability: snap.metrics.ecosystemStability,
    preyTotal:
      snap.populations.capybara +
      snap.populations["morpho-bees"] +
      snap.populations["river-frogs"],
    predatorsTotal: snap.metrics.predatorPopulation,
  }));

  const comparisonData = SPECIES_ORDER.filter(
    (id) => id !== "invasive-species" || simState.species[id].population > 0
  ).map((id) => ({
    name: simState.species[id].name.split(" ")[0],
    Baseline: simState.species[id].initialPopulation,
    Current: simState.species[id].population,
  }));

  const handleGenerateReport = () => {
    const targetExp =
      focusExperiment ??
      simState.activeExperiments[simState.activeExperiments.length - 1] ??
      simState.completedExperiments[simState.completedExperiments.length - 1];

    const report = buildLocalExperimentReport(simState, targetExp);
    setActiveReport(report);
    onSaveReport(report);
    setReportNote(`Report refreshed and saved from Day ${simState.day} telemetry.`);
  };

  const metricCards = [
    {
      label: "Total Species",
      value: simState.metrics.totalSpecies,
      unit: "active guilds",
      Icon: Trees,
      tone: "text-emerald-300",
    },
    {
      label: "Total Population",
      value: simState.metrics.totalPopulation,
      unit: "organisms",
      Icon: Users,
      tone: "text-teal-300",
    },
    {
      label: "Plant Health",
      value: `${simState.metrics.plantHealth}%`,
      unit: "flora vitality",
      Icon: Leaf,
      tone: "text-green-300",
    },
    {
      label: "Pollinator Pop.",
      value: simState.metrics.pollinatorPopulation,
      unit: "butterflies & bees",
      Icon: Bug,
      tone: "text-sky-300",
    },
    {
      label: "Predator Pop.",
      value: simState.metrics.predatorPopulation,
      unit: "frogs, birds, jaguars",
      Icon: Activity,
      tone: "text-amber-300",
    },
    {
      label: "Biodiversity Index",
      value: `${simState.metrics.biodiversityIndex}/100`,
      unit: "Shannon-Wiener",
      Icon: Sparkles,
      tone: "text-emerald-200",
    },
    {
      label: "Ecosystem Stability",
      value: `${simState.metrics.ecosystemStability}/100`,
      unit: "trophic balance",
      Icon: Shield,
      tone: "text-cyan-300",
    },
    {
      label: "Water Availability",
      value: `${simState.metrics.waterAvailability}%`,
      unit: "river & soil",
      Icon: Droplets,
      tone: "text-sky-200",
    },
  ];

  return (
    <div className="bio-scroll h-full space-y-6 p-4 sm:p-6">
      {/* Header + Sub-tabs */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-300/75">
            Telemetry & Scientific Reporting
          </span>
          <h1 className="mt-0.5 text-2xl font-bold text-emerald-50">
            Analytics & Reports
          </h1>
        </div>

        <div
          role="tablist"
          aria-label="Reports and analytics views"
          className="inline-flex rounded-xl border border-emerald-400/20 bg-emerald-950/60 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "analytics"}
            onClick={() => setTab("analytics")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === "analytics"
                ? "bg-emerald-500/25 text-emerald-50"
                : "text-emerald-200/70 hover:text-emerald-100"
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Environmental Analytics</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "reports"}
            onClick={() => setTab("reports")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === "reports"
                ? "bg-emerald-500/25 text-emerald-50"
                : "text-emerald-200/70 hover:text-emerald-100"
            }`}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Experiment Report</span>
          </button>
        </div>
      </div>

      {tab === "analytics" ? (
        <div className="space-y-6">
          {/* 8 Live Metrics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {metricCards.map(({ label, value, unit, Icon, tone }) => (
              <div
                key={label}
                className="bio-glass rounded-2xl p-3.5 transition-transform hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-emerald-200/75">
                    {label}
                  </span>
                  <Icon className={`h-4 w-4 ${tone}`} aria-hidden="true" />
                </div>
                <p className="font-mono-tabular mt-1.5 text-xl font-bold text-emerald-50">
                  {value}
                </p>
                <span className="text-[10px] text-emerald-300/60">{unit}</span>
              </div>
            ))}
          </div>

          {timeSeries.length < 2 && (
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-950/50 px-4 py-2.5 text-xs text-emerald-100/80">
              Tip: Press <strong>Play</strong> or use{" "}
              <strong>+7d / +30d</strong> in the bottom Time Machine to watch
              multi-day population curves evolve across all five charts.
            </div>
          )}

          {/* 5 Simulation-Backed Recharts */}
          <div className="grid gap-5 lg:grid-cols-2">
            {/* Chart 1: Population Over Time */}
            <figure className="bio-glass rounded-2xl p-4 lg:col-span-2">
              <figcaption className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-emerald-50">
                    1. Species Population Over Simulated Time
                  </h2>
                  <p className="text-xs text-emerald-200/65">
                    Individual count per species across Days 1–{simState.day}
                  </p>
                </div>
              </figcaption>
              <div className="h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <LineChart data={timeSeries}>
                    <CartesianGrid stroke="rgba(110,231,183,0.1)" strokeDasharray="3 3" />
                    <XAxis dataKey="day" stroke="#86efac" fontSize={11} />
                    <YAxis stroke="#86efac" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0a1511",
                        borderColor: "rgba(52,211,153,0.35)",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Line type="monotone" dataKey="flora" name="Heliconia Flora" stroke="#ec4899" dot={false} strokeWidth={2} />
                    <Line type="monotone" dataKey="pollinators" name="Morpho & Bees" stroke="#38bdf8" dot={false} strokeWidth={2} />
                    <Line type="monotone" dataKey="fungi" name="Fungi Decomposers" stroke="#a78bfa" dot={false} strokeWidth={2} />
                    <Line type="monotone" dataKey="frogs" name="River Frogs" stroke="#10b981" dot={false} strokeWidth={2} />
                    <Line type="monotone" dataKey="herbivores" name="Capybara" stroke="#d97706" dot={false} strokeWidth={2} />
                    <Line type="monotone" dataKey="birds" name="Canopy Birds" stroke="#f43f5e" dot={false} strokeWidth={2} />
                    <Line type="monotone" dataKey="jaguars" name="Jaguar" stroke="#f59e0b" dot={false} strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </figure>

            {/* Chart 2: Species Population Comparisons */}
            <figure className="bio-glass rounded-2xl p-4">
              <figcaption className="mb-3">
                <h2 className="text-sm font-semibold text-emerald-50">
                  2. Species Population Comparisons (Baseline vs Current)
                </h2>
                <p className="text-xs text-emerald-200/65">
                  Organism counts on Day 1 compared against Day {simState.day}
                </p>
              </figcaption>
              <div className="h-60 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart data={comparisonData}>
                    <CartesianGrid stroke="rgba(110,231,183,0.1)" strokeDasharray="3 3" />
                    <XAxis dataKey="name" stroke="#86efac" fontSize={11} />
                    <YAxis stroke="#86efac" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0a1511",
                        borderColor: "rgba(52,211,153,0.35)",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Bar dataKey="Baseline" fill="#1e4d3b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Current" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </figure>

            {/* Chart 3: Plant Growth & Water */}
            <figure className="bio-glass rounded-2xl p-4">
              <figcaption className="mb-3">
                <h2 className="text-sm font-semibold text-emerald-50">
                  3. Plant Health, Water & Soil Nutrients (%)
                </h2>
                <p className="text-xs text-emerald-200/65">
                  Primary producer health alongside hydrological and soil cycles
                </p>
              </figcaption>
              <div className="h-60 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <AreaChart data={timeSeries}>
                    <CartesianGrid stroke="rgba(110,231,183,0.1)" strokeDasharray="3 3" />
                    <XAxis dataKey="day" stroke="#86efac" fontSize={11} />
                    <YAxis domain={[0, 100]} stroke="#86efac" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0a1511",
                        borderColor: "rgba(52,211,153,0.35)",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Area type="monotone" dataKey="plantHealth" name="Plant Health (%)" stroke="#34d399" fill="#10b981" fillOpacity={0.22} />
                    <Area type="monotone" dataKey="water" name="Water (%)" stroke="#38bdf8" fill="#0ea5e9" fillOpacity={0.18} />
                    <Area type="monotone" dataKey="nutrients" name="Soil Nutrients (%)" stroke="#a78bfa" fill="#8b5cf6" fillOpacity={0.14} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </figure>

            {/* Chart 4: Predator-Prey Relationships */}
            <figure className="bio-glass rounded-2xl p-4">
              <figcaption className="mb-3">
                <h2 className="text-sm font-semibold text-emerald-50">
                  4. Predator–Prey Population Dynamics
                </h2>
                <p className="text-xs text-emerald-200/65">
                  Combined prey guild (pollinators, herbivores, frogs) vs predator guild
                </p>
              </figcaption>
              <div className="h-60 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <LineChart data={timeSeries}>
                    <CartesianGrid stroke="rgba(110,231,183,0.1)" strokeDasharray="3 3" />
                    <XAxis dataKey="day" stroke="#86efac" fontSize={11} />
                    <YAxis stroke="#86efac" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0a1511",
                        borderColor: "rgba(52,211,153,0.35)",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Line type="monotone" dataKey="preyTotal" name="Prey Guild Count" stroke="#38bdf8" dot={false} strokeWidth={2.2} />
                    <Line type="monotone" dataKey="predatorsTotal" name="Predator Guild Count" stroke="#f59e0b" dot={false} strokeWidth={2.2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </figure>

            {/* Chart 5: Biodiversity & Stability */}
            <figure className="bio-glass rounded-2xl p-4">
              <figcaption className="mb-3">
                <h2 className="text-sm font-semibold text-emerald-50">
                  5. Biodiversity Index & Ecosystem Stability (0–100)
                </h2>
                <p className="text-xs text-emerald-200/65">
                  Normalized Shannon-Wiener diversity and trophic equilibrium score
                </p>
              </figcaption>
              <div className="h-60 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <AreaChart data={timeSeries}>
                    <CartesianGrid stroke="rgba(110,231,183,0.1)" strokeDasharray="3 3" />
                    <XAxis dataKey="day" stroke="#86efac" fontSize={11} />
                    <YAxis domain={[0, 100]} stroke="#86efac" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0a1511",
                        borderColor: "rgba(52,211,153,0.35)",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Area type="monotone" dataKey="biodiversity" name="Biodiversity Index" stroke="#34d399" fill="#10b981" fillOpacity={0.25} />
                    <Area type="monotone" dataKey="stability" name="Stability Index" stroke="#22d3ee" fill="#06b6d4" fillOpacity={0.18} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </figure>
          </div>

          {/* Deterministic Ecological Event Log */}
          <section className="bio-glass rounded-2xl p-4">
            <h2 className="text-sm font-semibold text-emerald-50">
              Ecological Event Telemetry
            </h2>
            <ul className="mt-2.5 space-y-1.5 text-xs">
              {simState.eventLog.slice(0, 8).map((evt) => (
                <li
                  key={evt.id}
                  className="flex items-start gap-2 rounded-lg bg-emerald-950/45 px-3 py-1.5"
                >
                  <span className="font-mono-tabular shrink-0 font-semibold text-emerald-300">
                    Day {evt.day}
                  </span>
                  <span className="text-emerald-100/85">{evt.message}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Action Toolbar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/20 bg-emerald-950/50 p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleGenerateReport}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/25 px-4 py-2 text-xs font-semibold text-emerald-50 transition-colors hover:bg-emerald-500/35"
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                <span>Generate Scientific Report</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/25 bg-emerald-950/70 px-3.5 py-2 text-xs font-medium text-emerald-100 hover:border-emerald-400/45"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Print / Save PDF</span>
              </button>
            </div>

            {reportNote && (
              <span className="text-xs text-amber-200/85">{reportNote}</span>
            )}
          </div>

          {/* Print-Friendly Scientific Report Sheet */}
          <article className="print-report-sheet bio-glass space-y-6 rounded-2xl p-6 sm:p-8">
            <header className="border-b border-emerald-400/20 pb-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
                    BIOSPHERE AI • Ecological Simulation Report
                  </span>
                  <h2 className="mt-1 text-2xl font-bold text-emerald-50">
                    {activeReport.title}
                  </h2>
                  <p className="mt-1 text-xs text-emerald-200/70">
                    Ecosystem: {activeReport.ecosystemName} · Duration:{" "}
                    {activeReport.simulationDurationDays} days (Day{" "}
                    {activeReport.startDay} to Day {activeReport.endDay})
                  </p>
                </div>
                <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-200">
                  Deterministic Engine Report
                </span>
              </div>
            </header>

            <section className="rounded-xl border border-emerald-400/15 bg-emerald-950/45 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                Experiment Description
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-emerald-100/85">
                {activeReport.experimentDescription ??
                  activeReport.changesIntroduced[0] ??
                  "Deterministic rainforest ecosystem simulation observation."}
              </p>
            </section>

            <div className="grid gap-4 md:grid-cols-2">
              <section className="rounded-xl border border-emerald-400/15 bg-emerald-950/45 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  Initial Conditions
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-emerald-100/85">
                  {activeReport.initialConditions}
                </p>
              </section>

              <section className="rounded-xl border border-emerald-400/15 bg-emerald-950/45 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  Changes Introduced
                </h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-emerald-100/85">
                  {activeReport.changesIntroduced.map((chg, idx) => (
                    <li key={idx}>{chg}</li>
                  ))}
                </ul>
              </section>
            </div>

            {/* Species Population Changes Table */}
            <section className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <caption className="mb-2 text-left text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  Species Population Changes (Deterministic Telemetry)
                </caption>
                <thead>
                  <tr className="border-b border-emerald-400/20 text-emerald-200">
                    <th scope="col" className="py-2 pr-3 font-semibold">
                      Species
                    </th>
                    <th scope="col" className="py-2 pr-3 font-semibold">
                      Group
                    </th>
                    <th scope="col" className="py-2 pr-3 font-semibold">
                      Start
                    </th>
                    <th scope="col" className="py-2 pr-3 font-semibold">
                      End
                    </th>
                    <th scope="col" className="py-2 pr-3 font-semibold">
                      Change
                    </th>
                    <th scope="col" className="py-2 font-semibold">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-400/10">
                  {activeReport.speciesChanges.map((row) => (
                    <tr key={row.id}>
                      <th scope="row" className="py-2.5 pr-3 font-medium text-emerald-50">
                        {row.name}
                      </th>
                      <td className="py-2.5 pr-3 text-emerald-200/75">
                        {row.category}
                      </td>
                      <td className="font-mono-tabular py-2.5 pr-3 text-emerald-100">
                        {row.before}
                      </td>
                      <td className="font-mono-tabular py-2.5 pr-3 text-emerald-100">
                        {row.after}
                      </td>
                      <td
                        className={`font-mono-tabular py-2.5 pr-3 font-semibold ${
                          row.delta > 0
                            ? "text-emerald-300"
                            : row.delta < 0
                              ? "text-rose-300"
                              : "text-emerald-200/70"
                        }`}
                      >
                        {row.delta > 0 ? `+${row.delta}` : row.delta} (
                        {row.deltaPercent > 0
                          ? `+${row.deltaPercent}%`
                          : `${row.deltaPercent}%`}
                        )
                      </td>
                      <td className="py-2.5 text-emerald-100">{row.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <div className="grid gap-4 md:grid-cols-2">
              <section className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  Important Findings
                </h3>
                <ul className="list-disc space-y-1.5 pl-4 text-sm text-emerald-100/85">
                  {activeReport.importantFindings.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </section>

              <section className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  Ecological Explanations
                </h3>
                <ul className="list-disc space-y-1.5 pl-4 text-sm text-emerald-100/85">
                  {activeReport.ecologicalExplanations.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </section>
            </div>

              <section className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                Ecological Scientist Conclusion
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-emerald-50">
                {activeReport.aiScientistConclusion}
              </p>
              <p className="mt-2 text-[11px] italic text-emerald-200/70">
                Note: Population numbers are computed deterministically by the
                BIOSPHERE AI educational simulation model for classroom inquiry.
              </p>
            </section>
          </article>

          {/* Saved Reports History */}
          {savedReports.length > 0 && (
            <section className="no-print bio-glass rounded-2xl p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300/80">
                Saved Browser Reports ({savedReports.length})
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {savedReports.map((rep) => (
                  <button
                    key={rep.id}
                    type="button"
                    onClick={() => setActiveReport(rep)}
                    className={`rounded-xl border px-3 py-1.5 text-xs transition-colors ${
                      activeReport.id === rep.id
                        ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-50"
                        : "border-emerald-400/15 bg-emerald-950/50 text-emerald-200/75 hover:border-emerald-400/35"
                    }`}
                  >
                    {rep.title} (Days {rep.startDay}–{rep.endDay})
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
