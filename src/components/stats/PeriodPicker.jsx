import { formatMonthKey } from "../../utils/dateKey";
import { describeRange } from "../../utils/moneyStats";

const PERIOD_OPTIONS = [
  { value: "month", label: "Month", icon: "fa-calendar-days" },
  { value: "year", label: "Year", icon: "fa-calendar" },
  { value: "all", label: "All time", icon: "fa-infinity" },
];

/** Month / Year / All time switch, with the month or year navigation. */
const PeriodPicker = ({
  view,
  setView,
  monthKeys,
  activeKey,
  activeCursor,
  setCursor,
  currentMonthKey,
  years,
  activeYear,
  activeYearCursor,
  setYearCursor,
  currentYear,
}) => (
  <section className="stats-period card shadow-sm mt-4">
    <div className="card-body">
      <div className="stats-period__top">
        <span className="stats-period__label">
          <i className="fa-solid fa-filter me-2" aria-hidden></i>
          Showing
        </span>
        <div className="period-switch" role="group" aria-label="Period">
          {PERIOD_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`period-switch__btn${view === option.value ? " is-active" : ""}`}
              onClick={() => setView(option.value)}
              aria-pressed={view === option.value}
            >
              <i className={`fa-solid ${option.icon}`} aria-hidden></i>
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {view === "month" && (
        <div className="stats-month-nav stats-period__nav">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm calendar-nav-btn"
            onClick={() => setCursor(Math.max(0, activeCursor - 1))}
            disabled={activeCursor <= 0}
            aria-label="Previous month"
            title="Previous month"
          >
            <i className="fa-solid fa-chevron-left" aria-hidden></i>
          </button>
          <select
            className="form-select form-select-sm fw-semibold calendar-month-label calendar-month-select"
            value={activeKey}
            onChange={(e) => setCursor(monthKeys.indexOf(e.target.value))}
            aria-label="Choose month"
          >
            {[...monthKeys].reverse().map((key) => (
              <option key={key} value={key}>
                {formatMonthKey(key)}
                {key === currentMonthKey ? " (this month)" : key > currentMonthKey ? " (planned)" : ""}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm calendar-nav-btn"
            onClick={() => setCursor(Math.min(monthKeys.length - 1, activeCursor + 1))}
            disabled={activeCursor >= monthKeys.length - 1}
            aria-label="Next month"
            title="Next month"
          >
            <i className="fa-solid fa-chevron-right" aria-hidden></i>
          </button>
        </div>
      )}

      {view === "year" && (
        <div className="stats-month-nav stats-period__nav">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm calendar-nav-btn"
            onClick={() => setYearCursor(Math.max(0, activeYearCursor - 1))}
            disabled={activeYearCursor <= 0}
            aria-label="Previous year"
            title="Previous year"
          >
            <i className="fa-solid fa-chevron-left" aria-hidden></i>
          </button>
          <span className="fw-semibold calendar-month-label">
            {activeYear}
            {activeYear === currentYear && (
              <span className="stats-month-badge">This year</span>
            )}
          </span>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm calendar-nav-btn"
            onClick={() => setYearCursor(Math.min(years.length - 1, activeYearCursor + 1))}
            disabled={activeYearCursor >= years.length - 1}
            aria-label="Next year"
            title="Next year"
          >
            <i className="fa-solid fa-chevron-right" aria-hidden></i>
          </button>
        </div>
      )}

      {view === "all" && (
        <p className="stats-period__range mb-0">
          {describeRange(monthKeys)} · {monthKeys.length}{" "}
          {monthKeys.length === 1 ? "month" : "months"}
        </p>
      )}
    </div>
  </section>
);

export default PeriodPicker;
