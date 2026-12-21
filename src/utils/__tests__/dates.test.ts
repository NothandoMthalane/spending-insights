import { describe, expect, it } from "vitest";
import {
  addDays,
  defaultPeriodStart,
  formatDate,
  formatDateRange,
  formatDateTime,
  formatMonth,
  startOfMonth,
  toJohannesburgDate,
} from "../dates";

describe("formatDate", () => {
  it("formats a calendar date", () => {
    expect(formatDate("2026-12-17")).toBe("17 Dec 2026");
  });

  it("uses the Johannesburg day for an instant", () => {
    expect(formatDate(new Date("2026-12-31T22:30:00Z"))).toBe("1 Jan 2027");
  });

  it("accepts an ISO date-time", () => {
    expect(formatDate("2026-12-17T23:30:00Z")).toBe("18 Dec 2026");
  });

  it("shortens every month to three letters", () => {
    expect(formatDate("2026-09-17")).toBe("17 Sep 2026");
  });
});

describe("formatDateTime", () => {
  it("shows the Johannesburg time", () => {
    expect(formatDateTime("2026-12-17T14:09:00Z")).toBe("17 Dec 2026 at 16:09");
  });

  it("shows midnight as 00", () => {
    expect(formatDateTime("2026-12-17T22:05:00Z")).toBe("18 Dec 2026 at 00:05");
  });
});

describe("formatDateRange", () => {
  it("joins two dates", () => {
    expect(formatDateRange("2026-12-01", "2026-12-17")).toBe(
      "1 Dec 2026 to 17 Dec 2026",
    );
  });
});

describe("formatMonth", () => {
  it("names the month", () => {
    expect(formatMonth("2026-12")).toBe("December 2026");
    expect(formatMonth("2026-09")).toBe("September 2026");
  });
});

describe("toJohannesburgDate", () => {
  it("rolls over at 22:00 UTC", () => {
    expect(toJohannesburgDate(new Date("2026-11-30T22:30:00Z"))).toBe(
      "2026-12-01",
    );
    expect(toJohannesburgDate(new Date("2026-11-30T21:59:00Z"))).toBe(
      "2026-11-30",
    );
  });
});

describe("startOfMonth", () => {
  it("returns the first day", () => {
    expect(startOfMonth("2026-12-17")).toBe("2026-12-01");
  });
});

describe("defaultPeriodStart", () => {
  it("is this month from the 8th onwards", () => {
    expect(defaultPeriodStart("2026-12-08")).toBe("2026-12-01");
    expect(defaultPeriodStart("2026-12-31")).toBe("2026-12-01");
  });

  it("is last month up to and including the 7th", () => {
    expect(defaultPeriodStart("2026-12-07")).toBe("2026-11-01");
    expect(defaultPeriodStart("2027-01-05")).toBe("2026-12-01");
  });
});

describe("addDays", () => {
  it("crosses month ends", () => {
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
  });

  it("handles leap years", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });

  it("goes backwards", () => {
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});
