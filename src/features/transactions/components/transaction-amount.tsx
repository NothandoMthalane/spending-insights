import { cn } from "@/utils/cn";
import type { TransactionRow } from "../types";

export function TransactionAmount({
  row,
  className,
}: {
  row: TransactionRow;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "whitespace-nowrap font-semibold",
        row.kind === "money-in" && "text-down",
        row.kind === "declined" && "text-muted line-through",
        className,
      )}
    >
      {row.amount}
    </span>
  );
}
