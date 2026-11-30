import type {
  ExpectedSpeciesImpact,
  ExperimentOperation,
  ExperimentPlan,
} from "@/types/ecosystem";

export const SUPPORTED_OPERATIONS: readonly ExperimentOperation[] = [
  "remove_pollinators",
  "introduce_predator",
  "reduce_water",
  "increase_rainfall",
  "reduce_vegetation",
  "increase_vegetation",
  "introduce_invasive_species",
  "restore_habitat",
] as const;

export function isSupportedOperation(value: unknown): value is ExperimentOperation {
  return (
    typeof value === "string" &&
    (SUPPORTED_OPERATIONS as readonly string[]).includes(value)
  );
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function sanitizeDirection(value: unknown): "increase" | "decrease" | "mixed" {
  if (value === "increase" || value === "decrease" || value === "mixed") {
    return value;
  }
  return "mixed";
}

export function validateExperimentPlanPayload(
  raw: unknown,
  userPrompt: string,
  source: "preset" | "guided-question" = "guided-question"
): ExperimentPlan {
  if (!raw || typeof raw !== "object") {
    throw new Error("Experiment response was not a valid JSON object.");
  }

  const obj = raw as Record<string, unknown>;

  if (!isSupportedOperation(obj.operation)) {
    throw new Error(
      `Unsupported experiment operation "${String(obj.operation)}". Supported operations: ${SUPPORTED_OPERATIONS.join(", ")}.`
    );
  }

  const rawDuration = Number(obj.durationDays);
  const durationDays = Math.round(
    clamp(Number.isFinite(rawDuration) ? rawDuration : 30, 1, 100)
  );

  const rawIntensity = Number(obj.intensity);
  const intensity = clamp(
    Number.isFinite(rawIntensity) ? rawIntensity : 0.75,
    0.1,
    1.0
  );

  const title =
    typeof obj.title === "string" && obj.title.trim().length > 0
      ? obj.title.trim().slice(0, 80)
      : "Custom Ecological Experiment";

  const summary =
    typeof obj.summary === "string" && obj.summary.trim().length > 0
      ? obj.summary.trim().slice(0, 420)
      : "Structured ecological intervention applied to the rainforest simulation.";

  const hypothesis =
    typeof obj.hypothesis === "string" && obj.hypothesis.trim().length > 0
      ? obj.hypothesis.trim().slice(0, 420)
      : "Trophic interactions and abiotic conditions will shift population balances over time.";

  const ecologicalMechanism =
    typeof obj.ecologicalMechanism === "string" &&
    obj.ecologicalMechanism.trim().length > 0
      ? obj.ecologicalMechanism.trim().slice(0, 420)
      : "Changes propagate across producers, pollinators, herbivores, predators, and decomposers.";

  const expectedImpacts: ExpectedSpeciesImpact[] = Array.isArray(obj.expectedImpacts)
    ? obj.expectedImpacts
        .slice(0, 5)
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
        .map((item) => ({
          speciesName:
            typeof item.speciesName === "string" && item.speciesName.trim()
              ? item.speciesName.trim().slice(0, 60)
              : "Ecosystem Species",
          direction: sanitizeDirection(item.direction),
          reason:
            typeof item.reason === "string" && item.reason.trim()
              ? item.reason.trim().slice(0, 220)
              : "Responds to altered food-web and environmental conditions.",
        }))
    : [];

  return {
    id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    operation: obj.operation,
    intensity,
    durationDays,
    summary,
    hypothesis,
    ecologicalMechanism,
    expectedImpacts,
    userPrompt,
    source,
  };
}
