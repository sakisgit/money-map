import { beforeEach, describe, expect, it } from "vitest";
import {
  buildWorkMonths,
  getArchivedMonths,
  migrateDayStatuses,
  readWorkArchive,
  summarizeMonth,
  sumMonths,
  syncWorkArchive,
} from "./workArchive";

const entry = (id, dateKey, hours, rate = 10, extra = {}) => ({ id, dateKey, hours, rate, ...extra });

beforeEach(() => localStorage.clear());

describe("summarizeMonth", () => {
  it("adds up hours and pay, each shift at its own rate", () => {
    const hours = [entry(1, "2026-11-02", 8, 10), entry(2, "2026-11-03", 4.5, 12)];
    const s = summarizeMonth(hours, {});
    expect(s.totalHours).toBe(12.5);
    expect(s.earnings).toBe(8 * 10 + 4.5 * 12);
    expect(s.shifts).toBe(2);
  });

  it("counts a split shift as one worked day and leaves paid vacation out", () => {
    const hours = [
      entry(1, "2026-11-02", 4),
      entry(2, "2026-11-02", 4),
      entry(3, "2026-11-04", 8, 10, { paidVacation: true }),
    ];
    expect(summarizeMonth(hours, {}).workedDays).toBe(1);
  });

  it("counts days off and vacation days", () => {
    const s = summarizeMonth([], { "2026-11-01": "off", "2026-11-02": "off", "2026-11-03": "vacation" });
    expect(s.daysOff).toBe(2);
    expect(s.vacationDays).toBe(1);
  });

  it("treats missing numbers as zero", () => {
    expect(summarizeMonth([{ id: 1, dateKey: "2026-11-01" }], {}).earnings).toBe(0);
  });
});

describe("syncWorkArchive", () => {
  it("keeps shifts after the live list is cleared", () => {
    syncWorkArchive([entry(1, "2026-11-02", 8)], { "2026-11-03": "off" });
    syncWorkArchive([], {});
    const archive = readWorkArchive();
    expect(archive["2026-11"].hours).toHaveLength(1);
    expect(archive["2026-11"].workDayStatus).toEqual({ "2026-11-03": "off" });
  });

  it("drops what the user deleted", () => {
    syncWorkArchive([entry(1, "2026-11-02", 8), entry(2, "2026-11-05", 6)], { "2026-11-03": "off" });
    syncWorkArchive([entry(2, "2026-11-05", 6)], {}, { ids: [1], dateKeys: ["2026-11-03"] });
    const month = readWorkArchive()["2026-11"];
    expect(month.hours.map((e) => e.id)).toEqual([2]);
    expect(month.workDayStatus).toEqual({});
  });

  it("moves a shift whose date changed to another month", () => {
    syncWorkArchive([entry(1, "2026-11-30", 8)], {});
    syncWorkArchive([entry(1, "2026-12-01", 8)], {});
    const archive = readWorkArchive();
    expect(archive["2026-11"]).toBeUndefined();
    expect(archive["2026-12"].hours).toHaveLength(1);
  });

  it("updates an edited shift instead of adding a copy", () => {
    syncWorkArchive([entry(1, "2026-11-02", 8)], {});
    syncWorkArchive([entry(1, "2026-11-02", 6)], {});
    const month = readWorkArchive()["2026-11"];
    expect(month.hours).toHaveLength(1);
    expect(month.totalHours).toBe(6);
  });
});

describe("buildWorkMonths", () => {
  it("lets live data win over the archived copy", () => {
    const archive = { "2026-11": { monthKey: "2026-11", hours: [entry(1, "2026-11-02", 8)], workDayStatus: {} } };
    const months = buildWorkMonths(archive, [entry(1, "2026-11-02", 5)], {});
    expect(months["2026-11"].hours).toHaveLength(1);
    expect(months["2026-11"].totalHours).toBe(5);
  });
});

describe("month helpers", () => {
  it("sums several months", () => {
    const total = sumMonths([
      { totalHours: 10, earnings: 100, shifts: 2, workedDays: 2, daysOff: 1, vacationDays: 0 },
      { totalHours: 5, earnings: 60, shifts: 1, workedDays: 1, daysOff: 0, vacationDays: 2 },
    ]);
    expect(total).toEqual({ totalHours: 15, earnings: 160, shifts: 3, workedDays: 3, daysOff: 1, vacationDays: 2 });
  });

  it("lists only past months, newest first", () => {
    const archive = { "2026-10": { monthKey: "2026-10" }, "2026-12": { monthKey: "2026-12" }, "2026-11": { monthKey: "2026-11" } };
    const keys = getArchivedMonths(archive, new Date(2026, 11, 8)).map((m) => m.monthKey);
    expect(keys).toEqual(["2026-11", "2026-10"]);
  });

  it("turns old holidays into days off", () => {
    expect(migrateDayStatuses({ a: "holiday", b: "vacation" })).toEqual({ a: "off", b: "vacation" });
  });
});
