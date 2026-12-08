import { useEffect } from "react";
import Swal from "sweetalert2";
import { useToday } from "../hooks/useToday";
import { downloadBackup, readLastBackup } from "../utils/profile";

const DISMISSED_KEY = "backupReminderDay";
const DAYS_BEFORE_MONTH_END = 3;
const DATA_TO_PROTECT = ["incomeItems", "lossItems", "hoursList", "workDayStatus", "workArchive"];

const isInLastDaysOfMonth = (date) => {
  const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  return date.getDate() > daysInMonth - DAYS_BEFORE_MONTH_END;
};

const hasBackupThisMonth = (date) => {
  const last = readLastBackup();
  return Boolean(last) && last.getFullYear() === date.getFullYear() && last.getMonth() === date.getMonth();
};

const hasData = () =>
  DATA_TO_PROTECT.some((key) => {
    const value = localStorage.getItem(key);
    return value !== null && value !== "[]" && value !== "{}" && value !== "";
  });

/**
 * In the last days of each month, reminds the user to download a backup if
 * they haven't this month. "Later" waits until the next day.
 */
const BackupReminder = () => {
  const { today, todayKey } = useToday();

  useEffect(() => {
    if (!isInLastDaysOfMonth(today)) return;
    if (localStorage.getItem(DISMISSED_KEY) === todayKey) return;
    if (hasBackupThisMonth(today) || !hasData()) return;
    // Don't cover another prompt the user is answering.
    if (Swal.isVisible()) return;

    localStorage.setItem(DISMISSED_KEY, todayKey);

    Swal.fire({
      icon: "info",
      title: "Back up your data",
      text: "The month is almost over. Money Map keeps everything in this browser, so download a backup to keep your expenses, income and work hours safe.",
      showCancelButton: true,
      confirmButtonText: "Download backup",
      cancelButtonText: "Later",
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#6c757d",
    }).then(({ isConfirmed }) => {
      if (!isConfirmed) return;
      downloadBackup();
      Swal.fire({
        icon: "success",
        title: "Backup downloaded",
        text: "Keep the file somewhere safe. You can restore it from Manage profile.",
        timer: 2200,
        showConfirmButton: false,
      });
    });
  }, [today, todayKey]);

  return null;
};

export default BackupReminder;
