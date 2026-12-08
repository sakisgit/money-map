import { useCallback, useMemo, useState } from "react";
import {
  buildTime24Draft,
  calculateHoursFromTimeRange,
  finalizeTime24,
  parseTimeToMinutes,
} from "../utils/workHours";

const EMPTY_DRAFT = { hour: "", minute: "" };

/**
 * State for a shift's Start / End fields. The preview follows what is being
 * typed (drafts), before a field is left.
 */
export const useShiftTimes = (initialStart = "", initialEnd = "") => {
  const [startTime, setStartTime] = useState(initialStart);
  const [endTime, setEndTime] = useState(initialEnd);
  const [startDraft, setStartDraft] = useState(EMPTY_DRAFT);
  const [endDraft, setEndDraft] = useState(EMPTY_DRAFT);

  const onStartDraft = useCallback((hour, minute) => setStartDraft({ hour, minute }), []);
  const onEndDraft = useCallback((hour, minute) => setEndDraft({ hour, minute }), []);

  const resolveTime = (committed, draft) =>
    buildTime24Draft(draft.hour, draft.minute) || committed || "";
  const startResolved = resolveTime(startTime, startDraft);
  const endResolved = resolveTime(endTime, endDraft);

  const calculatedHours = useMemo(() => {
    if (!startResolved || !endResolved) return null;
    return calculateHoursFromTimeRange(startResolved, endResolved);
  }, [startResolved, endResolved]);

  const isOvernight = useMemo(() => {
    const startMin = parseTimeToMinutes(startResolved);
    const endMin = parseTimeToMinutes(endResolved);
    return startMin !== null && endMin !== null && endMin <= startMin;
  }, [startResolved, endResolved]);

  /** The times to save, including anything still being typed. */
  const getFinalTimes = () => ({
    startTime: finalizeTime24(startTime, startDraft.hour, startDraft.minute),
    endTime: finalizeTime24(endTime, endDraft.hour, endDraft.minute),
  });

  const reset = () => {
    setStartTime("");
    setEndTime("");
    setStartDraft(EMPTY_DRAFT);
    setEndDraft(EMPTY_DRAFT);
  };

  return {
    calculatedHours,
    isOvernight,
    getFinalTimes,
    reset,
    fieldProps: {
      startTime,
      endTime,
      onStartChange: setStartTime,
      onEndChange: setEndTime,
      onStartDraft,
      onEndDraft,
    },
  };
};
