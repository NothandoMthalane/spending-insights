import type { MockLink } from "@apollo/client/testing";
import { MockedProvider } from "@apollo/client/testing/react";
import { fireEvent, render, screen } from "@testing-library/react";
import { GraphQLError } from "graphql";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TransactionDetailsDocument } from "@/__generated__/graphql";
import { TransactionDetailsModule } from "../transaction-details-module";

const { searchParams } = vi.hoisted(() => ({
  searchParams: { current: new URLSearchParams() },
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => searchParams.current,
}));

const transaction = {
  __typename: "Transaction",
  id: "t1",
  type: "CARD_PURCHASE",
  accountName: "Everyday Account",
  occurredAt: "2026-12-01T08:15:00Z",
  postedOn: null,
  merchant: "Checkers",
  description: "Checkers card purchase",
  longDescription: "Checkers Sandton ZA",
  amount: { __typename: "Money", amountCents: 45050 },
  direction: "DEBIT",
  status: "PENDING",
  category: { __typename: "Category", id: "groceries", name: "Groceries" },
};

const request = { query: TransactionDetailsDocument, variables: { id: "t1" } };

const ok = { request, result: { data: { transaction } } };

function renderModule(mocks: MockLink.MockedResponse[]) {
  return render(
    <MockedProvider mocks={mocks}>
      <TransactionDetailsModule id="t1" />
    </MockedProvider>,
  );
}

beforeEach(() => {
  searchParams.current = new URLSearchParams();
});

describe("TransactionDetailsModule", () => {
  it("shows the transaction, pending with its note", async () => {
    renderModule([ok]);
    expect(screen.getByText("Loading the transaction")).toBeTruthy();
    expect(
      await screen.findByRole("heading", { name: "Checkers" }),
    ).toBeTruthy();
    expect(screen.getByText("Everyday Account")).toBeTruthy();
    expect(screen.getByText(/available balance/)).toBeTruthy();
    expect(screen.getByText("Checkers Sandton ZA")).toBeTruthy();
  });

  it("goes back to the list with its filters", async () => {
    searchParams.current = new URLSearchParams({
      from: "/transactions?month=2026-11&type=out",
    });
    renderModule([ok]);
    const link = await screen.findByRole("link", {
      name: /back to transactions/i,
    });
    expect(link.getAttribute("href")).toBe(
      "/transactions?month=2026-11&type=out",
    );
  });

  it("ignores a back link that leaves the site", async () => {
    searchParams.current = new URLSearchParams({
      from: "https://evil.example",
    });
    renderModule([ok]);
    const link = await screen.findByRole("link", {
      name: /back to transactions/i,
    });
    expect(link.getAttribute("href")).toBe("/transactions");
  });

  it("shows Page not found for an unknown transaction", async () => {
    renderModule([{ request, result: { data: { transaction: null } } }]);
    expect(
      await screen.findByRole("heading", { name: "Page not found" }),
    ).toBeTruthy();
    expect(screen.queryByRole("link", { name: /back to/i })).toBeNull();
  });

  it("retries after an error", async () => {
    renderModule([
      {
        request,
        result: { errors: [new GraphQLError("Internal error")] },
      },
      ok,
    ]);
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("heading", { name: "Checkers" }),
    ).toBeTruthy();
  });
});
