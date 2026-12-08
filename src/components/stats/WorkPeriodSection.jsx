import { Link } from "react-router-dom";

const MonthRow = ({ icon, label, value }) => (
  <li>
    <i className={`fa-solid ${icon}`} aria-hidden></i>
    <span>{label}</span>
    <strong>{value}</strong>
  </li>
);

const PeriodRows = ({ totals, formatMoney, withAverage = false }) => (
  <ul className="archived-month__list">
    <MonthRow
      icon="fa-hourglass-half"
      label="Hours worked"
      value={`${totals.totalHours.toFixed(2)} h`}
    />
    <MonthRow
      icon="fa-euro-sign"
      label="Earnings"
      value={`${formatMoney(totals.earnings)} €`}
    />
    <MonthRow icon="fa-list-check" label="Shifts" value={totals.shifts} />
    <MonthRow icon="fa-briefcase" label="Days worked" value={totals.workedDays} />
    {withAverage && (
      <MonthRow
        icon="fa-stopwatch"
        label="Average shift"
        value={`${totals.averageShift.toFixed(2)} h`}
      />
    )}
    <MonthRow icon="fa-bed" label="Rest days" value={totals.daysOff} />
    <MonthRow icon="fa-umbrella-beach" label="Vacation days" value={totals.vacationDays} />
  </ul>
);

/** Work totals (from the saved months) for the chosen period. */
const WorkPeriodSection = ({ view, periodLabel, workTotals, formatMoney }) => (
  <section className="stats mt-4 mt-md-5">
    <h2 className="h5 fw-bold mb-3">
      <i className="fa-solid fa-calendar-check me-2" aria-hidden></i>
      Work · {periodLabel}
    </h2>

    {workTotals.monthCount === 0 ? (
      <div className="card shadow-sm">
        <div className="card-body text-center py-4">
          <p className="mb-2">No work recorded for {periodLabel === "All time" ? "any period yet" : periodLabel}.</p>
          <Link to="/work-hours" className="btn btn-outline-primary fw-bold">
            Go to Work Hours
          </Link>
        </div>
      </div>
    ) : (
      <div className="card shadow-sm archived-month">
        <div className="card-body">
          {view !== "month" && (
            <p className="small opacity-75 mb-3">
              {workTotals.range} · {workTotals.monthCount}{" "}
              {workTotals.monthCount === 1 ? "month" : "months"} with work data
            </p>
          )}
          <PeriodRows
            totals={workTotals}
            formatMoney={formatMoney}
            withAverage={view !== "month"}
          />
        </div>
      </div>
    )}
  </section>
);

export default WorkPeriodSection;
