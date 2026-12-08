import { useContext, useEffect, useState } from "react";
import { AppContext } from "../../context/AppContext";
import { ThemeContext } from "../../context/ThemeContext";
import { PAYMENT_METHODS } from "../../utils/paymentMethod";
import { fail, toast } from "./profileAlerts";

/** Hourly rate, monthly income, default payment method and theme. */
const DefaultsCard = () => {
  const { profile, updateProfile, rateInput, setRateInput, payment, setPayment, formatMoney } =
    useContext(AppContext);
  const { theme, toggleTheme } = useContext(ThemeContext);

  const [rate, setRate] = useState(rateInput || "");
  const [income, setIncome] = useState(payment ? String(payment) : "");
  // The saved values arrive just after the first render (the app loads them
  // from storage), and can change elsewhere (Set Payment) — follow them.
  useEffect(() => setRate(rateInput || ""), [rateInput]);
  useEffect(() => setIncome(payment ? String(payment) : ""), [payment]);

  const defaultsDirty = String(rate) !== String(rateInput || "") || Number(income || 0) !== Number(payment || 0);

  const saveDefaults = (event) => {
    event.preventDefault();
    const rateValue = rate === "" ? "" : Number(rate);
    const incomeValue = income === "" ? 0 : Number(income);
    if (rate !== "" && (!Number.isFinite(rateValue) || rateValue <= 0)) {
      fail("The hourly rate must be a number above zero.");
      return;
    }
    if (!Number.isFinite(incomeValue) || incomeValue < 0) {
      fail("The monthly income can't be negative.");
      return;
    }
    setRateInput(rate === "" ? "" : String(rateValue));
    setPayment(incomeValue);
    toast("Defaults saved");
  };

  return (
    <div className="col-12 col-lg-6">
      <section className="card shadow-sm h-100 profile-card">
        <div className="card-body">
          <h2 className="profile-card__title">
            <i className="fa-solid fa-sliders" aria-hidden></i>
            Work &amp; money
          </h2>

          <form onSubmit={saveDefaults} noValidate>
            <div className="row g-3 mb-3">
              <div className="col-12 col-sm-6">
                <label className="form-label" htmlFor="profile-rate">Hourly rate (€)</label>
                <input
                  id="profile-rate"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  className="form-control"
                  value={rate}
                  placeholder="e.g. 12"
                  onChange={(e) => setRate(e.target.value)}
                />
                <p className="profile-hint">Used for new shifts. Logged shifts keep their own rate.</p>
              </div>
              <div className="col-12 col-sm-6">
                <label className="form-label" htmlFor="profile-income">Monthly income (€)</label>
                <input
                  id="profile-income"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  className="form-control"
                  value={income}
                  placeholder="e.g. 1200"
                  onChange={(e) => setIncome(e.target.value)}
                />
                <p className="profile-hint">Same as Set Payment on the home page. Now: {formatMoney(payment)} €</p>
              </div>
            </div>
            <button type="submit" className="btn btn-primary fw-bold" disabled={!defaultsDirty}>
              Save defaults
            </button>
          </form>

          <hr className="profile-divider" />

          <span className="form-label d-block">New entries are paid by</span>
          <div className="profile-segment" role="radiogroup" aria-label="Default payment method">
            {PAYMENT_METHODS.map((method) => (
              <button
                key={method.value}
                type="button"
                role="radio"
                aria-checked={profile.defaultMethod === method.value}
                className={`profile-segment__btn${profile.defaultMethod === method.value ? " is-active" : ""}`}
                onClick={() => updateProfile({ defaultMethod: method.value })}
              >
                <i className={`fa-solid ${method.icon}`} aria-hidden></i>
                {method.label}
              </button>
            ))}
          </div>
          <p className="profile-hint">Pre-selected when you add an expense or income. You can still change it each time.</p>

          <hr className="profile-divider" />

          <span className="form-label d-block">Appearance</span>
          <div className="profile-segment" role="radiogroup" aria-label="Theme">
            {[
              ["light", "Light", "fa-sun"],
              ["dark", "Dark", "fa-moon"],
            ].map(([value, label, icon]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={theme === value}
                className={`profile-segment__btn${theme === value ? " is-active" : ""}`}
                onClick={() => theme !== value && toggleTheme()}
              >
                <i className={`fa-solid ${icon}`} aria-hidden></i>
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default DefaultsCard;
