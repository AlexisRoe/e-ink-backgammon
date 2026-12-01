import { useEffect, useState } from "react";
import { RESIZE_DEBOUNCE_MS } from "@/config/app.config";

/** Orientation of the window and a counter that changes after every (debounced) resize. */
export interface Viewport {
  portrait: boolean;
  layoutKey: number;
}

function isPortrait(): boolean {
  return window.innerHeight > window.innerWidth;
}

/** Tracks the window orientation; resize events are debounced. */
export function useViewport(): Viewport {
  const [vp, setVp] = useState<Viewport>(() => ({ portrait: isPortrait(), layoutKey: 0 }));
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
      clearTimeout(t);
      t = setTimeout(
        () => setVp((v) => ({ portrait: isPortrait(), layoutKey: v.layoutKey + 1 })),
        RESIZE_DEBOUNCE_MS,
      );
    };
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", onResize);
    };
  }, []);
  return vp;
}
