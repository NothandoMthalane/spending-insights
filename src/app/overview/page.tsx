import { Button } from "@/design-system/ui/button";
import { Card } from "@/design-system/ui/card";

export const metadata = { title: "Overview · Spending Insights" };

export default function OverviewPage() {
  return (
    <main className="flex flex-col items-start gap-4 p-4">
      <h1 className="text-h1">Overview</h1>
      <Card className="w-full max-w-md">
        <p role="status">
          You currently have no transactions. Please try again once you have
          some.
        </p>
      </Card>
      <form method="post" action="/api/auth/sign-out">
        <Button type="submit">Sign out</Button>
      </form>
    </main>
  );
}
