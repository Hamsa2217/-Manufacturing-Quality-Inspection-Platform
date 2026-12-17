import { useState } from "react";
import { ShieldCheck, LogIn, UserPlus } from "lucide-react";
import { isFirstSetup, login, registerEmployee } from "../utils/auth";
import { getSettings, saveSettings } from "../utils/settings";
import "../styles/Settings.css";

function AuthGate({ onAuth }) {
  const first = isFirstSetup();
  const [mode, setMode] = useState(first ? "create" : "signin");
  const [v, setV] = useState({
    employeeId: "",
    name: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
    company: "",
    plant: "",
    passRate: "90",
    defectsPer100: "5"
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setV((x) => ({ ...x, [key]: e.target.value }));
  const fail = (message) => setError(message);

  const field = (id, label, type = "text", extra = {}) => (
    <div className="st-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type={type} value={v[id]} onChange={set(id)} {...extra} />
    </div>
  );

  const handleSignIn = async (e) => {
    e.preventDefault();
    if (!v.employeeId.trim() || !v.password) return fail("Enter your Employee ID and password.");

    setBusy(true);
    const r = await login(v.employeeId, v.password);
    setBusy(false);

    if (!r.ok) return fail(r.error);
    onAuth(r.employee);
  };

  const handleCreate = async (e) => {
    e.preventDefault();

    if (!/^[A-Za-z0-9-]{3,20}$/.test(v.employeeId.trim()))
      return fail("Employee ID must be 3 to 20 letters, numbers or hyphens.");
    if (!v.name.trim()) return fail("Enter your full name.");
    if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) return fail("Enter a valid email address.");
    if (v.password.length < 8) return fail("Password must be at least 8 characters.");
    if (v.password !== v.confirm) return fail("The two passwords do not match.");

    if (first) {
      const pr = Number(v.passRate);
      if (!v.company.trim()) return fail("Enter the company name.");
      if (!(pr >= 1 && pr <= 100)) return fail("Target pass rate must be from 1 to 100.");
      if (!(Number(v.defectsPer100) >= 0)) return fail("Maximum defects must be 0 or more.");
    }

    setBusy(true);
    const r = await registerEmployee({
      employeeId: v.employeeId,
      name: v.name,
      email: v.email,
      phone: v.phone,
      password: v.password
    });
    setBusy(false);

    if (!r.ok) return fail(r.error);

    if (first) {
      const s = getSettings();
      saveSettings({
        ...s,
        company: { ...s.company, name: v.company.trim(), plant: v.plant.trim() },
        targets: {
          ...s.targets,
          passRate: Number(v.passRate),
          defectsPer100: Number(v.defectsPer100)
        }
      });
    }

    onAuth(r.employee);
  };

  return (
    <div className="au-page">
      <div className="au-card">
        <div className="au-badge">
          <ShieldCheck size={26} />
        </div>

        <h1>{first ? "Set up your workspace" : "Employee access"}</h1>
        <p>
          {first
            ? "Create the administrator profile together with your company details. Other employees can join once you authorize their Employee ID."
            : "Settings are available to authorized employees only."}
        </p>

        {!first && (
          <div className="au-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              className={mode === "signin" ? "active" : ""}
              onClick={() => {
                setMode("signin");
                setError("");
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "create"}
              className={mode === "create" ? "active" : ""}
              onClick={() => {
                setMode("create");
                setError("");
              }}
            >
              Create my profile
            </button>
          </div>
        )}

        {mode === "signin" ? (
          <form onSubmit={handleSignIn} noValidate>
            {field("employeeId", "Employee ID", "text", { autoComplete: "username" })}
            {field("password", "Password", "password", { autoComplete: "current-password" })}
            {error && <p className="st-notice error" role="alert">{error}</p>}
            <button type="submit" className="st-btn primary au-submit" disabled={busy}>
              <LogIn size={16} />
              {busy ? "Signing in..." : "Sign in"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleCreate} noValidate>
            <div className="st-grid">
              {field("employeeId", "Employee ID *", "text", {
                autoComplete: "username",
                placeholder: "For example EMP-1024"
              })}
              {field("name", "Full name *", "text", { autoComplete: "name" })}
              {field("email", "Email *", "text", { inputMode: "email", autoComplete: "email" })}
              {field("phone", "Phone", "text", { inputMode: "tel", autoComplete: "tel" })}
              {field("password", "Password *", "password", { autoComplete: "new-password" })}
              {field("confirm", "Confirm password *", "password", { autoComplete: "new-password" })}
            </div>

            {first && (
              <>
                <h3>Company and targets</h3>
                <div className="st-grid">
                  {field("company", "Company name *")}
                  {field("plant", "Plant location")}
                  {field("passRate", "Target pass rate (%)", "number", { min: 1, max: 100 })}
                  {field("defectsPer100", "Max defects per 100 inspections", "number", { min: 0 })}
                </div>
              </>
            )}

            {error && <p className="st-notice error" role="alert">{error}</p>}
            <button type="submit" className="st-btn primary au-submit" disabled={busy}>
              <UserPlus size={16} />
              {busy ? "Creating..." : first ? "Create administrator profile" : "Create my profile"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default AuthGate;