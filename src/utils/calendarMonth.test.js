import { describe, expect, it } from "vitest";
import { buildMonthCells, buildMonthlyStats, formatHoursShort, getEntryDate } from "./calendarMonth";

const dayInfoOf = (hours, statuses = {}) => {
  const shifts = {};
  const paidVacation = {};
  for (const e of hours) {
    if (e.paidVacation) paidVacation[e.dateKey] = e;
    else (shifts[e.dateKey] ??= []).push(e);
  }
  return { shifts, paidVacation, statuses };
};

const statsFor = ({ hours = [], statuses = {}, income = [], loss = [], month = new Date(2026, 10, 1), now = new Date(2026, 11, 8) }) =>
  buildMonthlyStats({
    monthData: { hours, workDayStatus: statuses },
    dayInfo: dayInfoOf(hours, statuses),
    incomeItems: income,
    lossItems: loss,
    monthCursor: month,
    now,
  });

describe("buildMonthCells", () => {
  it("starts the grid on Monday", () => {
    // 1 December 2026 is a Tuesday: one empty cell before it.
    const cells = buildMonthCells(new Date(2026, 11, 1));
    expect(cells.filter((c) => !c.inMonth)).toHaveLength(1);
    expect(cells.filter((c) => c.inMonth)).toHaveLength(31);
  });
});

describe("buildMonthlyStats", () => {
  it("adds up hours, pay, income and expenses for the month", () => {
    const s = statsFor({
      hours: [{ id: 1, dateKey: "2026-11-02", hours: 8, rate: 10 }],
      income: [{ dateKey: "2026-11-05", amount: 50 }, { dateKey: "2026-10-05", amount: 999 }],
      loss: [{ dateKey: "2026-11-06", amount: 30 }],
    });
    expect(s.workHoursThisMonth).toBe(8);
    expect(s.workPayThisMonth).toBe(80);
    expect(s.totalMonthListIncome).toBe(50);
    expect(s.totalMonthListExpenses).toBe(30);
    expect(s.monthBalanceStatus).toBe("surplus");
    expect(s.monthBalanceAmount).toBe(100);
  });

  it("only counts days up to today in the current month", () => {
    const s = statsFor({
      month: new Date(2026, 11, 1),
      hours: [
        { id: 1, dateKey: "2026-12-08", hours: 4, rate: 10 },
        { id: 2, dateKey: "2026-12-09", hours: 4, rate: 10 },
      ],
    });
    expect(s.workHoursThisMonth).toBe(4);
  });

  it("shows spending over pay", () => {
    const s = statsFor({
      hours: [{ id: 1, dateKey: "2026-11-02", hours: 5, rate: 10 }],
      loss: [{ dateKey: "2026-11-06", amount: 80 }],
    });
    expect(s.monthBalanceStatus).toBe("over-salary");
    expect(s.monthBalanceAmount).toBe(30);
  });

  it("counts worked, rest and vacation days", () => {
    const s = statsFor({
      hours: [
        { id: 1, dateKey: "2026-11-02", hours: 4, rate: 10 },
        { id: 2, dateKey: "2026-11-02", hours: 4, rate: 10 },
        { id: 3, dateKey: "2026-11-10", hours: 8, rate: 10, paidVacation: true },
      ],
      statuses: { "2026-11-03": "off", "2026-11-04": "vacation" },
    });
    expect(s.dayCounts).toEqual({ worked: 1, off: 1, vacation: 2 });
  });
});

describe("small helpers", () => {
  it("formats hours for a day cell", () => {
    expect(formatHoursShort(8)).toBe("8h");
    expect(formatHoursShort(7.5)).toBe("7.5h");
  });

  it("reads an entry's date from dateKey or an old text date", () => {
    expect(getEntryDate({ dateKey: "2026-11-02" }).getDate()).toBe(2);
    expect(getEntryDate({ fullDate: "Monday, 30/06/2026" }).getMonth()).toBe(5);
  });
});
