import { useEffect } from "react";
import type { Theme } from "@/stores/settings.store";

/** Browser UI colour per theme (matches `--paper`). */
export const THEME_COLORS: Readonly<Record<Theme, string>> = { light: "#ffffff", dark: "#121212" };

/** Applies the chosen theme to the document and the browser's theme colour. */
export function useThemeEffect(theme: Theme): void {
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute("content", THEME_COLORS[theme]);
  }, [theme]);
}
