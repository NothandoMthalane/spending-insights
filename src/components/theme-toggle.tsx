"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { cn } from "@/utils/cn";

const noopSubscribe = () => () => {};

const BUTTON_CLASS =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-text hover:bg-tint";

export function ThemeToggle({
  showLabel = false,
  className,
}: {
  showLabel?: boolean;
  className?: string;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  // false on the server and during hydration, true afterwards, so the first
  // client render matches the server markup.
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  if (!mounted) {
    return (
      <button
        type="button"
        disabled
        aria-label="Change theme"
        className={cn(BUTTON_CLASS, className)}
      />
    );
  }

  // An unknown value (e.g. junk in storage) counts as the device setting.
  const isDark =
    resolvedTheme === "light" || resolvedTheme === "dark"
      ? resolvedTheme === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
  const label = isDark ? "Light mode" : "Dark mode";
  const Icon = isDark ? Sun : Moon;

  return (
    <button
      type="button"
      aria-label={showLabel ? undefined : label}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={cn(BUTTON_CLASS, className)}
    >
      <Icon aria-hidden="true" className="size-5" />
      {showLabel ? <span>{label}</span> : null}
    </button>
  );
}
