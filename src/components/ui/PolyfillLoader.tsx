"use client";

import { useEffect } from "react";

/**
 * Progressive-enhancement runtime helpers for Popover hint fallback
 * and toggling aria-expanded in sync with native popover events.
 */
export function PolyfillLoader() {
  useEffect(() => {
    const probe = document.createElement("div");
    probe.setAttribute("popover", "hint");
    const supportsHint = probe.popover === "hint";

    const onBeforeToggle = (event: Event) => {
      const target = event.target as HTMLElement | null;
      const newState = (event as Event & { newState?: string }).newState;
      if (!target || newState !== "open") return;
      if (target.getAttribute("popover") === "hint" && !supportsHint) {
        const hasToggleTrigger = Boolean(
          target.id && document.querySelector(`[popovertarget="${CSS.escape(target.id)}"]`)
        );
        if (hasToggleTrigger) {
          target.popover = "auto";
        }
      }
    };

    const onToggle = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (!target?.id) return;
      const isOpen = target.matches(":popover-open");
      const triggers = document.querySelectorAll(
        `[popovertarget="${CSS.escape(target.id)}"]`
      );
      triggers.forEach((btn) => {
        btn.setAttribute("aria-expanded", String(isOpen));
      });
    };

    document.addEventListener("beforetoggle", onBeforeToggle, true);
    document.addEventListener("toggle", onToggle, true);

    return () => {
      document.removeEventListener("beforetoggle", onBeforeToggle, true);
      document.removeEventListener("toggle", onToggle, true);
    };
  }, []);

  return null;
}
