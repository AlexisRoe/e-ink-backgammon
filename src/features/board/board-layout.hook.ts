import { type MouseEvent, type RefObject, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  BOARD_WIDTH,
  boardHeight,
  clientToBoard,
  type Geometry,
  geometry,
  hitTest,
} from "./board-geometry.utils";
import type { BoardLocation } from "./board-tap.utils";

/** Measured board layout and a converter from clicks to board locations. */
export interface BoardLayout {
  /** Attach to the element whose size the board fills. */
  wrapRef: RefObject<HTMLDivElement | null>;
  /** Layout of all board parts. */
  geo: Geometry;
  /** Board location under a click on the SVG. */
  locationAt: (event: MouseEvent<SVGSVGElement>) => BoardLocation;
}

/**
 * Measures the board container and derives the board geometry. Re-measures
 * when `layoutKey` or `portrait` changes.
 */
export function useBoardLayout(portrait: boolean, layoutKey: number): BoardLayout {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  // biome-ignore lint/correctness/useExhaustiveDependencies: layoutKey and portrait trigger re-measuring
  useLayoutEffect(() => {
    const element = wrapRef.current;

    if (!element) return;

    const measured = { width: element.clientWidth, height: element.clientHeight };
    setSize((current) =>
      current.width === measured.width && current.height === measured.height ? current : measured,
    );
  }, [layoutKey, portrait]);

  const height = boardHeight(size.width, size.height, portrait);
  const geo = useMemo(() => geometry(BOARD_WIDTH, height), [height]);

  const locationAt = (event: MouseEvent<SVGSVGElement>): BoardLocation => {
    const rect = event.currentTarget.getBoundingClientRect();
    const point = clientToBoard(rect, event.clientX, event.clientY, geo, portrait);

    return hitTest(geo, point.x, point.y);
  };

  return { wrapRef, geo, locationAt };
}
