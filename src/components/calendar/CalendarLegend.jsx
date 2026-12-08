import { STATUS_CLASSES } from "../../utils/calendarMonth";

const LEGEND_ITEMS = [
  {
    status: "work",
    label: "Worked",
    hint: "Tap an empty day to log hours",
  },
  {
    status: "off",
    label: "Rest",
    hint: "Tap Rest in the hours dialog to mark a rest day",
  },
  {
    status: "vacation",
    label: "Vacation",
    hint: "Tap a Rest day to mark vacation",
  },
];

/** Day colors and how tapping a day works. */
const CalendarLegend = ({ isFutureMonth }) => (
  <div className="calendar-legend-wrap mb-3">
    <div className="calendar-legend" role="list" aria-label="Calendar day colors">
      {LEGEND_ITEMS.map(({ status, label, hint }) => (
        <span
          key={status}
          className="legend-item"
          role="listitem"
          title={hint}
        >
          <i className={`legend-dot ${STATUS_CLASSES[status]}`} aria-hidden></i>
          {label}
        </span>
      ))}
    </div>
    <p className="calendar-legend-note text-muted mb-0">
      <i className="fa-solid fa-info-circle calendar-legend-note__icon" aria-hidden></i>
      <span>
        {isFutureMonth
          ? "Tap a day to plan it: Rest → Vacation → clear."
          : "Tap an empty day to log hours (or tap Rest in it). Tap Rest → Vacation → clear."}
      </span>
    </p>
  </div>
);

export default CalendarLegend;
