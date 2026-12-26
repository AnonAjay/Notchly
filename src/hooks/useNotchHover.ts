import { useCallback, useEffect, useRef, useState } from "react";
import { mediaApi } from "../services/mediaApi";
import type { ExpandTrigger } from "../types/settings";

const COLLAPSE_DELAY_MS = 280;

/**
 * Coordinates expand and delayed auto-collapse using Rust's global cursor
 * hit-test events (immune to WebView click-through quirks).
 * Supports both `"hover"` and `"click"` trigger modes while keeping the drawer
 * open during progress-bar or volume scrubbing.
 */
export function useNotchHover(enabled: boolean, trigger: ExpandTrigger = "hover") {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const isHoveredRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleCollapse = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      if (!isHoveredRef.current && !isScrubbing) {
        setIsExpanded(false);
      }
    }, COLLAPSE_DELAY_MS);
  }, [clearCloseTimer, isScrubbing]);

  const setHovered = useCallback(
    (inside: boolean) => {
      isHoveredRef.current = inside;
      if (inside && enabled && trigger === "hover") {
        clearCloseTimer();
        setIsExpanded(true);
      } else if (!inside && !isScrubbing) {
        scheduleCollapse();
      }
    },
    [clearCloseTimer, enabled, isScrubbing, scheduleCollapse, trigger]
  );

  useEffect(() => {
    if (!enabled) {
      clearCloseTimer();
      setIsExpanded(false);
      return;
    }

    let unlisten: (() => void) | undefined;
    void mediaApi
      .onNotchHover((inside) => {
        setHovered(inside);
      })
      .then((fn) => {
        unlisten = fn;
      });

    return () => {
      clearCloseTimer();
      if (unlisten) unlisten();
    };
  }, [clearCloseTimer, enabled, setHovered]);

  // If the user finishes scrubbing while the cursor is already outside, collapse smoothly.
  useEffect(() => {
    if (!isScrubbing && !isHoveredRef.current && isExpanded) {
      scheduleCollapse();
    }
  }, [isExpanded, isScrubbing, scheduleCollapse]);

  const openNow = useCallback(() => {
    if (!enabled) return;
    clearCloseTimer();
    setIsExpanded(true);
  }, [clearCloseTimer, enabled]);

  const collapseNow = useCallback(() => {
    clearCloseTimer();
    isHoveredRef.current = false;
    setIsExpanded(false);
  }, [clearCloseTimer]);

  return {
    isExpanded,
    setHovered,
    setIsScrubbing,
    openNow,
    collapseNow,
  };
}
