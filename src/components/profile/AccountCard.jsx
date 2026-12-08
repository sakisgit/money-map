import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { AuthContext } from "../../context/AuthContext";
import { PASSWORD_MIN } from "../../utils/auth";
import { fail, toast } from "./profileAlerts";

/** Sign in / sign up, or change password, sign out and delete the account. */
const AccountCard = () => {
  const { account, changePassword, signOut, deleteAccount } = useContext(AuthContext);
  const navigate = useNavigate();

  const [pw, setPw] = useState({ current: "", next: "", repeat: "" });
  const [pwBusy, setPwBusy] = useState(false);

  const savePassword = async (event) => {
    event.preventDefault();
    if (pw.next !== pw.repeat) {
      fail("The two new passwords don't match.");
      return;
    }
    setPwBusy(true);
    try {
      await changePassword(pw.current, pw.next);
      setPw({ current: "", next: "", repeat: "" });
      toast("Password changed");
    } catch (error) {
      fail(error.message);
    } finally {
      setPwBusy(false);
    }
  };

  const confirmDeleteAccount = async () => {
    const { isConfirmed, value } = await Swal.fire({
      icon: "warning",
      title: "Delete your account?",
      html: "Your account <b>and all of its data</b> will be removed from this device. Download a backup first if you might want it later.<br><br>Enter your password to confirm.",
      input: "password",
      inputPlaceholder: "Password",
      inputAttributes: { autocomplete: "current-password" },
      showCancelButton: true,
      confirmButtonColor: "#d33",
      confirmButtonText: "Delete account",
      cancelButtonText: "Cancel",
      showLoaderOnConfirm: true,
      preConfirm: async (password) => {
        try {
          await deleteAccount(password);
          return true;
        } catch (error) {
          Swal.showValidationMessage(error.message);
          return false;
        }
      },
    });
    if (isConfirmed && value) Swal.close();
  };

  return (
    <div className="col-12">
      <section className="card shadow-sm profile-card">
        <div className="card-body">
          <h2 className="profile-card__title">
            <i className="fa-solid fa-shield-halved" aria-hidden></i>
            Account
          </h2>
          {account ? (
            <>
              <p className="profile-hint mb-3">
                Sign in with <b>{account?.email}</b> or <b>{account?.name}</b>. Created{" "}
                {account?.createdAt ? new Date(account.createdAt).toLocaleDateString("en-GB") : "on this device"}.
              </p>

              <form className="profile-password" onSubmit={savePassword} noValidate>
                <h3 className="profile-subtitle">Change password</h3>
                <div className="row g-3">
                  <div className="col-12 col-md-4">
                    <label className="form-label" htmlFor="pw-current">Current password</label>
                    <input id="pw-current" type="password" className="form-control" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label" htmlFor="pw-next">New password</label>
                    <input id="pw-next" type="password" className="form-control" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
                    <p className="profile-hint">At least {PASSWORD_MIN} characters.</p>
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label" htmlFor="pw-repeat">Repeat new password</label>
                    <input id="pw-repeat" type="password" className="form-control" autoComplete="new-password" value={pw.repeat} onChange={(e) => setPw({ ...pw, repeat: e.target.value })} />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary fw-bold mt-3" disabled={pwBusy || !pw.current || !pw.next || !pw.repeat}>
                  {pwBusy ? "Saving…" : "Change password"}
                </button>
              </form>

              <div className="profile-actions mt-4">
                <button type="button" className="btn btn-outline-primary fw-bold" onClick={signOut}>
                  <i className="fa-solid fa-arrow-right-from-bracket me-2" aria-hidden></i>
                  Sign out
                </button>
                <button type="button" className="btn btn-outline-danger fw-bold" onClick={confirmDeleteAccount}>
                  <i className="fa-solid fa-user-xmark me-2" aria-hidden></i>
                  Delete account
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="profile-hint mb-3">
                You're using Money Map without an account, and that's fine — everything works. An account is
                optional: it gives you a password and keeps your data separate from anyone else using this device.
              </p>
              <div className="profile-actions">
                <button type="button" className="btn btn-primary fw-bold" onClick={() => navigate("/signup?next=/profile")}>
                  <i className="fa-solid fa-user-plus me-2" aria-hidden></i>
                  Create account
                </button>
                <button type="button" className="btn btn-outline-primary fw-bold" onClick={() => navigate("/login?next=/profile")}>
                  <i className="fa-solid fa-right-to-bracket me-2" aria-hidden></i>
                  Sign in
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
};

export default AccountCard;
