/** Title, "Today" button and the previous / month picker / next controls. */
const CalendarMonthNav = ({
  isCurrentMonth,
  onToday,
  onPrev,
  onNext,
  canGoNext,
  viewedMonthKey,
  currentMonthKey,
  monthOptions,
  onSelectMonth,
}) => (
  <div className="calendar-topbar d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-3">
    <div className="calendar-title-row d-flex align-items-center justify-content-between gap-2">
      <h6 className="m-0 fw-bold">Work Calendar</h6>
      {!isCurrentMonth && (
        <button
          type="button"
          className="btn btn-outline-primary btn-sm calendar-today-btn"
          onClick={onToday}
          title="Back to this month"
        >
          <i className="fa-solid fa-calendar-day me-1" aria-hidden></i>
          Today
        </button>
      )}
    </div>
    <div className="calendar-month-controls d-flex align-items-center gap-2">
      <button
        type="button"
        className="btn btn-outline-secondary btn-sm calendar-nav-btn"
        onClick={onPrev}
        aria-label="Previous month"
        title="Previous month"
      >
        <i className="fa-solid fa-chevron-left"></i>
      </button>
      <select
        className="form-select form-select-sm fw-semibold calendar-month-label calendar-month-select"
        value={viewedMonthKey}
        onChange={(e) => onSelectMonth(e.target.value)}
        aria-label="Choose month"
      >
        {monthOptions.map((option) => (
          <option key={option.key} value={option.key}>
            {option.label}
            {option.hasData && option.key !== currentMonthKey ? " •" : ""}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="btn btn-outline-secondary btn-sm calendar-nav-btn"
        onClick={onNext}
        disabled={!canGoNext}
        aria-label="Next month"
        title={canGoNext ? "Next month" : "Last month you can plan"}
      >
        <i className="fa-solid fa-chevron-right"></i>
      </button>
    </div>
  </div>
);

export default CalendarMonthNav;
