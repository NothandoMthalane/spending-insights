import "server-only";
import { GraphQLError } from "graphql";
import {
  getSpendingInsights,
  type CategoryChange,
  type SpendingInsights,
} from "@/server/spending/insights";
import { resolvePeriod, type PeriodInput } from "@/server/spending/periods";
import {
  getSpendingSummary,
  type SpendingSummary,
} from "@/server/spending/summary";
import {
  encodeCursor,
  getTransactionList,
  type TransactionFilter,
  type TransactionSort,
} from "@/server/spending/transaction-list";
import { getSpendingTrend } from "@/server/spending/trend";
import type {
  Account,
  Category,
  Customer,
  Transaction,
} from "@/server/transaction-source";
import { hasErrorCode } from "@/utils/errors";
import { buildUnauthenticatedError, type GraphQLContext } from "./context";
import { DateScalar, DateTimeScalar, YearMonthScalar } from "./scalars";

function mapError(error: unknown): never {
  if (
    hasErrorCode(error, "INVALID_PERIOD") ||
    hasErrorCode(error, "PERIOD_OUT_OF_RANGE") ||
    hasErrorCode(error, "INVALID_CURSOR") ||
    hasErrorCode(error, "INVALID_PAGE_SIZE")
  ) {
    throw new GraphQLError((error as Error).message, {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }
  if (hasErrorCode(error, "UNKNOWN_CUSTOMER")) {
    throw buildUnauthenticatedError();
  }
  throw error;
}

type Currency = Account["currency"];

const toMoney = (currency: Currency, amountCents: number) => ({
  amountCents,
  currency,
});

type PeriodArgs = { period?: PeriodInput | null };

type TransactionsArgs = PeriodArgs & {
  filter?: TransactionFilter | null;
  sort?: TransactionSort | null;
  first?: number | null;
  after?: string | null;
  last?: number | null;
  before?: string | null;
};

const toTransactionNode = (
  transaction: Transaction,
  account: Account,
  categories: Category[],
) => ({
  ...transaction,
  accountName: account.name,
  category: categories.find(({ id }) => id === transaction.categoryId),
  amount: toMoney(account.currency, transaction.amountCents),
});

type SummaryParent = SpendingSummary & { currency: Currency };

type InsightsParent = SpendingInsights & { currency: Currency };

const toCategoryChange = (currency: Currency, change: CategoryChange) => ({
  category: change.category,
  spent: toMoney(currency, change.spentCents),
  previousSpent: toMoney(currency, change.previousSpentCents),
  change: toMoney(currency, change.changeCents),
  changePercent: change.changePercent,
});

async function readPeriod(args: PeriodArgs, context: GraphQLContext) {
  const account = await context.source.getAccount(context.customerId);
  const period = resolvePeriod(
    args.period,
    account.availableRange,
    context.today,
  );
  return { account, period };
}

export const resolvers = {
  Date: DateScalar,
  YearMonth: YearMonthScalar,
  DateTime: DateTimeScalar,

  Query: {
    me: (_parent: unknown, _args: unknown, context: GraphQLContext) =>
      context.source.getCustomer(context.customerId).catch(mapError),

    categories: (_parent: unknown, _args: unknown, context: GraphQLContext) =>
      context.source.listCategories().catch(mapError),

    period: (_parent: unknown, args: PeriodArgs, context: GraphQLContext) =>
      readPeriod(args, context)
        .then(({ period }) => period)
        .catch(mapError),

    spendingSummary: async (
      _parent: unknown,
      args: PeriodArgs,
      context: GraphQLContext,
    ): Promise<SummaryParent> => {
      try {
        const { account, period } = await readPeriod(args, context);
        const summary = await getSpendingSummary(
          context.source,
          context.customerId,
          period,
        );
        return { ...summary, currency: account.currency };
      } catch (error) {
        return mapError(error);
      }
    },

    spendingTrend: async (
      _parent: unknown,
      args: PeriodArgs,
      context: GraphQLContext,
    ) => {
      try {
        const { account, period } = await readPeriod(args, context);
        const trend = await getSpendingTrend(
          context.source,
          context.customerId,
          period.range,
        );
        return {
          granularity: trend.granularity,
          points: trend.points.map(({ from, to, spentCents }) => ({
            from,
            to,
            spent: toMoney(account.currency, spentCents),
          })),
        };
      } catch (error) {
        return mapError(error);
      }
    },

    spendingInsights: async (
      _parent: unknown,
      args: PeriodArgs,
      context: GraphQLContext,
    ): Promise<InsightsParent> => {
      try {
        const { account, period } = await readPeriod(args, context);
        const insights = await getSpendingInsights(
          context.source,
          context.customerId,
          period,
        );
        return { ...insights, currency: account.currency };
      } catch (error) {
        return mapError(error);
      }
    },

    transaction: async (
      _parent: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) => {
      try {
        const [account, categories, transaction] = await Promise.all([
          context.source.getAccount(context.customerId),
          context.source.listCategories(),
          context.source.getTransaction(context.customerId, args.id),
        ]);
        return (
          transaction && toTransactionNode(transaction, account, categories)
        );
      } catch (error) {
        return mapError(error);
      }
    },

    transactions: async (
      _parent: unknown,
      args: TransactionsArgs,
      context: GraphQLContext,
    ) => {
      try {
        const { account, period } = await readPeriod(args, context);
        const [categories, list] = await Promise.all([
          context.source.listCategories(),
          getTransactionList(context.source, context.customerId, {
            range: period.range,
            filter: {
              search: args.filter?.search ?? undefined,
              categoryId: args.filter?.categoryId ?? undefined,
              direction: args.filter?.direction ?? undefined,
            },
            sort: args.sort ?? undefined,
            page: {
              first: args.first ?? undefined,
              after: args.after ?? undefined,
              last: args.last ?? undefined,
              before: args.before ?? undefined,
            },
          }),
        ]);
        return {
          edges: list.items.map((transaction) => ({
            cursor: encodeCursor(transaction.id),
            node: toTransactionNode(transaction, account, categories),
          })),
          pageInfo: {
            startCursor: list.startCursor,
            endCursor: list.endCursor,
            hasNextPage: list.hasNextPage,
            hasPreviousPage: list.hasPreviousPage,
          },
          totalCount: list.totalCount,
          totalSpent: toMoney(account.currency, list.totalSpentCents),
          totalIncome: toMoney(account.currency, list.totalIncomeCents),
        };
      } catch (error) {
        return mapError(error);
      }
    },
  },

  Customer: {
    account: (customer: Customer, _args: unknown, context: GraphQLContext) =>
      context.source.getAccount(customer.id).catch(mapError),
  },

  Account: {
    availableBalance: (account: Account) =>
      toMoney(account.currency, account.availableBalanceCents),
    currentBalance: (account: Account) =>
      toMoney(account.currency, account.currentBalanceCents),
  },

  SpendingSummary: {
    totalSpent: (summary: SummaryParent) =>
      toMoney(summary.currency, summary.totalSpentCents),
    totalIncome: (summary: SummaryParent) =>
      toMoney(summary.currency, summary.totalIncomeCents),
    averageDailySpend: (summary: SummaryParent) =>
      toMoney(summary.currency, summary.averageDailySpendCents),
    previousTotal: async (summary: SummaryParent) => {
      const comparison = await summary.comparison();
      return (
        comparison && toMoney(summary.currency, comparison.previousTotalCents)
      );
    },
    change: async (summary: SummaryParent) => {
      const comparison = await summary.comparison();
      return comparison && toMoney(summary.currency, comparison.changeCents);
    },
    changePercent: async (summary: SummaryParent) =>
      (await summary.comparison())?.changePercent ?? null,
  },

  SpendingInsights: {
    categories: (insights: InsightsParent) =>
      insights.categories.map((item) => ({
        category: item.category,
        spent: toMoney(insights.currency, item.spentCents),
        sharePercent: item.sharePercent,
        paymentCount: item.paymentCount,
      })),
    main: async (insights: InsightsParent) => {
      const { main } = await insights.changes();
      return (
        main && {
          direction: main.direction,
          change:
            main.changeCents === null
              ? null
              : toMoney(insights.currency, main.changeCents),
          category: main.category,
          categoryChange:
            main.categoryChangeCents === null
              ? null
              : toMoney(insights.currency, main.categoryChangeCents),
          isMainCause: main.isMainCause,
        }
      );
    },
    biggestRises: async (insights: InsightsParent) =>
      (await insights.changes()).biggestRises?.map((change) =>
        toCategoryChange(insights.currency, change),
      ) ?? null,
    biggestFalls: async (insights: InsightsParent) =>
      (await insights.changes()).biggestFalls?.map((change) =>
        toCategoryChange(insights.currency, change),
      ) ?? null,
  },
};
