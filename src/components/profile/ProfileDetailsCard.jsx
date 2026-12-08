import { useContext, useRef, useState } from "react";
import { AppContext } from "../../context/AppContext";
import { AuthContext } from "../../context/AuthContext";
import ProfileAvatar from "../ProfileAvatar";
import { AVATAR_COLORS, resizePhoto } from "../../utils/profile";
import { EMAIL_RE, fail, toast } from "./profileAlerts";

/** Name, email and avatar. */
const ProfileDetailsCard = () => {
  const { profile, updateProfile } = useContext(AppContext);
  const { account, updateAccount } = useContext(AuthContext);

  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const photoInput = useRef(null);
  const profileDirty = name.trim() !== profile.name || email.trim() !== profile.email;

  const saveProfile = (event) => {
    event.preventDefault();
    if (account) {
      // Signed in: name and email are also how you sign in, so the account changes too.
      try {
        updateAccount({ name, email });
      } catch (error) {
        fail(error.message);
        return;
      }
    } else if (email.trim() && !EMAIL_RE.test(email.trim())) {
      fail("Please enter a valid email address, or leave it empty.");
      return;
    }
    updateProfile({ name: name.trim(), email: email.trim() });
    toast("Profile saved");
  };

  const choosePhoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      updateProfile({ photo: await resizePhoto(file) });
    } catch (error) {
      fail(error.message);
    }
  };

  return (
    <div className="col-12 col-lg-6">
      <section className="card shadow-sm h-100 profile-card">
        <div className="card-body">
          <h2 className="profile-card__title">
            <i className="fa-solid fa-id-badge" aria-hidden></i>
            Your profile
          </h2>

          <div className="profile-avatar-edit">
            <ProfileAvatar profile={{ ...profile, name: name || profile.name }} size={64} />
            <div className="profile-avatar-edit__controls">
              <div className="profile-avatar-edit__buttons">
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => photoInput.current?.click()}>
                  <i className="fa-solid fa-camera me-1" aria-hidden></i>
                  {profile.photo ? "Change photo" : "Upload photo"}
                </button>
                {profile.photo && (
                  <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => updateProfile({ photo: "" })}>
                    Remove photo
                  </button>
                )}
                <input ref={photoInput} type="file" accept="image/*" hidden onChange={choosePhoto} />
              </div>
              {!profile.photo && (
                <div className="profile-colors" role="radiogroup" aria-label="Avatar color">
                  {AVATAR_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      role="radio"
                      aria-checked={profile.color === color}
                      aria-label={`Avatar color ${color}`}
                      className={`profile-colors__swatch${profile.color === color ? " is-active" : ""}`}
                      style={{ background: color }}
                      onClick={() => updateProfile({ color })}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          <form onSubmit={saveProfile} noValidate>
            <div className="mb-3">
              <label className="form-label" htmlFor="profile-name">Name</label>
              <input
                id="profile-name"
                className="form-control"
                value={name}
                maxLength={40}
                placeholder="e.g. Alex Moreno"
                autoComplete="name"
                onChange={(e) => setName(e.target.value)}
              />
              <p className="profile-hint">
                {account ? "You can sign in with it. Zenn also greets you by name." : "Zenn greets you by name, and it fills in the Contact form."}
              </p>
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="profile-email">
                Email {!account && <span className="profile-optional">(optional)</span>}
              </label>
              <input
                id="profile-email"
                type="email"
                className="form-control"
                value={email}
                maxLength={80}
                placeholder="you@example.com"
                autoComplete="email"
                onChange={(e) => setEmail(e.target.value)}
              />
              <p className="profile-hint">
                {account ? "You can sign in with it, and it fills in the Contact form." : "Only used to fill in the Contact form for you."}
              </p>
            </div>
            <button type="submit" className="btn btn-primary fw-bold" disabled={!profileDirty}>
              Save profile
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};

export default ProfileDetailsCard;
