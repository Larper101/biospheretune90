"use client";

import {
  Activity,
  BarChart3,
  Cpu,
  Menu,
  Moon,
  RotateCcw,
  Settings,
  Sun,
} from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import type { NavSection } from "@/types/ecosystem";

interface TopNavBarProps {
  ecosystemName: string;
  day: number;
  timeOfDay: number;
  stability: number;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onOpenAnalytics: () => void;
  onRequestReset: () => void;
  onToggleMobileNav: () => void;
}

export function TopNavBar({
  ecosystemName,
  day,
  timeOfDay,
  stability,
  onSelectSection,
  onOpenAnalytics,
  onRequestReset,
  onToggleMobileNav,
}: TopNavBarProps) {
  const statusInfo =
    stability >= 78
      ? {
          label: "Thriving",
          style: "border-emerald-400/35 bg-emerald-500/15 text-emerald-200",
        }
      : stability >= 56
        ? {
            label: "Balanced",
            style: "border-teal-400/30 bg-teal-500/15 text-teal-200",
          }
        : stability >= 35
          ? {
              label: "Stressed",
              style: "border-amber-400/35 bg-amber-500/15 text-amber-200",
            }
          : {
              label: "Critical",
              style: "border-rose-400/40 bg-rose-500/20 text-rose-200",
            };

  const isDaylight = timeOfDay > 0.22 && timeOfDay < 0.78;

  return (
    <header className="no-print bio-glass z-30 flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-emerald-400/15 px-3 py-2 sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onToggleMobileNav}
          aria-label="Toggle navigation menu"
          className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-950/60 text-emerald-200 md:hidden"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onSelectSection("ecosystem")}
          className="flex items-center gap-2.5 rounded-lg text-left transition-opacity hover:opacity-90"
        >
          <BrandMark className="h-8 w-8 shrink-0" />
          <div className="leading-tight">
            <span className="block font-semibold tracking-wider text-emerald-50 text-sm sm:text-base">
              BIOSPHERE <span className="text-emerald-400">AI</span>
            </span>
            <span className="hidden text-[11px] text-emerald-200/65 sm:block">
              {ecosystemName}
            </span>
          </div>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {/* Environment Status */}
        <div
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${statusInfo.style}`}
          title={`Ecosystem Stability: ${stability}/100`}
        >
          <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Status:</span>
          <span>{statusInfo.label}</span>
          <span className="font-mono-tabular opacity-80">({stability}%)</span>
        </div>

        {/* Simulated Day & Diurnal State */}
        <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-950/55 px-2.5 py-1 text-xs font-medium text-emerald-100">
          {isDaylight ? (
            <Sun className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          ) : (
            <Moon className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
          )}
          <span className="font-mono-tabular">
            Day {String(day).padStart(3, "0")}
          </span>
        </div>

        {/* Ecosystem Engine Status */}
        <button
          type="button"
          onClick={() => onSelectSection("research-lab")}
          title="Open Ecosystem Science Q&A Lab"
          className="hidden items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-200 transition-colors hover:border-emerald-400/50 lg:inline-flex"
        >
          <Cpu className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
          <span>Deterministic Engine</span>
        </button>

        {/* Live Analytics Shortcut */}
        <button
          type="button"
          onClick={onOpenAnalytics}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-emerald-400/20 bg-emerald-950/60 px-2.5 py-1 text-xs font-medium text-emerald-100 transition-colors hover:border-emerald-400/45 hover:bg-emerald-900/60"
        >
          <BarChart3 className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
          <span className="hidden sm:inline">Analytics</span>
        </button>

        {/* Reset Ecosystem */}
        <button
          type="button"
          onClick={onRequestReset}
          aria-label="Reset ecosystem"
          className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-emerald-400/20 bg-emerald-950/60 px-2.5 py-1 text-xs font-medium text-emerald-100 transition-colors hover:border-rose-400/45 hover:bg-rose-950/40 hover:text-rose-100"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden md:inline">Reset</span>
        </button>

        {/* Settings */}
        <button
          type="button"
          onClick={() => onSelectSection("settings")}
          aria-label="Open settings"
          className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-950/60 p-1.5 text-emerald-100 transition-colors hover:border-emerald-400/45 hover:bg-emerald-900/60"
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
