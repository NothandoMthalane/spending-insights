const JOHANNESBURG_OFFSET_MS = 2 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const CALENDAR_DATE = /^\d{4}-\d{2}-\d{2}$/;

const pad = (value: number) => String(value).padStart(2, "0");

// Johannesburg has no daylight saving, so shifting by a fixed offset and
// reading the UTC fields gives the local wall clock.
function toLocalParts(date: Date | string) {
  const instant = typeof date === "string" ? parseInput(date) : date;
  const local = new Date(instant.getTime() + JOHANNESBURG_OFFSET_MS);
  return {
    year: local.getUTCFullYear(),
    month: local.getUTCMonth(),
    day: local.getUTCDate(),
    hours: local.getUTCHours(),
    minutes: local.getUTCMinutes(),
  };
}

function parseInput(value: string): Date {
  if (CALENDAR_DATE.test(value)) {
    return new Date(`${value}T00:00:00+02:00`);
  }
  return new Date(value);
}

export function toJohannesburgDate(date: Date): string {
  const { year, month, day } = toLocalParts(date);
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

export function formatDate(date: Date | string): string {
  const { year, month, day } = toLocalParts(date);
  return `${day} ${MONTHS[month].slice(0, 3)} ${year}`;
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
  return `${MONTHS[Number(month) - 1]} ${year}`;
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
