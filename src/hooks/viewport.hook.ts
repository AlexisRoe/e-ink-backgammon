import { useEffect, useState } from "react";
import { RESIZE_DEBOUNCE_MS } from "@/config/app.config";

/** Orientation of the window and a counter that changes after every (debounced) resize. */
export interface Viewport {
  /** The window is taller than wide. */
  portrait: boolean;
  /** Increases after every resize, so layouts know to re-measure. */
  layoutKey: number;
}

/** True when the window is taller than wide. */
function isPortrait(): boolean {
  return window.innerHeight > window.innerWidth;
}

/** Tracks the window orientation; resize events are debounced. */
export function useViewport(): Viewport {
  const [viewport, setViewport] = useState<Viewport>(() => ({
    portrait: isPortrait(),
    layoutKey: 0,
  }));
  useEffect(() => {
    let debounceTimer: ReturnType<typeof setTimeout> | undefined;
    /** Re-reads the orientation once resizing has paused. */
    const onResize = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(
        () =>
          setViewport((current) => ({ portrait: isPortrait(), layoutKey: current.layoutKey + 1 })),
        RESIZE_DEBOUNCE_MS,
      );
    };
    window.addEventListener("resize", onResize);

    return () => {
      clearTimeout(debounceTimer);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return viewport;
}
