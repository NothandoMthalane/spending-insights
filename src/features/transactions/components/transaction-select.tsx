import type * as React from "react";
import { Field, Select } from "@/design-system/ui/field";
import type { TransactionSelect as Choices } from "../types";

export function TransactionSelect({
  label,
  icon,
  choices,
  onSelect,
}: {
  label: string;
  icon: React.ReactNode;
  choices: Choices;
  onSelect: (href: string) => void;
}) {
  return (
    <Field label={label} icon={icon}>
      <Select
        value={choices.selectedHref}
        onChange={(event) => onSelect(event.target.value)}
      >
        {choices.options.map((option) => (
          <option key={option.href} value={option.href}>
            {option.label}
          </option>
        ))}
      </Select>
    </Field>
  );
}
