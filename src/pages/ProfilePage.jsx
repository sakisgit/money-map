import { useContext } from "react";
import { Link } from "react-router-dom";
import { AppContext } from "../context/AppContext";
import { AuthContext } from "../context/AuthContext";
import ProfileAvatar from "../components/ProfileAvatar";
import ProfileDetailsCard from "../components/profile/ProfileDetailsCard";
import DefaultsCard from "../components/profile/DefaultsCard";
import AccountCard from "../components/profile/AccountCard";
import DataCard from "../components/profile/DataCard";
import { getFirstName } from "../utils/profile";

const ProfilePage = () => {
  const { profile } = useContext(AppContext);
  const { account } = useContext(AuthContext);

  const firstName = getFirstName(profile.name);

  return (
    <div className="container page-content my-4 my-md-5 profile-page">
      <header className="profile-hero">
        <ProfileAvatar profile={profile} size={72} />
        <div className="profile-hero__text">
          <h1 className="profile-hero__title">{firstName ? `Hi, ${firstName}` : "Your profile"}</h1>
          <p className="profile-hero__lead">
            {account
              ? `Signed in as ${account.email}. Your account and data live on this device only.`
              : "Your details, defaults and data. Everything is saved in this browser — no account needed."}
          </p>
        </div>
      </header>

      <div className="row g-3 g-lg-4">
        <ProfileDetailsCard />
        <DefaultsCard />
        <AccountCard />
        <DataCard />
      </div>

      <div className="text-center mt-4 mb-3">
        <Link to="/" className="btn btn-outline-primary fw-bold px-4 py-2 rounded-3">
          <i className="fa-solid fa-arrow-left me-2" aria-hidden></i>
          Back to Home
        </Link>
      </div>
    </div>
  );
};

export default ProfilePage;
