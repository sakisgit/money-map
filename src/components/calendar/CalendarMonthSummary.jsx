import { useContext } from "react";
import { Link } from "react-router-dom";
import { AppContext } from "../../context/AppContext";

/** The month's stat tiles and worked / rest / vacation day counts. */
const CalendarMonthSummary = ({ monthlyStats, isCurrentMonth, isFutureMonth }) => {
  const { formatMoney } = useContext(AppContext);

  return (
    <div className="calendar-month-summary mb-3">
      <p className="calendar-month-summary-note text-muted small mb-2 mb-md-3">
        <i className="fa-solid fa-chart-pie me-1" aria-hidden></i>
        {isCurrentMonth
          ? "Quick overview for this month"
          : isFutureMonth
            ? "Planned days for this month"
            : "Saved overview for this month"}{" "}
        — hours, pay, expenses, income, and balance.{" "}
        <Link to="/stats" className="calendar-stats-link">
          View all stats
        </Link>
      </p>
      <div className="calendar-stats-grid" role="list">
        <article className="calendar-stat-tile calendar-stat-tile--hours" role="listitem">
          <div className="calendar-stat-tile__icon-wrap" aria-hidden>
            <i className="fa-regular fa-clock"></i>
          </div>
          <div className="calendar-stat-tile__content">
            <span className="calendar-stat-tile__label">Hours worked</span>
            <span className="calendar-stat-tile__value">
              {(Number.isFinite(Number(monthlyStats.workHoursThisMonth))
                ? Number(monthlyStats.workHoursThisMonth)
                : 0
              ).toFixed(2)}
              <span className="calendar-stat-tile__unit">h</span>
            </span>
          </div>
        </article>

        <article className="calendar-stat-tile calendar-stat-tile--pay" role="listitem">
          <div className="calendar-stat-tile__icon-wrap" aria-hidden>
            <i className="fa-solid fa-briefcase"></i>
          </div>
          <div className="calendar-stat-tile__content">
            <span className="calendar-stat-tile__label">Pay from hours</span>
            <span className="calendar-stat-tile__value">
              {formatMoney(monthlyStats.workPayThisMonth)}
              <span className="calendar-stat-tile__currency">€</span>
            </span>
          </div>
        </article>

        <article className="calendar-stat-tile calendar-stat-tile--expense" role="listitem">
          <div className="calendar-stat-tile__icon-wrap" aria-hidden>
            <i className="fa-solid fa-arrow-trend-down"></i>
          </div>
          <div className="calendar-stat-tile__content">
            <span className="calendar-stat-tile__label">Total expenses</span>
            <span className="calendar-stat-tile__value">
              {formatMoney(monthlyStats.totalMonthListExpenses)}
              <span className="calendar-stat-tile__currency">€</span>
            </span>
          </div>
        </article>

        <article className="calendar-stat-tile calendar-stat-tile--income" role="listitem">
          <div className="calendar-stat-tile__icon-wrap" aria-hidden>
            <i className="fa-solid fa-arrow-trend-up"></i>
          </div>
          <div className="calendar-stat-tile__content">
            <span className="calendar-stat-tile__label">Total income</span>
            <span className="calendar-stat-tile__value">
              {formatMoney(monthlyStats.totalMonthListIncome)}
              <span className="calendar-stat-tile__currency">€</span>
            </span>
          </div>
        </article>

        <article
          className={`calendar-stat-tile calendar-stat-tile--balance calendar-stat-tile--balance-${monthlyStats.monthBalanceStatus}`}
          role="listitem"
        >
          <div className="calendar-stat-tile__icon-wrap" aria-hidden>
            <i
              className={
                monthlyStats.monthBalanceStatus === "surplus"
                  ? "fa-solid fa-piggy-bank"
                  : "fa-solid fa-triangle-exclamation"
              }
            ></i>
          </div>
          <div className="calendar-stat-tile__content">
            <span className="calendar-stat-tile__label">{monthlyStats.monthBalanceLabel}</span>
            <span
              className={`calendar-stat-tile__value calendar-stat-tile__value--${
                monthlyStats.monthBalanceStatus === "surplus" ? "positive" : "negative"
              }`}
            >
              {formatMoney(monthlyStats.monthBalanceAmount)}
              <span className="calendar-stat-tile__currency">€</span>
            </span>
          </div>
        </article>
      </div>

      <ul className="calendar-day-counts" aria-label="Days this month">
        <li className="calendar-day-count calendar-day-count--work">
          <i className="legend-dot status-work" aria-hidden></i>
          <strong>{monthlyStats.dayCounts.worked}</strong> worked
        </li>
        <li className="calendar-day-count calendar-day-count--off">
          <i className="legend-dot status-off" aria-hidden></i>
          <strong>{monthlyStats.dayCounts.off}</strong> rest
        </li>
        <li className="calendar-day-count calendar-day-count--vacation">
          <i className="legend-dot status-vacation" aria-hidden></i>
          <strong>{monthlyStats.dayCounts.vacation}</strong> vacation
        </li>
      </ul>
    </div>
  );
};

export default CalendarMonthSummary;
