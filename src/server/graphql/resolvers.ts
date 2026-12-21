import "server-only";
import { GraphQLError } from "graphql";
import { resolvePeriod, type PeriodInput } from "@/server/spending/periods";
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

const toMoney = (account: Account, amountCents: number) => ({
  amountCents,
  currency: account.currency,
});

export const resolvers = {
  Date: DateScalar,
  YearMonth: YearMonthScalar,

  Query: {
    me: (_parent: unknown, _args: unknown, context: GraphQLContext) =>
      context.source.getCustomer(context.customerId).catch(mapError),

    categories: (_parent: unknown, _args: unknown, context: GraphQLContext) =>
      context.source.listCategories().catch(mapError),

    period: async (
      _parent: unknown,
      args: { period?: PeriodInput | null },
      context: GraphQLContext,
    ) => {
      try {
        const account = await context.source.getAccount(context.customerId);
        return resolvePeriod(
          args.period,
          account.availableRange,
          context.today,
        );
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
      toMoney(account, account.availableBalanceCents),
    currentBalance: (account: Account) =>
      toMoney(account, account.currentBalanceCents),
  },
};
