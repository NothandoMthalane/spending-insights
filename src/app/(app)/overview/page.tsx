import { Card } from "@/design-system/ui/card";
import { PeriodControl } from "@/layouts/app-layout/period-control";

export const metadata = { title: "Overview · Spending Insights" };

// The Overview module will take the period control as a prop; until it
// exists, the page places it directly.
export default function OverviewPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-h1">Overview</h1>
      <PeriodControl />
      <Card className="w-full max-w-md">
        <p role="status">
          You currently have no transactions. Please try again once you have
          some.
        </p>
      </Card>
    </div>
  );
}
