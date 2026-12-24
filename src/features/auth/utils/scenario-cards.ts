import type { Scenario, ScenarioCard } from "../types";
import { formatInitials } from "./initials";

export function buildScenarioCards(scenarios: Scenario[]): ScenarioCard[] {
  return scenarios.map((scenario) => ({
    ...scenario,
    initials: formatInitials(scenario.name),
  }));
}
