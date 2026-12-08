import { useContext } from "react";
import { AppContext } from "../../context/AppContext";

/**
 * Hours (and pay, when there is a rate) for the times entered so far.
 * pay: a number to show, or null. missingPayHint: shown instead when pay is null.
 */
const ShiftPreview = ({
  hours,
  isOvernight,
  pay,
  missingPayHint,
  placeholder = "Enter times to preview hours & pay",
}) => {
  const { formatMoney } = useContext(AppContext);
  const active = hours && hours > 0;

  return (
    <div className={`shift-preview ${active ? "shift-preview--active" : ""}`}>
      {active ? (
        <>
          <div className="shift-preview__hours">
            {hours.toFixed(2)}
            <span className="shift-preview__unit">h</span>
          </div>
          <div className="shift-preview__meta">
            {isOvernight && <span className="shift-preview__badge">Overnight</span>}
            {pay !== null ? (
              <span className="shift-preview__pay">€{formatMoney(pay)}</span>
            ) : (
              missingPayHint && <span className="shift-preview__hint">{missingPayHint}</span>
            )}
          </div>
        </>
      ) : (
        <span className="shift-preview__placeholder">{placeholder}</span>
      )}
    </div>
  );
};

export default ShiftPreview;
