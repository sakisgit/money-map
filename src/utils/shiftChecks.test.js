import { describe, expect, it } from "vitest";
import { checkShift } from "./shiftChecks";

const TODAY = new Date(2026, 11, 8);
const DAY = "2026-12-05";
const base = { dateKey: DAY, hoursList: [], today: TODAY };
const titleOf = (options) => checkShift({ ...base, ...options }).error?.title;

describe("checkShift", () => {
  it("passes a normal shift and works out its hours", () => {
    expect(checkShift({ ...base, startTime: "09:00", endTime: "17:30" })).toEqual({
      shift: { startTime: "09:00", endTime: "17:30", hours: 8.5 },
      splitShift: false,
    });
  });

  it("needs both times", () => {
    expect(titleOf({ startTime: "09:00", endTime: "" })).toBe("Missing times");
  });

  it("treats the same start and end as 24 hours, not an error", () => {
    expect(checkShift({ ...base, startTime: "08:00", endTime: "08:00" }).shift.hours).toBe(24);
  });

  describe("date (when the user picks it)", () => {
    const times = { startTime: "09:00", endTime: "17:00", checkDate: true };

    it("needs a date", () => {
      expect(titleOf({ ...times, dateKey: "" })).toBe("Missing date");
    });

    it("only allows the current month", () => {
      expect(titleOf({ ...times, dateKey: "2026-11-20" })).toBe("Invalid date");
      expect(titleOf({ ...times, dateKey: "2027-01-02" })).toBe("Invalid date");
    });

    it("allows yesterday on the 1st, for an overnight shift", () => {
      const first = new Date(2026, 11, 1);
      expect(titleOf({ ...times, dateKey: "2026-11-30", today: first })).toBeUndefined();
    });

    it("isn't checked for the calendar's fixed date", () => {
      expect(titleOf({ startTime: "09:00", endTime: "17:00", dateKey: "2026-10-01" })).toBeUndefined();
    });
  });

  it("refuses a rest day only when asked to", () => {
    const options = { startTime: "09:00", endTime: "17:00", workDayStatus: { [DAY]: "off" } };
    expect(titleOf({ ...options, checkRestDay: true })).toBe("Day off");
    expect(titleOf(options)).toBeUndefined();
  });

  describe("other shifts on the day", () => {
    const hoursList = [{ id: 1, dateKey: DAY, startTime: "08:00", endTime: "12:00", hours: 4 }];

    it("refuses a duplicate", () => {
      expect(titleOf({ hoursList, startTime: "08:00", endTime: "12:00" })).toBe("Duplicate shift");
    });

    it("refuses an overlap and names the other shift", () => {
      const { error } = checkShift({ ...base, hoursList, startTime: "10:00", endTime: "14:00" });
      expect(error.title).toBe("Shifts overlap");
      expect(error.text).toContain("08:00 to 12:00");
    });

    it("names the day of a night shift that runs into this one", () => {
      const night = [{ id: 9, dateKey: "2026-12-04", startTime: "22:00", endTime: "06:00", hours: 8 }];
      const { error } = checkShift({ ...base, hoursList: night, startTime: "05:00", endTime: "09:00" });
      expect(error.title).toBe("Shifts overlap");
      expect(error.text).toContain("Friday, 04/12/2026 from 22:00 to 06:00");
    });

    it("asks about a split shift", () => {
      expect(checkShift({ ...base, hoursList, startTime: "17:00", endTime: "21:00" }).splitShift).toBe(true);
    });

    it("doesn't compare an edited shift with itself", () => {
      const result = checkShift({ ...base, hoursList, excludeId: 1, startTime: "09:00", endTime: "13:00" });
      expect(result).toMatchObject({ splitShift: false, shift: { hours: 4 } });
    });
  });
});
