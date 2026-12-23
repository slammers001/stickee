import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { IconArrowLeft, IconArrowRight, IconX } from "@tabler/icons-react";
import {
  TOUR_STEPS,
  clamp,
  computeTourLayout,
  type TourCloseReason,
  type TourLayout,
} from "@/lib/tour";
import { analytics, AnalyticsEvents } from "@/utils/analytics";
import "./AppTour.css";

/** Renders "press {N} anywhere" with {N} as a keycap. */
const renderHint = (hint: string) => {
  const parts = hint.split(/(\{[^}]+\})/g).filter(Boolean);
  return parts.map((part, index) =>
    part.startsWith("{") && part.endsWith("}") ? (
      <kbd key={index}>{part.slice(1, -1)}</kbd>
    ) : (
      <span key={index}>{part}</span>
    ),
  );
};

interface AppTourProps {
  open: boolean;
  stepIndex: number;
  onNext: () => void;
  onBack: () => void;
  onClose: (reason: TourCloseReason) => void;
}

/**
 * Guided tour overlay: a sticky-note card with a progress trail that walks the
 * user through Stickee, spotlighting the control each step is about.
 */
export function AppTour({ open, stepIndex, onNext, onBack, onClose }: AppTourProps) {
  const safeIndex = Math.max(0, Math.min(stepIndex, TOUR_STEPS.length - 1));
  const step = TOUR_STEPS[safeIndex];
  const total = TOUR_STEPS.length;
  const isFirst = safeIndex === 0;
  const isLast = safeIndex === total - 1;

  const cardRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<TourLayout | null>(null);

  const measure = useCallback(() => {
    const card = cardRef.current;
    if (!card) return;
    const target = step.target ? document.querySelector(step.target) : null;
    setLayout(
      computeTourLayout(
        target,
        card.offsetWidth,
        card.offsetHeight,
        window.innerWidth,
        window.innerHeight,
        step.placement,
      ),
    );
  }, [step]);

  // Re-measure whenever the step changes, the card resizes, or the viewport moves.
  // A few delayed passes let the layout settle after the tab / drawer animates.
  useLayoutEffect(() => {
    if (!open) return;
    measure();
    const raf = requestAnimationFrame(measure);
    const timers = [120, 260, 420].map((delay) => window.setTimeout(measure, delay));
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => measure());
      if (cardRef.current) observer.observe(cardRef.current);
      const target = step.target ? document.querySelector(step.target) : null;
      if (target) observer.observe(target);
    }

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach((timer) => window.clearTimeout(timer));
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
      observer?.disconnect();
    };
  }, [open, safeIndex, measure, step.target]);

  // Forget the last position on close so the next open never flashes at a stale spot.
  useEffect(() => {
    if (!open) setLayout(null);
  }, [open]);

  // Keep the page behind the tour still while it is open.
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // Announce each step and move focus into the card.
  useEffect(() => {
    if (!open) return;
    analytics.track(AnalyticsEvents.TOUR_STEP_VIEWED, {
      step_id: step.id,
      step_index: safeIndex,
      step_count: total,
    });
    const focusTimer = window.setTimeout(() => {
      cardRef.current?.focus({ preventScroll: true });
    }, 30);
    return () => window.clearTimeout(focusTimer);
  }, [open, safeIndex, step.id, total]);

  const goNext = useCallback(() => {
    if (isLast) onClose("finished");
    else onNext();
  }, [isLast, onClose, onNext]);

  // Keyboard: arrows move between steps, Esc skips, Tab stays inside the card,
  // Enter on the card itself advances.
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose("skipped");
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        onBack();
        return;
      }
      const card = cardRef.current;
      if (!card) return;
      if (
        event.key === "Enter" &&
        (document.activeElement === card || document.activeElement === document.body)
      ) {
        event.preventDefault();
        goNext();
        return;
      }
      if (event.key === "Tab") {
        const focusable = Array.from(card.querySelectorAll<HTMLElement>("button:not([disabled])"));
        if (focusable.length === 0) {
          event.preventDefault();
          card.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;
        if (event.shiftKey) {
          if (active === first || active === card || !card.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, goNext, onBack, onClose]);

  if (!open) return null;

  const StepIcon = step.icon;
  const placement = layout?.placement ?? "center";
  const showCaret = !!layout?.spot && layout.caret !== null && placement !== "center";
  const cardWidth = cardRef.current?.offsetWidth ?? 380;
  const cardHeight = cardRef.current?.offsetHeight ?? 240;
  const caret = layout?.caret ?? 0;

  const caretClass =
    placement === "bottom"
      ? "tour-caret-top"
      : placement === "top"
        ? "tour-caret-bottom"
        : "tour-caret-left";
  const caretStyle: CSSProperties =
    placement === "bottom"
      ? { left: clamp(caret - 7, 18, cardWidth - 32), top: -9 }
      : placement === "top"
        ? { left: clamp(caret - 7, 18, cardWidth - 32), bottom: -9 }
        : placement === "right"
          ? { top: clamp(caret - 7, 18, cardHeight - 32), left: -9 }
          : {
              top: clamp(caret - 7, 18, cardHeight - 32),
              right: -9,
              transform: "rotate(135deg)",
            };

  return (
    <div className="tour-root">
      {/* Swallows clicks and keys meant for the page underneath. Steps without a
          spotlight dim the whole page so the centred card still stands out. */}
      <div className={"tour-blocker" + (layout?.spot ? "" : " tour-blocker-dim")} aria-hidden="true" />

      {layout?.spot && (
        <div
          className="tour-spot"
          aria-hidden="true"
          style={{
            left: layout.spot.left,
            top: layout.spot.top,
            width: layout.spot.width,
            height: layout.spot.height,
          }}
        />
      )}

      <div
        key={step.id}
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        tabIndex={-1}
        data-tour-step={step.id}
        className="tour-card"
        style={{
          left: layout?.cardLeft ?? -9999,
          top: layout?.cardTop ?? -9999,
          visibility: layout ? "visible" : "hidden",
        }}
      >
        {showCaret && <span aria-hidden="true" className={`tour-caret ${caretClass}`} style={caretStyle} />}

        <div className="flex items-center gap-3">
          <span className={`tour-icon tour-accent-${step.accent}`}>
            <StepIcon className="h-5 w-5" stroke={2} />
          </span>
          <span className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Step {safeIndex + 1} of {total}
          </span>
          <div className="tour-dots ml-auto flex items-center gap-[5px]" aria-hidden="true">
            {TOUR_STEPS.map((dot, index) => (
              <span
                key={dot.id}
                className={"tour-dot " + (index === safeIndex ? "tour-dot-active" : "")}
                style={{
                  backgroundColor:
                    index === safeIndex
                      ? "hsl(var(--foreground))"
                      : index < safeIndex
                        ? "hsl(var(--foreground) / 0.55)"
                        : "hsl(var(--foreground) / 0.3)",
                }}
              />
            ))}
          </div>
          <button
            type="button"
            className="tour-x"
            onClick={() => onClose("skipped")}
            aria-label="Close tour"
          >
            <IconX className="h-4 w-4" stroke={2} />
          </button>
        </div>

        <h2
          id="tour-title"
          className="font-handwriting mt-3 text-[27px] font-bold leading-[1.1] text-foreground"
        >
          {step.title}
        </h2>
        <p id="tour-body" className="mt-1.5 text-[14.5px] leading-relaxed text-muted-foreground">
          {step.body}
        </p>

        {step.hint && <div className="tour-hint">{renderHint(step.hint)}</div>}

        <div className="mt-5 flex items-center justify-between gap-3">
          <button type="button" className="tour-skip" onClick={() => onClose("skipped")}>
            Skip tour
          </button>
          <div className="flex items-center gap-2">
            {!isFirst && (
              <button type="button" className="tour-btn tour-back" onClick={onBack}>
                <IconArrowLeft className="h-4 w-4" stroke={2} />
                Back
              </button>
            )}
            <button
              type="button"
              className="tour-btn tour-primary"
              onClick={goNext}
              data-tour-action={isLast ? "finish" : "next"}
            >
              {isLast ? "Start sticking" : isFirst ? "Show me around" : "Next"}
              {!isLast && <IconArrowRight className="h-4 w-4" stroke={2} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
