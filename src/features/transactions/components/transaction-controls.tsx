import type { TransactionControls as Controls } from "../types";
import { TransactionSort } from "./transaction-sort";
import { TransactionTabs } from "./transaction-tabs";

export function TransactionControls({
  controls,
  onSelect,
}: {
  controls: Controls;
  onSelect: (href: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3 desktop:flex-row desktop:items-center desktop:justify-between">
      <div className="desktop:w-96">
        <TransactionTabs tabs={controls.tabs} />
      </div>
      <div className="desktop:w-56">
        <TransactionSort sort={controls.sort} onSelect={onSelect} />
      </div>
    </div>
  );
}
