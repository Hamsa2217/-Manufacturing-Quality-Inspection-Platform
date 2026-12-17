
import { useState } from "react";
import {
  User,
  Bell,
  Shield,
  Palette,
  Save,
  Lock,
  Mail,
  Moon,
  Sun,
  CheckCircle,
  Settings as SettingsIcon
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import "../styles/Settings.css";

function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function Settings() {
  const { user, updateUser } = useAuth();

  const [activeTab, setActiveTab] = useState("profile");
  const [saved, setSaved] = useState(false);

  const [profile, setProfile] = useState({
    name: user?.name || "",
    email: user?.email || "",
    department: user?.department || ""
  });

  const [notifications, setNotifications] = useState(() =>
    readStorage(`qualityNotifications_${user?.id}`, {
      defectAlerts: true,
      inspectionUpdates: true,
      reportUpdates: true,
      emailNotifications: true
    })
  );

  const [darkMode, setDarkMode] = useState(() =>
    readStorage(`qualityDarkMode_${user?.id}`, false)
  );

  const isAdmin = user?.role === "admin";

  const tabs = [
    { id: "profile", label: "My Profile", icon: User },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "security", label: "Security", icon: Shield }
  ];

  const updateProfileField = (field, value) => {
    setProfile((previous) => ({
      ...previous,
      [field]: value
    }));
  };

  const toggleNotification = (field) => {
    setNotifications((previous) => ({
      ...previous,
      [field]: !previous[field]
    }));
  };

  const handleSave = () => {
    if (!profile.name.trim() || !profile.email.trim()) {
      alert("Name and email are required.");
      return;
    }

    updateUser({
      name: profile.name.trim(),
      email: profile.email.trim(),
      department: profile.department.trim()
    });

    localStorage.setItem(
      `qualityNotifications_${user.id}`,
      JSON.stringify(notifications)
    );

    localStorage.setItem(
      `qualityDarkMode_${user.id}`,
      JSON.stringify(darkMode)
    );

    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="settings-page">
      <div className="settings-heading">
        <div>
          <h1>Profile & Settings</h1>
          <p>
            Manage your {isAdmin ? "administrator" : "employee"} account
            and application preferences.
          </p>
        </div>
        <SettingsIcon size={30} />
      </div>

      <div className="settings-layout">
        <aside className="settings-sidebar">
          {tabs.map((tab) => {
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                className={`settings-tab ${
                  activeTab === tab.id ? "active" : ""
                }`}
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon size={19} />
                {tab.label}
              </button>
            );
          })}
        </aside>

        <main className="settings-content">
          {activeTab === "profile" && (
            <section className="settings-section">
              <h2>{isAdmin ? "Administrator Profile" : "Employee Profile"}</h2>
              <p>View and update your account information.</p>

              <div className="profile-avatar">
                <div className="avatar-circle">
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <strong>{user?.name}</strong>
                  <p>{isAdmin ? "Administrator" : "Quality Inspector"}</p>
                </div>
              </div>

              <div className="settings-form">
                <label htmlFor="profileName">Full Name</label>
                <input
                  id="profileName"
                  value={profile.name}
                  onChange={(e) =>
                    updateProfileField("name", e.target.value)
                  }
                />

                <label htmlFor="profileEmail">Email Address</label>
                <input
                  id="profileEmail"
                  type="email"
                  value={profile.email}
                  onChange={(e) =>
                    updateProfileField("email", e.target.value)
                  }
                />

                <label htmlFor="profileId">Account ID</label>
                <input
                  id="profileId"
                  value={user?.employeeId || ""}
                  readOnly
                />

                <label htmlFor="profileRole">Account Role</label>
                <input
                  id="profileRole"
                  value={isAdmin ? "Administrator" : "Employee"}
                  readOnly
                />

                <label htmlFor="profileDepartment">Department</label>
                <input
                  id="profileDepartment"
                  value={profile.department}
                  onChange={(e) =>
                    updateProfileField("department", e.target.value)
                  }
                />
              </div>
            </section>
          )}

          {activeTab === "notifications" && (
            <section className="settings-section">
              <h2>Notification Preferences</h2>
              <p>Choose which application notifications you want to receive.</p>

              {[
                ["defectAlerts", "Defect Alerts", "Updates when defects are recorded."],
                ["inspectionUpdates", "Inspection Updates", "Updates about inspection activities."],
                ["reportUpdates", "Report Updates", "Updates about quality reports."],
                ["emailNotifications", "Email Notifications", "Your email notification preference."]
              ].map(([key, title, description]) => (
                <div className="notification-row" key={key}>
                  <div>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </div>
                  <button
                    type="button"
                    className={`toggle-switch ${
                      notifications[key] ? "enabled" : ""
                    }`}
                    onClick={() => toggleNotification(key)}
                    aria-label={`Toggle ${title}`}
                    aria-pressed={notifications[key]}
                  >
                    <span />
                  </button>
                </div>
              ))}
            </section>
          )}

          {activeTab === "appearance" && (
            <section className="settings-section">
              <h2>Appearance</h2>
              <p>Choose your preferred appearance.</p>

              <div className="appearance-option">
                <div className="appearance-icon">
                  {darkMode ? <Moon /> : <Sun />}
                </div>
                <div>
                  <h3>Dark Mode Preference</h3>
                  <p>Save your preferred display mode.</p>
                </div>
                <button
                  type="button"
                  className={`toggle-switch ${darkMode ? "enabled" : ""}`}
                  onClick={() => setDarkMode(!darkMode)}
                  aria-label="Toggle dark mode preference"
                  aria-pressed={darkMode}
                >
                  <span />
                </button>
              </div>
            </section>
          )}

          {activeTab === "security" && (
            <section className="settings-section">
              <h2>Security Settings</h2>
              <p>Review your account security options.</p>

              <div className="security-card">
                <Lock size={24} />
                <div>
                  <h3>Password</h3>
                  <p>Contact your administrator to reset your demo account password.</p>
                </div>
              </div>

              <div className="security-card">
                <Mail size={24} />
                <div>
                  <h3>Registered Email</h3>
                  <p>{user?.email}</p>
                </div>
              </div>
            </section>
          )}

          <div className="settings-footer">
            <button className="save-settings" onClick={handleSave}>
              <Save size={17} />
              Save Changes
            </button>

            {saved && (
              <span className="saved-message">
                <CheckCircle size={17} />
                Profile and preferences saved.
              </span>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default Settings;
