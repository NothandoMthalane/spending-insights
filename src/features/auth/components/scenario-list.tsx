import { ChevronRight } from "lucide-react";

export type Scenario = { id: string; description: string; name: string };

export function ScenarioList({
  scenarios,
  returnTo,
}: {
  scenarios: Scenario[];
  returnTo: string;
}) {
  return (
    <ul className="flex flex-col gap-2">
      {scenarios.map((scenario) => (
        <li key={scenario.id}>
          <form method="post" action="/api/auth/guest">
            <input type="hidden" name="customerId" value={scenario.id} />
            <input type="hidden" name="returnTo" value={returnTo} />
            <button
              type="submit"
              className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-line bg-card px-4 py-2 text-left hover:bg-tint"
            >
              <span className="flex flex-col">
                <span className="font-semibold text-text first-letter:uppercase">
                  {scenario.description}
                </span>
                <span className="text-small text-muted">{scenario.name}</span>
              </span>
              <ChevronRight aria-hidden className="size-5 shrink-0" />
            </button>
          </form>
        </li>
      ))}
    </ul>
  );
}
