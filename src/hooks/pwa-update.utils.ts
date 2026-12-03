/** The part of a service-worker registration needed to look for a new version. */
export interface UpdatableRegistration {
  /** A new worker being installed, or null. */
  installing: ServiceWorker | null;
  /** Asks the browser to look for a new worker. */
  update: () => Promise<unknown>;
}

/**
 * Looks for a new app version right away, every `intervalMs`, when the app
 * becomes visible again and when the connection returns. Checks are skipped
 * while offline. Returns a function that stops all checks.
 */
export function scheduleUpdateChecks(
  registration: UpdatableRegistration,
  intervalMs: number,
  targetWindow: Window = window,
): () => void {
  /** Looks for an update unless offline or one is already installing. */
  const check = () => {
    if (!targetWindow.navigator.onLine || registration.installing) return;

    registration.update().catch(() => {
      // Offline or server unreachable: the cached version keeps working.
    });
  };

  /** Checks again when the app becomes visible. */
  const onVisibility = () => {
    if (targetWindow.document.visibilityState === "visible") check();
  };

  check();

  const timer = targetWindow.setInterval(check, intervalMs);
  targetWindow.addEventListener("online", check);
  targetWindow.document.addEventListener("visibilitychange", onVisibility);

  return () => {
    targetWindow.clearInterval(timer);
    targetWindow.removeEventListener("online", check);
    targetWindow.document.removeEventListener("visibilitychange", onVisibility);
  };
}
