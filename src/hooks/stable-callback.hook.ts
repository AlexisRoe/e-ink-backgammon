import { useCallback, useLayoutEffect, useRef } from "react";

/**
 * Returns a function with a stable identity that always calls the latest `fn`.
 * Lets memoised components keep their props equal across renders.
 */
export function useStableCallback<A extends unknown[], R>(
  fn: (...args: A) => R,
): (...args: A) => R {
  const ref = useRef(fn);
  useLayoutEffect(() => {
    ref.current = fn;
  });
  return useCallback((...args: A) => ref.current(...args), []);
}
