import { ChevronRight } from "lucide-react";
import { Button } from "@/design-system/ui/button";
import { Card } from "@/design-system/ui/card";
import { ScenarioList, type Scenario } from "./components/scenario-list";

export function SignInModule({
  guestCustomerId,
  scenarios,
  returnTo,
}: {
  guestCustomerId: string;
  scenarios: Scenario[];
  returnTo: string;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md items-center p-4">
      <Card className="flex w-full flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h1 className="text-h1">See where your money goes</h1>
          <p className="text-muted">
            Explore a sample customer&apos;s spending. No account or password
            needed.
          </p>
        </div>
        <form method="post" action="/api/auth/guest">
          <input type="hidden" name="customerId" value={guestCustomerId} />
          <input type="hidden" name="returnTo" value={returnTo} />
          <Button type="submit" variant="primary" className="w-full">
            Continue as guest
            <ChevronRight aria-hidden className="size-5" />
          </Button>
        </form>
        <section
          aria-labelledby="scenarios-heading"
          className="flex flex-col gap-3"
        >
          <h2 id="scenarios-heading" className="text-h2">
            Try another scenario
          </h2>
          <ScenarioList scenarios={scenarios} returnTo={returnTo} />
        </section>
        <p className="text-small text-muted">
          Demo data only. A guest session lasts 8 hours.
        </p>
      </Card>
    </main>
  );
}
