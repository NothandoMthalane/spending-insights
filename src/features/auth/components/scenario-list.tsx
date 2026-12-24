import type { ScenarioCard } from "../types";

export function ScenarioList({
  scenarios,
  returnTo,
}: {
  scenarios: ScenarioCard[];
  returnTo: string;
}) {
  return (
    <ul className="grid gap-3 desktop:grid-cols-2">
      {scenarios.map((scenario) => (
        <li key={scenario.id}>
          <form method="post" action="/api/auth/guest" className="h-full">
            <input type="hidden" name="customerId" value={scenario.id} />
            <input type="hidden" name="returnTo" value={returnTo} />
            <button
              type="submit"
              className="flex h-full min-h-18 w-full items-center gap-3 rounded-2xl border border-line bg-card px-3.5 py-3 text-left hover:bg-tint"
            >
              <span
                aria-hidden="true"
                className="flex size-11 flex-none items-center justify-center rounded-full bg-tint text-small font-semibold text-primary"
              >
                {scenario.initials}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold text-text first-letter:uppercase">
                  {scenario.description}
                </span>
                <span className="text-small text-muted">{scenario.name}</span>
              </span>
            </button>
          </form>
        </li>
      ))}
    </ul>
  );
}
