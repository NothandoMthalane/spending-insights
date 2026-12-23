const NBSP = "\u00A0";

const CURRENCY = { style: "currency", currency: "ZAR" } as const;

const EXACT = new Intl.NumberFormat("en-ZA", CURRENCY);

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
  const amount = `${amountCents}E-2` as Intl.StringNumericLiteral;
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

export const formatMoney = (amountCents: number) => format(EXACT, amountCents);

export const formatMoneyRounded = (amountCents: number) =>
  format(ROUNDED, amountCents);
