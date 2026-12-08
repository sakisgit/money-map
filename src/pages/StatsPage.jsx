import { useContext, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AppContext } from "../context/AppContext";
import { formatMonthKey, getCurrentMonthKey } from "../utils/dateKey";
import { getMoneyMonthKey } from "../utils/moneyMonth";
import { buildMoneyTimeline, buildMonthComparison, describeRange } from "../utils/moneyStats";
import { sumMonths } from "../utils/workArchive";
import PeriodPicker from "../components/stats/PeriodPicker";
import MoneySection from "../components/stats/MoneySection";
import WorkPeriodSection from "../components/stats/WorkPeriodSection";
import UnpaidWorkSection from "../components/stats/UnpaidWorkSection";

const byNewest = (a, b) =>
  String(b?.dateKey ?? "").localeCompare(String(a?.dateKey ?? ""));

const StatsPage = () => {
  const { incomeItems, lossItems, workMonths, formatMoney } = useContext(AppContext);

  const safeIncome = useMemo(
    () => (Array.isArray(incomeItems) ? incomeItems : []),
    [incomeItems]
  );
  const safeLoss = useMemo(
    () => (Array.isArray(lossItems) ? lossItems : []),
    [lossItems]
  );

  const currentMonthKey = getCurrentMonthKey();
  const currentYear = currentMonthKey.slice(0, 4);

  // Every month with work data: the saved archive overlaid with live data.
  const months = useMemo(() => workMonths || {}, [workMonths]);

  // Every month with anything recorded: work, expenses or income.
  const monthKeys = useMemo(() => {
    const keys = new Set(Object.keys(months));
    for (const item of [...safeIncome, ...safeLoss]) keys.add(getMoneyMonthKey(item));
    keys.add(currentMonthKey);
    return [...keys].sort();
  }, [months, safeIncome, safeLoss, currentMonthKey]);

  const years = useMemo(
    () => [...new Set(monthKeys.map((key) => key.slice(0, 4)))].sort(),
    [monthKeys]
  );

  // "month" | "year" | "all" — one period drives every section below.
  // Opens on the current month, like the Work Calendar.
  const [view, setView] = useState("month");
  const [cursor, setCursor] = useState(-1);
  const defaultCursor = Math.max(0, monthKeys.indexOf(currentMonthKey));
  const activeCursor =
    cursor < 0 || cursor > monthKeys.length - 1 ? defaultCursor : cursor;
  const activeKey = monthKeys[activeCursor] ?? currentMonthKey;

  const [yearCursor, setYearCursor] = useState(-1);
  const defaultYearCursor = Math.max(0, years.indexOf(currentYear));
  const activeYearCursor =
    yearCursor < 0 || yearCursor > years.length - 1 ? defaultYearCursor : yearCursor;
  const activeYear = years[activeYearCursor] ?? currentYear;

  const inPeriod = (monthKey) =>
    view === "month"
      ? monthKey === activeKey
      : view === "year"
        ? monthKey.startsWith(`${activeYear}-`)
        : true;

  const periodLabel =
    view === "month"
      ? formatMonthKey(activeKey)
      : view === "year"
        ? activeYear
        : "All time";

  const periodMoney = useMemo(() => {
    const pick = (list) =>
      list
        .filter((item) => {
          const key = getMoneyMonthKey(item);
          return view === "month"
            ? key === activeKey
            : view === "year"
              ? key.startsWith(`${activeYear}-`)
              : true;
        })
        .sort(byNewest);
    return { income: pick(safeIncome), loss: pick(safeLoss) };
  }, [safeIncome, safeLoss, view, activeKey, activeYear]);

  const workTotals = useMemo(() => {
    const keys = Object.keys(months).filter(inPeriod).sort();
    const totals = sumMonths(keys.map((key) => months[key]));
    return {
      ...totals,
      monthCount: keys.length,
      range: describeRange(keys),
      averageShift: totals.shifts ? totals.totalHours / totals.shifts : 0,
    };
    // inPeriod only reads view/activeKey/activeYear.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [months, view, activeKey, activeYear]);

  // --- Charts and the entries table (same period as everything else) ---
  const timeline = useMemo(
    () =>
      buildMoneyTimeline({
        income: periodMoney.income,
        loss: periodMoney.loss,
        view,
        monthKey: activeKey,
        year: activeYear,
        monthKeys,
      }),
    [periodMoney, view, activeKey, activeYear, monthKeys]
  );

  // Month view compares the chosen month with up to 5 before it; Year and
  // All time compare every month in range (latest 12 for All time).
  const comparisonKeys = useMemo(() => {
    if (view === "month") {
      const i = monthKeys.indexOf(activeKey);
      return monthKeys.slice(Math.max(0, i - 5), i + 1);
    }
    if (view === "year") return monthKeys.filter((key) => key.startsWith(`${activeYear}-`));
    return monthKeys.slice(-12);
  }, [view, monthKeys, activeKey, activeYear]);

  const comparison = useMemo(
    () => buildMonthComparison(safeIncome, safeLoss, comparisonKeys),
    [safeIncome, safeLoss, comparisonKeys]
  );

  return (
    <div className="container page-content my-4 my-md-5">
      <h1 className="h3 fw-bold text-center mb-1">All Stats</h1>
      <p className="text-center fs-6 mb-4">
        A detailed breakdown of your money entries and your work data.
      </p>

      {/* Period: drives every section below */}
      <PeriodPicker
        view={view}
        setView={setView}
        monthKeys={monthKeys}
        activeKey={activeKey}
        activeCursor={activeCursor}
        setCursor={setCursor}
        currentMonthKey={currentMonthKey}
        years={years}
        activeYear={activeYear}
        activeYearCursor={activeYearCursor}
        setYearCursor={setYearCursor}
        currentYear={currentYear}
      />

      <MoneySection
        view={view}
        periodLabel={periodLabel}
        periodMoney={periodMoney}
        timeline={timeline}
        comparison={comparison}
        activeYear={activeYear}
      />

      <WorkPeriodSection
        view={view}
        periodLabel={periodLabel}
        workTotals={workTotals}
        formatMoney={formatMoney}
      />

      <UnpaidWorkSection />

      <div className="text-center mt-4 mb-3">
        <Link to="/" className="btn btn-outline-primary fw-bold px-4 py-2 rounded-3">
          <i className="fa-solid fa-arrow-left me-2" aria-hidden></i>
          Back to Home
        </Link>
      </div>
    </div>
  );
};

export default StatsPage;
