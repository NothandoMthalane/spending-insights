// @vitest-environment node
import { Logger, MemoryLogWriter } from "@graphql-hive/logger";
import { describe, expect, it, vi } from "vitest";

import { createSession } from "@/server/auth/session";
import {
  createTransactionSource,
  type TransactionSource,
} from "@/server/transaction-source";
import { createGraphQLServer } from "../server";

vi.stubEnv("SESSION_SECRET", "test-secret-test-secret-test-secret");

const SAMPLE = "cus_7Kq2mX9pLt";
// 17 Dec 2026, mid-morning in Johannesburg.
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
    options: { variables?: object; cookie?: string | null } = {},
  ) {
    const token = await createSession(SAMPLE, NOW);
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

    // Rejected before execution, so there is no data field at all.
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
