import "server-only";
import { GraphQLError, GraphQLScalarType, Kind } from "graphql";
import { isCalendarDate, isYearMonth } from "@/utils/dates";

function buildStringScalar(
  name: string,
  description: string,
  isValid: (value: string) => boolean,
) {
  const parse = (value: unknown): string => {
    if (typeof value === "string" && isValid(value)) return value;
    throw new GraphQLError(`${name} must be ${description}`, {
      extensions: { code: "BAD_USER_INPUT" },
    });
  };

  return new GraphQLScalarType({
    name,
    serialize: parse,
    parseValue: parse,
    parseLiteral: (ast) =>
      parse(ast.kind === Kind.STRING ? ast.value : undefined),
  });
}

export const DateScalar = buildStringScalar(
  "Date",
  "YYYY-MM-DD",
  isCalendarDate,
);

export const YearMonthScalar = buildStringScalar(
  "YearMonth",
  "YYYY-MM",
  isYearMonth,
);

export const DateTimeScalar = buildStringScalar(
  "DateTime",
  "an ISO 8601 date and time",
  (value) => !Number.isNaN(Date.parse(value)),
);
