import { useCallback, useEffect, useRef, useState } from "react";
import { analytics, AnalyticsEvents } from "@/utils/analytics";
import type { TourCloseReason } from "@/lib/tour";

/** Set once the tour has been finished or skipped so it only auto-opens once. */
export const TOUR_STORAGE_KEY = "stickee-tour-completed";

export type TourStartSource = "auto" | "sidebar" | "settings";

/**
 * State for the guided app tour.
 *
 * - Auto-opens once for a signed-in user who has agreed to the terms and has
 *   not seen (finished or skipped) the tour before.
 * - `start()` replays it on demand from the sidebar or Settings.
 * - Finishing or skipping marks the tour as seen.
 */
export function useTour({
  ready,
  totalSteps,
  autoStart = true,
  autoStartDelay = 650,
}: {
  /** True when the app shell is on screen and the user can interact with it. */
  ready: boolean;
  totalSteps: number;
  autoStart?: boolean;
  autoStartDelay?: number;
}) {
  const [open, setOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const autoStartHandled = useRef(false);
  const stepIndexRef = useRef(0);
  stepIndexRef.current = stepIndex;

  const start = useCallback((source: TourStartSource = "sidebar") => {
    setStepIndex(0);
    setOpen(true);
    analytics.track(AnalyticsEvents.TOUR_STARTED, { source });
  }, []);

  const close = useCallback((reason: TourCloseReason) => {
    setOpen(false);
    localStorage.setItem(TOUR_STORAGE_KEY, "true");
    analytics.track(
      reason === "finished" ? AnalyticsEvents.TOUR_COMPLETED : AnalyticsEvents.TOUR_SKIPPED,
      { last_step: stepIndexRef.current, step_count: totalSteps },
    );
  }, [totalSteps]);

  const next = useCallback(() => {
    setStepIndex((index) => Math.min(index + 1, Math.max(totalSteps - 1, 0)));
  }, [totalSteps]);

  const back = useCallback(() => {
    setStepIndex((index) => Math.max(index - 1, 0));
  }, []);

  useEffect(() => {
    if (!autoStart || !ready || autoStartHandled.current) return;
    if (localStorage.getItem(TOUR_STORAGE_KEY) === "true") {
      autoStartHandled.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      autoStartHandled.current = true;
      start("auto");
    }, autoStartDelay);
    return () => window.clearTimeout(timer);
  }, [autoStart, autoStartDelay, ready, start]);

  return { open, stepIndex, start, close, next, back };
}
