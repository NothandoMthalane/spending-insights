"use client";

import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { useEffect } from "react";

const STORAGE_KEY = "theme";
const VALID_VALUES = ["light", "dark", "system"];

// next-themes does not validate the stored value, so a junk entry would set
// data-theme to something no token block matches. Clear it and fall back to
// the device setting. Until this runs, the page shows the light tokens.
function StoredThemeCleanup() {
  const { setTheme } = useTheme();

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored !== null && !VALID_VALUES.includes(stored)) {
        localStorage.removeItem(STORAGE_KEY);
        setTheme("system");
      }
    } catch {
      // Storage can be unavailable (private mode); nothing to clean.
    }
  }, [setTheme]);

  return null;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="data-theme"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      themes={["light", "dark"]}
    >
      <StoredThemeCleanup />
      {children}
    </NextThemesProvider>
  );
}
