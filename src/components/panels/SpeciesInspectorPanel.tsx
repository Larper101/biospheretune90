"use client";

import {
  Compass,
  Crosshair,
  HeartPulse,
  Leaf,
  MapPin,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";
import { StatusPill } from "@/components/ui/BrandMark";
import { BioToggletip } from "@/components/ui/BioTooltip";
import { SPECIES_ORDER } from "@/lib/simulation/speciesData";
import type { SimulationState, SpeciesId } from "@/types/ecosystem";

interface SpeciesInspectorPanelProps {
  simState: SimulationState;
  selectedSpeciesId: SpeciesId | null;
  onSelectSpecies: (id: SpeciesId | null) => void;
  onFocusIn3D: (id: SpeciesId) => void;
}

export function SpeciesInspectorPanel({
  simState,
  selectedSpeciesId,
  onSelectSpecies,
  onFocusIn3D,
}: SpeciesInspectorPanelProps) {
  const selected = selectedSpeciesId ? simState.species[selectedSpeciesId] : null;
  const visibleSpecies = SPECIES_ORDER.filter(
    (id) => id !== "invasive-species" || simState.species[id].population > 0
  );

  if (!selected) {
    return (
      <aside
        aria-label="Ecosystem quick species selector"
        className="no-print bio-glass pointer-events-auto flex max-h-[calc(100dvh-11rem)] w-full flex-col gap-3 rounded-2xl p-4 sm:w-72"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-emerald-50">
              Field Inspector
            </h2>
          </div>
          <BioToggletip
            label="How to inspect species"
            content="Click any living organism or flowering patch inside the 3D rainforest—or choose a species below—to inspect its population, diet, and ecological role."
          />
        </div>

        <p className="text-xs leading-relaxed text-emerald-100/75">
          Click any plant or animal in the 3D rainforest—or pick a species
          below—to examine live telemetry.
        </p>

        <div className="grid grid-cols-2 gap-2 rounded-xl border border-emerald-400/15 bg-emerald-950/50 p-2.5 text-xs">
          <div>
            <span className="block text-[11px] text-emerald-300/65">
              Biodiversity
            </span>
            <span className="font-mono-tabular text-sm font-semibold text-emerald-200">
              {simState.metrics.biodiversityIndex}/100
            </span>
          </div>
          <div>
            <span className="block text-[11px] text-emerald-300/65">
              Water Level
            </span>
            <span className="font-mono-tabular text-sm font-semibold text-sky-200">
              {simState.metrics.waterAvailability}%
            </span>
          </div>
        </div>

        <div className="bio-scroll max-h-60 space-y-1.5 pr-1">
          {visibleSpecies.map((id) => {
            const sp = simState.species[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectSpecies(id)}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-emerald-400/10 bg-emerald-950/45 px-2.5 py-2 text-left transition-all hover:border-emerald-400/35 hover:bg-emerald-900/45"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: sp.color }}
                  />
                  <span className="truncate text-xs font-medium text-emerald-50">
                    {sp.name}
                  </span>
                </span>
                <span className="font-mono-tabular shrink-0 text-xs font-semibold text-emerald-300">
                  {sp.population}
                </span>
              </button>
            );
          })}
        </div>
      </aside>
    );
  }

  const baselinePop = Math.max(1, selected.initialPopulation || 45);
  const delta = selected.population - selected.initialPopulation;
  const capacityPct = Math.min(
    100,
    Math.round((selected.population / Math.max(1, selected.carryingCapacity)) * 100)
  );

  return (
    <aside
      aria-label={`Species details for ${selected.name}`}
      className="no-print bio-glass-elevated pointer-events-auto flex max-h-[calc(100dvh-11rem)] w-full flex-col rounded-2xl sm:w-80"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-emerald-400/15 p-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: selected.color }}
            />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300/80">
              {selected.category}
            </span>
          </div>
          <h2 className="mt-1 truncate text-base font-semibold text-emerald-50">
            {selected.name}
          </h2>
          <p className="text-xs italic text-emerald-200/60">
            {selected.scientificName}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelectSpecies(null)}
          aria-label="Close species inspector"
          className="inline-flex min-h-8 min-w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-950/60 text-emerald-200 hover:border-emerald-400/45"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="bio-scroll space-y-3.5 p-4 text-xs">
        <div className="flex items-center justify-between gap-2">
          <StatusPill status={selected.status} />
          <button
            type="button"
            onClick={() => onFocusIn3D(selected.id)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/25 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-100 transition-colors hover:bg-emerald-500/25"
          >
            <Crosshair className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
            <span>Focus in 3D</span>
          </button>
        </div>

        {/* Population Telemetry Card */}
        <div className="rounded-xl border border-emerald-400/15 bg-emerald-950/55 p-3">
          <div className="flex items-baseline justify-between">
            <span className="text-[11px] uppercase tracking-wider text-emerald-300/75">
              Population
            </span>
            <span
              className={`font-mono-tabular text-[11px] font-medium ${
                delta > 0
                  ? "text-emerald-300"
                  : delta < 0
                    ? "text-rose-300"
                    : "text-emerald-200/70"
              }`}
            >
              {delta > 0 ? `+${delta}` : delta} vs Day 1
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono-tabular text-2xl font-bold text-emerald-50">
              {selected.population}
            </span>
            <span className="font-mono-tabular text-[11px] text-emerald-200/60">
              Cap {selected.carryingCapacity} ({Math.round((selected.population / baselinePop) * 100)}% ref)
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-emerald-950">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-300"
              style={{ width: `${capacityPct}%` }}
            />
          </div>
        </div>

        <p className="leading-relaxed text-emerald-100/85">
          {selected.description}
        </p>

        <div className="space-y-2.5 border-t border-emerald-400/15 pt-3">
          <div className="flex items-start gap-2">
            <Utensils
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300"
              aria-hidden="true"
            />
            <div>
              <span className="block font-semibold text-emerald-200">
                Food Source
              </span>
              <span className="text-emerald-100/75">
                {selected.foodSources.join(", ")}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <MapPin
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300"
              aria-hidden="true"
            />
            <div>
              <span className="block font-semibold text-emerald-200">
                Habitat
              </span>
              <span className="text-emerald-100/75">{selected.habitat}</span>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Sparkles
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300"
              aria-hidden="true"
            />
            <div>
              <span className="block font-semibold text-emerald-200">
                Importance in Ecosystem
              </span>
              <span className="text-emerald-100/75">{selected.importance}</span>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <HeartPulse
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-300"
              aria-hidden="true"
            />
            <div>
              <span className="block font-semibold text-emerald-200">
                Growth & Stress Factors
              </span>
              <span className="block text-emerald-100/75">
                Thrives: {selected.growthCondition}
              </span>
              <span className="mt-0.5 block text-rose-200/75">
                Declines: {selected.declineCondition}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Switch Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-t border-emerald-400/15 px-3 py-2">
        <Leaf className="h-3.5 w-3.5 shrink-0 text-emerald-400/70" aria-hidden="true" />
        {visibleSpecies.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => onSelectSpecies(id)}
            title={simState.species[id].name}
            aria-label={`Inspect ${simState.species[id].name}`}
            className={`h-5 w-5 shrink-0 rounded-full border transition-transform ${
              id === selected.id
                ? "scale-110 border-white"
                : "border-emerald-300/30 opacity-70 hover:opacity-100"
            }`}
            style={{ backgroundColor: simState.species[id].color }}
          />
        ))}
      </div>
    </aside>
  );
}
