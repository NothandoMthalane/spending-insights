import "server-only";

export const typeDefs = /* GraphQL */ `
  "A calendar date in Africa/Johannesburg, as YYYY-MM-DD."
  scalar Date
  "A calendar month, as YYYY-MM."
  scalar YearMonth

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

  "Leave out period to get the default."
  type Query {
    me: Customer!
    categories: [Category!]!
    period(period: PeriodInput): ResolvedPeriod!
  }
`;
