import "server-only";

export const typeDefs = /* GraphQL */ `
  "A calendar date in Africa/Johannesburg, as YYYY-MM-DD."
  scalar Date
  "A calendar month, as YYYY-MM."
  scalar YearMonth
  "An ISO 8601 date and time."
  scalar DateTime

  "Money as integer cents, never floats."
  type Money {
    amountCents: Int!
    currency: String!
  }

  "Both ends included."
  type DateRange {
    from: Date!
    to: Date!
  }

  input DateRangeInput {
    from: Date!
    to: Date!
  }

  "Full calendar months before the current one."
  enum RangePreset {
    LAST_3_MONTHS
    LAST_12_MONTHS
  }

  "Exactly one field must be set."
  input PeriodInput @oneOf {
    month: YearMonth
    range: RangePreset
    custom: DateRangeInput
  }

  type Customer {
    id: ID!
    displayName: String!
    "A short description, for example, slow connection."
    description: String!
    account: Account!
  }

  type Account {
    id: ID!
    "For example, Main Account."
    name: String!
    "Includes pending transactions."
    availableBalance: Money!
    "Leaves out pending transactions."
    currentBalance: Money!
    "Dates the account has data for. Limits the month bar and calendar."
    availableRange: DateRange!
  }

  type Category {
    id: ID!
    name: String!
  }

  type ResolvedPeriod {
    "Set when the period is a single month."
    month: YearMonth
    range: DateRange!
    "Null when there is no earlier data to compare."
    comparisonRange: DateRange
  }

  "Spending is debits and income is credits. Declined transactions never count."
  type SpendingSummary {
    "This field and the two below are null when there is no earlier data to compare."
    previousTotal: Money
    change: Money
    "Also null when the comparison period had no spending."
    changePercent: Float
    totalSpent: Money!
    totalIncome: Money!
    averageDailySpend: Money!
    paymentCount: Int!
  }

  "Daily up to 31 days, weekly (from Monday) up to 92 days, monthly beyond."
  enum Granularity {
    DAY
    WEEK
    MONTH
  }

  "Both ends included. The first and last are cut to the period's edges."
  type SpendingPoint {
    from: Date!
    to: Date!
    spent: Money!
  }

  type SpendingTrend {
    granularity: Granularity!
    "Oldest first. Adds up to the summary's totalSpent."
    points: [SpendingPoint!]!
  }

  type CategorySpending {
    category: Category!
    spent: Money!
    "Of the period's spending, unrounded."
    sharePercent: Float!
    paymentCount: Int!
  }

  type CategoryChange {
    category: Category!
    spent: Money!
    previousSpent: Money!
    "Positive when spending rose."
    change: Money!
    "Null when nothing was spent in the comparison range."
    changePercent: Float
  }

  "SAME when the total moved by less than 3%."
  enum ChangeDirection {
    UP
    DOWN
    SAME
  }

  type MainInsight {
    "This field and change are null when there is no earlier data to compare."
    direction: ChangeDirection
    "Positive when spending rose."
    change: Money
    """
    The category that moved most in the same direction, or the largest
    category when there is no earlier data. Null when SAME.
    """
    category: Category
    "Null when SAME or when there is no earlier data."
    categoryChange: Money
    "True when the category is at least half of the change."
    isMainCause: Boolean!
  }

  type SpendingInsights {
    "Categories with spending, largest first. Adds up to the summary's totalSpent."
    categories: [CategorySpending!]!
    "Null when nothing was spent in the period."
    main: MainInsight
    "At most three, biggest first. Null when there is no earlier data to compare."
    biggestRises: [CategoryChange!]
    biggestFalls: [CategoryChange!]
  }

  enum TransactionDirection {
    DEBIT
    CREDIT
  }

  enum TransactionType {
    CARD_PURCHASE
    DEBIT_ORDER
    TRANSFER
    FEE
    SALARY
  }

  "Declined means the money never moved. The only reason is insufficient funds."
  enum TransactionStatus {
    COMPLETED
    PENDING
    DECLINED
  }

  type Transaction {
    id: ID!
    type: TransactionType!
    accountName: String!
    occurredAt: DateTime!
    "Null while the transaction is pending."
    postedOn: Date
    merchant: String!
    description: String!
    longDescription: String!
    category: Category!
    amount: Money!
    direction: TransactionDirection!
    status: TransactionStatus!
  }

  input TransactionFilter {
    "Matches part of the merchant name, ignoring case."
    search: String
    categoryId: ID
    direction: TransactionDirection
  }

  enum TransactionSortField {
    DATE
    AMOUNT
  }

  enum SortDirection {
    ASC
    DESC
  }

  input TransactionSort {
    field: TransactionSortField!
    direction: SortDirection!
  }

  type PageInfo {
    startCursor: String
    endCursor: String
    hasNextPage: Boolean!
    hasPreviousPage: Boolean!
  }

  type TransactionEdge {
    cursor: String!
    node: Transaction!
  }

  "Declined transactions are listed but never added to the totals."
  type TransactionConnection {
    edges: [TransactionEdge!]!
    pageInfo: PageInfo!
    "Every match, not just this page."
    totalCount: Int!
    "Across every match."
    totalSpent: Money!
    totalIncome: Money!
  }

  "Leave out period to get the default."
  type Query {
    me: Customer!
    categories: [Category!]!
    period(period: PeriodInput): ResolvedPeriod!
    spendingSummary(period: PeriodInput): SpendingSummary!
    spendingTrend(period: PeriodInput): SpendingTrend!
    spendingInsights(period: PeriodInput): SpendingInsights!
    "Null when the transaction doesn't exist for this customer."
    transaction(id: ID!): Transaction
    """
    Newest first unless sorted. Ties break on ID so paging is stable.
    A page holds 25 by default and at most 100.
    """
    transactions(
      period: PeriodInput
      filter: TransactionFilter
      sort: TransactionSort
      first: Int
      after: String
      last: Int
      before: String
    ): TransactionConnection!
  }
`;
