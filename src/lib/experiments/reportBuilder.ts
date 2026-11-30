import type {
  AppliedExperiment,
  ExperimentReportData,
  SimulationState,
} from "@/types/ecosystem";
import { SPECIES_ORDER } from "@/lib/simulation/speciesData";

export function buildLocalExperimentReport(
  state: SimulationState,
  experiment?: AppliedExperiment
): ExperimentReportData {
  const baseline =
    experiment?.baselineSnapshot ??
    state.history[0] ?? {
      day: 1,
      populations: Object.fromEntries(
        SPECIES_ORDER.map((id) => [id, state.species[id].initialPopulation])
      ) as Record<(typeof SPECIES_ORDER)[number], number>,
      metrics: state.metrics,
      environment: {
        waterAvailability: state.environment.waterAvailability,
        rainfall: state.environment.rainfall,
        sunlight: state.environment.sunlight,
        soilNutrients: state.environment.soilNutrients,
        temperatureC: state.environment.temperatureC,
      },
    };

  const speciesChanges = SPECIES_ORDER.filter(
    (id) =>
      id !== "invasive-species" ||
      state.species[id].population > 0 ||
      (baseline.populations[id] ?? 0) > 0
  ).map((id) => {
    const sp = state.species[id];
    const before = baseline.populations[id] ?? sp.initialPopulation;
    const after = sp.population;
    const delta = after - before;
    const deltaPercent =
      before > 0 ? Math.round((delta / before) * 1000) / 10 : after > 0 ? 100 : 0;

    return {
      id,
      name: sp.name,
      category: sp.category,
      before,
      after,
      delta,
      deltaPercent,
      status: sp.status,
    };
  });

  const sortedByDelta = [...speciesChanges].sort(
    (a, b) => Math.abs(b.deltaPercent) - Math.abs(a.deltaPercent)
  );
  const topDeclined = speciesChanges
    .filter((s) => s.delta < 0)
    .sort((a, b) => a.deltaPercent - b.deltaPercent);
  const topIncreased = speciesChanges
    .filter((s) => s.delta > 0)
    .sort((a, b) => b.deltaPercent - a.deltaPercent);

  const duration = Math.max(0, state.day - baseline.day);

  const findings: string[] = [];
  if (topDeclined.length > 0) {
    const first = topDeclined[0];
    findings.push(
      `${first.name} experienced the steepest decline (${first.deltaPercent}% from ${first.before} to ${first.after}).`
    );
  }
  if (topIncreased.length > 0) {
    const first = topIncreased[0];
    findings.push(
      `${first.name} showed the strongest growth (+${first.deltaPercent}% from ${first.before} to ${first.after}).`
    );
  }
  if (sortedByDelta.length > 0 && topDeclined.length === 0 && topIncreased.length === 0) {
    findings.push(
      "All monitored species populations held steady within baseline carrying capacity."
    );
  }
  findings.push(
    `Biodiversity Index stands at ${state.metrics.biodiversityIndex}/100 and Ecosystem Stability is ${state.metrics.ecosystemStability}/100 on Day ${state.day}.`
  );

  const explanations: string[] = [
    `Water availability (${Math.round(state.environment.waterAvailability)}%) and soil nutrients (${Math.round(state.environment.soilNutrients)}%) directly modulated primary producer growth and amphibian habitat suitability.`,
    `Flowering plants depend partially on Morpho & Orchid Bees for pollination; changes in pollinator density alter Heliconia reproduction and cascade upward to herbivores and predators.`,
    `Saprophytic fungi & beetles recycle detritus into soil nutrients, helping buffer long-term vegetation recovery after environmental shocks.`,
  ];

  const expTitle = experiment
    ? experiment.plan.title
    : state.activeExperiments[0]?.plan.title ??
      state.completedExperiments[state.completedExperiments.length - 1]?.plan.title ??
      "Baseline Rainforest Observation Study";

  const targetExpPlan =
    experiment?.plan ??
    state.activeExperiments[state.activeExperiments.length - 1]?.plan ??
    state.completedExperiments[state.completedExperiments.length - 1]?.plan;

  const experimentDescription = targetExpPlan
    ? `${targetExpPlan.summary}${targetExpPlan.hypothesis ? ` Hypothesis: ${targetExpPlan.hypothesis}` : ""}`
    : "Unperturbed Amazonian rainforest equilibrium study observing natural population stability across producers, pollinators, herbivores, predators, and decomposers.";

  const changesIntroduced = [
    ...(experiment ? [experiment.plan.summary] : []),
    ...state.activeExperiments
      .filter((e) => e !== experiment)
      .map((e) => `${e.plan.title}: ${e.plan.summary}`),
  ];
  if (changesIntroduced.length === 0) {
    changesIntroduced.push(
      "Natural baseline observation with no external ecological disturbance applied."
    );
  }

  return {
    id: `rep-${Date.now()}`,
    createdAt: new Date().toISOString(),
    title: expTitle,
    experimentDescription,
    ecosystemName: state.ecosystemName,
    initialConditions: `Day ${baseline.day} baseline: Water ${Math.round(baseline.environment.waterAvailability)}%, Rainfall ${Math.round(baseline.environment.rainfall)}%, Nutrients ${Math.round(baseline.environment.soilNutrients)}%, Biodiversity ${baseline.metrics.biodiversityIndex}/100.`,
    changesIntroduced,
    simulationDurationDays: duration,
    startDay: baseline.day,
    endDay: state.day,
    speciesChanges,
    importantFindings: findings,
    ecologicalExplanations: explanations,
    aiScientistConclusion:
      state.metrics.ecosystemStability >= 75
        ? "Educational simulation summary: The rainforest food web maintained resilient trophic balance across the observation period. Continue monitoring pollinator-to-plant ratios as a primary leading indicator."
        : "Educational simulation summary: Trophic stress propagated through interconnected food chains during this window. Restoring moisture stability, pollination capacity, or producer biomass would improve ecosystem stability in subsequent cycles.",
    source: "local-engine",
  };
}
