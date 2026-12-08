import { describe, expect, it } from "vitest";
import { buildMonthComparison, buildMoneyTimeline, buildSpendingSplit, niceMax, toCumulative } from "./moneyStats";
import { filterCurrentMonth, getMoneyMonthKey } from "./moneyMonth";

const TODAY = new Date(2026, 11, 8);
const item = (dateKey, amount, text = "x") => ({ dateKey, amount, text });

describe("money month", () => {
  it("puts an entry in the month of its date", () => {
    expect(getMoneyMonthKey(item("2026-11-30", 5), TODAY)).toBe("2026-11");
  });

  it("puts old entries without a date in the current month", () => {
    expect(getMoneyMonthKey({ amount: 5 }, TODAY)).toBe("2026-12");
  });

  it("keeps only this month's entries", () => {
    const items = [item("2026-12-01", 1), item("2026-11-30", 2), { amount: 3 }];
    expect(filterCurrentMonth(items, TODAY).map((i) => i.amount)).toEqual([1, 3]);
  });
});

describe("buildMoneyTimeline", () => {
  it("has one bucket per day up to today in the current month", () => {
    const rows = buildMoneyTimeline({
      income: [item("2026-12-02", 100)],
      loss: [item("2026-12-02", 30), item("2026-12-05", "12.5")],
      view: "month",
      monthKey: "2026-12",
      today: TODAY,
    });
    expect(rows).toHaveLength(8);
    expect(rows[1]).toMatchObject({ income: 100, expense: 30 });
    expect(rows[4].expense).toBe(12.5);
  });

  it("shows every day of a past month", () => {
    const rows = buildMoneyTimeline({ income: [], loss: [], view: "month", monthKey: "2026-02", today: TODAY });
    expect(rows).toHaveLength(28);
  });

  it("groups by month in the year view", () => {
    const rows = buildMoneyTimeline({
      income: [item("2026-01-10", 50), item("2026-01-20", 50), item("2025-12-31", 999)],
      loss: [],
      view: "year",
      year: 2026,
      today: TODAY,
    });
    expect(rows).toHaveLength(12);
    expect(rows[0].income).toBe(100);
  });

  it("fills empty months between the first and last in the all-time view", () => {
    const rows = buildMoneyTimeline({
      income: [item("2025-11-01", 1)],
      loss: [],
      view: "all",
      monthKeys: ["2025-11", "2026-02"],
      today: TODAY,
    });
    expect(rows.map((r) => r.key)).toEqual(["2025-11", "2025-12", "2026-01", "2026-02"]);
  });
});

describe("chart helpers", () => {
  it("adds up running totals", () => {
    const rows = toCumulative([{ income: 10, expense: 5 }, { income: 0, expense: 5 }, { income: 20, expense: 0 }]);
    expect(rows.map((r) => [r.income, r.expense])).toEqual([[10, 5], [10, 10], [30, 10]]);
  });

  it("groups spending by name and folds the rest into Other", () => {
    const loss = [
      item("", 10, "Coffee"), item("", 5, "coffee "), item("", 50, "Rent"),
      item("", 1, "A"), item("", 2, "B"), item("", 3, "C"), item("", 4, "D"),
    ];
    const split = buildSpendingSplit(loss, 3);
    expect(split[0]).toMatchObject({ name: "Rent", total: 50 });
    expect(split[1]).toMatchObject({ name: "Coffee", total: 15, count: 2 });
    expect(split[3]).toMatchObject({ name: "Other (3)", total: 6, isOther: true });
  });

  it("compares income and expenses per month", () => {
    const rows = buildMonthComparison([item("2026-11-01", 100)], [item("2026-11-05", 40)], ["2026-11", "2026-12"]);
    expect(rows[0]).toMatchObject({ income: 100, expense: 40 });
    expect(rows[1]).toMatchObject({ income: 0, expense: 0 });
  });

  it("rounds the axis up to an even step", () => {
    expect(niceMax(0)).toBe(4);
    expect(niceMax(95)).toBe(100);
    expect(niceMax(130)).toBe(200);
  });
});
