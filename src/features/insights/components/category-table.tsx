import type { CategoryRow } from "../types";

export function CategoryTable({
  id,
  rows,
}: {
  id: string;
  rows: CategoryRow[];
}) {
  return (
    <table id={id} className="mt-3 w-full border-collapse text-small">
      <caption className="sr-only">Spending by category</caption>
      <thead>
        <tr className="border-b border-line text-muted">
          <th scope="col" className="py-2 text-left font-medium">
            Category
          </th>
          <th scope="col" className="py-2 text-right font-medium">
            Share
          </th>
          <th scope="col" className="py-2 text-right font-medium">
            Payments
          </th>
          <th scope="col" className="py-2 text-right font-medium">
            Spent
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} className="border-b border-line">
            <th scope="row" className="py-2 text-left font-normal">
              {row.name}
            </th>
            <td className="py-2 text-right">{row.share}</td>
            <td className="py-2 text-right">{row.paymentCount}</td>
            <td className="py-2 text-right">{row.spent}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
