import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { CategoryAvatar } from "@/components/category-avatar";
import type { CategoryRow } from "../types";

export function CategoryList({ rows }: { rows: CategoryRow[] }) {
  return (
    <ul className="mt-2">
      {rows.map((row) => (
        <li
          key={row.id}
          className="@container border-b border-line last:border-b-0"
        >
          <Link
            href={row.href}
            className="grid min-h-11 grid-cols-[36px_minmax(0,1fr)_1.25rem] @min-[17rem]:grid-cols-[36px_minmax(0,1fr)_auto_1.25rem] items-center gap-x-3 gap-y-1.5 rounded-md py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <CategoryAvatar categoryId={row.id} />
            <span className="min-w-0">
              <span className="block font-medium">{row.name}</span>
              <span className="block text-small text-muted">
                {row.share} · {row.payments}
              </span>
            </span>
            <span className="col-start-2 font-semibold @min-[17rem]:col-start-auto @min-[17rem]:text-right">
              {row.spent}
            </span>
            <ChevronRight
              aria-hidden="true"
              className="col-start-3 row-start-1 size-5 text-muted @min-[17rem]:col-start-4"
            />
            <span
              aria-hidden="true"
              className="col-start-2 col-end-3 h-2 rounded-full bg-bar/20 @min-[17rem]:col-end-4"
            >
              <span
                className="block h-full rounded-full bg-bar"
                style={{ width: `${row.barPercent}%` }}
              />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
