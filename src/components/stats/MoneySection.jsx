import { useContext, useMemo, useRef, useState } from "react";
import Swal from "sweetalert2";
import { AppContext } from "../../context/AppContext";
import { buildSpendingSplit } from "../../utils/moneyStats";
import StatTile from "./StatTile";
import MoneyTimelineChart from "./MoneyTimelineChart";
import SpendingDonut from "./SpendingDonut";
import MonthComparisonBars from "./MonthComparisonBars";
import RecentEntries from "./RecentEntries";
import EntriesTable from "./EntriesTable";

/** Money totals, charts and entries for the chosen period. */
const MoneySection = ({ view, periodLabel, periodMoney, timeline, comparison, activeYear }) => {
  const { setIncomeItems, setLossItems, formatMoney } = useContext(AppContext);

  const money = useMemo(() => {
    const { income, loss } = periodMoney;
    const sum = (list) => list.reduce((total, i) => total + (Number(i?.amount) || 0), 0);
    const byMethod = (list, method) =>
      sum(list.filter((i) => (i?.paymentMethod || "cash") === method));
    const biggest = (list) =>
      list.reduce(
        (best, item) =>
          (Number(item?.amount) || 0) > (Number(best?.amount) || 0) ? item : best,
        null
      );
    const totalLoss = sum(loss);
    const totalIncome = sum(income);

    return {
      expenseCount: loss.length,
      incomeCount: income.length,
      totalLoss,
      totalIncome,
      averageExpense: loss.length ? totalLoss / loss.length : 0,
      averageIncome: income.length ? totalIncome / income.length : 0,
      biggestExpense: biggest(loss),
      biggestIncome: biggest(income),
      expenseCash: byMethod(loss, "cash"),
      expenseCard: byMethod(loss, "card"),
    };
  }, [periodMoney]);

  const spending = useMemo(() => buildSpendingSplit(periodMoney.loss), [periodMoney]);

  const entries = useMemo(
    () =>
      [
        ...periodMoney.loss.map((item) => ({ ...item, type: "expense" })),
        ...periodMoney.income.map((item) => ({ ...item, type: "income" })),
      ].sort((a, b) => String(b.dateKey ?? "").localeCompare(String(a.dateKey ?? ""))),
    [periodMoney]
  );

  const tableRef = useRef(null);
  const [showTable, setShowTable] = useState(false);
  const openTable = () => {
    setShowTable(true);
    window.setTimeout(
      () => tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      50
    );
  };

  const deleteEntry = async (entry) => {
    const { isConfirmed } = await Swal.fire({
      icon: "warning",
      title: `Delete "${entry.text}"?`,
      text: "This removes it from your history for good.",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      confirmButtonText: "Delete",
      cancelButtonText: "Cancel",
    });
    if (!isConfirmed) return;
    const setList = entry.type === "expense" ? setLossItems : setIncomeItems;
    setList((prev) => prev.filter((item) => item.id !== entry.id));
  };

  const cashShare =
    money.totalLoss > 0 ? (money.expenseCash / money.totalLoss) * 100 : 0;

  return (
    <section className="stats mt-4 mt-md-5">
      <div className="stats-month-topbar">
        <h2 className="h5 fw-bold mb-0">
          <i className="fa-solid fa-wallet me-2" aria-hidden></i>
          Money · {periodLabel}
        </h2>
        {money.expenseCount + money.incomeCount > 0 && (
          <button
            type="button"
            className="btn btn-sm btn-outline-primary fw-bold"
            onClick={() => (showTable ? setShowTable(false) : openTable())}
            aria-expanded={showTable}
          >
            <i className={`fa-solid ${showTable ? "fa-eye-slash" : "fa-table-list"} me-2`} aria-hidden></i>
            {showTable ? "Hide all entries" : "All entries"}
          </button>
        )}
      </div>

      {money.expenseCount === 0 && money.incomeCount === 0 ? (
        <div className="card shadow-sm">
          <div className="card-body text-center py-4">
            <p className="mb-0">
              No income or expenses recorded for {periodLabel === "All time" ? "any period yet" : periodLabel}.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="row g-3">
            <StatTile
              icon="fa-arrow-trend-down"
              label="Total expenses"
              value={`${formatMoney(money.totalLoss)} €`}
              hint={`${money.expenseCount} ${money.expenseCount === 1 ? "entry" : "entries"}`}
            />
            <StatTile
              icon="fa-arrow-trend-up"
              label="Total income"
              value={`${formatMoney(money.totalIncome)} €`}
              hint={`${money.incomeCount} ${money.incomeCount === 1 ? "entry" : "entries"}`}
            />
            <StatTile
              icon="fa-chart-simple"
              label="Average expense"
              value={`${formatMoney(money.averageExpense)} €`}
            />
            <StatTile
              icon="fa-sack-dollar"
              label="Average income"
              value={`${formatMoney(money.averageIncome)} €`}
            />
            <StatTile
              icon="fa-fire"
              label="Biggest expense"
              value={`${formatMoney(money.biggestExpense?.amount || 0)} €`}
              hint={money.biggestExpense?.text}
            />
            <StatTile
              icon="fa-trophy"
              label="Biggest income"
              value={`${formatMoney(money.biggestIncome?.amount || 0)} €`}
              hint={money.biggestIncome?.text}
            />
            <StatTile
              icon="fa-coins"
              label="Spent in cash"
              value={`${formatMoney(money.expenseCash)} €`}
              hint={`${cashShare.toFixed(0)}% of expenses`}
            />
            <StatTile
              icon="fa-credit-card"
              label="Spent by card"
              value={`${formatMoney(money.expenseCard)} €`}
              hint={`${(100 - cashShare).toFixed(0)}% of expenses`}
            />
          </div>

          <div className="row g-3 mt-1">
            <div className="col-12 col-lg-8">
              <MoneyTimelineChart
                rows={timeline}
                bucketWord={view === "month" ? "day" : "month"}
                formatMoney={formatMoney}
              />
            </div>
            <div className="col-12 col-lg-4">
              <SpendingDonut slices={spending} total={money.totalLoss} formatMoney={formatMoney} />
            </div>
            <div className="col-12 col-lg-8">
              <MonthComparisonBars
                rows={comparison}
                formatMoney={formatMoney}
                subtitle={
                  view === "month"
                    ? "This month and the months before it"
                    : view === "year"
                      ? `Every month of ${activeYear}`
                      : "Latest 12 months"
                }
              />
            </div>
            <div className="col-12 col-lg-4">
              <RecentEntries entries={entries} formatMoney={formatMoney} onViewAll={openTable} />
            </div>
          </div>

          {showTable && (
            <div className="mt-3">
              <EntriesTable
                ref={tableRef}
                entries={entries}
                formatMoney={formatMoney}
                onDelete={deleteEntry}
              />
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default MoneySection;
