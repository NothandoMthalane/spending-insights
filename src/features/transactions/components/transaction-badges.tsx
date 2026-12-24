import { Ban, Clock } from "lucide-react";
import { Badge } from "@/design-system/ui/badge";
import type { TransactionRow } from "../types";

export function TransactionBadges({ row }: { row: TransactionRow }) {
  if (row.kind === "declined") {
    return (
      <span className="flex flex-wrap items-center gap-x-2">
        <Badge>
          <Ban aria-hidden="true" className="size-3.5 text-up" />
          Declined
        </Badge>
        <span className="text-small text-muted">Insufficient funds</span>
      </span>
    );
  }
  if (row.pending) {
    return (
      <Badge>
        <Clock aria-hidden="true" className="size-3.5" />
        Pending
      </Badge>
    );
  }
  return null;
}
