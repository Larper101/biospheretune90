"use client";

import {
  Bug,
  FileText,
  FlaskConical,
  Microscope,
  Settings,
  Trees,
  X,
} from "lucide-react";
import type { AppliedExperiment, NavSection } from "@/types/ecosystem";

interface LeftSidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  activeExperiments: AppliedExperiment[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  subtitle: string;
  Icon: typeof Trees;
}> = [
  {
    id: "ecosystem",
    label: "Ecosystem",
    subtitle: "3D Rainforest View",
    Icon: Trees,
  },
  {
    id: "species",
    label: "Species",
    subtitle: "Food Web & Fauna",
    Icon: Bug,
  },
  {
    id: "experiments",
    label: "Experiments",
    subtitle: "Test Hypotheses",
    Icon: FlaskConical,
  },
  {
    id: "research-lab",
    label: "Research Lab",
    subtitle: "Ecosystem Science Q&A",
    Icon: Microscope,
  },
  {
    id: "reports",
    label: "Reports",
    subtitle: "Analytics & PDF",
    Icon: FileText,
  },
  {
    id: "settings",
    label: "Settings",
    subtitle: "Engine & Visuals",
    Icon: Settings,
  },
];

export function LeftSidebar({
  activeSection,
  onSelectSection,
  activeExperiments,
  mobileOpen,
  onCloseMobile,
}: LeftSidebarProps) {
  const content = (
    <div className="flex h-full flex-col justify-between gap-4 p-3">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between px-2 pb-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300/65">
            Observatory
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation drawer"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-emerald-200 hover:bg-emerald-900/50 md:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Primary sections">
          <ul className="space-y-1">
            {NAV_ITEMS.map(({ id, label, subtitle, Icon }) => {
              const active = activeSection === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSection(id);
                      onCloseMobile();
                    }}
                    aria-current={active ? "page" : undefined}
                    className={`group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all ${
                      active
                        ? "border-emerald-400/40 bg-emerald-500/18 text-emerald-50 shadow-[0_0_24px_-10px_rgba(16,185,129,0.7)]"
                        : "border-transparent text-emerald-100/75 hover:border-emerald-400/15 hover:bg-emerald-950/60 hover:text-emerald-50"
                    }`}
                  >
                    <span
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                        active
                          ? "border-emerald-400/45 bg-emerald-500/20 text-emerald-300"
                          : "border-emerald-400/15 bg-emerald-950/70 text-emerald-300/70 group-hover:text-emerald-200"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium leading-tight">
                        {label}
                      </span>
                      <span className="block truncate text-[11px] text-emerald-200/55">
                        {subtitle}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* Active Experiment Status Pill */}
      <div className="rounded-xl border border-emerald-400/15 bg-emerald-950/55 p-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300/75">
          Active Experiment
        </p>
        {activeExperiments.length > 0 ? (
          <div className="mt-1.5 space-y-1.5">
            {activeExperiments.slice(-2).map((exp) => (
              <div key={exp.plan.id} className="text-xs text-emerald-100">
                <p className="truncate font-medium text-emerald-200">
                  {exp.plan.title}
                </p>
                <p className="font-mono-tabular text-[11px] text-emerald-300/75">
                  Days {exp.startedAtDay}–{exp.endsAtDay}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-1 text-xs text-emerald-200/60">
            Baseline equilibrium. Open Experiments to run a perturbation.
          </p>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Rail */}
      <aside
        aria-label="Workspace navigation"
        className="no-print bio-glass hidden w-52 shrink-0 border-r border-emerald-400/15 md:flex md:flex-col"
      >
        {content}
      </aside>

      {/* Mobile Overlay Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside
            aria-label="Mobile workspace navigation"
            className="bio-glass-elevated relative z-10 h-full w-64 border-r border-emerald-400/25"
          >
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
