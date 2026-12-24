import Link from "next/link";
import { cn } from "@/utils/cn";
import type { TransactionTab } from "../types";

export function TransactionTabs({ tabs }: { tabs: TransactionTab[] }) {
  return (
    <nav aria-label="Transaction type">
      <ul className="flex gap-1 rounded-full bg-tint p-1">
        {tabs.map((tab) => (
          <li key={tab.label} className="flex-1">
            <Link
              href={tab.href}
              aria-current={tab.current ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center justify-center rounded-full px-3 text-small whitespace-nowrap text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary desktop:px-5 desktop:text-body",
                tab.current && "bg-primary font-semibold text-on-primary",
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
