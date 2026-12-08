/**
 * Every check a shift goes through before it is saved, in one place, for the
 * Work shift form, the Edit shift dialog and the calendar's hours dialog.
 */
import { formatDateKeyDisplay, isFirstDayOfMonth, isWorkDateAllowed } from "./dateKey";
import { calculateHoursFromTimeRange, isCompleteTime24 } from "./workHours";
import {
  findOverlappingShift,
  getShiftConflictType,
  getWorkHoursBlockReason,
} from "./workDayConflicts";

const fail = (title, text) => ({ error: { title, text } });

/**
 * Checks a shift's times and date against the rules and the shifts already
 * logged.
 *
 * - checkDate: the user picked the date, so it must be one they may log
 *   (the calendar's date is fixed by the day that was tapped).
 * - checkRestDay: refuse a date marked as day off or vacation.
 * - excludeId: the shift being edited, so it isn't compared with itself.
 *
 * Returns { error: { title, text } }, or { shift: { startTime, endTime, hours }, splitShift }
 * where splitShift means the day already has another shift and the user
 * should confirm.
 */
export const checkShift = ({
  startTime,
  endTime,
  dateKey,
  hoursList,
  excludeId = null,
  workDayStatus = {},
  today = new Date(),
  checkDate = false,
  checkRestDay = false,
}) => {
  if (!isCompleteTime24(startTime) || !isCompleteTime24(endTime)) {
    return fail("Missing times", "Enter start and end in 24-hour format (e.g. 18 : 30 and 02 : 30).");
  }

  if (checkDate) {
    if (!dateKey) return fail("Missing date", "Select the work date.");
    if (!isWorkDateAllowed(dateKey, today)) {
      return fail(
        "Invalid date",
        isFirstDayOfMonth(today)
          ? "On the 1st you can pick any day this month, or yesterday for an overnight shift."
          : "Pick any day in the current month."
      );
    }
  }

  if (checkRestDay) {
    const restBlock = getWorkHoursBlockReason(workDayStatus, dateKey);
    if (restBlock) return fail(restBlock.title, restBlock.text);
  }

  const hours = calculateHoursFromTimeRange(startTime, endTime);
  if (hours === null || hours <= 0) {
    return fail("Invalid time range", "Check your start and end times. Overnight shifts are supported.");
  }
  if (hours > 24) {
    return fail("Shift too long", "A single entry cannot exceed 24 hours.");
  }

  const times = { startTime, endTime };
  const conflict = getShiftConflictType(hoursList, dateKey, { ...times, hours }, excludeId);

  if (conflict === "duplicate") {
    return fail("Duplicate shift", "A shift with the same hours already exists on this date.");
  }
  if (conflict === "overlap") {
    const other = findOverlappingShift(hoursList, dateKey, times, excludeId);
    return fail(
      "Shifts overlap",
      other?.dateKey && other.dateKey !== dateKey
        ? `Your shift on ${formatDateKeyDisplay(other.dateKey)} from ${other.startTime} to ${other.endTime} runs into this time. Shifts can't overlap.`
        : `This date already has a shift from ${other?.startTime} to ${other?.endTime}. Shifts on the same day can't overlap.`
    );
  }

  return { shift: { ...times, hours }, splitShift: conflict === "split-shift" };
};
