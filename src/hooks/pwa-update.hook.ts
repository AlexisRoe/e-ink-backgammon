import { useRegisterSW } from "virtual:pwa-register/react";
import { UPDATE_CHECK_INTERVAL_MS } from "@/config/app.config";
import { scheduleUpdateChecks } from "./pwa-update.utils";

/**
 * Registers the service worker and keeps the app up to date without user
 * interaction: it checks for new versions on start, periodically, on return to
 * the app and on reconnect. A new version activates at once and the page
 * reloads into it; the running game is persisted, so nothing is lost.
 */
export function usePwaAutoUpdate(): void {
  useRegisterSW({
    immediate: true,
    onRegisteredSW: (_url, registration) => {
      if (registration) scheduleUpdateChecks(registration, UPDATE_CHECK_INTERVAL_MS);
    },
  });
}
