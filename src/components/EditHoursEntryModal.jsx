import { useContext, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AppContext } from "../context/AppContext";
import { useToday } from "../hooks/useToday";
import { useBodyScrollLock } from "../hooks/useBodyScrollLock";
import { useShiftTimes } from "../hooks/useShiftTimes";
import { getWorkDateMax, getWorkDateMin, isWorkDateAllowed } from "../utils/dateKey";
import { formatWorkDateLabel } from "../utils/workHours";
import WorkDatePicker from "./WorkDatePicker";
import ShiftTimeFields from "./shift/ShiftTimeFields";
import ShiftPreview from "./shift/ShiftPreview";
import { confirmShift } from "./shift/confirmShift";

const EditHoursEntryModal = ({ entry, onClose, onSave }) => {
  const { workDayStatus, hoursList } = useContext(AppContext);
  const { today } = useToday();

  const idPrefix = `edit-${entry.id}`;
  const { calculatedHours, isOvernight, getFinalTimes, fieldProps } = useShiftTimes(
    entry.startTime || "",
    entry.endTime || ""
  );
  const [workDate, setWorkDate] = useState(entry.dateKey || "");

  const workDateMin = useMemo(() => getWorkDateMin(today), [today]);
  const workDateMax = useMemo(() => getWorkDateMax(today), [today]);

  useBodyScrollLock(true);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  const rateValue = Number(entry.rate) || 0;

  const handleSubmit = async (e) => {
    e.preventDefault();

    const shift = await confirmShift({
      ...getFinalTimes(),
      dateKey: workDate,
      hoursList,
      excludeId: entry.id,
      workDayStatus,
      today,
      checkDate: true,
      // Moving the shift to another day: that day can't be a rest day.
      checkRestDay: workDate !== entry.dateKey,
    });
    if (!shift) return;

    onSave({
      ...entry,
      fullDate: formatWorkDateLabel(workDate),
      dateKey: workDate,
      ...shift,
    });
  };

  return createPortal(
    <div
      className="hours-edit-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${idPrefix}-title`}
      onClick={onClose}
    >
      <div
        className="hours-edit-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="hours-edit-modal__header">
          <h5 id={`${idPrefix}-title`} className="hours-edit-modal__title">
            Edit shift
          </h5>
          <button
            type="button"
            className="hours-edit-modal__close"
            onClick={onClose}
            aria-label="Close"
          >
            <i className="fa-solid fa-xmark" aria-hidden></i>
          </button>
        </div>

        <form className="work-shift-form" onSubmit={handleSubmit}>
          <ShiftTimeFields idPrefix={idPrefix} endNextFieldId={`${idPrefix}-date`} {...fieldProps} />

          <WorkDatePicker
            label={
              <>
                <i className="fa-regular fa-calendar me-1"></i>
                Work date
              </>
            }
            value={workDate}
            min={workDateMin}
            max={workDateMax}
            tone="work"
            isDateAllowed={(dateKey) => isWorkDateAllowed(dateKey, today)}
            onChange={setWorkDate}
          />

          <ShiftPreview
            hours={calculatedHours}
            isOvernight={isOvernight}
            pay={rateValue > 0 ? calculatedHours * rateValue : null}
          />

          <div className="hours-edit-modal__actions">
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={onClose}
            >
              Cancel
            </button>
            <button type="submit" className="shift-submit-btn hours-edit-modal__save">
              <i className="fa-solid fa-check me-2"></i>
              Save changes
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default EditHoursEntryModal;
