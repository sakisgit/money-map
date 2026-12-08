import Swal from "sweetalert2";
import { checkShift } from "../../utils/shiftChecks";

/**
 * Runs every shift check and shows what is wrong, or asks about a split
 * shift. Resolves to { startTime, endTime, hours } to save, or null.
 * Takes the same options as checkShift.
 */
export const confirmShift = async (options) => {
  const result = checkShift(options);

  if (result.error) {
    Swal.fire({ icon: "warning", ...result.error, confirmButtonText: "OK" });
    return null;
  }

  if (result.splitShift) {
    const { isConfirmed } = await Swal.fire({
      title: "Split shift?",
      text: "This date already has a work shift with different hours. Was this a split shift?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, split shift",
      cancelButtonText: "No, cancel",
    });
    if (!isConfirmed) return null;
  }

  return result.shift;
};
