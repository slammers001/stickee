import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

export interface ReorderItem {
  id: string;
  pinned: boolean;
}

interface DropBar {
  top: number;
  left: number;
  height: number;
}

interface DropTarget {
  id: string;
  side: "before" | "after";
}

interface DragSession {
  id: string;
  pointerId: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  started: boolean;
  card: HTMLElement;
  ghost: HTMLElement | null;
  offsetX: number;
  offsetY: number;
  target: DropTarget | null;
  insertAt: number | null;
  scrollFrame: number | null;
  cleanup: () => void;
}

interface UseNoteReorderOptions {
  /** Notes in the order they appear on screen (pinned first, then the rest). */
  items: ReorderItem[];
  /** Called with the full new order after a drop. */
  onReorder: (orderedIds: string[]) => void;
  /** Turns reordering off, e.g. while a search is filtering the wall. */
  disabled?: boolean;
}

const DRAG_THRESHOLD = 6;
const SCROLL_EDGE = 90;
const SCROLL_MAX_STEP = 18;
const INTERACTIVE_SELECTOR =
  "button, a, input, textarea, select, [role='button'], [contenteditable='true']";

function teardownSession(session: DragSession) {
  session.cleanup();
  if (session.scrollFrame !== null) {
    cancelAnimationFrame(session.scrollFrame);
    session.scrollFrame = null;
  }
  if (session.ghost) {
    session.ghost.remove();
    session.ghost = null;
  }
  document.body.classList.remove("note-reordering");
}

/**
 * Drag reordering for the notes wall.
 *
 * Notes can only trade places with other notes in the same group: pinned
 * notes stay in the pinned group at the top, everything else stays below.
 * Grab a note anywhere on the card and drop it on the left or right half of
 * another note to put it before or after that note.
 */
export function useNoteReorder({ items, onReorder, disabled = false }: UseNoteReorderOptions) {
  const latest = useRef({ items, onReorder, disabled });
  latest.current = { items, onReorder, disabled };

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropBar, setDropBar] = useState<DropBar | null>(null);
  const sessionRef = useRef<DragSession | null>(null);

  // Make sure a drag in progress never leaves a ghost card behind.
  useEffect(() => {
    return () => {
      const session = sessionRef.current;
      if (session) {
        sessionRef.current = null;
        teardownSession(session);
      }
      document.body.classList.remove("note-reordering");
    };
  }, []);

  const finish = useCallback((session: DragSession, cancelled: boolean) => {
    sessionRef.current = null;
    teardownSession(session);

    if (!session.started) {
      setDraggingId(null);
      setDropBar(null);
      return;
    }

    // The browser fires a click after pointerup; swallow it so dropping a
    // note doesn't also open it.
    const swallowClick = (event: MouseEvent) => {
      event.stopPropagation();
      event.preventDefault();
    };
    window.addEventListener("click", swallowClick, true);
    window.setTimeout(() => window.removeEventListener("click", swallowClick, true), 80);

    const { items: currentItems, onReorder: reorder } = latest.current;
    const ids = currentItems.map((item) => item.id);
    const fromIndex = ids.indexOf(session.id);

    if (!cancelled && session.insertAt !== null && session.target && fromIndex >= 0) {
      const remaining = ids.filter((id) => id !== session.id);
      const insertAt = Math.max(0, Math.min(remaining.length, session.insertAt));
      remaining.splice(insertAt, 0, session.id);
      const toIndex = remaining.indexOf(session.id);
      if (toIndex !== fromIndex && remaining.some((id, index) => id !== ids[index])) {
        reorder(remaining);
      }
    }

    setDraggingId(null);
    setDropBar(null);
  }, []);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>, id: string) => {
      if (latest.current.disabled || sessionRef.current) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      // Touch screens scroll the page with a finger, so leave the card alone.
      if (event.pointerType === "touch") return;

      const target = event.target as Element | null;
      if (target?.closest(INTERACTIVE_SELECTOR)) return;

      const card = (event.currentTarget as HTMLElement).closest<HTMLElement>("[data-note-card]");
      if (!card) return;

      const session: DragSession = {
        id,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
        started: false,
        card,
        ghost: null,
        offsetX: 0,
        offsetY: 0,
        target: null,
        insertAt: null,
        scrollFrame: null,
        cleanup: () => {},
      };

      const updateTarget = (x: number, y: number) => {
        const { items: currentItems } = latest.current;
        const dragged = currentItems.find((item) => item.id === id);
        const grid = document.querySelector<HTMLElement>("[data-note-grid]");
        if (!dragged || !grid) return;

        const clearTarget = () => {
          if (!session.target) return;
          session.target = null;
          session.insertAt = null;
          setDropBar(null);
        };

        const gridRect = grid.getBoundingClientRect();
        const insideGrid =
          x >= gridRect.left - 24 &&
          x <= gridRect.right + 24 &&
          y >= gridRect.top - 24 &&
          y <= gridRect.bottom + 24;
        if (!insideGrid) {
          clearTarget();
          return;
        }

        // Only cards from the same group (pinned or not) are valid targets.
        const cards = Array.from(
          grid.querySelectorAll<HTMLElement>("[data-note-card]"),
        ).filter((el) => {
          if (el.dataset.noteId === id) return false;
          return (el.dataset.notePinned === "true") === dragged.pinned;
        });
        if (cards.length === 0) {
          clearTarget();
          return;
        }

        const under = document
          .elementFromPoint(x, y)
          ?.closest<HTMLElement>("[data-note-card]");
        // Hovering the dragged note's own empty slot: keep the current marker
        // so it doesn't flicker as the pointer crosses it.
        if (under && under.dataset.noteId === id) return;

        let targetCard: HTMLElement | null = null;
        if (under) {
          targetCard = cards.find((el) => el === under) ?? null;
          if (!targetCard) {
            // Over the other group (e.g. an unpinned note over the pinned row).
            clearTarget();
            return;
          }
        } else {
          // In the gaps between cards: snap to the nearest card in the group.
          let best = Infinity;
          for (const el of cards) {
            const rect = el.getBoundingClientRect();
            const dx = Math.max(rect.left - x, 0, x - rect.right);
            const dy = Math.max(rect.top - y, 0, y - rect.bottom);
            const distance = Math.hypot(dx, dy);
            if (distance < best) {
              best = distance;
              targetCard = el;
            }
          }
        }
        if (!targetCard) {
          clearTarget();
          return;
        }

        const rect = targetCard.getBoundingClientRect();
        const side: DropTarget["side"] = x < rect.left + rect.width / 2 ? "before" : "after";
        const targetId = targetCard.dataset.noteId;
        if (!targetId) return;

        const remaining = currentItems.filter((item) => item.id !== id);
        const overIndex = remaining.findIndex((item) => item.id === targetId);
        if (overIndex < 0) {
          clearTarget();
          return;
        }

        // Insertion positions are limited to the dragged note's own group.
        const pinnedLeft = remaining.filter((item) => item.pinned).length;
        const min = dragged.pinned ? 0 : pinnedLeft;
        const max = dragged.pinned ? pinnedLeft : remaining.length;
        session.insertAt = Math.max(
          min,
          Math.min(max, overIndex + (side === "after" ? 1 : 0)),
        );

        if (session.target?.id === targetId && session.target.side === side) return;
        session.target = { id: targetId, side };
        setDropBar({
          top: rect.top + 4,
          left: side === "before" ? rect.left - 12 : rect.right + 6,
          height: rect.height - 8,
        });
      };

      // Scroll the page when dragging near the top or bottom of the window, so
      // notes further down the wall can still be reached in one drag.
      const autoScroll = () => {
        session.scrollFrame = null;
        if (!session.started) return;

        let step = 0;
        if (session.lastY < SCROLL_EDGE) {
          step = -Math.ceil(SCROLL_MAX_STEP * (1 - Math.max(0, session.lastY) / SCROLL_EDGE));
        } else if (session.lastY > window.innerHeight - SCROLL_EDGE) {
          const distance = Math.max(0, window.innerHeight - session.lastY);
          step = Math.ceil(SCROLL_MAX_STEP * (1 - distance / SCROLL_EDGE));
        }

        if (step !== 0) {
          const before = window.scrollY;
          window.scrollBy(0, step);
          if (window.scrollY !== before) updateTarget(session.lastX, session.lastY);
        }
        session.scrollFrame = requestAnimationFrame(autoScroll);
      };

      const onPointerMove = (moveEvent: PointerEvent) => {
        if (moveEvent.pointerId !== session.pointerId) return;
        session.lastX = moveEvent.clientX;
        session.lastY = moveEvent.clientY;
        const dx = moveEvent.clientX - session.startX;
        const dy = moveEvent.clientY - session.startY;

        if (!session.started) {
          if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;

          session.started = true;
          const rect = session.card.getBoundingClientRect();
          session.offsetX = session.startX - rect.left;
          session.offsetY = session.startY - rect.top;

          const ghost = session.card.cloneNode(true) as HTMLElement;
          ghost.removeAttribute("data-note-card");
          ghost.removeAttribute("data-note-id");
          ghost.removeAttribute("data-note-pinned");
          ghost.setAttribute("aria-hidden", "true");
          ghost.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
          ghost.className = "note-drag-ghost";
          ghost.style.position = "fixed";
          ghost.style.left = "0";
          ghost.style.top = "0";
          ghost.style.width = `${rect.width}px`;
          ghost.style.height = `${rect.height}px`;
          ghost.style.margin = "0";
          ghost.style.zIndex = "95";
          ghost.style.pointerEvents = "none";
          ghost.style.transform = `translate3d(${rect.left}px, ${rect.top}px, 0) rotate(-2deg) scale(1.04)`;
          document.body.appendChild(ghost);
          session.ghost = ghost;

          document.body.classList.add("note-reordering");
          window.getSelection()?.removeAllRanges();
          setDraggingId(id);
          session.scrollFrame = requestAnimationFrame(autoScroll);
        }

        if (session.ghost) {
          session.ghost.style.transform = `translate3d(${moveEvent.clientX - session.offsetX}px, ${
            moveEvent.clientY - session.offsetY
          }px, 0) rotate(-2deg) scale(1.04)`;
        }
        updateTarget(moveEvent.clientX, moveEvent.clientY);
      };

      const onPointerUp = (upEvent: PointerEvent) => {
        if (upEvent.pointerId !== session.pointerId) return;
        finish(session, false);
      };

      const onPointerCancel = (cancelEvent: PointerEvent) => {
        if (cancelEvent.pointerId !== session.pointerId) return;
        finish(session, true);
      };

      const onKeyDown = (keyEvent: KeyboardEvent) => {
        if (keyEvent.key === "Escape" && session.started) {
          keyEvent.preventDefault();
          keyEvent.stopPropagation();
          finish(session, true);
        }
      };

      const onBlur = () => {
        if (session.started) finish(session, true);
      };

      session.cleanup = () => {
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("pointercancel", onPointerCancel);
        window.removeEventListener("keydown", onKeyDown, true);
        window.removeEventListener("blur", onBlur);
      };

      sessionRef.current = session;
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("pointercancel", onPointerCancel);
      window.addEventListener("keydown", onKeyDown, true);
      window.addEventListener("blur", onBlur);
    },
    [finish],
  );

  /** Spread on the wrapper around each note to make the card draggable. */
  const getCardProps = useCallback(
    (id: string) => ({
      onPointerDown: (event: ReactPointerEvent<HTMLElement>) => handlePointerDown(event, id),
    }),
    [handlePointerDown],
  );

  return { draggingId, dropBar, getCardProps };
}
