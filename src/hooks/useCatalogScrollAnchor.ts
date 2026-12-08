import { useRef, useLayoutEffect, useCallback } from "react";

interface ScrollAnchorSnapshot {
  el: HTMLElement | null;
  prevTop: number;
  mode: "preserve" | "bring-into-view";
}

/**
 * Keeps the user's viewport horizontally aligned with whichever filter control
 * and product grid they are interacting with whenever filters change or reset.
 *
 * Solves two storefront issues:
 * 1. Hero/category rails unmounting when applying a filter shrinking page height
 *    above the catalog and dropping the user to the page footer.
 * 2. Hero/category rails remounting on "Sıfırla" / reset pushing the filter bar
 *    and catalog down out of view so the user appears thrown to the top hero.
 */
export function useCatalogScrollAnchor(
  filterStateKey: unknown,
  activeFilterCount: number
) {
  const inlineBarRef = useRef<HTMLDivElement | null>(null);
  const catalogBodyRef = useRef<HTMLDivElement | null>(null);
  const pendingAnchorRef = useRef<ScrollAnchorSnapshot | null>(null);

  const captureScrollAnchor = useCallback(
    (source: "inline" | "sidebar" | "rail" | "reset" | "auto" = "auto") => {
      if (typeof window === "undefined") return;

      const inlineEl = inlineBarRef.current;
      const bodyEl = catalogBodyRef.current;
      const vh = window.innerHeight || 800;

      if (source === "rail") {
        const target = inlineEl || bodyEl;
        if (target) {
          pendingAnchorRef.current = {
            el: target,
            prevTop: target.getBoundingClientRect().top,
            mode: "bring-into-view",
          };
        }
        return;
      }

      const inlineRect = inlineEl?.getBoundingClientRect();
      const bodyRect = bodyEl?.getBoundingClientRect();

      let chosenEl: HTMLElement | null = null;
      let prevTop = 0;

      if (source === "sidebar") {
        chosenEl = bodyEl || inlineEl;
        prevTop = chosenEl ? chosenEl.getBoundingClientRect().top : 0;
      } else if (source === "inline") {
        chosenEl = inlineEl || bodyEl;
        prevTop = chosenEl ? chosenEl.getBoundingClientRect().top : 0;
      } else {
        // Automatic selection based on what the user is currently looking at:
        // If inline filter bar is inside the upper viewport AND catalog body
        // is still far below (e.g. LookbookFeed or MinimalCapsule with Hero/Rails in between),
        // anchor to inlineBarRef so Hero/Rails vanish cleanly beneath it.
        const inlineInView =
          Boolean(inlineRect) &&
          inlineRect!.top >= -20 &&
          inlineRect!.top <= vh * 0.68;
        const bodyBelowFold =
          !bodyRect || bodyRect.top > vh * 0.68;

        if (inlineInView && bodyBelowFold) {
          chosenEl = inlineEl;
          prevTop = inlineRect!.top;
        } else if (bodyEl && bodyRect) {
          chosenEl = bodyEl;
          prevTop = bodyRect.top;
        } else if (inlineEl && inlineRect) {
          chosenEl = inlineEl;
          prevTop = inlineRect.top;
        }
      }

      if (chosenEl) {
        pendingAnchorRef.current = {
          el: chosenEl,
          prevTop,
          mode: "preserve",
        };
      }
    },
    []
  );

  useLayoutEffect(() => {
    const snap = pendingAnchorRef.current;
    pendingAnchorRef.current = null;
    if (!snap || !snap.el || typeof window === "undefined") return;

    const el = snap.el;
    if (!document.body.contains(el)) return;

    if (snap.mode === "bring-into-view") {
      const rect = el.getBoundingClientRect();
      if (rect.top < 72 || rect.top > window.innerHeight * 0.72) {
        window.scrollTo(0, Math.max(0, window.scrollY + rect.top - 84));
      }
      return;
    }

    // Mode: "preserve" — compensate for any height inserted or removed above `el`
    const nextRect = el.getBoundingClientRect();
    const delta = nextRect.top - snap.prevTop;
    if (Math.abs(delta) > 1) {
      window.scrollTo(0, Math.max(0, window.scrollY + delta));
    }

    // If user was scrolled far down a tall product grid via sticky sidebar,
    // and the new filter shrank the grid so much that the remaining products now sit
    // above the top of the viewport, align catalog top directly beside sticky sidebar.
    const bodyEl = catalogBodyRef.current || el;
    const settledBodyRect = bodyEl.getBoundingClientRect();
    if (
      settledBodyRect.height > 0 &&
      settledBodyRect.bottom < Math.min(200, window.innerHeight * 0.35)
    ) {
      window.scrollTo(
        0,
        Math.max(0, window.scrollY + settledBodyRect.top - 84)
      );
    }
  }, [filterStateKey, activeFilterCount]);

  return {
    inlineBarRef,
    catalogBodyRef,
    captureScrollAnchor,
  };
}
