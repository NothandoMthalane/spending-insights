import { Search } from "lucide-react";
import { Field, TextInput } from "@/design-system/ui/field";

export function TransactionSearch({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label="Search merchants" icon={<Search />}>
      <TextInput
        type="search"
        value={value}
        placeholder="Search merchants"
        autoComplete="off"
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}
