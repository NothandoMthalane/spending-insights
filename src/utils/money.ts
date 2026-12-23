const NBSP = "\u00A0";

const CURRENCY = { style: "currency", currency: "ZAR" } as const;

const EXACT = new Intl.NumberFormat("en-ZA", CURRENCY);

// Half a rand rounds away from zero, the way people round money. A tiny
// refund that rounds to nothing shows as R0, not -R0.
const ROUNDED = new Intl.NumberFormat("en-ZA", {
  ...CURRENCY,
  maximumFractionDigits: 0,
  roundingMode: "halfExpand",
  signDisplay: "negative",
});

function format(formatter: Intl.NumberFormat, amountCents: number): string {
  if (!Number.isInteger(amountCents)) {
    throw new RangeError(`Expected whole cents, got ${amountCents}`);
  }
  // A decimal string such as "124050E-2" lets Intl divide by 100 exactly,
  // so the amount never becomes a float.
  const amount = `${amountCents}E-2` as Intl.StringNumericLiteral;
  // en-ZA writes "R 1 240,50". Our format is "R1 240.50", so drop the space
  // after the R, use a full stop before the cents and pin the separator.
  return formatter
    .formatToParts(amount)
    .map((part) => {
      if (part.type === "literal") return "";
      if (part.type === "decimal") return ".";
      if (part.type === "group") return NBSP;
      return part.value;
    })
    .join("");
}

/** Balances and single transactions: `R1 240.50`. */
export const formatMoney = (amountCents: number) => format(EXACT, amountCents);

/** Totals, averages and charts, to the nearest rand: `R1 241`. */
export const formatMoneyRounded = (amountCents: number) =>
  format(ROUNDED, amountCents);
