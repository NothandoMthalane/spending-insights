const NBSP = "\u00A0";

export function formatMoney(amountCents: number): string {
  if (!Number.isInteger(amountCents)) {
    throw new RangeError(`Expected whole cents, got ${amountCents}`);
  }
  const sign = amountCents < 0 ? "-" : "";
  const absolute = Math.abs(amountCents);
  const rands = Math.trunc(absolute / 100);
  const cents = absolute % 100;
  const grouped = String(rands).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return `${sign}R${grouped}.${String(cents).padStart(2, "0")}`;
}
