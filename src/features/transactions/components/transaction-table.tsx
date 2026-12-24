import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { CategoryAvatar } from "@/components/category-avatar";
import type { TransactionGroup } from "../types";
import { TransactionAmount } from "./transaction-amount";
import { TransactionBadges } from "./transaction-badges";

export function TransactionTable({ groups }: { groups: TransactionGroup[] }) {
  return (
    <table className="hidden w-full table-fixed border-collapse text-small desktop:table">
      <caption className="sr-only">Transactions</caption>
      <thead>
        <tr className="border-b border-line text-muted">
          <th scope="col" className="w-[40%] py-2 text-left font-medium">
            Merchant
          </th>
          <th scope="col" className="w-[22%] py-2 text-left font-medium">
            Category
          </th>
          <th scope="col" className="w-[16%] py-2 text-left font-medium">
            Date
          </th>
          <th scope="col" className="py-2 text-right font-medium">
            Amount
          </th>
          <th scope="col" className="w-8 py-2">
            <span className="sr-only">Open</span>
          </th>
        </tr>
      </thead>
      {groups.map((group) => (
        <tbody key={group.id}>
          {group.heading ? (
            <tr>
              <th
                scope="colgroup"
                colSpan={5}
                className="pt-4 pb-1 text-left text-label text-muted"
              >
                {group.heading}
              </th>
            </tr>
          ) : null}
          {group.rows.map((row) => (
            <tr
              key={row.id}
              className="relative border-b border-line hover:bg-tint"
            >
              <td className="py-3 pr-2">
                <span className="flex items-center gap-3">
                  <CategoryAvatar categoryId={row.categoryId} />
                  <span className="min-w-0">
                    <Link
                      href={row.href}
                      className="block truncate text-body font-medium after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary"
                    >
                      {row.merchant}
                    </Link>
                    <TransactionBadges kind={row.kind} pending={row.pending} />
                  </span>
                </span>
              </td>
              <td className="py-3 pr-2 text-muted">{row.categoryName}</td>
              <td className="py-3 pr-2 text-muted">{row.date}</td>
              <td className="py-3 text-right">
                <TransactionAmount
                  amount={row.amount}
                  kind={row.kind}
                  className="text-body"
                />
              </td>
              <td className="py-3 pl-2">
                <ChevronRight
                  aria-hidden="true"
                  className="size-5 text-muted"
                />
              </td>
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
}
