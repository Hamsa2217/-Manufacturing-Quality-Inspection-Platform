import { useMemo } from "react";
import { Link } from "react-router-dom";

import {
  ClipboardCheck,
  CheckCircle,
  AlertTriangle,
  Clock,
  History,
  UserCircle,
  ArrowRight,
  Plus
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import StatCard from "../components/StatCard";
import {
  readList,
  statusOf,
  dayOf,
  sortRecent,
  greeting,
  todayLabel,
  StatusBadge,
  PassRing,
  Meter
} from "../components/DashboardKit";

import "../styles/RoleDashboard.css";

function EmployeeDashboard() {
  const { user } = useAuth();

  const inspections = useMemo(() => readList("qualityInspections"), []);
  const defects = useMemo(() => readList("qualityDefects"), []);

  // Identify records belonging to the logged-in employee
  const belongsToUser = (item) => {
    const owner = String(
      item.reportedById ||
        item.reportedByEmail ||
        item.reportedByName ||
        item.employeeId ||
        item.inspectorId ||
        item.email ||
        item.inspector ||
        ""
    ).toLowerCase();

    return (
      owner === String(user?.employeeId || "").toLowerCase() ||
      owner === String(user?.email || "").toLowerCase() ||
      owner === String(user?.name || "").toLowerCase()
    );
  };

  const myInspections = inspections.filter(belongsToUser);
  const myDefects = defects.filter(belongsToUser);

  const count = (s) => myInspections.filter((i) => statusOf(i) === s).length;
  const passed = count("passed");
  const failed = count("failed");
  const pending = count("pending");

  const completed = passed + failed;
  const passRate = completed ? Math.round((passed / completed) * 100) : 0;
  const maxResult = Math.max(1, passed, failed, pending);

  const recentInspections = sortRecent(myInspections).slice(0, 5);
  const recentDefects = sortRecent(myDefects).slice(0, 4);

  const stats = [
    { label: "My Inspections", value: myInspections.length, icon: ClipboardCheck, tone: "blue", hint: "All submitted by you" },
    { label: "Completed", value: completed, icon: CheckCircle, tone: "green", hint: `${passed} passed / ${failed} failed` },
    { label: "Pending", value: pending, icon: Clock, tone: "orange", hint: "Waiting for result" },
    { label: "My Reported Defects", value: myDefects.length, icon: AlertTriangle, tone: "red", hint: "Reported by you" }
  ];

  const actions = [
    { title: "Product Inspection", description: "Start or submit a product quality inspection.", path: "/inspection", icon: ClipboardCheck },
    { title: "Report a Defect", description: "Record a defect with its category, severity and image.", path: "/defects", icon: AlertTriangle },
    { title: "My Inspection History", description: "Review your previous inspection records.", path: "/history", icon: History },
    { title: "My Profile", description: "View and update your personal account information.", path: "/settings", icon: UserCircle }
  ];

  return (
    <div className="role-dashboard">
      {/* ---------- Hero ---------- */}
      <section className="role-hero">
        <div>
          <span className="role-eyebrow">EMPLOYEE PORTAL</span>

          <h1>
            {greeting()}, {user?.name}!
          </h1>

          <p>Manage your inspection activities and report product defects.</p>

          <div className="role-hero-meta">
            <span className="role-chip">ID: {user?.employeeId || "-"}</span>
            <span className="role-chip">{user?.department || "No department"}</span>
            <span className="role-chip">{todayLabel()}</span>
          </div>

          <div className="role-hero-actions">
            <Link to="/inspection" className="role-btn primary">
              <Plus size={16} /> New Inspection
            </Link>
            <Link to="/defects" className="role-btn ghost">
              <AlertTriangle size={16} /> Report Defect
            </Link>
          </div>
        </div>

        <PassRing value={passRate} label="My pass rate" />
      </section>

      {/* ---------- Summary ---------- */}
      <div className="role-section-heading">
        <div>
          <h2>My Work Summary</h2>
          <p>Records associated with your employee account.</p>
        </div>
      </div>

      <section className="role-stat-grid">
        {stats.map((item) => (
          <StatCard key={item.label} {...item} />
        ))}
      </section>

      {/* ---------- Results + defects ---------- */}
      <section className="role-panel-grid even">
        <div className="role-panel">
          <div className="role-panel-head">
            <h3>My Inspection Results</h3>
            <span>{myInspections.length} total</span>
          </div>

          <div className="role-meter-list">
            <Meter label="Passed" count={passed} max={maxResult} tone="green" />
            <Meter label="Failed" count={failed} max={maxResult} tone="red" />
            <Meter label="Pending" count={pending} max={maxResult} tone="orange" />
          </div>
        </div>

        <div className="role-panel">
          <div className="role-panel-head">
            <h3>My Recent Defects</h3>
            <Link to="/defects" className="role-link">
              Open <ArrowRight size={14} />
            </Link>
          </div>

          {recentDefects.length ? (
            <div className="role-list">
              {recentDefects.map((d, index) => (
                <div className="role-list-item" key={d.id || index}>
                  <div>
                    <strong>{d.category || "Defect"}</strong>
                    <span>{d.date || dayOf(d) || "-"}</span>
                  </div>

                  <span className={`role-badge sev-${String(d.severity || "low").toLowerCase()}`}>
                    {d.severity || "Low"}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="role-empty">You have not reported any defects yet.</div>
          )}
        </div>
      </section>

      {/* ---------- Recent inspections ---------- */}
      <section className="role-panel" style={{ marginTop: 18 }}>
        <div className="role-panel-head">
          <h3>My Recent Inspections</h3>
          <Link to="/history" className="role-link">
            View all <ArrowRight size={14} />
          </Link>
        </div>

        {recentInspections.length ? (
          <div className="role-table-wrap">
            <table className="role-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Batch</th>
                  <th>Line</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentInspections.map((item, index) => (
                  <tr key={item.id || index}>
                    <td><strong>{item.productName || item.product || "-"}</strong></td>
                    <td>{item.batchNumber || "-"}</td>
                    <td>{item.productionLine || "-"}</td>
                    <td>{dayOf(item) || "-"}</td>
                    <td><StatusBadge status={item.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="role-empty">No inspections yet. Start your first one.</div>
        )}
      </section>

      {/* ---------- Work modules ---------- */}
      <div className="role-section-heading">
        <div>
          <h2>My Work Modules</h2>
          <p>Choose what you want to work on.</p>
        </div>
      </div>

      <section className="role-module-grid">
        {actions.map((item) => {
          const Icon = item.icon;

          return (
            <Link to={item.path} className="role-module-card" key={item.title}>
              <div className="role-module-icon">
                <Icon size={23} />
              </div>

              <h3>{item.title}</h3>
              <p>{item.description}</p>

              <span>
                Open module <ArrowRight size={15} />
              </span>
            </Link>
          );
        })}
      </section>
    </div>
  );
}

export default EmployeeDashboard;