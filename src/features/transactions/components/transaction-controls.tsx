import { ArrowDownUp, ListFilter } from "lucide-react";
import type { TransactionControls as Controls } from "../types";
import { TransactionSearch } from "./transaction-search";
import { TransactionSelect } from "./transaction-select";
import { TransactionTabs } from "./transaction-tabs";

export function TransactionControls({
  controls,
  searchText,
  onSearchChange,
  onSelect,
}: {
  controls: Controls;
  searchText: string;
  onSearchChange: (text: string) => void;
  onSelect: (href: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="desktop:w-fit desktop:min-w-[384px]">
        <TransactionTabs tabs={controls.tabs} />
      </div>
      <div className="flex flex-col gap-3 desktop:flex-row desktop:flex-wrap">
        <div className="desktop:flex-1 desktop:basis-60">
          <TransactionSearch value={searchText} onChange={onSearchChange} />
        </div>
        <div className="desktop:w-56">
          <TransactionSelect
            label="Category"
            icon={<ListFilter />}
            choices={controls.category}
            onSelect={onSelect}
          />
        </div>
        <div className="desktop:w-56">
          <TransactionSelect
            label="Sort by"
            icon={<ArrowDownUp />}
            choices={controls.sort}
            onSelect={onSelect}
          />
        </div>
      </div>
    </div>
  );
}
