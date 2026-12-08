import { useContext, useMemo, useState } from "react";
import { AppContext } from "../context/AppContext";
import Swal from "sweetalert2";
import { useToday } from "../hooks/useToday";
import { getVacationDateMax } from "../utils/dateKey";
import {
  DAY_LABELS,
  MONTH_LABELS,
  NEXT_STATUS,
  STATUS_CLASSES,
  STATUS_LABELS,
  buildMonthCells,
  buildMonthlyStats,
  formatHoursShort,
  getManualStatus,
  monthIndex,
  monthKeyOf,
  monthKeyToDate,
  toDateKey,
} from "../utils/calendarMonth";
import CalendarQuickShiftModal from "./CalendarQuickShiftModal";
import CalendarMonthNav from "./calendar/CalendarMonthNav";
import CalendarMonthSummary from "./calendar/CalendarMonthSummary";
import CalendarLegend from "./calendar/CalendarLegend";

const WorkCalendar = () => {
  const {
    hoursList,
    setHoursList,
    setWorkDayStatus,
    incomeItems,
    lossItems,
    workMonths,
    updateArchivedShift,
    removeArchivedShift,
    clearArchivedDay,
  } = useContext(AppContext);
  const { today } = useToday();
  const [quickShift, setQuickShift] = useState(null);
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const currentMonthStart = useMemo(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
    [today]
  );

  // Vacations can be planned up to two years ahead, so the
  // calendar can show those months too.
  const lastMonthStart = useMemo(() => {
    const max = new Date(`${getVacationDateMax(today)}T00:00:00`);
    return new Date(max.getFullYear(), max.getMonth(), 1);
  }, [today]);

  const canGoNext = monthIndex(monthCursor) < monthIndex(lastMonthStart);
  const viewedMonthKey = monthKeyOf(monthCursor);
  const currentMonthKey = monthKeyOf(currentMonthStart);
  const isFutureMonth = viewedMonthKey > currentMonthKey;
  const isCurrentMonth = viewedMonthKey === currentMonthKey;

  // The viewed month's shifts and marked days: archived history plus live data,
  // so a past month still shows after its hours were applied as payment.
  const monthData = useMemo(
    () => workMonths?.[viewedMonthKey] ?? { hours: [], workDayStatus: {} },
    [workMonths, viewedMonthKey]
  );

  const liveIds = useMemo(
    () =>
      new Set((Array.isArray(hoursList) ? hoursList : []).map((e) => String(e?.id))),
    [hoursList]
  );

  const dayInfo = useMemo(() => {
    const shifts = {};
    const paidVacation = {};
    for (const entry of monthData.hours) {
      if (!entry?.dateKey) continue;
      if (entry.paidVacation) paidVacation[entry.dateKey] = entry;
      else (shifts[entry.dateKey] ??= []).push(entry);
    }
    return { shifts, paidVacation, statuses: monthData.workDayStatus };
  }, [monthData]);

  const workedDays = useMemo(
    () => new Set(Object.keys(dayInfo.shifts)),
    [dayInfo]
  );

  const monthOptions = useMemo(() => {
    const knownMonths = Object.keys(workMonths || {}).sort();
    const fallbackStart = new Date(
      currentMonthStart.getFullYear(),
      currentMonthStart.getMonth() - 12,
      1
    );
    const candidates = [fallbackStart, monthCursor];
    if (knownMonths.length > 0) candidates.push(monthKeyToDate(knownMonths[0]));
    const start = candidates.reduce((a, b) => (monthIndex(a) <= monthIndex(b) ? a : b));

    const withData = new Set(knownMonths);
    const options = [];
    for (
      let d = new Date(start);
      monthIndex(d) <= monthIndex(lastMonthStart);
      d = new Date(d.getFullYear(), d.getMonth() + 1, 1)
    ) {
      const key = monthKeyOf(d);
      options.push({
        key,
        label: `${MONTH_LABELS[d.getMonth()]} ${d.getFullYear()}`,
        hasData: withData.has(key),
      });
    }
    return options.reverse();
  }, [workMonths, currentMonthStart, lastMonthStart, monthCursor]);

  const monthlyStats = useMemo(
    () => buildMonthlyStats({ monthData, dayInfo, incomeItems, lossItems, monthCursor }),
    [monthData, dayInfo, incomeItems, lossItems, monthCursor]
  );

  const cells = useMemo(() => buildMonthCells(monthCursor), [monthCursor]);

  const openQuickShift = (dateKey, entry = null) => {
    setQuickShift({ dateKey, entry });
  };

  const closeQuickShift = () => {
    setQuickShift(null);
  };

  const handleQuickShiftRest = (dateKey) => {
    closeQuickShift();
    if (!workedDays.has(dateKey)) {
      setWorkDayStatus((prev) => ({ ...prev, [dateKey]: "off" }));
    }
  };

  const handleQuickShiftSave = (savedEntry) => {
    const dateKey = savedEntry.dateKey;
    clearArchivedDay(dateKey);

    // A shift whose live copy was cleared (applied as payment) lives only in
    // the archive, so edit it there instead of re-adding it to the live list.
    if (quickShift?.entry && !liveIds.has(String(savedEntry.id))) {
      updateArchivedShift(savedEntry);
      closeQuickShift();
      return;
    }

    setHoursList((prev) => {
      const list = Array.isArray(prev) ? prev : [];
      const existingIndex = list.findIndex(
        (item) => String(item?.id) === String(savedEntry.id)
      );
      if (existingIndex >= 0) {
        return list.map((item, index) =>
          index === existingIndex ? { ...item, ...savedEntry } : item
        );
      }
      return [savedEntry, ...list];
    });
    setWorkDayStatus((prev) => {
      const next = { ...prev };
      delete next[dateKey];
      return next;
    });
    closeQuickShift();
  };

  const handleQuickShiftDelete = (entry) => {
    const dateKey = entry?.dateKey;

    if (!liveIds.has(String(entry.id))) removeArchivedShift(entry.id);
    if (dateKey) clearArchivedDay(dateKey);

    setHoursList((prev) =>
      (Array.isArray(prev) ? prev : []).filter(
        (item) => String(item?.id) !== String(entry.id)
      )
    );

    if (dateKey) {
      setWorkDayStatus((prev) => {
        const next = { ...prev };
        delete next[dateKey];
        return next;
      });
    }

    closeQuickShift();
  };

  const setDayStatus = (dateKey, status) => {
    if (status) {
      setWorkDayStatus((prev) => ({ ...prev, [dateKey]: status }));
      return;
    }
    setWorkDayStatus((prev) => {
      const next = { ...prev };
      delete next[dateKey];
      return next;
    });
    clearArchivedDay(dateKey);
  };

  const updateStatusForDate = (dateKey) => {
    if (dayInfo.paidVacation[dateKey]) {
      Swal.fire({
        icon: "info",
        title: "Paid vacation",
        text: "This day is paid vacation. Remove it from the Work Hours list to change its status here.",
        confirmButtonText: "OK",
      });
      return;
    }

    const manualStatus = getManualStatus(dayInfo.statuses[dateKey]);
    const shiftsOnDay = dayInfo.shifts[dateKey] ?? [];

    if (shiftsOnDay.length > 0) {
      openQuickShift(dateKey, shiftsOnDay[0]);
      return;
    }

    if (manualStatus) {
      setDayStatus(dateKey, NEXT_STATUS[manualStatus]);
      return;
    }

    // Future months can't have worked hours yet — plan days off instead.
    if (isFutureMonth) {
      setDayStatus(dateKey, "off");
      return;
    }

    openQuickShift(dateKey);
  };

  const getStatusForDate = (dateKey) => {
    const manual = getManualStatus(dayInfo.statuses[dateKey]);
    if (manual === "vacation" || dayInfo.paidVacation[dateKey]) {
      return "vacation";
    }
    if (workedDays.has(dateKey)) return "work";
    if (quickShift?.dateKey === dateKey && !quickShift.entry) return "work";
    return manual ?? undefined;
  };

  const goPrevMonth = () => {
    setMonthCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const goNextMonth = () => {
    if (!canGoNext) return;
    setMonthCursor((prev) => {
      const next = new Date(prev.getFullYear(), prev.getMonth() + 1, 1);
      if (monthIndex(next) > monthIndex(lastMonthStart)) {
        return lastMonthStart;
      }
      return next;
    });
  };

  const goToMonth = (monthKey) => {
    if (monthKey) setMonthCursor(monthKeyToDate(monthKey));
  };

  return (
    <div className="card work-calendar-card shadow-sm border-0 rounded-3 p-3 p-md-4 mt-4">
      <CalendarMonthNav
        isCurrentMonth={isCurrentMonth}
        onToday={() => setMonthCursor(currentMonthStart)}
        onPrev={goPrevMonth}
        onNext={goNextMonth}
        canGoNext={canGoNext}
        viewedMonthKey={viewedMonthKey}
        currentMonthKey={currentMonthKey}
        monthOptions={monthOptions}
        onSelectMonth={goToMonth}
      />

      <CalendarMonthSummary
        monthlyStats={monthlyStats}
        isCurrentMonth={isCurrentMonth}
        isFutureMonth={isFutureMonth}
      />

      <CalendarLegend isFutureMonth={isFutureMonth} />

      {quickShift && (
        <CalendarQuickShiftModal
          dateKey={quickShift.dateKey}
          entry={quickShift.entry}
          onClose={closeQuickShift}
          onRest={() => handleQuickShiftRest(quickShift.dateKey)}
          onSave={handleQuickShiftSave}
          onDelete={handleQuickShiftDelete}
        />
      )}

      <div className="work-calendar-grid">
        {DAY_LABELS.map((day) => (
          <div key={day} className="calendar-weekday">{day}</div>
        ))}

        {cells.map((cell) => {
          if (!cell.inMonth) {
            return <div key={cell.id} className="calendar-cell empty"></div>;
          }

          const dateKey = toDateKey(cell.date);
          const status = getStatusForDate(dateKey);
          const statusClass = status ? STATUS_CLASSES[status] : "";
          const isPaidVacationDay = Boolean(dayInfo.paidVacation[dateKey]);
          const dayHours = (dayInfo.shifts[dateKey] ?? []).reduce(
            (sum, entry) => sum + (Number(entry?.hours) || 0),
            0
          );
          const isToday = dateKey === toDateKey(today);
          const statusTitle = status
            ? isPaidVacationDay
              ? "Paid vacation"
              : status === "work" && dayHours > 0
                ? `Worked ${dayHours.toFixed(2)} h`
                : STATUS_LABELS[status]
            : "No entry";

          return (
            <button
              key={cell.id}
              type="button"
              className={`calendar-cell day-cell ${statusClass}${isToday ? " is-today" : ""}`}
              onClick={() => updateStatusForDate(dateKey)}
              aria-label={`${cell.date.getDate()} ${MONTH_LABELS[monthCursor.getMonth()]} — ${statusTitle}. Tap to change.`}
              aria-current={isToday ? "date" : undefined}
              title={statusTitle}
            >
              <span className="day-cell__date">{cell.date.getDate()}</span>
              {status === "work" && dayHours > 0 && (
                <span className="day-cell__hours">{formatHoursShort(dayHours)}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default WorkCalendar;
