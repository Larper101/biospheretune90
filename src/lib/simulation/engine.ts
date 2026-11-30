import type {
  AppliedExperiment,
  EcosystemMetrics,
  EnvironmentState,
  ExperimentPlan,
  SimulationSnapshot,
  SimulationState,
  SpeciesId,
  SpeciesState,
  SpeciesStatus,
} from "@/types/ecosystem";
import {
  createInitialSpecies,
  INITIAL_ENVIRONMENT,
  SPECIES_ORDER,
} from "./speciesData";

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function deriveSpeciesStatus(species: SpeciesState): SpeciesStatus {
  if (species.population <= 0) return "Extinct";
  if (species.id === "invasive-species") {
    return species.population >= 15 ? "Disruptive" : "Declining";
  }
  const ratio = species.population / Math.max(1, species.initialPopulation);
  if (ratio >= 1.18) return "Thriving";
  if (ratio >= 0.82) return "Balanced";
  if (ratio >= 0.55) return "Stressed";
  if (ratio >= 0.25) return "Declining";
  return "Critical";
}

export function computeEcosystemMetrics(
  species: Record<SpeciesId, SpeciesState>,
  environment: EnvironmentState
): EcosystemMetrics {
  const nativeIds: SpeciesId[] = [
    "heliconia",
    "morpho-bees",
    "capybara",
    "river-frogs",
    "canopy-birds",
    "jaguar",
    "fungi-decomposers",
  ];

  const activeNative = nativeIds.filter((id) => species[id].population > 0);
  const totalSpecies =
    activeNative.length + (species["invasive-species"].population > 0 ? 1 : 0);

  const totalPopulation = SPECIES_ORDER.reduce(
    (sum, id) => sum + species[id].population,
    0
  );

  // Plant health combines Heliconia biomass ratio, water, and nutrients
  const plantRatio =
    species.heliconia.exactPopulation / species.heliconia.initialPopulation;
  const plantHealth = clamp(
    Math.round(
      plantRatio * 58 +
      (environment.waterAvailability / 100) * 24 +
      (environment.soilNutrients / 100) * 18
    ),
    0,
    100
  );

  const pollinatorPopulation = species["morpho-bees"].population;
  const predatorPopulation =
    species["river-frogs"].population +
    species["canopy-birds"].population +
    species.jaguar.population +
    (species["invasive-species"].population > 0
      ? Math.round(species["invasive-species"].population * 0.5)
      : 0);

  // Shannon-Wiener Diversity Index normalized to 0..100 across native guilds
  // Weighted by functional presence so rare apex predators count meaningfully
  const weightedAbundances = nativeIds
    .map((id) => species[id].exactPopulation / Math.max(1, species[id].initialPopulation))
    .filter((v) => v > 0);
  const weightSum = weightedAbundances.reduce((acc, v) => acc + v, 0);
  let shannon = 0;
  if (weightSum > 0 && weightedAbundances.length > 1) {
    for (const w of weightedAbundances) {
      const p = w / weightSum;
      shannon -= p * Math.log(p);
    }
  }
  const maxShannon = Math.log(nativeIds.length);
  const normalizedEvenness = maxShannon > 0 ? shannon / maxShannon : 0;
  const richnessRatio = activeNative.length / nativeIds.length;
  const invasivePenalty = clamp(species["invasive-species"].population * 0.28, 0, 26);
  const biodiversityIndex = clamp(
    Math.round((normalizedEvenness * 0.6 + richnessRatio * 0.4) * 100 - invasivePenalty),
    0,
    100
  );

  // Stability checks distance from initial balance + water + nutrient health
  const deviations = nativeIds.map((id) => {
    const ratio = species[id].exactPopulation / species[id].initialPopulation;
    return clamp(1 - Math.abs(ratio - 1) * 0.72, 0, 1);
  });
  const avgBalance =
    deviations.reduce((sum, v) => sum + v, 0) / nativeIds.length;
  const waterScore = clamp(
    1 - Math.abs(environment.waterAvailability - 76) / 85,
    0,
    1
  );
  const ecosystemStability = clamp(
    Math.round(
      (avgBalance * 0.62 + waterScore * 0.22 + (environment.soilNutrients / 100) * 0.16) *
      100 -
      invasivePenalty * 0.85
    ),
    0,
    100
  );

  return {
    totalSpecies,
    totalPopulation,
    plantHealth,
    pollinatorPopulation,
    predatorPopulation,
    biodiversityIndex,
    ecosystemStability,
    waterAvailability: Math.round(environment.waterAvailability),
  };
}

export function createSnapshot(
  day: number,
  species: Record<SpeciesId, SpeciesState>,
  metrics: EcosystemMetrics,
  environment: EnvironmentState
): SimulationSnapshot {
  const populations = {} as Record<SpeciesId, number>;
  for (const id of SPECIES_ORDER) {
    populations[id] = species[id].population;
  }
  return {
    day,
    populations,
    metrics: { ...metrics },
    environment: {
      waterAvailability: round1(environment.waterAvailability),
      rainfall: round1(environment.rainfall),
      sunlight: round1(environment.sunlight),
      soilNutrients: round1(environment.soilNutrients),
      temperatureC: round1(environment.temperatureC),
    },
  };
}

export function createInitialSimulationState(): SimulationState {
  const species = createInitialSpecies();
  const environment: EnvironmentState = { ...INITIAL_ENVIRONMENT };
  const metrics = computeEcosystemMetrics(species, environment);
  const initialSnapshot = createSnapshot(1, species, metrics, environment);

  return {
    ecosystemName: "Amazonia Sanctuary • Sector 04",
    day: 1,
    environment,
    species,
    metrics,
    history: [initialSnapshot],
    activeExperiments: [],
    completedExperiments: [],
    eventLog: [
      {
        id: "evt-day-1",
        day: 1,
        severity: "info",
        message:
          "Biosphere telemetry initialized. All 7 native rainforest trophic groups are in balanced equilibrium.",
      },
    ],
  };
}

/**
 * Applies an experiment intervention immediately (for acute shocks like removing pollinators,
 * introducing species, or boosting vegetation) AND registers ongoing environmental modifiers
 * for its simulation duration.
 */
export function applyExperimentToState(
  prevState: SimulationState,
  plan: ExperimentPlan
): SimulationState {
  const species = cloneSpeciesMap(prevState.species);
  const environment: EnvironmentState = { ...prevState.environment };
  const eventLog = [...prevState.eventLog];
  const intensity = clamp(plan.intensity, 0.1, 1.0);
  const durationDays = Math.round(clamp(plan.durationDays, 1, 100));

  const baselineSnapshot = createSnapshot(
    prevState.day,
    prevState.species,
    prevState.metrics,
    prevState.environment
  );

  let acuteMessage = `Experiment launched: ${plan.title} (${durationDays} days).`;

  switch (plan.operation) {
    case "remove_pollinators": {
      const keepRatio = clamp(1 - intensity * 0.95, 0.02, 0.85);
      species["morpho-bees"].exactPopulation = Math.max(
        intensity >= 0.95 ? 0 : 2,
        species["morpho-bees"].exactPopulation * keepRatio
      );
      species["morpho-bees"].population = Math.round(
        species["morpho-bees"].exactPopulation
      );
      acuteMessage = `Pollinators reduced by ${Math.round((1 - keepRatio) * 100)}% for ${durationDays} days.`;
      break;
    }
    case "introduce_predator": {
      const added = Math.round(8 + intensity * 14);
      species.jaguar.exactPopulation = clamp(
        species.jaguar.exactPopulation + added,
        0,
        species.jaguar.carryingCapacity
      );
      species.jaguar.population = Math.round(species.jaguar.exactPopulation);
      acuteMessage = `Introduced +${added} apex predators into the basin for ${durationDays} days.`;
      break;
    }
    case "reduce_water": {
      const targetRain = clamp(66 - intensity * 56, 6, 52);
      environment.rainfall = targetRain;
      environment.waterAvailability = clamp(
        environment.waterAvailability - intensity * 18,
        12,
        100
      );
      environment.sunlight = clamp(82 + intensity * 12, 50, 98);
      environment.temperatureC = round1(26.4 + intensity * 6.5);
      acuteMessage = `Drought conditions initiated: rainfall suppressed to ${Math.round(targetRain)}% for ${durationDays} days.`;
      break;
    }
    case "increase_rainfall": {
      const targetRain = clamp(66 + intensity * 32, 70, 99);
      environment.rainfall = targetRain;
      environment.waterAvailability = clamp(
        environment.waterAvailability + intensity * 14,
        15,
        100
      );
      environment.sunlight = clamp(82 - intensity * 24, 42, 90);
      environment.temperatureC = round1(26.4 - intensity * 2.4);
      acuteMessage = `Monsoon rainfall surge active (${Math.round(targetRain)}% precipitation) for ${durationDays} days.`;
      break;
    }
    case "reduce_vegetation": {
      const keepRatio = clamp(1 - intensity * 0.65, 0.25, 0.9);
      species.heliconia.exactPopulation = Math.max(
        25,
        species.heliconia.exactPopulation * keepRatio
      );
      species.heliconia.population = Math.round(species.heliconia.exactPopulation);
      environment.soilNutrients = clamp(
        environment.soilNutrients - intensity * 14,
        25,
        100
      );
      acuteMessage = `Vegetation cover reduced by ${Math.round((1 - keepRatio) * 100)}%.`;
      break;
    }
    case "increase_vegetation": {
      const boostRatio = 1 + intensity * 0.55;
      species.heliconia.exactPopulation = clamp(
        species.heliconia.exactPopulation * boostRatio,
        0,
        species.heliconia.carryingCapacity
      );
      species.heliconia.population = Math.round(species.heliconia.exactPopulation);
      environment.soilNutrients = clamp(
        environment.soilNutrients + intensity * 10,
        20,
        100
      );
      acuteMessage = `Flowering flora boosted by +${Math.round((boostRatio - 1) * 100)}%.`;
      break;
    }
    case "introduce_invasive_species": {
      const spawnCount = Math.round(22 + intensity * 38);
      species["invasive-species"].exactPopulation = clamp(
        species["invasive-species"].exactPopulation + spawnCount,
        10,
        species["invasive-species"].carryingCapacity
      );
      species["invasive-species"].population = Math.round(
        species["invasive-species"].exactPopulation
      );
      acuteMessage = `Invasive species colonized sector (${species["invasive-species"].population} individuals).`;
      break;
    }
    case "restore_habitat": {
      environment.rainfall = clamp(66 + intensity * 8, 55, 80);
      environment.waterAvailability = clamp(
        Math.max(environment.waterAvailability, 64) + intensity * 14,
        20,
        92
      );
      environment.soilNutrients = clamp(
        Math.max(environment.soilNutrients, 68) + intensity * 16,
        20,
        95
      );
      environment.temperatureC = 26.2;
      environment.sunlight = 82;
      if (species["morpho-bees"].exactPopulation < 90) {
        species["morpho-bees"].exactPopulation += 45 * intensity;
        species["morpho-bees"].population = Math.round(
          species["morpho-bees"].exactPopulation
        );
      }
      if (species.heliconia.exactPopulation < 220) {
        species.heliconia.exactPopulation += 65 * intensity;
        species.heliconia.population = Math.round(species.heliconia.exactPopulation);
      }
      if (species["invasive-species"].exactPopulation > 0) {
        species["invasive-species"].exactPopulation = Math.max(
          0,
          species["invasive-species"].exactPopulation * (1 - 0.65 * intensity)
        );
        species["invasive-species"].population = Math.round(
          species["invasive-species"].exactPopulation
        );
      }
      acuteMessage = `Habitat restoration protocol active: re-seeding flora, balancing water, and suppressing invasives.`;
      break;
    }
  }

  for (const id of SPECIES_ORDER) {
    species[id].status = deriveSpeciesStatus(species[id]);
  }

  const metrics = computeEcosystemMetrics(species, environment);
  const applied: AppliedExperiment = {
    plan: { ...plan, durationDays, intensity },
    startedAtDay: prevState.day,
    endsAtDay: prevState.day + durationDays,
    baselineSnapshot,
    completed: false,
  };

  eventLog.unshift({
    id: `evt-exp-${prevState.day}-${plan.operation}-${eventLog.length}`,
    day: prevState.day,
    severity:
      plan.operation === "restore_habitat" || plan.operation === "increase_vegetation"
        ? "positive"
        : "warning",
    message: acuteMessage,
  });

  // Update latest snapshot for current day so charts reflect acute intervention immediately
  const updatedHistory = [...prevState.history];
  const latestIdx = updatedHistory.length - 1;
  if (latestIdx >= 0 && updatedHistory[latestIdx].day === prevState.day) {
    updatedHistory[latestIdx] = createSnapshot(
      prevState.day,
      species,
      metrics,
      environment
    );
  }

  return {
    ...prevState,
    environment,
    species,
    metrics,
    history: updatedHistory,
    activeExperiments: [...prevState.activeExperiments, applied],
    eventLog: eventLog.slice(0, 40),
  };
}

/**
 * Advances the simulation by a single deterministic ecological day.
 * Tuned so baseline rainforest conditions stay in calm equilibrium while
 * environmental shocks propagate realistically across trophic levels.
 */
export function stepSimulationDay(
  prevState: SimulationState,
  advanceTimeOfDay = true
): SimulationState {
  const nextDay = prevState.day + 1;
  const species = cloneSpeciesMap(prevState.species);
  const env: EnvironmentState = { ...prevState.environment };
  const eventLog = [...prevState.eventLog];

  // Check active vs newly completed experiments
  const stillActive: AppliedExperiment[] = [];
  const newlyCompleted: AppliedExperiment[] = [];
  for (const exp of prevState.activeExperiments) {
    if (nextDay > exp.endsAtDay) {
      newlyCompleted.push({ ...exp, completed: true });
      eventLog.unshift({
        id: `evt-done-${nextDay}-${exp.plan.id}`,
        day: nextDay,
        severity: "info",
        message: `Experiment window completed: "${exp.plan.title}". Natural recovery dynamics taking over.`,
      });
    } else {
      stillActive.push(exp);
    }
  }

  // Active experiment forcing flags
  const hasDrought = stillActive.some((e) => e.plan.operation === "reduce_water");
  const hasMonsoon = stillActive.some((e) => e.plan.operation === "increase_rainfall");
  const hasPollinatorSuppress = stillActive.find(
    (e) => e.plan.operation === "remove_pollinators"
  );
  const hasRestore = stillActive.find((e) => e.plan.operation === "restore_habitat");

  // 1. Abiotic environment update
  if (!hasDrought && !hasMonsoon) {
    // Gradual drift back toward natural tropical climate baseline
    env.rainfall = clamp(env.rainfall + (66 - env.rainfall) * 0.08, 5, 100);
    env.temperatureC = round1(
      clamp(env.temperatureC + (26.4 - env.temperatureC) * 0.08, 16, 40)
    );
    env.sunlight = clamp(env.sunlight + (82 - env.sunlight) * 0.08, 25, 100);
  }

  // Water availability responds smoothly to rainfall & canopy shade retention
  const floraRatioPrev =
    species.heliconia.exactPopulation / species.heliconia.initialPopulation;
  const canopyRetentionBonus = clamp((floraRatioPrev - 0.7) * 8, -8, 6);
  const targetWater = clamp(env.rainfall * 1.12 + 4 + canopyRetentionBonus, 8, 99);
  env.waterAvailability = clamp(
    env.waterAvailability + (targetWater - env.waterAvailability) * 0.14,
    6,
    100
  );

  // Soil nutrients driven by decomposers vs plant uptake
  const fungiRatio =
    species["fungi-decomposers"].exactPopulation /
    species["fungi-decomposers"].initialPopulation;
  const nutrientSupply = 0.045 * fungiRatio * (0.5 + env.waterAvailability / 160);
  const nutrientUptake = 0.045 * floraRatioPrev;
  const restoreNutrientBoost = hasRestore ? 0.03 * hasRestore.plan.intensity : 0;
  env.soilNutrients = clamp(
    env.soilNutrients + (nutrientSupply - nutrientUptake + restoreNutrientBoost) * 26 +
    (76 - env.soilNutrients) * 0.03,
    10,
    100
  );

  // Advance subtle time-of-day cycle if enabled by caller
  if (advanceTimeOfDay) {
    env.timeOfDay = (env.timeOfDay + 0.032) % 1;
  }

  // Read normalized population ratios (1.0 = balanced initial reference)
  const P = species.heliconia.exactPopulation / species.heliconia.initialPopulation;
  const B = species["morpho-bees"].exactPopulation / species["morpho-bees"].initialPopulation;
  const H = species.capybara.exactPopulation / species.capybara.initialPopulation;
  const F = species["river-frogs"].exactPopulation / species["river-frogs"].initialPopulation;
  const C = species["canopy-birds"].exactPopulation / species["canopy-birds"].initialPopulation;
  const J = species.jaguar.exactPopulation / species.jaguar.initialPopulation;
  const D =
    species["fungi-decomposers"].exactPopulation /
    species["fungi-decomposers"].initialPopulation;
  const Inv = species["invasive-species"].exactPopulation / 45;

  const waterFactor = clamp(env.waterAvailability / 78, 0.16, 1.24);
  const nutrientFactor = clamp(env.soilNutrients / 76, 0.35, 1.22);
  const sunFactor = clamp(env.sunlight / 82, 0.55, 1.15);

  // 2. Flowering plants (Heliconia & Canopy Flora)
  // Depends ~36% on vegetative propagation + ~64% on pollination, scaled by water & nutrients
  const pollinationFactor = 0.36 + 0.64 * clamp(B, 0, 1.35);
  const floraGrowth =
    0.11 *
    P *
    pollinationFactor *
    waterFactor *
    nutrientFactor *
    sunFactor *
    (1 - species.heliconia.exactPopulation / species.heliconia.carryingCapacity);
  // Natural equilibrium calibration: at baseline (all ratios=1), growth = 0.11 * 1 * 1 * (1 - 0.5) = 0.055
  const floraLoss =
    0.055 * P * (0.48 + 0.36 * H + 0.16 * C) + 0.018 * P * Inv;
  const restoreFlora = hasRestore ? 0.025 * hasRestore.plan.intensity : 0;
  let nextP =
    species.heliconia.exactPopulation * (1 + (floraGrowth - floraLoss) / Math.max(0.05, P) + restoreFlora);
  if (species.heliconia.exactPopulation < 1) nextP = 0;

  // 3. Pollinating insects (Morpho & Orchid Bees)
  // At baseline (all ratios=1): carrying term 1 - 180/400 = 0.55 => growth = 0.135 * 0.55 = 0.07425
  const stormPenalty = env.rainfall > 86 ? (env.rainfall - 86) * 0.0022 : 0;
  const beeGrowth =
    0.135 *
    B *
    clamp(P, 0.08, 1.45) *
    clamp(waterFactor, 0.35, 1.12) *
    (1 - species["morpho-bees"].exactPopulation / species["morpho-bees"].carryingCapacity);
  const beeLoss =
    0.07425 * B * (0.35 + 0.38 * F + 0.27 * C) +
    0.022 * B * Inv +
    stormPenalty * B;
  let nextB = species["morpho-bees"].exactPopulation + (beeGrowth - beeLoss) * species["morpho-bees"].initialPopulation;
  if (hasPollinatorSuppress) {
    // Active suppression holds pollinator population down during experiment window
    const capRatio = clamp(1 - hasPollinatorSuppress.plan.intensity * 0.94, 0.02, 0.85);
    nextB = Math.min(nextB, species["morpho-bees"].initialPopulation * capRatio);
    if (hasPollinatorSuppress.plan.intensity >= 0.96) {
      nextB = 0;
    }
  }
  if (species["morpho-bees"].exactPopulation <= 0.4) nextB = 0;

  // 4. Herbivores (Rainforest Capybara)
  // Baseline: 1 - 64/150 = 0.5733 => growth = 0.072 * 0.5733 = 0.04128
  const capyWaterPenalty = env.waterAvailability < 45 ? (45 - env.waterAvailability) * 0.0018 : 0;
  const capyGrowth =
    0.072 *
    H *
    clamp(P, 0.12, 1.5) *
    clamp(waterFactor, 0.3, 1.15) *
    (1 - species.capybara.exactPopulation / species.capybara.carryingCapacity);
  const capyLoss =
    0.04128 * H * (0.42 + 0.58 * J) + 0.012 * H * Inv + capyWaterPenalty * H;
  let nextH = species.capybara.exactPopulation + (capyGrowth - capyLoss) * species.capybara.initialPopulation;
  if (species.capybara.exactPopulation <= 0.4) nextH = 0;

  // 5. Small Predators A: Emerald River Frogs (highly sensitive to water + insect prey)
  // Baseline: 1 - 96/220 = 0.5636 => growth = 0.095 * 0.5636 = 0.05355
  const frogWaterFit = clamp((env.waterAvailability - 18) / 60, 0.08, 1.2);
  const frogPrey = 0.3 + 0.7 * clamp(B, 0, 1.4);
  const frogGrowth =
    0.095 *
    F *
    frogPrey *
    frogWaterFit *
    (1 - species["river-frogs"].exactPopulation / species["river-frogs"].carryingCapacity);
  const frogLoss =
    0.05355 * F * (0.4 + 0.36 * C + 0.24 * J) + 0.025 * F * Inv;
  let nextF = species["river-frogs"].exactPopulation + (frogGrowth - frogLoss) * species["river-frogs"].initialPopulation;
  if (species["river-frogs"].exactPopulation <= 0.4) nextF = 0;

  // 6. Small Predators B: Scarlet Canopy Birds
  // Baseline: 1 - 52/130 = 0.6 => growth = 0.068 * 0.6 = 0.0408
  const birdPrey =
    0.34 * clamp(P, 0.1, 1.4) + 0.38 * clamp(B, 0.05, 1.4) + 0.28 * clamp(F, 0.05, 1.4);
  const birdGrowth =
    0.068 *
    C *
    birdPrey *
    clamp(waterFactor, 0.4, 1.1) *
    (1 - species["canopy-birds"].exactPopulation / species["canopy-birds"].carryingCapacity);
  const birdLoss =
    0.0408 * C * (0.55 + 0.45 * J) + 0.012 * C * Inv;
  let nextC = species["canopy-birds"].exactPopulation + (birdGrowth - birdLoss) * species["canopy-birds"].initialPopulation;
  if (species["canopy-birds"].exactPopulation <= 0.4) nextC = 0;

  // 7. Larger Predator: Amazonian Jaguar
  // Baseline: 1 - 14/32 = 0.5625 => growth = 0.036 * 0.5625 = 0.02025
  const jaguarPrey =
    0.58 * clamp(H, 0.05, 1.5) + 0.24 * clamp(C, 0.05, 1.4) + 0.18 * clamp(F, 0.05, 1.4);
  const jaguarGrowth =
    0.036 *
    J *
    jaguarPrey *
    clamp(waterFactor, 0.45, 1.1) *
    (1 - species.jaguar.exactPopulation / species.jaguar.carryingCapacity);
  const jaguarLoss = 0.02025 * J * (1 + 0.12 * Inv);
  let nextJ = species.jaguar.exactPopulation + (jaguarGrowth - jaguarLoss) * species.jaguar.initialPopulation;
  if (species.jaguar.exactPopulation <= 0.4) nextJ = 0;

  // 8. Decomposers: Bioluminescent Fungi & Beetles
  // Baseline: 1 - 140/320 = 0.5625 => growth = 0.088 * 0.5625 = 0.0495
  const organicMatter =
    0.45 + 0.35 * clamp(P, 0.2, 1.4) + 0.2 * clamp(H, 0.1, 1.5);
  const fungiMoisture = clamp(env.waterAvailability / 78, 0.22, 1.24);
  const fungiGrowth =
    0.088 *
    D *
    organicMatter *
    fungiMoisture *
    (1 - species["fungi-decomposers"].exactPopulation / species["fungi-decomposers"].carryingCapacity);
  const fungiLoss = 0.0495 * D;
  let nextD = species["fungi-decomposers"].exactPopulation + (fungiGrowth - fungiLoss) * species["fungi-decomposers"].initialPopulation;
  if (species["fungi-decomposers"].exactPopulation <= 0.4) nextD = 0;

  // 9. Dynamic Invasive Species (only active when introduced)
  let nextInv = species["invasive-species"].exactPopulation;
  if (nextInv > 0.4) {
    const invPrey =
      0.4 * clamp(F, 0.05, 1.5) + 0.3 * clamp(B, 0.05, 1.5) + 0.3 * clamp(P, 0.1, 1.5);
    const invGrowth =
      0.11 *
      nextInv *
      invPrey *
      (1 - nextInv / species["invasive-species"].carryingCapacity);
    const invControl = hasRestore ? 0.14 * hasRestore.plan.intensity * nextInv : 0;
    const invNaturalMortality = 0.038 * nextInv * (0.65 + 0.35 * J);
    nextInv = nextInv + invGrowth - invNaturalMortality - invControl;
    if (nextInv < 0.8) nextInv = 0;
  } else {
    nextInv = 0;
  }

  // Clamp & commit
  const nextPopMap: Record<SpeciesId, number> = {
    heliconia: nextP,
    "morpho-bees": nextB,
    capybara: nextH,
    "river-frogs": nextF,
    "canopy-birds": nextC,
    jaguar: nextJ,
    "fungi-decomposers": nextD,
    "invasive-species": nextInv,
  };

  for (const id of SPECIES_ORDER) {
    const prevRounded = species[id].population;
    const clampedExact = clamp(nextPopMap[id], 0, species[id].carryingCapacity);
    const rounded = clampedExact < 0.5 ? 0 : Math.round(clampedExact);
    species[id].exactPopulation = clampedExact;
    species[id].population = rounded;
    species[id].status = deriveSpeciesStatus(species[id]);

    // Trigger informative ecological threshold events
    if (id !== "invasive-species") {
      if (prevRounded > 0 && rounded === 0) {
        eventLog.unshift({
          id: `evt-extinct-${nextDay}-${id}`,
          day: nextDay,
          severity: "critical",
          message: `${species[id].name} reached local extinction in the sector on Day ${nextDay}.`,
        });
      } else if (
        prevState.species[id].status !== "Critical" &&
        species[id].status === "Critical"
      ) {
        eventLog.unshift({
          id: `evt-crit-${nextDay}-${id}`,
          day: nextDay,
          severity: "critical",
          message: `${species[id].name} fell to critical population (${rounded}).`,
        });
      }
    }
  }

  // Trigger notable milestone alert on severe drought
  if (prevState.environment.waterAvailability >= 40 && env.waterAvailability < 40) {
    eventLog.unshift({
      id: `evt-water-${nextDay}`,
      day: nextDay,
      severity: "warning",
      message: `Water availability dropped below 40% (${Math.round(env.waterAvailability)}%). Amphibians and flora under severe moisture stress.`,
    });
  }

  const metrics = computeEcosystemMetrics(species, env);
  const snapshot = createSnapshot(nextDay, species, metrics, env);
  const history = [...prevState.history, snapshot].slice(-365);

  return {
    ...prevState,
    day: nextDay,
    environment: env,
    species,
    metrics,
    history,
    activeExperiments: stillActive,
    completedExperiments: [...prevState.completedExperiments, ...newlyCompleted].slice(-20),
    eventLog: eventLog.slice(0, 40),
  };
}

export function advanceSimulationDays(
  state: SimulationState,
  days: number,
  advanceTimeOfDay = true
): SimulationState {
  const steps = Math.round(clamp(days, 1, 200));
  let current = state;
  for (let i = 0; i < steps; i++) {
    current = stepSimulationDay(current, advanceTimeOfDay);
  }
  return current;
}

export function updateEnvironmentControl(
  state: SimulationState,
  patch: Partial<Pick<EnvironmentState, "rainfall" | "sunlight" | "timeOfDay">>
): SimulationState {
  const env: EnvironmentState = {
    ...state.environment,
    rainfall:
      patch.rainfall !== undefined
        ? clamp(patch.rainfall, 0, 100)
        : state.environment.rainfall,
    sunlight:
      patch.sunlight !== undefined
        ? clamp(patch.sunlight, 20, 100)
        : state.environment.sunlight,
    timeOfDay:
      patch.timeOfDay !== undefined
        ? ((patch.timeOfDay % 1) + 1) % 1
        : state.environment.timeOfDay,
  };
  const metrics = computeEcosystemMetrics(state.species, env);
  return {
    ...state,
    environment: env,
    metrics,
  };
}

function cloneSpeciesMap(
  map: Record<SpeciesId, SpeciesState>
): Record<SpeciesId, SpeciesState> {
  const copy = {} as Record<SpeciesId, SpeciesState>;
  for (const id of SPECIES_ORDER) {
    copy[id] = {
      ...map[id],
      foodSources: [...map[id].foodSources],
      foodSourceIds: [...map[id].foodSourceIds],
      predators: [...map[id].predators],
      environmentalRequirements: { ...map[id].environmentalRequirements },
    };
  }
  return copy;
}
