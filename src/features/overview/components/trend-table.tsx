import type { Granularity } from "@/__generated__/graphql";
import { formatMoneyRounded } from "@/utils/money";
import type { TrendRow } from "../utils/trend";

const COLUMN: Record<Granularity, string> = {
  DAY: "Date",
  WEEK: "Week",
  MONTH: "Month",
};

export function TrendTable({
  id,
  caption,
  granularity,
  rows,
}: {
  id: string;
  caption: string;
  granularity: Granularity;
  rows: TrendRow[];
}) {
  return (
    <table id={id} className="mt-3 w-full border-collapse text-small">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-b border-line text-muted">
          <th scope="col" className="py-2 text-left font-medium">
            {COLUMN[granularity]}
          </th>
          <th scope="col" className="py-2 text-right font-medium">
            Spent
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.from} className="border-b border-line">
            <th scope="row" className="py-2 text-left font-normal">
              {row.label}
            </th>
            <td className="py-2 text-right">
              {formatMoneyRounded(row.spentCents)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
