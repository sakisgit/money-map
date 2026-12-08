import { describe, expect, it } from "vitest";
import {
  findOverlappingShift,
  getRestDayBlockReason,
  getShiftConflictType,
  getWorkHoursBlockReason,
  getWorkShiftsForDate,
} from "./workDayConflicts";

const DAY = "2026-12-08";
const shift = (id, startTime, endTime, hours, extra = {}) => ({
  id,
  dateKey: DAY,
  startTime,
  endTime,
  hours,
  ...extra,
});

describe("getShiftConflictType", () => {
  it("has no conflict on an empty day", () => {
    expect(getShiftConflictType([], DAY, { hours: 8, startTime: "09:00", endTime: "17:00" })).toBeNull();
  });

  it("flags the same hours twice as a duplicate", () => {
    const list = [shift(1, "09:00", "17:00", 8)];
    expect(getShiftConflictType(list, DAY, { hours: 8, startTime: "09:00", endTime: "17:00" })).toBe("duplicate");
  });

  it("asks about a split shift for different hours", () => {
    const list = [shift(1, "08:00", "12:00", 4)];
    expect(getShiftConflictType(list, DAY, { hours: 3, startTime: "17:00", endTime: "20:00" })).toBe("split-shift");
  });

  it("asks about a split shift when both parts are the same length", () => {
    // 08–12 and 17–21 are both 4 hours but are different shifts.
    const list = [shift(1, "08:00", "12:00", 4)];
    expect(getShiftConflictType(list, DAY, { hours: 4, startTime: "17:00", endTime: "21:00" })).toBe("split-shift");
  });

  it("compares by length when an old entry has no times", () => {
    const list = [shift(1, "", "", 4)];
    expect(getShiftConflictType(list, DAY, { hours: 4, startTime: "17:00", endTime: "21:00" })).toBe("duplicate");
  });

  it("ignores the shift being edited", () => {
    const list = [shift(1, "09:00", "17:00", 8)];
    expect(getShiftConflictType(list, DAY, { hours: 8, startTime: "09:00", endTime: "17:00" }, 1)).toBeNull();
  });

  it("ignores other days and paid vacation", () => {
    const list = [
      { ...shift(1, "09:00", "17:00", 8), dateKey: "2026-12-09" },
      shift(2, "", "", 8, { paidVacation: true }),
    ];
    expect(getWorkShiftsForDate(list, DAY)).toEqual([]);
  });
});

describe("overlapping shifts", () => {
  const morning = [shift(1, "08:00", "12:00", 4)];
  const times = (startTime, endTime) => ({ startTime, endTime, hours: 1 });

  it("blocks a shift that overlaps another on the same day", () => {
    expect(getShiftConflictType(morning, DAY, times("10:00", "14:00"))).toBe("overlap");
    expect(getShiftConflictType(morning, DAY, times("09:00", "10:00"))).toBe("overlap");
    expect(getShiftConflictType(morning, DAY, times("06:00", "13:00"))).toBe("overlap");
  });

  it("allows back-to-back shifts", () => {
    expect(getShiftConflictType(morning, DAY, times("12:00", "16:00"))).toBe("split-shift");
    expect(getShiftConflictType(morning, DAY, times("06:00", "08:00"))).toBe("split-shift");
  });

  it("handles overnight shifts", () => {
    const night = [shift(1, "22:00", "06:00", 8)];
    expect(getShiftConflictType(night, DAY, times("23:00", "02:00"))).toBe("overlap");
    // 05:00–08:00 is the morning of the same day, before the night shift starts.
    expect(getShiftConflictType(night, DAY, times("05:00", "08:00"))).toBe("split-shift");
  });

  it("names the shift it overlaps", () => {
    expect(findOverlappingShift(morning, DAY, times("11:00", "15:00"))?.id).toBe(1);
  });

  it("doesn't let an edited shift overlap itself", () => {
    expect(getShiftConflictType(morning, DAY, times("09:00", "13:00"), 1)).toBeNull();
  });

  it("can't check old entries without times", () => {
    const old = [shift(1, "", "", 4)];
    expect(getShiftConflictType(old, DAY, { hours: 3, startTime: "09:00", endTime: "12:00" })).toBe("split-shift");
  });
});

describe("rest day rules", () => {
  it("blocks a rest day on a day with work hours", () => {
    const list = [shift(1, "09:00", "17:00", 8)];
    expect(getRestDayBlockReason(list, {}, DAY, "off")?.title).toBe("Work hours already logged");
  });

  it("blocks vacation on a day off, and the other way round", () => {
    expect(getRestDayBlockReason([], { [DAY]: "off" }, DAY, "vacation")).not.toBeNull();
    expect(getRestDayBlockReason([], { [DAY]: "vacation" }, DAY, "off")).not.toBeNull();
    expect(getRestDayBlockReason([], { [DAY]: "off" }, DAY, "off")).toBeNull();
  });

  it("blocks work hours on a rest day", () => {
    expect(getWorkHoursBlockReason({ [DAY]: "off" }, DAY)?.title).toBe("Day off");
    expect(getWorkHoursBlockReason({ [DAY]: "vacation" }, DAY)?.title).toBe("Vacation");
    expect(getWorkHoursBlockReason({}, DAY)).toBeNull();
  });
});
