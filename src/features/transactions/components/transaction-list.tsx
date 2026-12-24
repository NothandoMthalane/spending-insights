import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { CategoryAvatar } from "@/components/category-avatar";
import type { TransactionGroup } from "../types";
import { TransactionAmount } from "./transaction-amount";
import { TransactionBadges } from "./transaction-badges";

export function TransactionList({ groups }: { groups: TransactionGroup[] }) {
  return (
    <div className="desktop:hidden">
      {groups.map((group) => (
        <section
          key={group.id}
          aria-labelledby={group.heading ? `list-${group.id}` : undefined}
        >
          {group.heading ? (
            <h3
              id={`list-${group.id}`}
              className="mt-3 text-label text-muted first:mt-0"
            >
              {group.heading}
            </h3>
          ) : null}
          <ul>
            {group.rows.map((row) => (
              <li
                key={row.id}
                className="@container border-b border-line last:border-b-0"
              >
                <Link
                  href={row.href}
                  className="grid min-h-11 grid-cols-[36px_minmax(0,1fr)_1.25rem] @min-[17rem]:grid-cols-[36px_minmax(0,1fr)_auto_1.25rem] items-center gap-x-3 rounded-md py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <CategoryAvatar categoryId={row.categoryId} />
                  <span className="min-w-0">
                    <span className="block font-medium break-words">
                      {row.merchant}
                    </span>
                    <span className="block text-small text-muted">
                      {row.date} · {row.categoryName}
                    </span>
                    <TransactionBadges kind={row.kind} pending={row.pending} />
                  </span>
                  <TransactionAmount
                    amount={row.amount}
                    kind={row.kind}
                    className="col-start-2 @min-[17rem]:col-start-auto"
                  />
                  <ChevronRight
                    aria-hidden="true"
                    className="col-start-3 row-start-1 size-5 text-muted @min-[17rem]:col-start-4"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
