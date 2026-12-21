const DAY_MS = 24 * 60 * 60 * 1000;

const CALENDAR_DATE = /^\d{4}-\d{2}-\d{2}$/;

// Intl supplies the numbers only; the strings are built by hand so the output
// can't change with a runtime's locale data (en-GB now writes "Sept").
const JOHANNESBURG_PARTS = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Johannesburg",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  hourCycle: "h23",
});

const MONTH_NAME = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  month: "long",
});

const pad = (value: number) => String(value).padStart(2, "0");

// month is 1 to 12.
const monthName = (month: number) =>
  MONTH_NAME.format(Date.UTC(2000, month - 1, 1));

// A calendar date is already a Johannesburg day, so it's read as written.
function toLocalParts(date: Date | string) {
  if (typeof date === "string" && CALENDAR_DATE.test(date)) {
    return {
      year: Number(date.slice(0, 4)),
      month: Number(date.slice(5, 7)),
      day: Number(date.slice(8, 10)),
      hours: 0,
      minutes: 0,
    };
  }
  const parts = JOHANNESBURG_PARTS.formatToParts(new Date(date));
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    hours: read("hour"),
    minutes: read("minute"),
  };
}

export function toJohannesburgDate(date: Date): string {
  const { year, month, day } = toLocalParts(date);
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function formatDate(date: Date | string): string {
  const { year, month, day } = toLocalParts(date);
  return `${day} ${monthName(month).slice(0, 3)} ${year}`;
}

export function formatDateTime(date: Date | string): string {
  const { hours, minutes } = toLocalParts(date);
  return `${formatDate(date)} at ${pad(hours)}:${pad(minutes)}`;
}

export function formatDateRange(from: string, to: string): string {
  return `${formatDate(from)} to ${formatDate(to)}`;
}

export function formatMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split("-");
  return `${monthName(Number(month))} ${year}`;
}

export function formatShortMonth(yearMonth: string): string {
  return monthName(Number(yearMonth.slice(5, 7))).slice(0, 3);
}

export function startOfMonth(date: string): string {
  return `${date.slice(0, 7)}-01`;
}

// The period the app opens on: this month from the 8th onwards. Up to and
// including the 7th, last month, so early in a month there's enough to see.
export function defaultPeriodStart(today: string): string {
  if (Number(today.slice(8, 10)) >= 8) return startOfMonth(today);
  return startOfMonth(addDays(startOfMonth(today), -1));
}

export function addDays(date: string, days: number): string {
  const shifted = new Date(
    new Date(`${date}T00:00:00Z`).getTime() + days * DAY_MS,
  );
  return shifted.toISOString().slice(0, 10);
}

const YEAR_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

// Rejects dates that roll over, such as 2026-02-30, as well as bad formats.
export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !CALENDAR_DATE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  // An impossible month gives an invalid Date, whose toISOString throws.
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === value;
}

export function isYearMonth(value: unknown): value is string {
  return typeof value === "string" && YEAR_MONTH.test(value);
}

// yearMonth is YYYY-MM.
export function addMonths(yearMonth: string, months: number): string {
  const index =
    Number(yearMonth.slice(0, 4)) * 12 +
    Number(yearMonth.slice(5, 7)) -
    1 +
    months;
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`;
}

export function lastDayOfMonth(yearMonth: string): string {
  return addDays(`${addMonths(yearMonth, 1)}-01`, -1);
}

// Both ends included.
export function countDays(from: string, to: string): number {
  const span =
    new Date(`${to}T00:00:00Z`).getTime() -
    new Date(`${from}T00:00:00Z`).getTime();
  return span / DAY_MS + 1;
}

// Calendar dates in YYYY-MM-DD order compare correctly as strings.
export const earlier = (a: string, b: string) => (a < b ? a : b);
export const later = (a: string, b: string) => (a > b ? a : b);
