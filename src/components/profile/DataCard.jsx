import { useContext, useMemo, useRef, useState } from "react";
import Swal from "sweetalert2";
import { AppContext } from "../../context/AppContext";
import { AuthContext } from "../../context/AuthContext";
import {
  DATA_KEYS,
  deleteAllData,
  downloadBackup,
  readBackupFile,
  readLastBackup,
  restoreBackup,
} from "../../utils/profile";
import { fail } from "./profileAlerts";

/** What is stored, backup / restore, and deleting everything. */
const DataCard = () => {
  const { profile, incomeItems, lossItems, workMonths } = useContext(AppContext);
  const { account } = useContext(AuthContext);

  const restoreInput = useRef(null);
  const [lastBackup, setLastBackup] = useState(readLastBackup);
  const handleDownloadBackup = () => {
    downloadBackup();
    setLastBackup(readLastBackup());
  };
  const summary = useMemo(() => {
    let bytes = 0;
    for (const key of DATA_KEYS) bytes += (localStorage.getItem(key) || "").length * 2;
    const months = Object.values(workMonths || {});
    return {
      expenses: Array.isArray(lossItems) ? lossItems.length : 0,
      income: Array.isArray(incomeItems) ? incomeItems.length : 0,
      shifts: months.reduce((total, m) => total + (m.shifts || 0), 0),
      months: months.length,
      size: bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`,
    };
    // Recount whenever any data changes (the profile photo affects the size).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incomeItems, lossItems, workMonths, profile]);

  const chooseBackup = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const backup = await readBackupFile(file);
      const when = backup.exportedAt ? new Date(backup.exportedAt).toLocaleString("en-GB") : "an unknown date";
      const { isConfirmed } = await Swal.fire({
        icon: "warning",
        title: "Restore this backup?",
        text: account
          ? `It was made on ${when}. Everything in this account will be replaced. You stay signed in as ${account.email}.`
          : `It was made on ${when}. Everything currently in Money Map on this device will be replaced.`,
        showCancelButton: true,
        confirmButtonText: "Restore",
        cancelButtonText: "Cancel",
      });
      if (!isConfirmed) return;
      restoreBackup(backup);
      window.location.reload();
    } catch (error) {
      fail(error.message);
    }
  };

  const confirmDeleteAll = async () => {
    const { isConfirmed } = await Swal.fire({
      icon: "warning",
      title: "Delete all data?",
      html: `This removes every expense and income, all work hours, your whole history and your settings${
        account ? " from this account. You stay signed in." : " from this browser."
      } <b>It can't be undone.</b><br><br>Type <b>DELETE</b> to confirm.`,
      input: "text",
      inputPlaceholder: "DELETE",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      confirmButtonText: "Delete everything",
      cancelButtonText: "Cancel",
      preConfirm: (value) => {
        if (value !== "DELETE") {
          Swal.showValidationMessage('Type "DELETE" in capitals to confirm.');
          return false;
        }
        return true;
      },
    });
    if (!isConfirmed) return;
    deleteAllData();
    window.location.reload();
  };

  return (
    <div className="col-12">
      <section className="card shadow-sm profile-card">
        <div className="card-body">
          <h2 className="profile-card__title">
            <i className="fa-solid fa-database" aria-hidden></i>
            Your data
          </h2>
          <p className="profile-hint mb-3">
            Money Map keeps everything in this browser. Download a backup now and then — it's the only way to move your
            data to another device or get it back after clearing your browser.
          </p>

          <ul className="profile-stats">
            <li><b>{summary.expenses}</b> {summary.expenses === 1 ? "expense" : "expenses"}</li>
            <li><b>{summary.income}</b> income {summary.income === 1 ? "entry" : "entries"}</li>
            <li><b>{summary.shifts}</b> {summary.shifts === 1 ? "shift" : "shifts"}</li>
            <li><b>{summary.months}</b> {summary.months === 1 ? "month" : "months"} of work history</li>
            <li><b>{summary.size}</b> stored</li>
          </ul>

          <p className="profile-hint mb-3">
            {lastBackup
              ? `Last backup: ${lastBackup.toLocaleDateString("en-GB")}`
              : "No backup downloaded on this device yet."}{" "}
            You'll get a reminder in the last days of each month.
          </p>

          <div className="profile-actions">
            <button type="button" className="btn btn-primary fw-bold" onClick={handleDownloadBackup}>
              <i className="fa-solid fa-download me-2" aria-hidden></i>
              Download backup
            </button>
            <button type="button" className="btn btn-outline-primary fw-bold" onClick={() => restoreInput.current?.click()}>
              <i className="fa-solid fa-upload me-2" aria-hidden></i>
              Restore backup
            </button>
            <input ref={restoreInput} type="file" accept="application/json,.json" hidden onChange={chooseBackup} />
          </div>

          <div className="profile-danger">
            <div>
              <strong>Delete all data</strong>
              <p className="profile-hint mb-0">
                {account
                  ? "Empties this account: money entries, work hours, history and settings. The account itself stays."
                  : "Removes your profile, money entries, work hours and history from this browser."}
              </p>
            </div>
            <button type="button" className="btn btn-outline-danger fw-bold" onClick={confirmDeleteAll}>
              <i className="fa-solid fa-trash-can me-2" aria-hidden></i>
              Delete all data
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default DataCard;
