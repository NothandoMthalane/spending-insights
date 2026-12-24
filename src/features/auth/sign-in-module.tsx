import { ChevronRight } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/design-system/ui/button";
import { Card } from "@/design-system/ui/card";
import { ScenarioList } from "./components/scenario-list";
import type { Scenario } from "./types";
import { buildScenarioCards } from "./utils/scenario-cards";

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
    <main className="flex min-h-dvh flex-col desktop:mx-auto desktop:max-w-6xl desktop:flex-row desktop:items-center desktop:gap-16 desktop:p-12">
      <section className="flex flex-col gap-6 bg-nav px-5 pt-7 pb-24 text-on-nav desktop:flex-1 desktop:gap-8 desktop:bg-transparent desktop:p-0 desktop:text-text [&_:focus-visible]:outline-on-nav">
        <span className="flex items-center gap-3 font-display text-h2 leading-none desktop:text-primary">
          <BrandMark className="desktop:size-10" />
          Spending Insights
        </span>
        <div className="flex flex-col gap-4">
          <h1 className="text-h1">See where your money goes</h1>
          <p className="max-w-md desktop:text-muted">
            Explore a sample customer&apos;s spending. No account or password
            needed.
          </p>
        </div>
      </section>
      <Card className="relative mx-4 -mt-16 mb-6 flex flex-col gap-5 desktop:m-0 desktop:max-w-xl desktop:flex-1 desktop:p-10">
        <form method="post" action="/api/auth/guest">
          <input type="hidden" name="customerId" value={guestCustomerId} />
          <input type="hidden" name="returnTo" value={returnTo} />
          <Button type="submit" variant="primary" className="min-h-14 w-full">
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
          <ScenarioList
            scenarios={buildScenarioCards(scenarios)}
            returnTo={returnTo}
          />
        </section>
        <p className="text-small text-muted">
          Demo data only. A guest session lasts 8 hours.
        </p>
      </Card>
    </main>
  );
}
