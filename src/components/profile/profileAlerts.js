import Swal from "sweetalert2";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const toast = (title) =>
  Swal.fire({ icon: "success", title, timer: 1300, showConfirmButton: false });

export const fail = (text) => Swal.fire({ icon: "warning", title: "Something went wrong", text });
