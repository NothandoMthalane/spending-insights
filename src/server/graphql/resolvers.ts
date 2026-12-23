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
import { getSpendingTrend } from "@/server/spending/trend";
import type { Account, Customer } from "@/server/transaction-source";
import { hasErrorCode } from "@/utils/errors";
import { buildUnauthenticatedError, type GraphQLContext } from "./context";
import { DateScalar, YearMonthScalar } from "./scalars";

// Errors the caller can act on get a code. Anything else is left to the error
// mask, which logs it and returns INTERNAL.
function mapError(error: unknown): never {
  if (
    hasErrorCode(error, "INVALID_PERIOD") ||
    hasErrorCode(error, "PERIOD_OUT_OF_RANGE") ||
    hasErrorCode(error, "INVALID_CURSOR")
  ) {
    throw new GraphQLError((error as Error).message, {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }
  // A valid session for a customer who no longer exists: signing in again
  // fixes it.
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
    // The comparison is read only when one of these is selected, so a failure
    // reading the earlier range leaves the rest of the summary working.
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
