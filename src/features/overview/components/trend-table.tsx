import { formatMoneyRounded } from "@/utils/money";
import type { TrendRow } from "../types";

export function TrendTable({
  id,
  caption,
  column,
  rows,
}: {
  id: string;
  caption: string;
  column: string;
  rows: TrendRow[];
}) {
  return (
    <table id={id} className="mt-3 w-full border-collapse text-small">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-b border-line text-muted">
          <th scope="col" className="py-2 text-left font-medium">
            {column}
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
