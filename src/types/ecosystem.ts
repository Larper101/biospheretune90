export type SpeciesCategory =
  | "Flowering plants"
  | "Pollinating insects"
  | "Herbivores"
  | "Small predators"
  | "Larger predators"
  | "Decomposers"
  | "Invasive species";

export type SpeciesId =
  | "heliconia"
  | "morpho-bees"
  | "capybara"
  | "river-frogs"
  | "canopy-birds"
  | "jaguar"
  | "fungi-decomposers"
  | "invasive-species";

export type SpeciesStatus =
  | "Thriving"
  | "Balanced"
  | "Stressed"
  | "Declining"
  | "Critical"
  | "Extinct"
  | "Disruptive";

export interface EnvironmentalRequirements {
  minWater: number;
  optimalWater: number;
  minTemp: number;
  maxTemp: number;
  sunlightNeed: number;
}

export interface SpeciesState {
  id: SpeciesId;
  name: string;
  scientificName: string;
  category: SpeciesCategory;
  population: number;
  exactPopulation: number;
  initialPopulation: number;
  carryingCapacity: number;
  reproductionRate: number;
  foodSources: string[];
  foodSourceIds: SpeciesId[];
  predators: string[];
  habitat: string;
  importance: string;
  description: string;
  environmentalRequirements: EnvironmentalRequirements;
  growthCondition: string;
  declineCondition: string;
  status: SpeciesStatus;
  color: string;
  cameraTarget: [number, number, number];
  isDynamic?: boolean;
}

export interface EnvironmentState {
  waterAvailability: number;
  rainfall: number;
  sunlight: number;
  soilNutrients: number;
  temperatureC: number;
  timeOfDay: number; // 0..1 where 0.5 is solar noon, 0/1 is midnight
}

export interface EcosystemMetrics {
  totalSpecies: number;
  totalPopulation: number;
  plantHealth: number;
  pollinatorPopulation: number;
  predatorPopulation: number;
  biodiversityIndex: number;
  ecosystemStability: number;
  waterAvailability: number;
}

export interface SimulationSnapshot {
  day: number;
  populations: Record<SpeciesId, number>;
  metrics: EcosystemMetrics;
  environment: Omit<EnvironmentState, "timeOfDay">;
}

export type ExperimentOperation =
  | "remove_pollinators"
  | "introduce_predator"
  | "reduce_water"
  | "increase_rainfall"
  | "reduce_vegetation"
  | "increase_vegetation"
  | "introduce_invasive_species"
  | "restore_habitat";

export interface ExpectedSpeciesImpact {
  speciesName: string;
  direction: "increase" | "decrease" | "mixed";
  reason: string;
}

export interface ExperimentPlan {
  id: string;
  title: string;
  operation: ExperimentOperation;
  intensity: number; // 0.1 - 1.0
  durationDays: number; // 1 - 100
  summary: string;
  hypothesis: string;
  ecologicalMechanism: string;
  expectedImpacts: ExpectedSpeciesImpact[];
  userPrompt?: string;
  source: "preset" | "guided-question";
}

export interface AppliedExperiment {
  plan: ExperimentPlan;
  startedAtDay: number;
  endsAtDay: number;
  baselineSnapshot: SimulationSnapshot;
  completed: boolean;
}

export interface EcologicalEvent {
  id: string;
  day: number;
  severity: "info" | "warning" | "critical" | "positive";
  message: string;
}

export interface SimulationState {
  ecosystemName: string;
  day: number;
  environment: EnvironmentState;
  species: Record<SpeciesId, SpeciesState>;
  metrics: EcosystemMetrics;
  history: SimulationSnapshot[];
  activeExperiments: AppliedExperiment[];
  completedExperiments: AppliedExperiment[];
  eventLog: EcologicalEvent[];
}

export type NavSection =
  | "ecosystem"
  | "species"
  | "experiments"
  | "research-lab"
  | "reports"
  | "settings";

export type CameraPreset =
  | "overview"
  | "riverbank"
  | "canopy"
  | "forest-floor";

export type SimulationSpeed = 1 | 2 | 5;

export interface UserSettings {
  autoDayNightCycle: boolean;
  weatherEffects: boolean;
  graphicsQuality: "balanced" | "high";
  spokenResponses: boolean;
  show3DLabels: boolean;
}

export interface ExperimentReportData {
  id: string;
  createdAt: string;
  title: string;
  experimentDescription: string;
  ecosystemName: string;
  initialConditions: string;
  changesIntroduced: string[];
  simulationDurationDays: number;
  startDay: number;
  endDay: number;
  speciesChanges: Array<{
    id: SpeciesId;
    name: string;
    category: SpeciesCategory;
    before: number;
    after: number;
    delta: number;
    deltaPercent: number;
    status: SpeciesStatus;
  }>;
  importantFindings: string[];
  ecologicalExplanations: string[];
  aiScientistConclusion: string;
  source: "local-engine";
}

export interface ScientistMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  source?: "local-engine";
  contextDay?: number;
}
