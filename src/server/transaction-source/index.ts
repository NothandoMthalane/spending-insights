import "server-only";
import { defaultPeriodStart, toJohannesburgDate } from "@/utils/dates";
import { buildError } from "@/utils/errors";
import { MOCK_CUSTOMERS, createMockSource } from "./mock/mock-source";
import type { DateRange, TransactionSource } from "./types";

export type * from "./types";

export const DEMO_CUSTOMERS = MOCK_CUSTOMERS.map((customer) => ({
  id: customer.id,
  name: customer.name,
  description: customer.description,
  displayName: `${customer.name} - ${customer.description}`,
}));

export const GUEST_CUSTOMER_ID = "cus_7Kq2mX9pLt";

const SLOW_CONNECTION_ID = "cus_3HdT6jZuQa";
const SERVICE_PROBLEM_ID = "cus_Pm9sL2fGkx";

const SLOW_DELAY_MS = 2_000;

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export function createTransactionSource(
  options: {
    now?: () => Date;
    wait?: (ms: number) => Promise<void>;
  } = {},
): TransactionSource {
  const now = options.now ?? (() => new Date());
  const wait = options.wait ?? sleep;
  const mock = createMockSource(now);

  async function playScenario(customerId: string, range?: DateRange) {
    if (customerId === SLOW_CONNECTION_ID) await wait(SLOW_DELAY_MS);
    if (
      customerId === SERVICE_PROBLEM_ID &&
      range &&
      range.from < defaultPeriodStart(toJohannesburgDate(now()))
    ) {
      throw buildError("SERVICE_UNAVAILABLE");
    }
  }

  return {
    async getCustomer(id) {
      await playScenario(id);
      return mock.getCustomer(id);
    },
    async getAccount(id) {
      await playScenario(id);
      return mock.getAccount(id);
    },
    async listTransactions(id, params) {
      await playScenario(id, params.range);
      return mock.listTransactions(id, params);
    },
    async getTransaction(id, txId) {
      await playScenario(id);
      return mock.getTransaction(id, txId);
    },
    listCategories: () => mock.listCategories(),
  };
}
