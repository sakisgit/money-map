/** One number in the stats grid. */
const StatTile = ({ icon, label, value, hint }) => (
  <div className="col-6 col-md-4 col-lg-3">
    <div className="card shadow-sm h-100">
      <div className="card-body py-3 text-center">
        <i className={`fa-solid ${icon} fs-5 mb-2 d-block`} aria-hidden></i>
        <div className="fs-5 fw-bold stat-amount">{value}</div>
        <p className="fs-6 mb-0 mt-1">{label}</p>
        {hint && <span className="small d-block mt-1 opacity-75">{hint}</span>}
      </div>
    </div>
  </div>
);

export default StatTile;
