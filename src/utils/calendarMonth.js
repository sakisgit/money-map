/** Helpers for the Work Calendar: month grid, entry dates and month totals. */
import { getCurrentMonthKey } from "./dateKey";

export const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const MONTH_LABELS = [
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

export const STATUS_CLASSES = {
  work: "status-work",
  off: "status-off",
  vacation: "status-vacation",
};

export const STATUS_LABELS = {
  work: "Worked",
  off: "Rest day",
  vacation: "Vacation",
};

// Tapping a marked day moves it to the next mark; the last one clears it.
export const NEXT_STATUS = {
  off: "vacation",
  vacation: null,
};

export const monthKeyOf = (date) => getCurrentMonthKey(date);

export const monthKeyToDate = (monthKey) => {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(year, month - 1, 1);
};

export const formatHoursShort = (hours) => {
  const rounded = Math.round(hours * 100) / 100;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}h`;
};

export const toDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const parseManualDateToken = (dateToken) => {
  if (!dateToken) return null;
  const parts = dateToken.split(/[/.-]/).filter(Boolean);
  if (parts.length !== 3) return null;
  const nums = parts.map((p) => Number(p));
  if (!nums.every(Number.isFinite)) return null;
  let [a, b, y] = nums;
  if (y < 100) y += 2000;
  let month;
  let day;
  if (a > 12) {
    day = a;
    month = b;
  } else if (b > 12) {
    day = a;
    month = b;
  } else {
    day = a;
    month = b;
  }
  const manual = new Date(y, month - 1, day);
  return Number.isNaN(manual.getTime()) ? null : manual;
};

export const getEntryDate = (entry) => {
  if (entry?.dateKey) {
    const parsed = new Date(`${entry.dateKey}T00:00:00`);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  const full = entry?.fullDate;
  if (!full || typeof full !== "string") return null;

  const fallback = new Date(full);
  if (!Number.isNaN(fallback.getTime())) return fallback;

  const afterComma = full.includes(", ") ? full.split(", ").slice(1).join(", ") : full;
  const dateToken = afterComma.trim().split(/\s+/)[0];
  return parseManualDateToken(dateToken);
};

export const startOfLocalDay = (d) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const getManualStatus = (status) =>
  status === "off" || status === "vacation" ? status : null;

export const monthIndex = (d) => d.getFullYear() * 12 + d.getMonth();

/** The month's day cells, Monday first, with empty cells before the 1st. */
export const buildMonthCells = (monthCursor) => {
  const year = monthCursor.getFullYear();
  const month = monthCursor.getMonth();
  const firstDayOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7; // Monday first

  const leading = Array.from({ length: startOffset }, (_, idx) => ({
    id: `leading-${idx}`,
    inMonth: false,
    date: null,
  }));

  const monthDays = Array.from({ length: daysInMonth }, (_, idx) => {
    const date = new Date(year, month, idx + 1);
    return {
      id: toDateKey(date),
      inMonth: true,
      date,
    };
  });

  return [...leading, ...monthDays];
};

/**
 * Hours, pay, income, expenses, balance and day counts for the viewed month.
 * In the current month only days up to today count.
 */
export const buildMonthlyStats = ({ monthData, dayInfo, incomeItems, lossItems, monthCursor, now = new Date() }) => {
  const safeHoursList = monthData.hours;
  const safeIncomeItems = Array.isArray(incomeItems) ? incomeItems : [];
  const safeLossItems = Array.isArray(lossItems) ? lossItems : [];

  const targetYear = monthCursor.getFullYear();
  const targetMonth = monthCursor.getMonth();

  const todayStart = startOfLocalDay(now);
  const isViewingCurrentMonth =
    targetYear === now.getFullYear() && targetMonth === now.getMonth();

  const isInSelectedMonthUpToToday = (d) => {
    if (!d) return false;
    if (d.getFullYear() !== targetYear || d.getMonth() !== targetMonth) {
      return false;
    }
    if (isViewingCurrentMonth) {
      const dayStart = startOfLocalDay(d);
      if (dayStart > todayStart) return false;
    }
    return true;
  };

  const monthlyEntries = safeHoursList.filter((entry) => {
    const entryDate = getEntryDate(entry);
    return isInSelectedMonthUpToToday(entryDate);
  });

  const workHoursThisMonth = monthlyEntries.reduce(
    (sum, entry) => sum + (Number(entry?.hours) || 0),
    0
  );

  const workPayThisMonth = monthlyEntries.reduce(
    (sum, entry) =>
      sum + (Number(entry?.hours) || 0) * (Number(entry?.rate) || 0),
    0
  );

  const inSelectedMonth = (item) => {
    const d = getEntryDate(item);
    return isInSelectedMonthUpToToday(d);
  };

  const totalMonthListIncome = safeIncomeItems
    .filter(inSelectedMonth)
    .reduce((sum, item) => sum + (Number(item?.amount) || 0), 0);

  const totalMonthListExpenses = safeLossItems
    .filter(inSelectedMonth)
    .reduce((sum, item) => sum + (Number(item?.amount) || 0), 0);

  const monthTotalIn = workPayThisMonth + totalMonthListIncome;
  const monthNetBalance = monthTotalIn - totalMonthListExpenses;
  const expensesOverWorkPay = Math.max(0, totalMonthListExpenses - workPayThisMonth);

  let monthBalanceStatus = "zero";
  let monthBalanceLabel = "Money left";
  let monthBalanceAmount = 0;

  if (monthNetBalance > 0) {
    monthBalanceStatus = "surplus";
    monthBalanceAmount = monthNetBalance;
  } else if (monthNetBalance === 0) {
    monthBalanceStatus = "zero";
    monthBalanceAmount = 0;
  } else if (expensesOverWorkPay > 0) {
    monthBalanceStatus = "over-salary";
    monthBalanceLabel = "Spent over pay";
    monthBalanceAmount = expensesOverWorkPay;
  } else {
    monthBalanceStatus = "deficit";
    monthBalanceLabel = "Shortfall";
    monthBalanceAmount = Math.abs(monthNetBalance);
  }

  const statusValues = Object.values(dayInfo.statuses);
  const vacationDates = new Set([
    ...Object.keys(dayInfo.paidVacation),
    ...Object.entries(dayInfo.statuses)
      .filter(([, status]) => status === "vacation")
      .map(([dateKey]) => dateKey),
  ]);
  const dayCounts = {
    worked: new Set(
      monthlyEntries
        .filter((entry) => !entry?.paidVacation && entry?.dateKey)
        .map((entry) => entry.dateKey)
    ).size,
    off: statusValues.filter((status) => status === "off").length,
    vacation: vacationDates.size,
  };

  return {
    dayCounts,
    workHoursThisMonth,
    workPayThisMonth,
    totalMonthListIncome,
    totalMonthListExpenses,
    monthNetBalance,
    monthBalanceStatus,
    monthBalanceLabel,
    monthBalanceAmount,
    isViewingCurrentMonth,
  };
};
