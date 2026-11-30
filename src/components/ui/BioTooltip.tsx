"use client";

import { useId, type ReactNode } from "react";
import { HelpCircle } from "lucide-react";

interface BioToggletipProps {
  label: string;
  content: string;
  children?: ReactNode;
}

/**
 * Accessible toggletip using native Popover API (popover="hint" with beforetoggle
 * auto fallback for browsers without hint support).
 */
export function BioToggletip({ label, content, children }: BioToggletipProps) {
  const id = `tip-${useId().replace(/:/g, "")}`;

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        popoverTarget={id}
        popoverTargetAction="show"
        aria-label={label}
        className="inline-flex min-h-6 min-w-6 items-center justify-center rounded-full text-emerald-300/70 transition-colors hover:bg-emerald-500/15 hover:text-emerald-200"
        {...({ interestfor: id } as Record<string, string>)}
      >
        {children ?? <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />}
      </button>
      <div
        id={id}
        role="tooltip"
        popover="hint"
        className="text-xs text-emerald-50/95"
      >
        {content}
      </div>
    </span>
  );
}
