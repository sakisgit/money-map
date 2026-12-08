import Time24Input from "../Time24Input";

/** Start → End, in 24-hour time. */
const ShiftTimeFields = ({
  idPrefix,
  startTime,
  endTime,
  onStartChange,
  onEndChange,
  onStartDraft,
  onEndDraft,
  endNextFieldId,
}) => (
  <div className="shift-time-row">
    <Time24Input
      idPrefix={`${idPrefix}-start`}
      label="Start"
      value={startTime}
      onChange={onStartChange}
      onDraftChange={onStartDraft}
      nextFieldId={`${idPrefix}-end-hour`}
    />

    <div className="shift-time-arrow" aria-hidden>
      <i className="fa-solid fa-arrow-right"></i>
    </div>

    <Time24Input
      idPrefix={`${idPrefix}-end`}
      label="End"
      value={endTime}
      onChange={onEndChange}
      onDraftChange={onEndDraft}
      nextFieldId={endNextFieldId}
    />
  </div>
);

export default ShiftTimeFields;
