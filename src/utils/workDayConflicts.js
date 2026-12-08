import { dateKeyToDate, toLocalDateKey } from "./dateKey";
import { parseTimeToMinutes } from "./workHours";

/** A calendar day can only be work hours, day off, or vacation — never combined. */

export const isPaidVacationEntry = (entry) => Boolean(entry?.paidVacation);

export const getPaidVacationEntryForDate = (hoursList, dateKey) => {
  if (!dateKey || !Array.isArray(hoursList)) return null;
  return (
    hoursList.find(
      (entry) => entry?.dateKey === dateKey && isPaidVacationEntry(entry)
    ) ?? null
  );
};

export const dateHasPaidVacation = (hoursList, dateKey) =>
  Boolean(getPaidVacationEntryForDate(hoursList, dateKey));

export const getRestStatusForDate = (workDayStatus, dateKey) => {
  if (!dateKey || !workDayStatus || typeof workDayStatus !== "object") return null;
  const status = workDayStatus[dateKey];
  return status === "off" || status === "vacation" ? status : null;
};

export const dateHasWorkHours = (hoursList, dateKey, excludeEntryId = null) => {
  return getWorkShiftsForDate(hoursList, dateKey, excludeEntryId).length > 0;
};

export const getWorkShiftsForDate = (hoursList, dateKey, excludeEntryId = null) => {
  if (!dateKey || !Array.isArray(hoursList)) return [];
  return hoursList.filter((entry) => {
    if (entry?.dateKey !== dateKey) return false;
    if (isPaidVacationEntry(entry)) return false;
    if (excludeEntryId != null && String(entry.id) === String(excludeEntryId)) {
      return false;
    }
    return true;
  });
};

const hoursValuesMatch = (a, b) =>
  Math.abs(Number(a) - Number(b)) < 0.01;

/**
 * A shift as minutes on its own day: [start, end). An end at or before the
 * start runs past midnight, so it is pushed into the next day.
 */
const shiftRange = (startTime, endTime) => {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  if (start === null || end === null) return null;
  return [start, end <= start ? end + 24 * 60 : end];
};

const DAY_MINUTES = 24 * 60;

/** The date `days` away from dateKey ("YYYY-MM-DD"), or null. */
const shiftDateKey = (dateKey, days) => {
  const date = dateKeyToDate(dateKey);
  if (!date) return null;
  return toLocalDateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days));
};

/**
 * The first logged shift whose times overlap the given ones, or null.
 * Shifts on the day before and after count too: a 22:00–06:00 night shift
 * runs into the next morning, so both days are laid on one timeline.
 */
export const findOverlappingShift = (
  hoursList,
  dateKey,
  { startTime, endTime },
  excludeEntryId = null
) => {
  const range = shiftRange(startTime, endTime);
  if (!range) return null;
  const [start, end] = range;

  for (const offset of [0, -1, 1]) {
    const otherDate = offset === 0 ? dateKey : shiftDateKey(dateKey, offset);
    if (!otherDate) continue;
    const match = getWorkShiftsForDate(hoursList, otherDate, excludeEntryId).find((entry) => {
      const other = shiftRange(entry.startTime, entry.endTime);
      if (!other) return false;
      const otherStart = other[0] + offset * DAY_MINUTES;
      const otherEnd = other[1] + offset * DAY_MINUTES;
      // Back-to-back shifts (one ends at 06:00, the next starts at 06:00) do not overlap.
      return start < otherEnd && otherStart < end;
    });
    if (match) return match;
  }
  return null;
};

/** duplicate | overlap | split-shift | null */
export const getShiftConflictType = (
  hoursList,
  dateKey,
  { hours, startTime, endTime },
  excludeEntryId = null
) => {
  const existing = getWorkShiftsForDate(hoursList, dateKey, excludeEntryId);

  const isDuplicate = existing.some((entry) => {
    // With times on both sides, only the same start and end is a duplicate:
    // 08–12 and 17–21 are the same length but a split shift.
    if (startTime && endTime && entry.startTime && entry.endTime) {
      return entry.startTime === startTime && entry.endTime === endTime;
    }
    // Older entries saved without times can only be compared by length.
    return hoursValuesMatch(entry.hours, hours);
  });

  if (isDuplicate) return "duplicate";
  if (findOverlappingShift(hoursList, dateKey, { startTime, endTime }, excludeEntryId)) {
    return "overlap";
  }
  return existing.length > 0 ? "split-shift" : null;
};

export const getRestDayBlockReason = (
  hoursList,
  workDayStatus,
  dateKey,
  newStatus
) => {
  if (!dateKey || !newStatus) return null;

  if (dateHasWorkHours(hoursList, dateKey)) {
    return {
      title: "Work hours already logged",
      text: "This day already has a work shift. Remove it from the list first.",
    };
  }

  const rest = getRestStatusForDate(workDayStatus, dateKey);
  if (rest && rest !== newStatus) {
    return {
      title: rest === "off" ? "Already marked day off" : "Already marked vacation",
      text:
        rest === "off"
          ? "This day is already a day off. You cannot also mark it as vacation."
          : "This day is already vacation. You cannot also mark it as day off.",
    };
  }

  return null;
};

export const getWorkHoursBlockReason = (workDayStatus, dateKey) => {
  if (!dateKey) return null;

  const rest = getRestStatusForDate(workDayStatus, dateKey);
  if (!rest) return null;

  return {
    title: rest === "off" ? "Day off" : "Vacation",
    text:
      rest === "off"
        ? "This day is marked as day off. Remove it from the list before logging work hours."
        : "This day is marked as vacation. Remove it from the list before logging work hours.",
  };
};

export const REST_STATUS_LABELS = {
  off: "Day off",
  vacation: "Vacation",
};
