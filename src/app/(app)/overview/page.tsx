import { Card } from "@/design-system/ui/card";

export const metadata = { title: "Overview · Spending Insights" };

export default function OverviewPage() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-h1">Overview</h1>
      <Card className="w-full max-w-md">
        <p role="status">
          You currently have no transactions. Please try again once you have
          some.
        </p>
      </Card>
    </div>
  );
}
