"use client";

import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { useEffect } from "react";

const STORAGE_KEY = "theme";
const VALID_VALUES = ["light", "dark", "system"];

function StoredThemeCleanup() {
  const { setTheme } = useTheme();

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored !== null && !VALID_VALUES.includes(stored)) {
        localStorage.removeItem(STORAGE_KEY);
        setTheme("system");
      }
    } catch {}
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
