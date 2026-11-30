import type { ExperimentPlan } from "@/types/ecosystem";

export const PRESET_EXPERIMENTS: ExperimentPlan[] = [
  {
    id: "preset-remove-pollinators",
    title: "Pollinator Collapse (30 Days)",
    operation: "remove_pollinators",
    intensity: 0.92,
    durationDays: 30,
    summary:
      "Removes 87% of Morpho butterflies and orchid bees for 30 days to test flowering plant reproduction dependency.",
    hypothesis:
      "Without insect pollination, Heliconia seed set will drop sharply, slowly cascading into lower herbivore and amphibian numbers.",
    ecologicalMechanism:
      "Flowering plants lose ~65% of their sexual reproduction capacity while insectivores lose their primary nectar-foraging prey.",
    expectedImpacts: [
      {
        speciesName: "Morpho & Orchid Bees",
        direction: "decrease",
        reason: "Direct removal reduces population by ~87% across the intervention window.",
      },
      {
        speciesName: "Heliconia & Canopy Flora",
        direction: "decrease",
        reason: "Pollination-dependent seed reproduction slows below herbivore grazing rate.",
      },
      {
        speciesName: "Emerald River Frogs",
        direction: "decrease",
        reason: "Fewer flying insects limit amphibian foraging success.",
      },
    ],
    source: "preset",
  },
  {
    id: "preset-drought-20",
    title: "Severe Dry-Season Drought (20 Days)",
    operation: "reduce_water",
    intensity: 0.85,
    durationDays: 20,
    summary:
      "Drops rainfall sharply and raises canopy temperature for 20 days, contracting the river channel and drying soil moisture.",
    hypothesis:
      "Moisture-sensitive river frogs and flowering plants will decline rapidly, compressing overall biodiversity.",
    ecologicalMechanism:
      "Lower precipitation diminishes river levels and soil moisture, constraining photosynthesis, amphibian spawning, and decomposer activity.",
    expectedImpacts: [
      {
        speciesName: "Emerald River Frogs",
        direction: "decrease",
        reason: "Amphibians require high riverbank moisture and shrink quickly under aridity.",
      },
      {
        speciesName: "Heliconia & Canopy Flora",
        direction: "decrease",
        reason: "Water deficit restricts growth and blossom output.",
      },
      {
        speciesName: "Bioluminescent Fungi & Beetles",
        direction: "decrease",
        reason: "Dry leaf litter slows fungal decomposition and soil nutrient cycling.",
      },
    ],
    source: "preset",
  },
  {
    id: "preset-introduce-predator",
    title: "Apex Predator Surge (30 Days)",
    operation: "introduce_predator",
    intensity: 0.75,
    durationDays: 30,
    summary:
      "Introduces additional apex jaguars into Sector 04 to observe top-down trophic cascade pressure.",
    hypothesis:
      "Higher predation will reduce capybara grazing pressure, allowing flowering plants to expand temporarily before prey limits predator numbers.",
    ecologicalMechanism:
      "Top-down predator density lowers herbivore abundance, releasing understory flora from grazing pressure.",
    expectedImpacts: [
      {
        speciesName: "Amazonian Jaguar",
        direction: "increase",
        reason: "Direct introduction boosts apex predator count immediately.",
      },
      {
        speciesName: "Rainforest Capybara",
        direction: "decrease",
        reason: "Increased hunting pressure reduces herbivore survival.",
      },
      {
        speciesName: "Heliconia & Canopy Flora",
        direction: "increase",
        reason: "Lower grazing pressure lets flowering understory vegetation rebound.",
      },
    ],
    source: "preset",
  },
  {
    id: "preset-monsoon-rain",
    title: "Monsoon Rainfall Surge (14 Days)",
    operation: "increase_rainfall",
    intensity: 0.85,
    durationDays: 14,
    summary:
      "Simulates two weeks of heavy tropical monsoon rains, raising river volume, soil saturation, and humidity.",
    hypothesis:
      "River frogs and decomposer fungi will thrive in high humidity while heavy storms slightly dampen flying pollinator foraging.",
    ecologicalMechanism:
      "Saturated riverbanks expand amphibian habitat and accelerate fungal nutrient cycling, though cloud cover reduces direct sunlight.",
    expectedImpacts: [
      {
        speciesName: "Emerald River Frogs",
        direction: "increase",
        reason: "Expanded wet river margins create ideal amphibian habitat.",
      },
      {
        speciesName: "Bioluminescent Fungi & Beetles",
        direction: "increase",
        reason: "Warm humidity accelerates organic decomposition.",
      },
      {
        speciesName: "Morpho & Orchid Bees",
        direction: "mixed",
        reason: "Heavy storms briefly reduce flight foraging despite blooming flora.",
      },
    ],
    source: "preset",
  },
  {
    id: "preset-increase-vegetation",
    title: "Flowering Flora Bloom (+40%)",
    operation: "increase_vegetation",
    intensity: 0.75,
    durationDays: 30,
    summary:
      "Boosts flowering tropical flora density by ~41% and enriches soil organic matter.",
    hypothesis:
      "Extra blossoms and forage will lift pollinators first, followed by steady gains in herbivores and canopy birds.",
    ecologicalMechanism:
      "Bottom-up primary producer expansion increases nectar and foliage carrying capacity across the food web.",
    expectedImpacts: [
      {
        speciesName: "Heliconia & Canopy Flora",
        direction: "increase",
        reason: "Direct planting increases primary producer biomass.",
      },
      {
        speciesName: "Morpho & Orchid Bees",
        direction: "increase",
        reason: "Abundant nectar resources drive pollinator reproduction.",
      },
      {
        speciesName: "Rainforest Capybara",
        direction: "increase",
        reason: "Greater forage availability supports larger herbivore herds.",
      },
    ],
    source: "preset",
  },
  {
    id: "preset-reduce-vegetation",
    title: "Canopy Clearing Shock (-45%)",
    operation: "reduce_vegetation",
    intensity: 0.7,
    durationDays: 25,
    summary:
      "Simulates acute vegetation loss reducing flowering plants by ~45% and depleting topsoil nutrients.",
    hypothesis:
      "Losing primary producers shrinks energy flow upward, causing cascading declines in pollinators, herbivores, and predators.",
    ecologicalMechanism:
      "Reduced plant biomass lowers nectar supply, herbivore forage, and soil moisture retention simultaneously.",
    expectedImpacts: [
      {
        speciesName: "Heliconia & Canopy Flora",
        direction: "decrease",
        reason: "Direct biomass clearing drops plant population immediately.",
      },
      {
        speciesName: "Morpho & Orchid Bees",
        direction: "decrease",
        reason: "Loss of nectar blossoms causes sharp pollinator starvation.",
      },
      {
        speciesName: "Rainforest Capybara",
        direction: "decrease",
        reason: "Forage scarcity limits herbivore survival.",
      },
    ],
    source: "preset",
  },
  {
    id: "preset-invasive-species",
    title: "Invasive Species Outbreak (30 Days)",
    operation: "introduce_invasive_species",
    intensity: 0.8,
    durationDays: 30,
    summary:
      "Introduces an opportunistic non-native monitor and borer population into the riverbank corridor.",
    hypothesis:
      "Unchecked by co-evolved predators, the invasive species will suppress native frogs, pollinators, and biodiversity index.",
    ecologicalMechanism:
      "Generalist foraging by an unchecked newcomer outcompetes native small predators and strips young vegetation.",
    expectedImpacts: [
      {
        speciesName: "Invasive Monitor & Canopy Borer",
        direction: "increase",
        reason: "High reproduction rate and broad diet drive rapid colonization.",
      },
      {
        speciesName: "Emerald River Frogs",
        direction: "decrease",
        reason: "Direct predation and competition along riverbanks.",
      },
      {
        speciesName: "Morpho & Orchid Bees",
        direction: "decrease",
        reason: "Increased predation and vegetation disturbance.",
      },
    ],
    source: "preset",
  },
  {
    id: "preset-restore-habitat",
    title: "Habitat Restoration Protocol (30 Days)",
    operation: "restore_habitat",
    intensity: 0.9,
    durationDays: 30,
    summary:
      "Applies active ecological restoration: re-seeding native flora, stabilizing moisture, reintroducing pollinators, and removing invasives.",
    hypothesis:
      "Multi-trophic restoration will rebuild stability, elevate biodiversity index, and recover stressed species populations.",
    ecologicalMechanism:
      "Simultaneous invasive removal, soil enrichment, and native pollination reinforcement restore positive feedback loops.",
    expectedImpacts: [
      {
        speciesName: "Heliconia & Canopy Flora",
        direction: "increase",
        reason: "Re-seeding and improved soil nutrients boost plant recovery.",
      },
      {
        speciesName: "Morpho & Orchid Bees",
        direction: "increase",
        reason: "Rebounding blossoms and restored corridors aid pollinator recovery.",
      },
      {
        speciesName: "Invasive Monitor & Canopy Borer",
        direction: "decrease",
        reason: "Targeted management suppresses non-native population.",
      },
    ],
    source: "preset",
  },
];
