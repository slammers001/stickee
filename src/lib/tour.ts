import {
  IconBell,
  IconCheck,
  IconLayoutKanban,
  IconListCheck,
  IconMap,
  IconPlus,
  IconSearch,
  IconSettings,
  IconSparkles,
} from "@tabler/icons-react";
import type { ComponentType } from "react";
import type { SidebarTab } from "@/components/AppSidebar";

export type TourAccent =
  | "yellow"
  | "pink"
  | "blue"
  | "green"
  | "purple"
  | "orange"
  | "teal"
  | "lavender"
  | "peach"
  | "mint";

export type Placement = "top" | "bottom" | "left" | "right" | "center";

export type TourCloseReason = "finished" | "skipped";

type TourIcon = ComponentType<{ className?: string; stroke?: string | number }>;

export interface TourStep {
  id: string;
  title: string;
  body: string;
  icon: TourIcon;
  accent: TourAccent;
  /** Tab that should be open while this step is shown. */
  tab: SidebarTab;
  /** CSS selector of the element to spotlight. Without it the card is centred. */
  target?: string;
  /** Preferred side of the target for the card; falls back to whichever side fits. */
  placement?: Placement;
  /** Hint text; wrap a key name in `{}` to render it as a keycap, e.g. "press {N}". */
  hint?: string;
}

/** The steps of the guided tour, in order. */
export const TOUR_STEPS: TourStep[] = [
  {
    id: "welcome",
    title: "Welcome to Stickee!",
    body: "Sticky notes, but make them stick. Let's take a quick spin around the app — it takes less than a minute.",
    icon: IconSparkles,
    accent: "yellow",
    tab: "notes",
  },
  {
    id: "new-note",
    title: "Make your first note",
    body: "Tap the + button to add a note. Give it a color and a status, then start typing — it's saved to your account straight away.",
    icon: IconPlus,
    accent: "pink",
    tab: "notes",
    target: '[data-tour="new-note"]',
    placement: "bottom",
    hint: "Tip: press {N} anywhere to open a new note.",
  },
  {
    id: "search",
    title: "Find any note, fast",
    body: "Type in the search bar to filter your notes by title, content or status. Results update as you type.",
    icon: IconSearch,
    accent: "blue",
    tab: "notes",
    target: '[data-tour="search"]',
    placement: "bottom",
  },
  {
    id: "sidebar",
    title: "Meet your sidebar",
    body: "Everything lives here. Notes is your wall of stickies — the tabs below each give you a different way to see and manage them.",
    icon: IconMap,
    accent: "green",
    tab: "notes",
    target: '[data-tour="nav-notes"]',
    placement: "right",
  },
  {
    id: "stickeeboard",
    title: "Stickeeboard",
    body: "A Kanban view of your notes. Drag a note between To-Do, Doing and Done to change its status at a glance.",
    icon: IconLayoutKanban,
    accent: "purple",
    tab: "stickeeboard",
    target: '[data-tour="nav-stickeeboard"]',
    placement: "right",
  },
  {
    id: "stickelist",
    title: "StickeeList",
    body: "A checklist on a calendar. Add tasks for any day, tick them off, and see your reminders right beside them.",
    icon: IconListCheck,
    accent: "orange",
    tab: "stickelist",
    target: '[data-tour="nav-stickelist"]',
    placement: "right",
  },
  {
    id: "reminders",
    title: "Never miss a note",
    body: "Set a reminder on a note and Stickee will nudge you when it's due. Anything overdue or due today shows up as a little red badge on this tab.",
    icon: IconBell,
    accent: "teal",
    tab: "reminders",
    target: '[data-tour="nav-reminders"]',
    placement: "right",
  },
  {
    id: "settings",
    title: "Make Stickee yours",
    body: "Pick a light or dark theme, choose from dozens of fonts, manage your data — and replay this tour whenever you like.",
    icon: IconSettings,
    accent: "lavender",
    tab: "settings",
    target: '[data-tour="nav-settings"]',
    placement: "right",
  },
  {
    id: "done",
    title: "You're all set!",
    body: "That's the grand tour. Create your first note and start sticking — we'll be right here whenever you need us.",
    icon: IconCheck,
    accent: "yellow",
    tab: "notes",
  },
];

export interface TourLayout {
  cardLeft: number;
  cardTop: number;
  placement: Placement;
  /** Offset of the caret along the card edge it sits on. */
  caret: number | null;
  spot: { left: number; top: number; width: number; height: number } | null;
}

const SPOT_PAD = 6;
const GAP = 16;
const MARGIN = 12;

export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, max < min ? min : value));

/**
 * Works out where the tour card and spotlight should sit for a given target.
 * Falls back to a centred card (no spotlight) when the target is missing or
 * off-screen, e.g. the search bar on a phone.
 */
export function computeTourLayout(
  target: Element | null,
  cardWidth: number,
  cardHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  preferred?: Placement,
): TourLayout {
  const vw = viewportWidth;
  const vh = viewportHeight;
  const centered: TourLayout = {
    cardLeft: Math.max(MARGIN, (vw - cardWidth) / 2),
    cardTop: Math.max(MARGIN, (vh - cardHeight) / 2),
    placement: "center",
    caret: null,
    spot: null,
  };

  const rect = target?.getBoundingClientRect();
  const isVisible =
    !!rect &&
    rect.width > 0 &&
    rect.height > 0 &&
    rect.right > 0 &&
    rect.bottom > 0 &&
    rect.left < vw &&
    rect.top < vh;
  if (!rect || !isVisible) return centered;

  const spot = {
    left: rect.left - SPOT_PAD,
    top: rect.top - SPOT_PAD,
    width: rect.width + SPOT_PAD * 2,
    height: rect.height + SPOT_PAD * 2,
  };
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  const fits: Record<Exclude<Placement, "center">, boolean> = {
    bottom: rect.bottom + SPOT_PAD + GAP + cardHeight <= vh - MARGIN,
    top: rect.top - SPOT_PAD - GAP - cardHeight >= MARGIN,
    right: rect.right + SPOT_PAD + GAP + cardWidth <= vw - MARGIN,
    left: rect.left - SPOT_PAD - GAP - cardWidth >= MARGIN,
  };

  // Targets hugging the left edge (the sidebar) read best with the card beside them.
  const besideLeftEdge = rect.left < vw * 0.3 && fits.right;
  let order: Exclude<Placement, "center">[] = besideLeftEdge
    ? ["right", "bottom", "top", "left"]
    : ["bottom", "top", "right", "left"];
  if (preferred && preferred !== "center") {
    order = [preferred, ...order.filter((p) => p !== preferred)];
  }

  const placement = order.find((p) => fits[p]) ?? order[0];

  switch (placement) {
    case "bottom": {
      const left = clamp(centerX - cardWidth / 2, MARGIN, vw - cardWidth - MARGIN);
      return {
        cardLeft: left,
        cardTop: clamp(rect.bottom + SPOT_PAD + GAP, MARGIN, vh - cardHeight - MARGIN),
        placement,
        caret: centerX - left,
        spot,
      };
    }
    case "top": {
      const left = clamp(centerX - cardWidth / 2, MARGIN, vw - cardWidth - MARGIN);
      return {
        cardLeft: left,
        cardTop: clamp(rect.top - SPOT_PAD - GAP - cardHeight, MARGIN, vh - cardHeight - MARGIN),
        placement,
        caret: centerX - left,
        spot,
      };
    }
    case "right": {
      const top = clamp(centerY - cardHeight / 2, MARGIN, vh - cardHeight - MARGIN);
      return {
        cardLeft: rect.right + SPOT_PAD + GAP,
        cardTop: top,
        placement,
        caret: centerY - top,
        spot,
      };
    }
    case "left": {
      const top = clamp(centerY - cardHeight / 2, MARGIN, vh - cardHeight - MARGIN);
      return {
        cardLeft: rect.left - SPOT_PAD - GAP - cardWidth,
        cardTop: top,
        placement,
        caret: centerY - top,
        spot,
      };
    }
  }
}
