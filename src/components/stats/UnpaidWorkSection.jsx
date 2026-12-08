import { useContext, useMemo } from "react";
import { Link } from "react-router-dom";
import { AppContext } from "../../context/AppContext";
import StatTile from "./StatTile";

/** Totals for the hours still on the Work Hours list. */
const UnpaidWorkSection = () => {
  const { hoursList, totalHours, workHoursTotalEarnings, workDayStatus, formatMoney } =
    useContext(AppContext);

  const safeHours = useMemo(
    () => (Array.isArray(hoursList) ? hoursList : []),
    [hoursList]
  );

  const work = useMemo(() => {
    const hours = safeHours.reduce((sum, i) => sum + (Number(i?.hours) || 0), 0);
    const statuses = Object.values(workDayStatus || {});

    return {
      shifts: safeHours.length,
      hours: Number.isFinite(Number(totalHours)) && Number(totalHours) > 0
        ? Number(totalHours)
        : hours,
      averageRate: hours > 0 ? workHoursTotalEarnings / hours : 0,
      averageShift: safeHours.length ? hours / safeHours.length : 0,
      daysOff: statuses.filter((s) => s === "off").length,
      vacationDays: statuses.filter((s) => s === "vacation").length,
    };
  }, [safeHours, totalHours, workHoursTotalEarnings, workDayStatus]);

  return (
    <section className="stats mt-4 mt-md-5">
      <h2 className="h5 fw-bold mb-3">
        <i className="fa-solid fa-clock me-2" aria-hidden></i>
        Unpaid work hours
      </h2>
      <p className="small opacity-75 mb-3 mt-n2">
        Hours on your Work Hours list that haven't been applied as payment yet.
      </p>

      {work.shifts === 0 &&
      work.daysOff === 0 &&
      work.vacationDays === 0 ? (
        <div className="card shadow-sm">
          <div className="card-body text-center py-4">
            <p className="mb-2">No work hours logged yet.</p>
            <Link to="/work-hours" className="btn btn-outline-primary fw-bold">
              Go to Work Hours
            </Link>
          </div>
        </div>
      ) : (
        <div className="row g-3">
          <StatTile
            icon="fa-hourglass-half"
            label="Total hours"
            value={work.hours.toFixed(2)}
          />
          <StatTile
            icon="fa-euro-sign"
            label="Total earnings"
            value={`${formatMoney(workHoursTotalEarnings)} €`}
          />
          <StatTile
            icon="fa-list-check"
            label="Shifts logged"
            value={work.shifts}
          />
          <StatTile
            icon="fa-gauge-high"
            label="Average rate"
            value={`${formatMoney(work.averageRate)} €/h`}
          />
          <StatTile
            icon="fa-stopwatch"
            label="Average shift"
            value={`${work.averageShift.toFixed(2)} h`}
          />
          <StatTile icon="fa-bed" label="Days off" value={work.daysOff} />
          <StatTile
            icon="fa-umbrella-beach"
            label="Vacation days"
            value={work.vacationDays}
          />
        </div>
      )}
    </section>
  );
};

export default UnpaidWorkSection;
