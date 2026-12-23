// @vitest-environment node
import { Logger, MemoryLogWriter } from "@graphql-hive/logger";
import { describe, expect, it, vi } from "vitest";

import { createSession } from "@/server/auth/session";
import {
  createTransactionSource,
  type Transaction,
  type TransactionSource,
} from "@/server/transaction-source";
import { createGraphQLServer } from "../server";

vi.stubEnv("SESSION_SECRET", "test-secret-test-secret-test-secret");

const SAMPLE = "cus_7Kq2mX9pLt";
const NOW = new Date("2026-12-17T08:00:00Z");

type Setup = {
  source?: TransactionSource;
  devTools?: boolean;
  maxDepth?: number;
};

function setup({ source, devTools, maxDepth }: Setup = {}) {
  const writer = new MemoryLogWriter();
  const server = createGraphQLServer({
    source:
      source ??
      createTransactionSource({ now: () => NOW, wait: async () => {} }),
    now: () => NOW,
    logger: new Logger({ writers: [writer] }),
    devTools,
    maxDepth,
  });

  async function query(
    document: string,
    options: {
      variables?: object;
      cookie?: string | null;
      customerId?: string;
    } = {},
  ) {
    const token = await createSession(options.customerId ?? SAMPLE, NOW);
    const cookie =
      options.cookie === undefined
        ? `theme=dark; session=${token}`
        : options.cookie;
    const response = await server.fetch("http://localhost/api/graphql", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(cookie ? { cookie } : {}),
      },
      body: JSON.stringify({ query: document, variables: options.variables }),
    });
    return { response, body: await response.json(), token };
  }

  return { query, logs: writer.logs };
}

const codesOf = (body: { errors?: { extensions?: { code?: string } }[] }) =>
  body.errors?.map((error) => error.extensions?.code);

describe("sessions", () => {
  it("returns UNAUTHENTICATED without a session cookie", async () => {
    const { body } = await setup().query("{ categories { id } }", {
      cookie: null,
    });

    expect(body.data).toBeUndefined();
    expect(codesOf(body)).toEqual(["UNAUTHENTICATED"]);
  });

  it("returns UNAUTHENTICATED for an altered token", async () => {
    const { body } = await setup().query("{ categories { id } }", {
      cookie: "session=not-a-real-token",
    });

    expect(codesOf(body)).toEqual(["UNAUTHENTICATED"]);
  });

  it("returns UNAUTHENTICATED when the customer no longer exists", async () => {
    const source = createTransactionSource({ now: () => NOW });
    const { body } = await setup({
      source: { ...source, getCustomer: () => source.getCustomer("cus_gone") },
    }).query("{ me { id } }");

    expect(codesOf(body)).toEqual(["UNAUTHENTICATED"]);
  });
});

describe("queries", () => {
  it("returns the signed-in customer and their account in cents", async () => {
    const { body } = await setup().query(`{
      me {
        id displayName description
        account {
          name
          availableBalance { amountCents currency }
          currentBalance { currency }
          availableRange { from to }
        }
      }
    }`);

    expect(body.errors).toBeUndefined();
    expect(body.data.me).toMatchObject({
      id: SAMPLE,
      displayName: "Thandi Mokoena",
      description: "sample customer",
      account: {
        name: "Main Account",
        availableBalance: { currency: "ZAR" },
        currentBalance: { currency: "ZAR" },
        availableRange: { from: "2024-12-01", to: "2026-12-17" },
      },
    });
    expect(
      Number.isInteger(body.data.me.account.availableBalance.amountCents),
    ).toBe(true);
  });

  it("returns the categories", async () => {
    const { body } = await setup().query("{ categories { id name } }");

    expect(body.data.categories).toContainEqual({
      id: "groceries",
      name: "Groceries",
    });
  });

  it("resolves the default period", async () => {
    const { body } = await setup().query(
      "{ period { month range { from to } comparisonRange { from to } } }",
    );

    expect(body.data.period).toEqual({
      month: "2026-12",
      range: { from: "2026-12-01", to: "2026-12-17" },
      comparisonRange: { from: "2026-11-01", to: "2026-11-17" },
    });
  });

  it("resolves a requested month", async () => {
    const { body } = await setup().query(
      `query ($period: PeriodInput) {
        period(period: $period) { month range { from to } }
      }`,
      { variables: { period: { month: "2026-02" } } },
    );

    expect(body.data.period).toEqual({
      month: "2026-02",
      range: { from: "2026-02-01", to: "2026-02-28" },
    });
  });
});

describe("bad input", () => {
  const PERIOD_QUERY = `query ($period: PeriodInput) {
    period(period: $period) { range { from } }
  }`;

  it.each([
    ["a malformed month", { month: "2026-13" }],
    ["a malformed date", { custom: { from: "2026-02-30", to: "2026-03-01" } }],
    [
      "a range that ends before it starts",
      { custom: { from: "2026-03-10", to: "2026-03-01" } },
    ],
    [
      "a period with no data",
      { custom: { from: "2020-01-01", to: "2020-01-31" } },
    ],
  ])("returns BAD_USER_INPUT for %s", async (_name, period) => {
    const { body } = await setup().query(PERIOD_QUERY, {
      variables: { period },
    });

    expect(codesOf(body)).toEqual(["BAD_USER_INPUT"]);
  });

  it("rejects a period with more than one field set", async () => {
    const { body } = await setup().query(PERIOD_QUERY, {
      variables: { period: { month: "2026-02", range: "LAST_3_MONTHS" } },
    });

    expect(body.data).toBeUndefined();
    expect(body.errors).toHaveLength(1);
  });

  it("rejects a query deeper than the limit", async () => {
    const { body } = await setup({ maxDepth: 2 }).query(
      "{ me { account { availableRange { from } } } }",
    );

    expect(body.data).toBeUndefined();
    expect(body.errors[0].message).toMatch(/depth/i);
  });
});

describe("internal errors", () => {
  const failing = (): TransactionSource => ({
    ...createTransactionSource({ now: () => NOW }),
    listCategories: () => Promise.reject(new Error("db password is hunter2")),
  });

  it("hides the details and returns INTERNAL", async () => {
    const { body } = await setup({ source: failing() }).query(
      "{ categories { id } }",
    );

    expect(codesOf(body)).toEqual(["INTERNAL"]);
    expect(body.errors[0].message).toBe("Unexpected error.");
    expect(JSON.stringify(body)).not.toContain("hunter2");
  });

  it("logs the details with the request ID", async () => {
    const { query, logs } = setup({ source: failing() });
    const { response } = await query("{ categories { id } }");

    const errorLog = logs.find((log) => log.level === "error");
    expect(JSON.stringify(errorLog)).toContain("hunter2");
    expect(errorLog?.attrs).toMatchObject({
      requestId: response.headers.get("x-request-id"),
    });
  });
});

describe("logs", () => {
  it("contain no personal data, amounts or tokens", async () => {
    const { query, logs } = setup();
    const { body, token } = await query(`{
      me { displayName account { id availableBalance { amountCents } } }
    }`);

    const logged = JSON.stringify(logs);
    expect(logs.length).toBeGreaterThan(0);
    expect(logged).not.toContain("Thandi");
    expect(logged).not.toContain(SAMPLE);
    expect(logged).not.toContain(body.data.me.account.id);
    expect(logged).not.toContain(
      String(body.data.me.account.availableBalance.amountCents),
    );
    expect(logged).not.toContain(token);
  });
});

describe("HTTP", () => {
  it("is never cached and carries a request ID", async () => {
    const { response } = await setup().query("{ categories { id } }");

    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-request-id")).toBeTruthy();
  });

  it("refuses introspection unless dev tools are on", async () => {
    const introspect = "{ __schema { queryType { name } } }";

    const off = await setup().query(introspect);
    const on = await setup({ devTools: true }).query(introspect);

    expect(off.body.errors?.[0].message).toMatch(/introspection/i);
    expect(on.body.data.__schema.queryType.name).toBe("Query");
  });
});

describe("spending", () => {
  const SERVICE_PROBLEM = "cus_Pm9sL2fGkx";

  const SUMMARY_QUERY = `query ($period: PeriodInput) {
    spendingSummary(period: $period) {
      totalSpent { amountCents currency }
      totalIncome { amountCents }
      averageDailySpend { amountCents }
      paymentCount
      previousTotal { amountCents }
      change { amountCents }
      changePercent
    }
  }`;

  const TREND_QUERY = `query ($period: PeriodInput) {
    spendingTrend(period: $period) {
      granularity
      points { from to spent { amountCents currency } }
    }
  }`;

  function fixedSource(): TransactionSource {
    const base = createTransactionSource({
      now: () => NOW,
      wait: async () => {},
    });
    const tx = (
      date: string,
      amountCents: number,
      extra: Partial<Transaction> = {},
    ): Transaction => ({
      id: `tx_${date}_${amountCents}`,
      type: "CARD_PURCHASE",
      occurredAt: `${date}T12:00:00+02:00`,
      status: "COMPLETED",
      postedOn: date,
      merchant: "Shop",
      description: "Purchase",
      longDescription: "Purchase",
      categoryId: "groceries",
      amountCents,
      direction: "DEBIT",
      ...extra,
    });
    const transactions = [
      tx("2026-12-10", 1_000_000, { direction: "CREDIT", type: "SALARY" }),
      tx("2026-12-06", 50_000, { status: "DECLINED" }),
      tx("2026-12-05", 2_500, { status: "PENDING", postedOn: null }),
      tx("2026-12-02", 10_000),
      tx("2026-11-03", 10_000),
    ];
    return {
      ...base,
      listTransactions: async (_customerId, { range }) => ({
        items: transactions.filter((item) => {
          const date = item.occurredAt.slice(0, 10);
          return date >= range.from && date <= range.to;
        }),
        endCursor: null,
        hasNextPage: false,
      }),
    };
  }

  const INSIGHTS_QUERY = `query ($period: PeriodInput) {
    spendingInsights(period: $period) {
      categories {
        category { id name }
        spent { amountCents currency }
        sharePercent
        paymentCount
      }
      main {
        direction
        change { amountCents }
        category { id }
        categoryChange { amountCents }
        isMainCause
      }
      biggestRises {
        category { id }
        spent { amountCents }
        previousSpent { amountCents }
        change { amountCents }
        changePercent
      }
      biggestFalls { category { id } }
    }
  }`;

  it.each([SUMMARY_QUERY, TREND_QUERY, INSIGHTS_QUERY])(
    "requires a session",
    async (document) => {
      const { body } = await setup().query(document, { cookie: null });

      expect(codesOf(body)).toEqual(["UNAUTHENTICATED"]);
    },
  );

  it("summarises the default period in cents", async () => {
    const { body } = await setup({ source: fixedSource() }).query(
      SUMMARY_QUERY,
    );

    expect(body.errors).toBeUndefined();
    expect(body.data.spendingSummary).toEqual({
      totalSpent: { amountCents: 12_500, currency: "ZAR" },
      totalIncome: { amountCents: 1_000_000 },
      averageDailySpend: { amountCents: 735 },
      paymentCount: 2,
      previousTotal: { amountCents: 10_000 },
      change: { amountCents: 2_500 },
      changePercent: 25,
    });
  });

  it("returns a daily trend for the default period", async () => {
    const { body } = await setup({ source: fixedSource() }).query(TREND_QUERY);

    const { granularity, points } = body.data.spendingTrend;
    expect(granularity).toBe("DAY");
    expect(points).toHaveLength(17);
    expect(points[0]).toEqual({
      from: "2026-12-01",
      to: "2026-12-01",
      spent: { amountCents: 0, currency: "ZAR" },
    });
    expect(points[1].spent.amountCents).toBe(10_000);
    expect(points[4].spent.amountCents).toBe(2_500);
    expect(points[5].spent.amountCents).toBe(0);
  });

  it("returns no comparison when there is no earlier data", async () => {
    const { body } = await setup().query(SUMMARY_QUERY, {
      variables: { period: { month: "2024-12" } },
    });

    expect(body.errors).toBeUndefined();
    expect(body.data.spendingSummary).toMatchObject({
      previousTotal: null,
      change: null,
      changePercent: null,
    });
  });

  it.each([SUMMARY_QUERY, TREND_QUERY, INSIGHTS_QUERY])(
    "returns BAD_USER_INPUT for a period with no data",
    async (document) => {
      const { body } = await setup().query(document, {
        variables: {
          period: { custom: { from: "2020-01-01", to: "2020-01-31" } },
        },
      });

      expect(codesOf(body)).toEqual(["BAD_USER_INPUT"]);
    },
  );

  it("reads the comparison only when it is asked for", async () => {
    const { body } = await setup().query(
      `{
        spendingSummary { totalSpent { amountCents } paymentCount }
        spendingTrend { points { spent { amountCents } } }
      }`,
      { customerId: SERVICE_PROBLEM },
    );

    expect(body.errors).toBeUndefined();
    expect(body.data.spendingSummary.paymentCount).toBeGreaterThan(0);
  });

  it("fails only the comparison when the earlier data can't be read", async () => {
    const { body } = await setup().query(SUMMARY_QUERY, {
      customerId: SERVICE_PROBLEM,
    });

    expect(body.data.spendingSummary).toMatchObject({
      previousTotal: null,
      change: null,
      changePercent: null,
    });
    expect(body.data.spendingSummary.totalSpent.amountCents).toBeGreaterThan(0);
    expect(body.errors.map((error: { path: string[] }) => error.path)).toEqual([
      ["spendingSummary", "previousTotal"],
      ["spendingSummary", "change"],
      ["spendingSummary", "changePercent"],
    ]);
    expect(new Set(codesOf(body))).toEqual(new Set(["INTERNAL"]));
  });

  it.each([
    ["the default period", null],
    ["a past month", { month: "2026-02" }],
    ["the last 3 months", { range: "LAST_3_MONTHS" }],
    ["the last 12 months", { range: "LAST_12_MONTHS" }],
    ["a custom range", { custom: { from: "2025-03-13", to: "2025-05-02" } }],
  ])("adds trend points up to the total for %s", async (_label, period) => {
    const { body } = await setup().query(
      `query ($period: PeriodInput) {
        spendingSummary(period: $period) { totalSpent { amountCents } }
        spendingTrend(period: $period) { points { spent { amountCents } } }
      }`,
      { variables: { period } },
    );

    const trendTotal = body.data.spendingTrend.points.reduce(
      (sum: number, point: { spent: { amountCents: number } }) =>
        sum + point.spent.amountCents,
      0,
    );
    expect(body.data.spendingSummary.totalSpent.amountCents).toBeGreaterThan(0);
    expect(trendTotal).toBe(body.data.spendingSummary.totalSpent.amountCents);
  });

  it("gives the default period's insights in cents", async () => {
    const { body } = await setup({ source: fixedSource() }).query(
      INSIGHTS_QUERY,
    );

    expect(body.errors).toBeUndefined();
    expect(body.data.spendingInsights).toEqual({
      categories: [
        {
          category: { id: "groceries", name: "Groceries" },
          spent: { amountCents: 12_500, currency: "ZAR" },
          sharePercent: 100,
          paymentCount: 2,
        },
      ],
      main: {
        direction: "UP",
        change: { amountCents: 2_500 },
        category: { id: "groceries" },
        categoryChange: { amountCents: 2_500 },
        isMainCause: true,
      },
      biggestRises: [
        {
          category: { id: "groceries" },
          spent: { amountCents: 12_500 },
          previousSpent: { amountCents: 10_000 },
          change: { amountCents: 2_500 },
          changePercent: 25,
        },
      ],
      biggestFalls: [],
    });
  });

  it("names the largest category when there is no earlier data", async () => {
    const { body } = await setup().query(INSIGHTS_QUERY, {
      variables: { period: { month: "2024-12" } },
    });

    expect(body.errors).toBeUndefined();
    const { categories, main, biggestRises, biggestFalls } =
      body.data.spendingInsights;
    expect(main).toEqual({
      direction: null,
      change: null,
      category: { id: categories[0].category.id },
      categoryChange: null,
      isMainCause: false,
    });
    expect(biggestRises).toBeNull();
    expect(biggestFalls).toBeNull();
  });

  it("fails only the changes when the earlier data can't be read", async () => {
    const { body } = await setup().query(INSIGHTS_QUERY, {
      customerId: SERVICE_PROBLEM,
    });

    expect(body.data.spendingInsights.categories.length).toBeGreaterThan(0);
    expect(body.data.spendingInsights).toMatchObject({
      main: null,
      biggestRises: null,
      biggestFalls: null,
    });
    expect(body.errors.map((error: { path: string[] }) => error.path)).toEqual([
      ["spendingInsights", "main"],
      ["spendingInsights", "biggestRises"],
      ["spendingInsights", "biggestFalls"],
    ]);
    expect(new Set(codesOf(body))).toEqual(new Set(["INTERNAL"]));
  });

  it("adds category totals up to the summary total", async () => {
    const { body } = await setup().query(
      `{
        spendingSummary { totalSpent { amountCents } }
        spendingInsights { categories { spent { amountCents } } }
      }`,
    );

    const categoryTotal = body.data.spendingInsights.categories.reduce(
      (sum: number, item: { spent: { amountCents: number } }) =>
        sum + item.spent.amountCents,
      0,
    );
    expect(categoryTotal).toBe(
      body.data.spendingSummary.totalSpent.amountCents,
    );
  });
});

describe("transactions", () => {
  const OTHER = "cus_Pm9sL2fGkx";
  const PERIOD = { month: "2026-12" };

  const TRANSACTIONS_QUERY = `query (
    $period: PeriodInput
    $filter: TransactionFilter
    $sort: TransactionSort
    $first: Int
    $after: String
    $last: Int
    $before: String
  ) {
    transactions(
      period: $period
      filter: $filter
      sort: $sort
      first: $first
      after: $after
      last: $last
      before: $before
    ) {
      edges {
        cursor
        node {
          id
          occurredAt
          accountName
          merchant
          status
          direction
          category { id name }
          amount { amountCents currency }
        }
      }
      pageInfo { startCursor endCursor hasNextPage hasPreviousPage }
      totalCount
      totalSpent { amountCents currency }
      totalIncome { amountCents }
    }
  }`;

  it("requires a session", async () => {
    const { body } = await setup().query(TRANSACTIONS_QUERY, { cookie: null });

    expect(codesOf(body)).toEqual(["UNAUTHENTICATED"]);
  });

  it("returns a page of 25 newest first, with totals over every match", async () => {
    const { body } = await setup().query(TRANSACTIONS_QUERY, {
      variables: { period: PERIOD },
    });

    const { edges, pageInfo, totalCount, totalSpent } = body.data.transactions;
    const dates = edges.map(
      (edge: { node: { occurredAt: string } }) => edge.node.occurredAt,
    );
    expect(edges).toHaveLength(25);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(edges[0].node.amount.currency).toBe("ZAR");
    expect(edges[0].node.category.name).toEqual(expect.any(String));
    expect(edges[0].node.accountName).toBe("Main Account");
    expect(edges[0].cursor).toBe(pageInfo.startCursor);
    expect(totalCount).toBeGreaterThan(25);
    expect(pageInfo.hasNextPage).toBe(true);
    expect(totalSpent.amountCents).toBeGreaterThan(0);
  });

  it("matches the summary's totals for the same period", async () => {
    const { body } = await setup().query(
      `query ($period: PeriodInput) {
        spendingSummary(period: $period) {
          totalSpent { amountCents }
          totalIncome { amountCents }
        }
        transactions(period: $period) {
          totalSpent { amountCents }
          totalIncome { amountCents }
        }
      }`,
      { variables: { period: PERIOD } },
    );

    expect(body.data.transactions.totalSpent).toEqual(
      body.data.spendingSummary.totalSpent,
    );
    expect(body.data.transactions.totalIncome).toEqual(
      body.data.spendingSummary.totalIncome,
    );
  });

  it("pages on with the end cursor", async () => {
    const { query } = setup();
    const first = await query(TRANSACTIONS_QUERY, {
      variables: { period: PERIOD, first: 10 },
    });
    const second = await query(TRANSACTIONS_QUERY, {
      variables: {
        period: PERIOD,
        first: 10,
        after: first.body.data.transactions.pageInfo.endCursor,
      },
    });

    const ids = [first, second].flatMap(({ body }) =>
      body.data.transactions.edges.map(
        (edge: { node: { id: string } }) => edge.node.id,
      ),
    );
    expect(ids).toHaveLength(20);
    expect(new Set(ids).size).toBe(20);
    expect(second.body.data.transactions.pageInfo.hasPreviousPage).toBe(true);
  });

  it("filters and sorts", async () => {
    const { body } = await setup().query(TRANSACTIONS_QUERY, {
      variables: {
        period: PERIOD,
        filter: { direction: "CREDIT" },
        sort: { field: "AMOUNT", direction: "ASC" },
      },
    });

    const { edges, totalSpent } = body.data.transactions;
    const amounts = edges.map(
      (edge: { node: { amount: { amountCents: number } } }) =>
        edge.node.amount.amountCents,
    );
    expect(edges.length).toBeGreaterThan(0);
    expect(amounts).toEqual([...amounts].sort((a, b) => a - b));
    expect(
      edges.every(
        (edge: { node: { direction: string } }) =>
          edge.node.direction === "CREDIT",
      ),
    ).toBe(true);
    expect(totalSpent.amountCents).toBe(0);
  });

  it.each([
    { after: "bm90LWEtY3Vyc29y" },
    { before: "!!!" },
    { first: 0 },
    { first: 5, last: 5 },
  ])("rejects bad paging input %o", async (variables) => {
    const { body } = await setup().query(TRANSACTIONS_QUERY, {
      variables: { period: PERIOD, ...variables },
    });

    expect(codesOf(body)).toEqual(["BAD_USER_INPUT"]);
  });

  it("rejects a period outside the data", async () => {
    const { body } = await setup().query(TRANSACTIONS_QUERY, {
      variables: { period: { month: "2020-01" } },
    });

    expect(codesOf(body)).toEqual(["BAD_USER_INPUT"]);
  });

  it("returns a transaction by ID, and null for another customer's", async () => {
    const { query } = setup();
    const list = await query(TRANSACTIONS_QUERY, {
      variables: { period: PERIOD, first: 1 },
    });
    const { id } = list.body.data.transactions.edges[0].node;
    const document = `query ($id: ID!) { transaction(id: $id) { id merchant } }`;

    const own = await query(document, { variables: { id } });
    const other = await query(document, {
      variables: { id },
      customerId: OTHER,
    });
    const missing = await query(document, { variables: { id: "tx_missing" } });

    expect(own.body.data.transaction.id).toBe(id);
    expect(other.body.data.transaction).toBeNull();
    expect(missing.body.data.transaction).toBeNull();
  });

  it("never lists another customer's transactions", async () => {
    const { query } = setup();
    const own = await query(TRANSACTIONS_QUERY, {
      variables: { period: PERIOD, first: 100 },
    });
    const other = await query(TRANSACTIONS_QUERY, {
      variables: { period: PERIOD, first: 100 },
      customerId: OTHER,
    });

    const idsOf = ({ body }: typeof own) =>
      body.data.transactions.edges.map(
        (edge: { node: { id: string } }) => edge.node.id,
      );
    const ownIds = new Set(idsOf(own));
    expect(idsOf(other).some((id: string) => ownIds.has(id))).toBe(false);
  });
});
