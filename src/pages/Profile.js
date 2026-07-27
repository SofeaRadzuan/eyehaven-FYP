import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import {
  EmailAuthProvider,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signOut,
} from "firebase/auth";

import "../styles/Profile.css";
import Navbar from "../components/Navbar";
import { auth, db } from "../firebase";
import {
  getBreakReminderSettings,
  saveBreakReminderSettings,
} from "../utils/breakReminderStorage";

function Profile() {
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const savedBreakSettings = getBreakReminderSettings();

  const defaultProfile = {
    fullName: "",
    username: "",
    email: "",
    phone: "",
    age: "",
    gender: "Prefer not to say",
    dailyScreenGoal: "4 hours",
    breakReminder: savedBreakSettings.interval,
    breakDuration: savedBreakSettings.duration,
    notification: "Enabled",
  };

  const [profile, setProfile] = useState(defaultProfile);
  const [editProfile, setEditProfile] = useState(defaultProfile);

  const [deleteForm, setDeleteForm] = useState({
    email: "",
    password: "",
    confirmPassword: "",
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      try {
        if (!user) {
          setIsLoading(false);
          navigate("/login");
          return;
        }

        setCurrentUser(user);
        await loadUserProfile(user);
      } catch (error) {
        console.error("Auth/Profile loading error:", error);
        alert("Failed to load profile.");
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  const loadUserProfile = async (user) => {
    try {
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        const data = userSnap.data();

        const loadedProfile = {
          fullName: data.fullName || "",
          username: data.username || user.displayName || "User",
          email: data.email || user.email || "",
          phone: data.phone || "",
          age: data.age || "",
          gender: data.gender || "Prefer not to say",
          dailyScreenGoal: data.dailyScreenGoal || "4 hours",
          breakReminder: data.breakReminder || savedBreakSettings.interval,
          breakDuration: data.breakDuration || savedBreakSettings.duration,
          notification: data.notification || "Enabled",
        };

        setProfile(loadedProfile);
        setEditProfile(loadedProfile);

        saveBreakReminderSettings(
          loadedProfile.breakReminder,
          loadedProfile.breakDuration
        );
      } else {
        const newProfile = {
          ...defaultProfile,
          fullName: user.displayName || "",
          username: user.displayName || "User",
          email: user.email || "",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        await setDoc(userRef, newProfile);

        setProfile(newProfile);
        setEditProfile(newProfile);

        saveBreakReminderSettings(
          newProfile.breakReminder,
          newProfile.breakDuration
        );
      }
    } catch (error) {
      console.error("Error loading profile:", error);
      alert("Failed to load profile data. Check Firestore rules.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;

    setEditProfile((prev) => ({
      ...prev,
      [name]:
        name === "breakReminder" || name === "breakDuration"
          ? Number(value)
          : value,
    }));
  };

  const handleSave = async () => {
    if (!currentUser) {
      alert("No user logged in.");
      return;
    }

    try {
      const userRef = doc(db, "users", currentUser.uid);

      const updatedProfile = {
        ...editProfile,
        email: currentUser.email,
        updatedAt: serverTimestamp(),
      };

      await updateDoc(userRef, updatedProfile);

      setProfile(editProfile);
      setIsEditing(false);

      saveBreakReminderSettings(
        editProfile.breakReminder,
        editProfile.breakDuration
      );

      alert("Profile updated successfully.");
    } catch (error) {
      console.error("Error updating profile:", error);
      alert("Failed to update profile.");
    }
  };

  const handleCancel = () => {
    setEditProfile(profile);
    setIsEditing(false);
  };

  const handleDeleteChange = (e) => {
    const { name, value } = e.target;

    setDeleteForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleDeleteAccount = async () => {
    if (!currentUser) {
      alert("No user logged in.");
      return;
    }

    if (!deleteForm.email || !deleteForm.password || !deleteForm.confirmPassword) {
      alert("Please fill in all delete account fields.");
      return;
    }

    if (deleteForm.password !== deleteForm.confirmPassword) {
      alert("Password and confirm password do not match.");
      return;
    }

    if (deleteForm.email !== currentUser.email) {
      alert("Email does not match your current account.");
      return;
    }

    const confirmDelete = window.confirm(
      "Are you sure you want to delete your account? This action cannot be undone."
    );

    if (!confirmDelete) return;

    try {
      const credential = EmailAuthProvider.credential(
        deleteForm.email,
        deleteForm.password
      );

      await reauthenticateWithCredential(currentUser, credential);
      await deleteDoc(doc(db, "users", currentUser.uid));
      await deleteUser(currentUser);

      alert("Account deleted successfully.");
      navigate("/login");
    } catch (error) {
      console.error("Error deleting account:", error);

      if (error.code === "auth/wrong-password") {
        alert("Incorrect password.");
      } else if (error.code === "auth/requires-recent-login") {
        alert("Please log in again before deleting your account.");
        await signOut(auth);
        navigate("/login");
      } else {
        alert("Failed to delete account.");
      }
    }
  };

  const getInitial = () => {
    return profile.username ? profile.username.charAt(0).toUpperCase() : "U";
  };

  if (isLoading) {
    return (
      <div className="profile-page">
        <Navbar />
        <main className="profile-content">
          <section className="profile-title-section">
            <h1>Loading Profile...</h1>
            <p>Please wait while we load your profile data.</p>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <Navbar />

      <main className="profile-content">
        <section className="profile-title-section">
          <h1>Your Profile</h1>
          <p>Manage your personal details and EyeHaven preferences.</p>
        </section>

        <section className="profile-main-card">
          <div className="profile-summary-card">
            <div className="avatar-circle">{getInitial()}</div>

            <div className="profile-summary-info">
              <h2>{profile.username || "User"}</h2>
              <p>{profile.email}</p>
            </div>

            {!isEditing && (
              <button
                className="edit-profile-button"
                onClick={() => setIsEditing(true)}
              >
                Edit Profile
              </button>
            )}
          </div>

          <div className="profile-grid">
            <section className="profile-info-card">
              <h3>Personal Information</h3>

              <div className="profile-form-grid">
                <div className="profile-field">
                  <label>Full Name</label>
                  {isEditing ? (
                    <input
                      type="text"
                      name="fullName"
                      value={editProfile.fullName}
                      onChange={handleEditChange}
                    />
                  ) : (
                    <p>{profile.fullName || "-"}</p>
                  )}
                </div>

                <div className="profile-field">
                  <label>Username</label>
                  {isEditing ? (
                    <input
                      type="text"
                      name="username"
                      value={editProfile.username}
                      onChange={handleEditChange}
                    />
                  ) : (
                    <p>{profile.username || "-"}</p>
                  )}
                </div>

                <div className="profile-field">
                  <label>Email</label>
                  {isEditing ? (
                    <input
                      type="email"
                      name="email"
                      value={editProfile.email}
                      disabled
                    />
                  ) : (
                    <p>{profile.email || "-"}</p>
                  )}
                </div>

                <div className="profile-field">
                  <label>Phone Number</label>
                  {isEditing ? (
                    <input
                      type="text"
                      name="phone"
                      value={editProfile.phone}
                      onChange={handleEditChange}
                    />
                  ) : (
                    <p>{profile.phone || "-"}</p>
                  )}
                </div>

                <div className="profile-field">
                  <label>Age</label>
                  {isEditing ? (
                    <input
                      type="number"
                      name="age"
                      value={editProfile.age}
                      onChange={handleEditChange}
                    />
                  ) : (
                    <p>{profile.age || "-"}</p>
                  )}
                </div>

                <div className="profile-field">
                  <label>Gender</label>
                  {isEditing ? (
                    <select
                      name="gender"
                      value={editProfile.gender}
                      onChange={handleEditChange}
                    >
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  ) : (
                    <p>{profile.gender || "-"}</p>
                  )}
                </div>
              </div>
            </section>

            <section className="profile-info-card">
              <h3>Monitoring Preferences</h3>

              <div className="profile-form-grid">
                <div className="profile-field">
                  <label>Daily Screen Goal</label>
                  {isEditing ? (
                    <select
                      name="dailyScreenGoal"
                      value={editProfile.dailyScreenGoal}
                      onChange={handleEditChange}
                    >
                      <option value="2 hours">2 hours</option>
                      <option value="4 hours">4 hours</option>
                      <option value="6 hours">6 hours</option>
                      <option value="8 hours">8 hours</option>
                    </select>
                  ) : (
                    <p>{profile.dailyScreenGoal}</p>
                  )}
                </div>

                <div className="profile-field">
                  <label>Break Reminder</label>
                  {isEditing ? (
                    <select
                      name="breakReminder"
                      value={editProfile.breakReminder}
                      onChange={handleEditChange}
                    >
                      <option value={15}>Every 15 minutes</option>
                      <option value={20}>Every 20 minutes</option>
                      <option value={30}>Every 30 minutes</option>
                      <option value={45}>Every 45 minutes</option>
                      <option value={60}>Every 60 minutes</option>
                    </select>
                  ) : (
                    <p>Every {profile.breakReminder} minutes</p>
                  )}
                </div>

                <div className="profile-field">
                  <label>Break Duration</label>
                  {isEditing ? (
                    <select
                      name="breakDuration"
                      value={editProfile.breakDuration}
                      onChange={handleEditChange}
                    >
                      <option value={1}>1 minute</option>
                      <option value={3}>3 minutes</option>
                      <option value={5}>5 minutes</option>
                      <option value={10}>10 minutes</option>
                    </select>
                  ) : (
                    <p>{profile.breakDuration} minutes</p>
                  )}
                </div>

                <div className="profile-field">
                  <label>Notification</label>
                  {isEditing ? (
                    <select
                      name="notification"
                      value={editProfile.notification}
                      onChange={handleEditChange}
                    >
                      <option value="Enabled">Enabled</option>
                      <option value="Disabled">Disabled</option>
                    </select>
                  ) : (
                    <p>{profile.notification}</p>
                  )}
                </div>
              </div>
            </section>
          </div>

          {isEditing && (
            <div className="profile-action-row">
              <button className="save-button" onClick={handleSave}>
                Save Changes
              </button>

              <button className="cancel-button" onClick={handleCancel}>
                Cancel
              </button>
            </div>
          )}
        </section>

        <section className="delete-account-card">
          <h2>Delete Account</h2>
          <p>
            Do you wish to delete your account and erase your data? This action
            is non-reversible. Please proceed with caution.
          </p>

          <div className="delete-form-grid">
            <div className="delete-field">
              <label>Email</label>
              <input
                type="email"
                name="email"
                value={deleteForm.email}
                onChange={handleDeleteChange}
                placeholder="Enter your email"
              />
            </div>

            <div className="delete-field">
              <label>Password</label>
              <input
                type="password"
                name="password"
                value={deleteForm.password}
                onChange={handleDeleteChange}
                placeholder="Enter your password"
              />
            </div>

            <div className="delete-field">
              <label>Confirm Password</label>
              <input
                type="password"
                name="confirmPassword"
                value={deleteForm.confirmPassword}
                onChange={handleDeleteChange}
                placeholder="Confirm your password"
              />
            </div>
          </div>

          <button className="delete-account-button" onClick={handleDeleteAccount}>
            Delete Account
          </button>
        </section>
      </main>
    </div>
  );
}

export default Profile;