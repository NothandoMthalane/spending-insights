"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { BrandMark } from "@/components/brand-mark";
import { HeaderCurves } from "@/components/header-curves";
import { ThemeToggle } from "@/components/theme-toggle";
import { MenuLinks } from "./components/menu-links";
import { SignOutButton } from "./components/sign-out-button";
import { buildPeriodSearch, parsePeriodParams } from "@/utils/period-params";

const MAIN_ID = "main-content";
const BRAND = "Spending Insights";
const NAV_CONTROL_CLASS = "text-on-nav hover:bg-nav-hover";
const SIDEBAR_CONTROL_CLASS = `${NAV_CONTROL_CLASS} min-h-12 w-full justify-start gap-3.5 rounded-2xl px-4`;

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

      <header className="flex min-h-15 flex-none items-center justify-between gap-2.5 bg-nav py-2 pr-2 pl-4 text-on-nav desktop:hidden [&_:focus-visible]:outline-on-nav">
        <Link
          href="/overview"
          className="flex min-h-11 items-center gap-2.5 rounded-lg font-display text-h2 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <BrandMark className="size-6" />
          {BRAND}
        </Link>
        <div className="flex">
          <ThemeToggle className={NAV_CONTROL_CLASS} />
          <SignOutButton className={NAV_CONTROL_CLASS} />
        </div>
      </header>

      <div className="hidden w-64 flex-none flex-col gap-1.5 bg-nav px-4 py-8 text-on-nav desktop:sticky desktop:top-0 desktop:flex desktop:h-dvh [&_:focus-visible]:outline-on-nav">
        <Link
          href="/overview"
          className="mb-7 flex min-h-11 items-center gap-3 rounded-2xl px-3 font-display text-h2 leading-none focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <BrandMark />
          {BRAND}
        </Link>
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
        className="relative isolate flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto px-4 pt-5 pb-6 desktop:overflow-visible desktop:p-8"
      >
        <HeaderCurves />
        {children}
      </main>

      <nav
        aria-label="Main"
        className="grid flex-none grid-cols-3 border-t border-line bg-card px-2 pt-2 pb-[calc(--spacing(2)+env(safe-area-inset-bottom))] shadow-card desktop:hidden"
      >
        <Menu currentPath={currentPath} placement="bottom" />
      </nav>
    </div>
  );
}
