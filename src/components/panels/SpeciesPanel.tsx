"use client";

import { useState } from "react";
import { ArrowRight, Crosshair, GitBranch, Search } from "lucide-react";
import { StatusPill } from "@/components/ui/BrandMark";
import { SPECIES_ORDER } from "@/lib/simulation/speciesData";
import type { SimulationState, SpeciesCategory, SpeciesId } from "@/types/ecosystem";

interface SpeciesPanelProps {
  simState: SimulationState;
  onInspectIn3D: (id: SpeciesId) => void;
}

const CATEGORIES: Array<"All" | SpeciesCategory> = [
  "All",
  "Flowering plants",
  "Pollinating insects",
  "Herbivores",
  "Small predators",
  "Larger predators",
  "Decomposers",
];

export function SpeciesPanel({ simState, onInspectIn3D }: SpeciesPanelProps) {
  const [category, setCategory] = useState<"All" | SpeciesCategory>("All");
  const [query, setQuery] = useState("");

  const list = SPECIES_ORDER.map((id) => simState.species[id]).filter((sp) => {
    if (sp.id === "invasive-species" && sp.population === 0) return false;
    if (category !== "All" && sp.category !== category) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        sp.name.toLowerCase().includes(q) ||
        sp.category.toLowerCase().includes(q) ||
        sp.habitat.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="bio-scroll h-full space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-300/75">
            Rainforest Biodiversity Directory
          </span>
          <h1 className="mt-1 text-2xl font-bold text-emerald-50">
            Species & Trophic Food Web
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-emerald-100/75">
            Every species below is actively simulated by deterministic ecological
            rules and rendered live inside the 3D rainforest basin.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <label htmlFor="species-search" className="visually-hidden">
            Search species
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-300/60"
            aria-hidden="true"
          />
          <input
            id="species-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter species or habitat..."
            className="w-full rounded-xl border border-emerald-400/20 bg-emerald-950/60 py-2 pl-9 pr-3 text-sm text-emerald-50 placeholder:text-emerald-200/40"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              category === cat
                ? "border-emerald-400/50 bg-emerald-500/25 text-emerald-50"
                : "border-emerald-400/15 bg-emerald-950/50 text-emerald-200/75 hover:border-emerald-400/35"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Species Cards Grid */}
      {list.length === 0 ? (
        <div className="bio-glass rounded-2xl p-8 text-center">
          <p className="text-sm text-emerald-100/75">
            No species match your current filter. Clear the search or select
            &ldquo;All&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((sp) => {
            const delta = sp.population - sp.initialPopulation;
            const ratio = Math.min(
              100,
              Math.round((sp.population / Math.max(1, sp.carryingCapacity)) * 100)
            );
            return (
              <article
                key={sp.id}
                className="bio-glass flex flex-col justify-between gap-4 rounded-2xl p-4 transition-all hover:border-emerald-400/35"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: sp.color }}
                        />
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300/75">
                          {sp.category}
                        </span>
                      </div>
                      <h2 className="mt-1 text-base font-semibold text-emerald-50">
                        {sp.name}
                      </h2>
                      <p className="text-xs italic text-emerald-200/55">
                        {sp.scientificName}
                      </p>
                    </div>
                    <StatusPill status={sp.status} />
                  </div>

                  <div className="flex items-baseline justify-between rounded-xl border border-emerald-400/15 bg-emerald-950/50 px-3 py-2">
                    <div>
                      <span className="block text-[11px] text-emerald-300/70">
                        Live Population
                      </span>
                      <span className="font-mono-tabular text-xl font-bold text-emerald-50">
                        {sp.population}
                      </span>
                    </div>
                    <div className="text-right">
                      <span
                        className={`font-mono-tabular text-xs font-medium ${
                          delta > 0
                            ? "text-emerald-300"
                            : delta < 0
                              ? "text-rose-300"
                              : "text-emerald-200/70"
                        }`}
                      >
                        {delta > 0 ? `+${delta}` : delta} vs baseline
                      </span>
                      <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-emerald-950">
                        <div
                          className="h-full rounded-full bg-emerald-400"
                          style={{ width: `${ratio}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-emerald-100/80">
                    {sp.description}
                  </p>

                  <dl className="space-y-1.5 border-t border-emerald-400/10 pt-2.5 text-xs">
                    <div>
                      <dt className="inline font-semibold text-emerald-200">
                        Food:{" "}
                      </dt>
                      <dd className="inline text-emerald-100/75">
                        {sp.foodSources.join(", ")}
                      </dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-emerald-200">
                        Habitat:{" "}
                      </dt>
                      <dd className="inline text-emerald-100/75">
                        {sp.habitat}
                      </dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-emerald-200">
                        Role:{" "}
                      </dt>
                      <dd className="inline text-emerald-100/75">
                        {sp.importance}
                      </dd>
                    </div>
                  </dl>
                </div>

                <button
                  type="button"
                  onClick={() => onInspectIn3D(sp.id)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-100 transition-colors hover:bg-emerald-500/25"
                >
                  <Crosshair className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  <span>Locate & Inspect in 3D</span>
                </button>
              </article>
            );
          })}
        </div>
      )}

      {/* Trophic Food-Web Relationships Summary */}
      <section className="bio-glass rounded-2xl p-5">
        <div className="flex items-center gap-2">
          <GitBranch className="h-4 w-4 text-emerald-300" aria-hidden="true" />
          <h2 className="text-base font-semibold text-emerald-50">
            Deterministic Food-Chain Relationships
          </h2>
        </div>
        <p className="mt-1 text-xs text-emerald-100/70">
          Population rates each simulated day follow these ecological rules:
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              from: "Sun, Rain & Decomposers",
              to: "Heliconia Flora",
              detail:
                "Fungi recycle detritus into soil nutrients; pollinators drive 64% of seed reproduction.",
            },
            {
              from: "Heliconia Blossoms",
              to: "Morpho Bees & Capybara",
              detail:
                "Flowering plants sustain pollinators with nectar and herbivores with riverbank forage.",
            },
            {
              from: "Insects & Moisture",
              to: "River Frogs & Canopy Birds",
              detail:
                "Frogs track riverbank water levels closely and regulate insect biomass alongside canopy birds.",
            },
            {
              from: "Herbivores & Riparian Prey",
              to: "Amazonian Jaguar",
              detail:
                "Apex predation prevents overgrazing and keeps lower trophic levels balanced.",
            },
          ].map((edge) => (
            <div
              key={edge.to}
              className="rounded-xl border border-emerald-400/15 bg-emerald-950/50 p-3 text-xs"
            >
              <div className="flex items-center gap-1.5 font-semibold text-emerald-200">
                <span className="truncate">{edge.from}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                <span className="truncate text-emerald-50">{edge.to}</span>
              </div>
              <p className="mt-1.5 leading-relaxed text-emerald-100/70">
                {edge.detail}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
