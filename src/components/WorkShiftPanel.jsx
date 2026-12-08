import { useContext, useEffect, useMemo, useState } from "react";
import { AppContext } from "../context/AppContext";
import Swal from "sweetalert2";
import { useToday } from "../hooks/useToday";
import { useShiftTimes } from "../hooks/useShiftTimes";
import {
  getDefaultWorkDate,
  getWorkDateMax,
  getWorkDateMin,
  isWorkDateAllowed,
} from "../utils/dateKey";
import { formatWorkDateLabel } from "../utils/workHours";
import CollapsibleWorkPanel from "./CollapsibleWorkPanel";
import WorkDatePicker from "./WorkDatePicker";
import ShiftTimeFields from "./shift/ShiftTimeFields";
import ShiftPreview from "./shift/ShiftPreview";
import { confirmShift } from "./shift/confirmShift";

const WorkShiftPanel = () => {
  const { hoursList, setHoursList, rateInput, setRateInput, workDayStatus, formatMoney } =
    useContext(AppContext);

  const [rateConfirmed, setRateConfirmed] = useState(false);
  const { calculatedHours, isOvernight, getFinalTimes, reset, fieldProps } = useShiftTimes();
  const [workDate, setWorkDate] = useState(() => getDefaultWorkDate() || "");
  const { today, todayKey } = useToday();

  const workDateMin = useMemo(() => getWorkDateMin(today), [today]);
  const workDateMax = useMemo(() => getWorkDateMax(today), [today]);

  useEffect(() => {
    setWorkDate((prev) => {
      if (prev && isWorkDateAllowed(prev, today)) return prev;
      return getDefaultWorkDate(today) || "";
    });
  }, [todayKey, today]);

  useEffect(() => {
    const savedRate = localStorage.getItem("hourlyRate");
    if (savedRate) {
      setRateInput(savedRate);
      setRateConfirmed(true);
    }
  }, [setRateInput]);

  const rateValue = Number(rateInput);
  const hasValidRate = Number.isFinite(rateValue) && rateValue > 0;

  const handleRateSave = async (e) => {
    e.preventDefault();

    if (!rateInput) {
      Swal.fire({
        icon: "warning",
        title: "Missing rate",
        text: "Enter your hourly rate first.",
        confirmButtonText: "OK",
      });
      return;
    }

    const parsed = parseFloat(rateInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      Swal.fire({
        icon: "error",
        title: "Invalid rate",
        text: "Hourly rate must be a positive number.",
        confirmButtonText: "OK",
      });
      return;
    }

    const formatted = parsed.toFixed(2);
    const { isConfirmed } = await Swal.fire({
      title: "Confirm hourly rate",
      text: `Set your rate to €${formatted}/hour?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Confirm",
      cancelButtonText: "Cancel",
    });

    if (!isConfirmed) return;

    setRateInput(formatted);
    setRateConfirmed(true);
    localStorage.setItem("hourlyRate", formatted);
  };

  const handleRateChange = async () => {
    const { isConfirmed } = await Swal.fire({
      title: "Change hourly rate?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, change",
      cancelButtonText: "Cancel",
    });

    if (isConfirmed) {
      setRateConfirmed(false);
      localStorage.removeItem("hourlyRate");
    }
  };

  const handleShiftSubmit = async (e) => {
    e.preventDefault();

    if (!hasValidRate) {
      Swal.fire({
        icon: "warning",
        title: "Set hourly rate",
        text: "Confirm your hourly rate above before logging a shift.",
        confirmButtonText: "OK",
      });
      return;
    }

    const shift = await confirmShift({
      ...getFinalTimes(),
      dateKey: workDate,
      hoursList,
      workDayStatus,
      today,
      checkDate: true,
      checkRestDay: true,
    });
    if (!shift) return;
    const hoursValue = shift.hours;

    const newEntry = {
      id: Date.now(),
      fullDate: formatWorkDateLabel(workDate),
      dateKey: workDate,
      startTime: shift.startTime,
      endTime: shift.endTime,
      hours: hoursValue,
      rate: rateValue,
    };

    setHoursList([newEntry, ...hoursList]);
    reset();
    setWorkDate(getDefaultWorkDate(today) || "");

    Swal.fire({
      icon: "success",
      title: "Shift recorded",
      html: `<strong>${hoursValue.toFixed(2)}h</strong> · €${formatMoney(hoursValue * rateValue)}`,
      timer: 1600,
      showConfirmButton: false,
    });
  };

  return (
    <CollapsibleWorkPanel
      title="Work shift"
      subtitle="Set your rate, then log your hours"
      icon="fa-solid fa-briefcase"
      defaultOpen
    >
      <section className="work-shift-rate" aria-label="Hourly rate">
        <span className="work-shift-rate__label">Hourly rate</span>
        {rateConfirmed && hasValidRate ? (
          <div className="work-shift-rate__confirmed">
            <div className="work-shift-rate__value">
              <span className="work-shift-rate__currency">€</span>
              {Number(rateInput).toFixed(2)}
              <span className="work-shift-rate__per">/h</span>
            </div>
            <button
              type="button"
              className="work-shift-rate__change-btn"
              onClick={handleRateChange}
              aria-label="Change hourly rate"
            >
              <i className="fa-solid fa-pen-to-square" aria-hidden></i>
            </button>
          </div>
        ) : (
          <form className="work-shift-rate__form" onSubmit={handleRateSave}>
            <div className="work-shift-rate__input-wrap">
              <span className="work-shift-rate__input-prefix">€</span>
              <input
                type="number"
                className="work-shift-rate__input"
                placeholder="0.00"
                value={rateInput}
                onChange={(e) => {
                  let val = e.target.value;
                  if (val.includes(".")) {
                    const [intPart, decPart] = val.split(".");
                    val = intPart + "." + decPart.slice(0, 2);
                  }
                  setRateInput(val);
                }}
              />
              <span className="work-shift-rate__input-suffix">/h</span>
            </div>
            <button type="submit" className="work-shift-rate__save-btn">
              Confirm rate
            </button>
          </form>
        )}
      </section>

      <div className="work-shift-panel__divider" />

      <form className="work-shift-form" onSubmit={handleShiftSubmit}>
        <ShiftTimeFields idPrefix="shift" endNextFieldId="work-date" {...fieldProps} />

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
          pay={hasValidRate ? (calculatedHours ?? 0) * rateValue : null}
          missingPayHint="Confirm rate above"
          placeholder={
            hasValidRate
              ? "Enter times to preview hours & pay"
              : "Confirm hourly rate, then enter your shift"
          }
        />

        <button
          type="submit"
          className="shift-submit-btn"
          disabled={!rateConfirmed || !hasValidRate}
        >
          <i className="fa-solid fa-check me-2"></i>
          Record shift
        </button>
      </form>
    </CollapsibleWorkPanel>
  );
};

export default WorkShiftPanel;
