import { SPECIES_ORDER } from "@/lib/simulation/speciesData";
import type { AppliedExperiment, SimulationState } from "@/types/ecosystem";

export interface LocalAnalysisResult {
  headline: string;
  increasedSpecies: string[];
  decreasedSpecies: string[];
  whyChangesHappened: string;
  affectedFoodChainLinks: string[];
  projectedNext: string;
  educationalNote: string;
}

export interface ScientistQuestionOption {
  id:
    | "pollinators"
    | "predators"
    | "plants"
    | "experiment-impact"
    | "water-drought"
    | "restoration";
  label: string;
  prompt: string;
}

export const SCIENTIST_QUESTION_OPTIONS: ScientistQuestionOption[] = [
  {
    id: "experiment-impact",
    label: "Most Affected Species",
    prompt: "Which species is most affected by the current simulation state?",
  },
  {
    id: "pollinators",
    label: "Pollinators & Butterflies",
    prompt: "Why is the butterfly & bee pollinator population changing?",
  },
  {
    id: "plants",
    label: "Flowering Flora Role",
    prompt: "Why are flowering plants so important to this rainforest ecosystem?",
  },
  {
    id: "predators",
    label: "Apex Predators",
    prompt: "What happens if apex predators increase or disappear?",
  },
  {
    id: "water-drought",
    label: "Water & Amphibians",
    prompt: "How are water availability and red-eyed tree frogs responding?",
  },
  {
    id: "restoration",
    label: "Restore Balance",
    prompt: "How can biodiversity and ecosystem balance be restored?",
  },
];

function summarizeSpeciesDelta(state: SimulationState, exp?: AppliedExperiment) {
  const baseline = exp?.baselineSnapshot ?? state.history[0];
  return SPECIES_ORDER.filter(
    (id) =>
      id !== "invasive-species" ||
      state.species[id].population > 0 ||
      (baseline?.populations[id] ?? 0) > 0
  ).map((id) => {
    const sp = state.species[id];
    const start = baseline?.populations[id] ?? sp.initialPopulation;
    const end = sp.population;
    const delta = end - start;
    const pct =
      start > 0 ? Math.round((delta / start) * 1000) / 10 : end > 0 ? 100 : 0;
    return {
      id,
      name: sp.name,
      category: sp.category,
      start,
      end,
      delta,
      pct,
      status: sp.status,
    };
  });
}

export function buildLocalEcologicalAnalysis(
  state: SimulationState,
  focusExperiment?: AppliedExperiment
): LocalAnalysisResult {
  const latestExp =
    focusExperiment ??
    state.activeExperiments[state.activeExperiments.length - 1] ??
    state.completedExperiments[state.completedExperiments.length - 1];

  const rows = summarizeSpeciesDelta(state, latestExp);
  const increasedSpecies = rows
    .filter((r) => r.delta > 0)
    .sort((a, b) => b.pct - a.pct)
    .map((r) => `${r.name} (+${r.pct}%, ${r.start} → ${r.end})`);

  const decreasedSpecies = rows
    .filter((r) => r.delta < 0)
    .sort((a, b) => a.pct - b.pct)
    .map((r) => `${r.name} (${r.pct}%, ${r.start} → ${r.end})`);

  const steepestDrop = rows
    .filter((r) => r.delta < 0)
    .sort((a, b) => a.pct - b.pct)[0];
  const biggestGain = rows
    .filter((r) => r.delta > 0)
    .sort((a, b) => b.pct - a.pct)[0];

  const headline = latestExp
    ? `Day ${state.day} Telemetry: ${latestExp.plan.title}`
    : `Day ${state.day} Rainforest Equilibrium Snapshot`;

  const whyParts: string[] = [];
  if (latestExp) {
    whyParts.push(
      `Active/recent intervention "${latestExp.plan.title}" (${latestExp.plan.summary}) drove cascading shifts across trophic levels.`
    );
  }
  if (steepestDrop) {
    whyParts.push(
      `Steepest decline occurred in ${steepestDrop.name} (${steepestDrop.pct}% from ${steepestDrop.start} to ${steepestDrop.end}).`
    );
  }
  if (biggestGain) {
    whyParts.push(
      `Strongest expansion appeared in ${biggestGain.name} (+${biggestGain.pct}% from ${biggestGain.start} to ${biggestGain.end}).`
    );
  }
  if (!steepestDrop && !biggestGain) {
    whyParts.push(
      `All native guilds remain near baseline equilibrium with Ecosystem Stability at ${state.metrics.ecosystemStability}/100 and Biodiversity Index at ${state.metrics.biodiversityIndex}/100.`
    );
  }

  return {
    headline,
    increasedSpecies,
    decreasedSpecies,
    whyChangesHappened: whyParts.join(" "),
    affectedFoodChainLinks: [
      `Flowering Flora (${state.species.heliconia.population}) ↔ Pollinators (${state.species["morpho-bees"].population})`,
      `Understory Plants (${state.metrics.plantHealth}% health) → Capybara (${state.species.capybara.population}) → Jaguars (${state.species.jaguar.population})`,
      `Water (${Math.round(state.environment.waterAvailability)}%) & Insects → Tree Frogs (${state.species["river-frogs"].population}) & Canopy Birds (${state.species["canopy-birds"].population})`,
    ],
    projectedNext:
      state.metrics.ecosystemStability >= 75
        ? "With stability above 75%, species numbers should oscillate smoothly around carrying capacity unless a new stress is launched."
        : "Continued low stability (<75%) indicates lingering trophic stress; advancing +30d or running Habitat Restoration will test recovery speed.",
    educationalNote:
      "Computed deterministically by the BIOSPHERE AI ecosystem model from simulated Day 1–" +
      state.day +
      " population and abiotic telemetry.",
  };
}

export function answerLocalScientistQuestion(
  questionId: ScientistQuestionOption["id"],
  state: SimulationState
): string {
  const latestExp =
    state.activeExperiments[state.activeExperiments.length - 1] ??
    state.completedExperiments[state.completedExperiments.length - 1];
  const rows = summarizeSpeciesDelta(state, latestExp);
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));

  const water = Math.round(state.environment.waterAvailability);
  const rain = Math.round(state.environment.rainfall);
  const flora = byId["heliconia"];
  const poll = byId["morpho-bees"];
  const capy = byId["capybara"];
  const frogs = byId["river-frogs"];
  const birds = byId["canopy-birds"];
  const jag = byId["jaguar"];
  const inv = byId["invasive-species"];

  switch (questionId) {
    case "experiment-impact": {
      const sorted = [...rows].sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct));
      const top = sorted[0];
      if (!latestExp && Math.abs(top.pct) < 3) {
        return `On Day ${state.day}, no perturbation experiment has shifted populations strongly yet—Biodiversity Index sits at ${state.metrics.biodiversityIndex}/100 and Ecosystem Stability is ${state.metrics.ecosystemStability}/100.\n\nChoose any guided experiment question in the Experiments tab and advance +14d to +30d to observe a dramatic trophic cascade here.`;
      }
      return `Under ${latestExp ? `"${latestExp.plan.title}"` : "the current simulation state"} (Day ${state.day}), the largest relative population change is in **${top.name}**, shifting ${top.delta >= 0 ? "+" : ""}${top.pct}% (from ${top.start} to ${top.end}, currently ${top.status}).\n\nPrimary Flora stands at ${flora.end} (${flora.pct >= 0 ? "+" : ""}${flora.pct}%), Pollinators at ${poll.end}, Capybara at ${capy.end}, and Ecosystem Stability at ${state.metrics.ecosystemStability}/100.`;
    }

    case "pollinators": {
      return `On Day ${state.day}, **Morpho & Orchid Bees** number **${poll.end}** (${poll.pct >= 0 ? "+" : ""}${poll.pct}% since Day ${latestExp?.baselineSnapshot.day ?? 1}, status: ${poll.status}).\n\nPollinators forage on **Heliconia & Canopy Flora** (currently ${flora.end}, Plant Health ${state.metrics.plantHealth}%). Heavy rainstorms, invasive competitors, pesticide/pollinator collapse experiments, or loss of blossoms immediately pull pollinator reproduction down—which in turn lowers seed production across flowering plants.`;
    }

    case "plants": {
      return `**Heliconia & Canopy Flora** currently has **${flora.end}** active clusters with **${state.metrics.plantHealth}%** overall flora health and **${Math.round(state.environment.soilNutrients)}%** soil nutrients.\n\nAs primary producers, rainforest plants anchor the entire food web: they supply nectar for Morpho butterflies (${poll.end}) and forage for Capybara (${capy.end}), indirectly sustaining Jaguars (${jag.end}) and Scarlet Macaws & Toucans (${birds.end}). Clearing vegetation rapidly compresses energy across every higher trophic tier.`;
    }

    case "predators": {
      return `**Amazonian Jaguars** stand at **${jag.end}** (${jag.pct >= 0 ? "+" : ""}${jag.pct}% change), while secondary predators—**Red-Eyed Tree Frogs** (${frogs.end}) and **Scarlet Macaws & Toco Toucans** (${birds.end})—regulate insects and small riverbank fauna.\n\nApex predators exert top-down control: if predator numbers drop, Capybara (${capy.end}) overgraze understory flora; if predators surge sharply, Capybara herbivory falls so young flora temporarily rebounds until prey scarcity limits the predators themselves.`;
    }

    case "water-drought": {
      return `On Day ${state.day}, **Water Availability is ${water}%** with **${rain}% Rainfall**.\n\n**Red-Eyed Tree Frogs** (currently **${frogs.end}**, status: ${frogs.status}, ${frogs.pct >= 0 ? "+" : ""}${frogs.pct}%) are the earliest hydrological bio-indicators along the riverbank. When water drops below ~45% during a Severe Dry-Season Drought, frog habitat shrinks rapidly alongside declining plant growth (${state.metrics.plantHealth}%) and slower fungal decomposition.`;
    }

    case "restoration": {
      const stressNote = inv && inv.end > 5
        ? `Notice Invasive Monitor & Canopy Borer is elevated at **${inv.end}**, suppressing native amphibians and pollinators.`
        : `Overall Ecosystem Stability is **${state.metrics.ecosystemStability}/100** and Biodiversity Index is **${state.metrics.biodiversityIndex}/100**.`;
      return `${stressNote}\n\nTo rebuild balance: (1) raise **Rainfall** and stabilize river moisture near 70–85%, (2) run the **"How can ecosystem balance be restored?"** (Habitat Restoration Protocol) question in the Experiments tab to re-seed Heliconia flora (${flora.end}), restore Morpho pollinators (${poll.end}), and suppress invasives, then advance **+30d** to track stabilization in Analytics.`;
    }
  }
}
