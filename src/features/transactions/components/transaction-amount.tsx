import { cn } from "@/utils/cn";
import type { TransactionKind } from "../types";

export function TransactionAmount({
  amount,
  kind,
  className,
}: {
  amount: string;
  kind: TransactionKind;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "whitespace-nowrap font-semibold",
        kind === "money-in" && "text-down",
        kind === "declined" && "text-muted line-through",
        className,
      )}
    >
      {amount}
    </span>
  );
}
