"use client";

import type { SpeciesStatus } from "@/types/ecosystem";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Flame,
  ShieldAlert,
  Sparkles,
  XCircle,
} from "lucide-react";

export function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="bioLeafGrad" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="55%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#0ea5e9" />
        </linearGradient>
      </defs>
      <circle
        cx="18"
        cy="18"
        r="15.5"
        stroke="url(#bioLeafGrad)"
        strokeWidth="1.6"
        strokeOpacity="0.55"
      />
      <circle
        cx="18"
        cy="18"
        r="11.5"
        stroke="#34d399"
        strokeWidth="0.9"
        strokeDasharray="2.5 3"
        strokeOpacity="0.45"
      />
      <path
        d="M18 8C13 11.5 11 16.2 12.2 21.5C13.1 25.2 16 27.5 18 28C20 27.5 22.9 25.2 23.8 21.5C25 16.2 23 11.5 18 8Z"
        fill="url(#bioLeafGrad)"
        fillOpacity="0.22"
        stroke="url(#bioLeafGrad)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M18 11.5V26.5M18 17L21.5 14.5M18 20.5L14.5 18"
        stroke="#a7f3d0"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function StatusPill({ status }: { status: SpeciesStatus }) {
  const config: Record<
    SpeciesStatus,
    { label: string; classes: string; Icon: typeof CheckCircle2 }
  > = {
    Thriving: {
      label: "Thriving",
      classes: "border-emerald-400/35 bg-emerald-500/15 text-emerald-200",
      Icon: Sparkles,
    },
    Balanced: {
      label: "Balanced",
      classes: "border-teal-400/30 bg-teal-500/15 text-teal-200",
      Icon: CheckCircle2,
    },
    Stressed: {
      label: "Stressed",
      classes: "border-amber-400/35 bg-amber-500/15 text-amber-200",
      Icon: Activity,
    },
    Declining: {
      label: "Declining",
      classes: "border-orange-400/35 bg-orange-500/15 text-orange-200",
      Icon: AlertTriangle,
    },
    Critical: {
      label: "Critical",
      classes: "border-rose-400/40 bg-rose-500/20 text-rose-200",
      Icon: ShieldAlert,
    },
    Extinct: {
      label: "Extinct",
      classes: "border-slate-500/40 bg-slate-700/30 text-slate-300",
      Icon: XCircle,
    },
    Disruptive: {
      label: "Disruptive",
      classes: "border-rose-400/45 bg-rose-600/25 text-rose-100",
      Icon: Flame,
    },
  };

  const { label, classes, Icon } = config[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${classes}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
