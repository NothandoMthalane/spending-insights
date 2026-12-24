import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";

import TransactionsPage from "../(app)/transactions/page";

vi.mock("@/layouts/app-layout/period-control", () => ({
  PeriodControl: () => <section aria-label="Period" />,
}));

vi.mock("@/features/transactions/transactions-module", () => ({
  TransactionsModule: ({ periodControl }: { periodControl: ReactNode }) => (
    <div data-testid="transactions-module">{periodControl}</div>
  ),
}));

it("renders the Transactions module with the period control in its slot", () => {
  render(<TransactionsPage />);

  expect(
    within(screen.getByTestId("transactions-module")).getByRole("region", {
      name: "Period",
    }),
  ).toBeTruthy();
});
