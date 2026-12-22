const NBSP = "\u00A0";

function assertWholeCents(amountCents: number) {
  if (!Number.isInteger(amountCents)) {
    throw new RangeError(`Expected whole cents, got ${amountCents}`);
  }
}

const groupThousands = (rands: number) =>
  String(rands).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);

export function formatMoney(amountCents: number): string {
  assertWholeCents(amountCents);
  const sign = amountCents < 0 ? "-" : "";
  const absolute = Math.abs(amountCents);
  const rands = Math.trunc(absolute / 100);
  const cents = absolute % 100;
  return `${sign}R${groupThousands(rands)}.${String(cents).padStart(2, "0")}`;
}

// For totals, averages and charts. Rounds half away from zero in integer
// maths, so -R1.50 and R1.50 both move a rand further from zero.
export function formatWholeRands(amountCents: number): string {
  assertWholeCents(amountCents);
  const rands = Math.trunc((Math.abs(amountCents) + 50) / 100);
  const sign = amountCents < 0 && rands > 0 ? "-" : "";
  return `${sign}R${groupThousands(rands)}`;
}
