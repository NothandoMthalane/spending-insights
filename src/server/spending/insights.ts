import "server-only";
import type {
  Category,
  TransactionSource,
} from "@/server/transaction-source/types";
import type { ResolvedPeriod } from "./periods";
import {
  isSpending,
  listCountedTransactions,
  sumCents,
  type CountedTransaction,
} from "./transactions";

const ABOUT_THE_SAME_PERCENT = 3;
const LIST_LENGTH = 3;

export type CategorySpending = {
  category: Category;
  spentCents: number;
  sharePercent: number;
  paymentCount: number;
};

export type CategoryChange = {
  category: Category;
  spentCents: number;
  previousSpentCents: number;
  changeCents: number;
  changePercent: number | null;
};

export type ChangeDirection = "UP" | "DOWN" | "SAME";

export type MainInsight = {
  direction: ChangeDirection | null;
  changeCents: number | null;
  category: Category | null;
  categoryChangeCents: number | null;
  isMainCause: boolean;
};

export type SpendingChanges = {
  main: MainInsight | null;
  biggestRises: CategoryChange[] | null;
  biggestFalls: CategoryChange[] | null;
};

export type SpendingInsights = {
  categories: CategorySpending[];
  changes: () => Promise<SpendingChanges>;
};

const percentChange = (changeCents: number, previousCents: number) =>
  previousCents === 0 ? null : (changeCents / previousCents) * 100;

const inCategory = (spending: CountedTransaction[], category: Category) =>
  spending.filter((transaction) => transaction.categoryId === category.id);

function buildCategorySpending(
  categories: Category[],
  spending: CountedTransaction[],
): CategorySpending[] {
  const totalCents = sumCents(spending);
  return categories
    .map((category) => ({
      category,
      payments: inCategory(spending, category),
    }))
    .filter(({ payments }) => payments.length > 0)
    .map(({ category, payments }) => ({
      category,
      spentCents: sumCents(payments),
      sharePercent: (sumCents(payments) / totalCents) * 100,
      paymentCount: payments.length,
    }))
    .sort((a, b) => b.spentCents - a.spentCents);
}

function buildCategoryChanges(
  categories: Category[],
  spending: CountedTransaction[],
  earlier: CountedTransaction[],
): CategoryChange[] {
  return categories.map((category) => {
    const spentCents = sumCents(inCategory(spending, category));
    const previousSpentCents = sumCents(inCategory(earlier, category));
    const changeCents = spentCents - previousSpentCents;
    return {
      category,
      spentCents,
      previousSpentCents,
      changeCents,
      changePercent: percentChange(changeCents, previousSpentCents),
    };
  });
}

function buildMainInsight(
  totalCents: number,
  previousTotalCents: number,
  rises: CategoryChange[],
  falls: CategoryChange[],
): MainInsight {
  const changeCents = totalCents - previousTotalCents;
  if (
    Math.abs(changeCents) * 100 <
    ABOUT_THE_SAME_PERCENT * previousTotalCents
  ) {
    return {
      direction: "SAME",
      changeCents,
      category: null,
      categoryChangeCents: null,
      isMainCause: false,
    };
  }
  const leader = changeCents > 0 ? rises[0] : falls[0];
  return {
    direction: changeCents > 0 ? "UP" : "DOWN",
    changeCents,
    category: leader.category,
    categoryChangeCents: leader.changeCents,
    isMainCause: 2 * Math.abs(leader.changeCents) >= Math.abs(changeCents),
  };
}

export async function getSpendingInsights(
  source: TransactionSource,
  customerId: string,
  period: ResolvedPeriod,
): Promise<SpendingInsights> {
  const [allCategories, counted] = await Promise.all([
    source.listCategories(),
    listCountedTransactions(source, customerId, period.range),
  ]);
  const spending = counted.filter(isSpending);
  const categories = buildCategorySpending(allCategories, spending);
  const { comparisonRange } = period;

  async function compare(): Promise<SpendingChanges> {
    if (!comparisonRange) {
      return {
        main:
          categories.length === 0
            ? null
            : {
                direction: null,
                changeCents: null,
                category: categories[0].category,
                categoryChangeCents: null,
                isMainCause: false,
              },
        biggestRises: null,
        biggestFalls: null,
      };
    }
    const earlier = (
      await listCountedTransactions(source, customerId, comparisonRange)
    ).filter(isSpending);
    const changes = buildCategoryChanges(allCategories, spending, earlier);
    const rises = changes
      .filter((change) => change.changeCents > 0)
      .sort((a, b) => b.changeCents - a.changeCents);
    const falls = changes
      .filter((change) => change.changeCents < 0)
      .sort((a, b) => a.changeCents - b.changeCents);
    return {
      main:
        categories.length === 0
          ? null
          : buildMainInsight(
              sumCents(spending),
              sumCents(earlier),
              rises,
              falls,
            ),
      biggestRises: rises.slice(0, LIST_LENGTH),
      biggestFalls: falls.slice(0, LIST_LENGTH),
    };
  }

  let changes: Promise<SpendingChanges> | undefined;
  return {
    categories,
    changes: () => (changes ??= compare()),
  };
}
