import { ChevronRight, TrendingDown, TrendingUp } from "lucide-react";
import Link from "next/link";
import { CategoryAvatar } from "@/components/category-avatar";
import type { ChangeRow } from "../types";

export function ChangeList({
  rows,
  direction,
}: {
  rows: ChangeRow[];
  direction: "up" | "down";
}) {
  if (rows.length === 0) {
    return (
      <p className="mt-3 text-muted">
        {direction === "up" ? "No category went up." : "No category went down."}
      </p>
    );
  }

  const Icon = direction === "up" ? TrendingUp : TrendingDown;

  return (
    <ul className="mt-2">
      {rows.map((row) => (
        <li key={row.id} className="border-b border-line last:border-b-0">
          <Link
            href={row.href}
            className="grid min-h-11 grid-cols-[36px_minmax(0,1fr)_auto_20px] items-center gap-x-3 rounded-md py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <CategoryAvatar categoryId={row.id} />
            <span className="min-w-0">
              <span className="block font-medium">{row.name}</span>
              <span className="block text-small text-muted">{row.amounts}</span>
            </span>
            <span className="text-right">
              <span className="flex items-center justify-end gap-1 font-semibold">
                <Icon
                  aria-hidden="true"
                  className={
                    direction === "up" ? "size-4 text-up" : "size-4 text-down"
                  }
                />
                {row.change}
              </span>
              <span className="block text-small text-muted">{row.percent}</span>
            </span>
            <ChevronRight aria-hidden="true" className="size-5 text-muted" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
