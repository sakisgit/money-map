import { useContext } from "react";
import { createPortal } from "react-dom";
import Swal from "sweetalert2";
import { AppContext } from "../context/AppContext";
import { useBodyScrollLock } from "../hooks/useBodyScrollLock";
import { useShiftTimes } from "../hooks/useShiftTimes";
import { formatDateKeyDisplay } from "../utils/dateKey";
import { formatWorkDateLabel } from "../utils/workHours";
import ShiftTimeFields from "./shift/ShiftTimeFields";
import ShiftPreview from "./shift/ShiftPreview";
import { confirmShift } from "./shift/confirmShift";

const CalendarQuickShiftModal = ({ dateKey, entry, onClose, onRest, onSave, onDelete }) => {
  const { hoursList, rateInput } = useContext(AppContext);
  const isEdit = Boolean(entry);

  const idPrefix = `calendar-shift-${dateKey}`;
  const { calculatedHours, isOvernight, getFinalTimes, fieldProps } = useShiftTimes(
    entry?.startTime || "",
    entry?.endTime || ""
  );

  useBodyScrollLock(true);

  const rateValue = Number(isEdit ? entry?.rate : rateInput);
  const hasValidRate = Number.isFinite(rateValue) && rateValue > 0;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!hasValidRate) {
      Swal.fire({
        icon: "warning",
        title: "Set hourly rate",
        text: "Set your hourly rate on the Work Hours page first.",
        confirmButtonText: "OK",
      });
      return;
    }

    // The date is the day that was tapped, so only the times are checked.
    const shift = await confirmShift({
      ...getFinalTimes(),
      dateKey,
      hoursList,
      excludeId: isEdit ? entry?.id : null,
    });
    if (!shift) return;

    onSave({
      id: entry?.id ?? Date.now(),
      fullDate: formatWorkDateLabel(dateKey),
      dateKey,
      ...shift,
      rate: rateValue,
    });
  };

  const handleDelete = async () => {
    if (!entry?.id || !onDelete) return;

    const entrySnapshot = { ...entry };
    onClose();

    const { isConfirmed } = await Swal.fire({
      title: "Are you sure?",
      text: "This will delete the work hours for this day.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Yes, delete it",
      cancelButtonText: "Cancel",
    });

    if (!isConfirmed) return;

    onDelete(entrySnapshot);

    await Swal.fire({
      title: "Deleted!",
      text: "Work hours removed for this day.",
      icon: "success",
      timer: 1500,
      showConfirmButton: false,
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
      <div className="hours-edit-modal" onClick={(e) => e.stopPropagation()}>
        <div className="hours-edit-modal__header">
          <h5 id={`${idPrefix}-title`} className="hours-edit-modal__title">
            {isEdit ? (
              <>
                <i className="fa-solid fa-pen-to-square me-2" aria-hidden></i>
                Edit hours
              </>
            ) : (
              "Log work hours"
            )}
          </h5>
          <button
            type="button"
            className="hours-edit-modal__close"
            onClick={onClose}
            aria-label={isEdit ? "Close editor" : "Close"}
          >
            <i className="fa-solid fa-xmark" aria-hidden></i>
          </button>
        </div>

        <p className="calendar-quick-shift__date text-muted small mb-3">
          {formatDateKeyDisplay(dateKey)}
        </p>

        <form className="work-shift-form" onSubmit={handleSubmit}>
          <ShiftTimeFields idPrefix={idPrefix} {...fieldProps} />

          <ShiftPreview
            hours={calculatedHours}
            isOvernight={isOvernight}
            pay={hasValidRate ? calculatedHours * rateValue : null}
          />

          <div
            className={`hours-edit-modal__actions ${
              isEdit ? "hours-edit-modal__actions--edit" : ""
            }`}
          >
            {!isEdit && (
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={onRest}
              >
                Rest
              </button>
            )}
            {isEdit && (
              <button
                type="button"
                className="btn btn-outline-danger hours-edit-modal__delete"
                onClick={handleDelete}
              >
                <i className="fa-solid fa-trash-can me-2" aria-hidden></i>
                Delete
              </button>
            )}
            <button type="submit" className="shift-submit-btn hours-edit-modal__save">
              {isEdit ? (
                <>
                  <i className="fa-solid fa-pen-to-square me-2" aria-hidden></i>
                  Save changes
                </>
              ) : (
                "Add shift"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default CalendarQuickShiftModal;
