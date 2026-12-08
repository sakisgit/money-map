import { describe, expect, it } from "vitest";
import {
  buildTime24,
  buildTime24Draft,
  calculateHoursFromTimeRange,
  finalizeTime24,
  isCompleteTime24,
  isHourReadyForMinute,
  parseTimeToMinutes,
} from "./workHours";

describe("parseTimeToMinutes", () => {
  it("converts HH:MM to minutes from midnight", () => {
    expect(parseTimeToMinutes("00:00")).toBe(0);
    expect(parseTimeToMinutes("08:30")).toBe(510);
    expect(parseTimeToMinutes("23:59")).toBe(1439);
  });

  it("rejects invalid times", () => {
    expect(parseTimeToMinutes("")).toBeNull();
    expect(parseTimeToMinutes(null)).toBeNull();
    expect(parseTimeToMinutes("24:00")).toBeNull();
    expect(parseTimeToMinutes("12:60")).toBeNull();
    expect(parseTimeToMinutes("ab:cd")).toBeNull();
  });
});

describe("calculateHoursFromTimeRange", () => {
  it("counts a normal day shift", () => {
    expect(calculateHoursFromTimeRange("09:00", "17:00")).toBe(8);
  });

  it("counts minutes as fractions of an hour", () => {
    expect(calculateHoursFromTimeRange("09:00", "13:30")).toBe(4.5);
    expect(calculateHoursFromTimeRange("09:00", "09:20")).toBe(0.33);
  });

  it("treats an end before the start as an overnight shift", () => {
    expect(calculateHoursFromTimeRange("22:00", "06:00")).toBe(8);
    expect(calculateHoursFromTimeRange("23:30", "00:15")).toBe(0.75);
  });

  it("treats the same start and end as a full 24 hours", () => {
    expect(calculateHoursFromTimeRange("08:00", "08:00")).toBe(24);
  });

  it("returns null when a time is missing or invalid", () => {
    expect(calculateHoursFromTimeRange("", "17:00")).toBeNull();
    expect(calculateHoursFromTimeRange("09:00", "25:00")).toBeNull();
  });
});

describe("building times from the hour/minute fields", () => {
  it("pads and clamps parts", () => {
    expect(buildTime24("8", "5")).toBe("08:05");
    expect(buildTime24("30", "99")).toBe("23:59");
    expect(buildTime24("", "")).toBe("");
  });

  it("previews a draft only once the hour is typed", () => {
    expect(buildTime24Draft("", "30")).toBe("");
    expect(buildTime24Draft("9", "")).toBe("09:00");
  });

  it("finalizes typed parts over the committed value", () => {
    expect(finalizeTime24("10:00", "", "")).toBe("10:00");
    expect(finalizeTime24("10:00", "7", "")).toBe("07:00");
    expect(isCompleteTime24(finalizeTime24("", "", ""))).toBe(false);
  });

  it("moves to minutes after a full hour", () => {
    expect(isHourReadyForMinute("1")).toBe(false);
    expect(isHourReadyForMinute("2")).toBe(false);
    expect(isHourReadyForMinute("3")).toBe(true);
    expect(isHourReadyForMinute("18")).toBe(true);
  });
});
