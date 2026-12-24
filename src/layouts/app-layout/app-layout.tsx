"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { MenuLinks } from "./components/menu-links";
import { SignOutButton } from "./components/sign-out-button";
import { buildPeriodSearch, parsePeriodParams } from "@/utils/period-params";

const MAIN_ID = "main-content";
const BRAND = "Spending Insights";
const SIDEBAR_CONTROL_CLASS = "w-full justify-start gap-3 text-muted";

type MenuProps = React.ComponentProps<typeof MenuLinks>;

function PeriodMenuLinks(props: MenuProps) {
  const period = parsePeriodParams(useSearchParams());
  return (
    <MenuLinks
      {...props}
      search={buildPeriodSearch(new URLSearchParams(), period)}
    />
  );
}

function Menu(props: MenuProps) {
  return (
    <Suspense fallback={<MenuLinks {...props} />}>
      <PeriodMenuLinks {...props} />
    </Suspense>
  );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const currentPath = usePathname() ?? "";

  return (
    <div className="flex h-dvh flex-col overflow-hidden desktop:h-auto desktop:min-h-dvh desktop:flex-row desktop:overflow-visible">
      <a
        href={`#${MAIN_ID}`}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-10 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-lg focus:bg-card focus:px-4 focus:text-primary"
      >
        Skip to content
      </a>

      <header className="flex flex-none items-center justify-between border-b border-line bg-card py-2 pr-2 pl-4 desktop:hidden">
        <span className="font-semibold">{BRAND}</span>
        <div className="flex">
          <ThemeToggle />
          <SignOutButton />
        </div>
      </header>

      <div className="hidden w-58 flex-none flex-col gap-1 border-r border-line bg-card px-3 py-6 desktop:sticky desktop:top-0 desktop:flex desktop:h-dvh">
        <span className="px-3 pb-5 font-semibold">{BRAND}</span>
        <nav aria-label="Main" className="flex flex-col gap-1">
          <Menu currentPath={currentPath} placement="sidebar" />
        </nav>
        <div className="mt-auto flex flex-col gap-1">
          <ThemeToggle showLabel className={SIDEBAR_CONTROL_CLASS} />
          <SignOutButton showLabel className={SIDEBAR_CONTROL_CLASS} />
        </div>
      </div>

      <main
        id={MAIN_ID}
        className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto px-4 pt-5 pb-6 desktop:overflow-visible desktop:p-8"
      >
        {children}
      </main>

      <nav
        aria-label="Main"
        className="grid flex-none grid-cols-3 border-t border-line bg-card p-1.5 pb-[calc(--spacing(1.5)+env(safe-area-inset-bottom))] desktop:hidden"
      >
        <Menu currentPath={currentPath} placement="bottom" />
      </nav>
    </div>
  );
}
