import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  countDays,
  earlier,
  isCalendarDate,
  isYearMonth,
  lastDayOfMonth,
  later,
  defaultPeriodStart,
  formatDate,
  formatDateRange,
  formatDateTime,
  formatMonth,
  formatShortMonth,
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

describe("formatShortMonth", () => {
  it("gives the three-letter month name", () => {
    expect(formatShortMonth("2026-12")).toBe("Dec");
    expect(formatShortMonth("2026-09")).toBe("Sep");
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

describe("isCalendarDate", () => {
  it("accepts a real date", () => {
    expect(isCalendarDate("2028-02-29")).toBe(true);
  });

  it.each([
    ["2026-02-30"],
    ["2027-02-29"],
    ["2026-13-01"],
    ["2026-1-01"],
    [""],
    [20261201],
  ])("rejects %s", (value) => {
    expect(isCalendarDate(value)).toBe(false);
  });
});

describe("isYearMonth", () => {
  it("accepts a month", () => {
    expect(isYearMonth("2026-12")).toBe(true);
  });

  it.each([["2026-00"], ["2026-13"], ["2026-1"], ["last month"], [null]])(
    "rejects %s",
    (value) => {
      expect(isYearMonth(value)).toBe(false);
    },
  );
});

describe("addMonths", () => {
  it("moves forward across the year end", () => {
    expect(addMonths("2026-11", 3)).toBe("2027-02");
  });

  it("moves back across the year end", () => {
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(addMonths("2026-12", -24)).toBe("2024-12");
  });
});

describe("lastDayOfMonth", () => {
  it("knows month lengths", () => {
    expect(lastDayOfMonth("2026-04")).toBe("2026-04-30");
    expect(lastDayOfMonth("2026-12")).toBe("2026-12-31");
  });

  it("handles February in and out of leap years", () => {
    expect(lastDayOfMonth("2028-02")).toBe("2028-02-29");
    expect(lastDayOfMonth("2027-02")).toBe("2027-02-28");
  });
});

describe("countDays", () => {
  it("includes both ends", () => {
    expect(countDays("2026-12-10", "2026-12-10")).toBe(1);
    expect(countDays("2028-02-01", "2028-03-01")).toBe(30);
  });
});

describe("earlier and later", () => {
  it("pick the earlier or later date", () => {
    expect(earlier("2026-11-30", "2026-12-01")).toBe("2026-11-30");
    expect(later("2026-11-30", "2026-12-01")).toBe("2026-12-01");
  });
});
