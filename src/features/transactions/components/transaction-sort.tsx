import { ArrowDownUp } from "lucide-react";
import { Field, Select } from "@/design-system/ui/field";
import type { TransactionControls } from "../types";

export function TransactionSort({
  sort,
  onSelect,
}: {
  sort: TransactionControls["sort"];
  onSelect: (href: string) => void;
}) {
  return (
    <Field label="Sort by" icon={<ArrowDownUp />}>
      <Select
        value={sort.selectedHref}
        onChange={(event) => onSelect(event.target.value)}
      >
        {sort.options.map((option) => (
          <option key={option.href} value={option.href}>
            {option.label}
          </option>
        ))}
      </Select>
    </Field>
  );
}
