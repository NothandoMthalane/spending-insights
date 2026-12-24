import Link from "next/link";
import { cn } from "@/utils/cn";
import type { TransactionTab } from "../types";

export function TransactionTabs({ tabs }: { tabs: TransactionTab[] }) {
  return (
    <nav aria-label="Transaction type">
      <ul className="flex gap-1 rounded-lg bg-tint p-1">
        {tabs.map((tab) => (
          <li key={tab.label} className="flex-1">
            <Link
              href={tab.href}
              aria-current={tab.current ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center justify-center rounded-md px-2 text-small font-medium whitespace-nowrap desktop:px-3 desktop:text-body text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                tab.current && "bg-card font-semibold text-primary shadow-sm",
              )}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
