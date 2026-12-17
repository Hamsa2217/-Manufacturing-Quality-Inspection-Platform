import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";

import {
  ClipboardCheck,
  CheckCircle,
  AlertTriangle,
  Clock,
  BarChart3,
  FileText,
  Users,
  Settings,
  History,
  Plus,
  ArrowRight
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

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);
ChartJS.defaults.font.family = "Inter, 'Segoe UI', system-ui, sans-serif";
ChartJS.defaults.color = "#64748b";

const pad = (n) => String(n).padStart(2, "0");
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function AdminDashboard() {
  const { user } = useAuth();

  const inspections = useMemo(() => readList("qualityInspections"), []);
  const defects = useMemo(() => readList("qualityDefects"), []);

  const total = inspections.length;
  const count = (s) => inspections.filter((i) => statusOf(i) === s).length;
  const passed = count("passed");
  const failed = count("failed");
  const pending = count("pending");

  const completed = passed + failed;
  const passRate = completed ? Math.round((passed / completed) * 100) : 0;
  const pct = (n) => (total ? `${Math.round((n / total) * 100)}% of total` : "No records yet");

  /* ---------- last 7 days ---------- */
  const weekly = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d;
    });

    const keys = days.map(dayKey);
    const series = (s) =>
      keys.map((k) => inspections.filter((i) => dayOf(i) === k && statusOf(i) === s).length);

    return {
      labels: days.map((d) =>
        d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" })
      ),
      passed: series("passed"),
      failed: series("failed"),
      pending: series("pending")
    };
  }, [inspections]);

  const weeklyTotal = [...weekly.passed, ...weekly.failed, ...weekly.pending].reduce(
    (a, b) => a + b,
    0
  );

  const barData = {
    labels: weekly.labels,
    datasets: [
      { label: "Passed", data: weekly.passed, backgroundColor: "#16a34a", borderRadius: 6 },
      { label: "Failed", data: weekly.failed, backgroundColor: "#dc2626", borderRadius: 6 },
      { label: "Pending", data: weekly.pending, backgroundColor: "#f59e0b", borderRadius: 6 }
    ]
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 8 } } },
    scales: {
      x: { stacked: true, grid: { display: false } },
      y: { stacked: true, beginAtZero: true, ticks: { precision: 0 }, grid: { color: "#eef2f7" } }
    }
  };

  const doughnutData = {
    labels: ["Passed", "Failed", "Pending"],
    datasets: [
      {
        data: [passed, failed, pending],
        backgroundColor: ["#16a34a", "#dc2626", "#f59e0b"],
        borderWidth: 3,
        borderColor: "#fff"
      }
    ]
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "68%",
    plugins: { legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 8 } } }
  };

  /* ---------- defects ---------- */
  const severities = [
    { key: "Critical", tone: "red" },
    { key: "High", tone: "orange" },
    { key: "Medium", tone: "amber" },
    { key: "Low", tone: "green" }
  ].map((s) => ({
    ...s,
    count: defects.filter((d) => String(d.severity || "").toLowerCase() === s.key.toLowerCase())
      .length
  }));

  const maxSeverity = Math.max(1, ...severities.map((s) => s.count));

  const categories = Object.entries(
    defects.reduce((acc, d) => {
      const name = d.category || "Other";
      acc[name] = (acc[name] || 0) + 1;
      return acc;
    }, {})
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const maxCategory = Math.max(1, ...categories.map(([, n]) => n));

  const recent = sortRecent(inspections).slice(0, 5);

  const stats = [
    { label: "Total Inspections", value: total, icon: ClipboardCheck, tone: "blue", hint: `${weeklyTotal} in last 7 days` },
    { label: "Passed", value: passed, icon: CheckCircle, tone: "green", hint: pct(passed) },
    { label: "Failed", value: failed, icon: AlertTriangle, tone: "red", hint: pct(failed) },
    { label: "Pending", value: pending, icon: Clock, tone: "orange", hint: pct(pending) },
    { label: "Total Defects", value: defects.length, icon: AlertTriangle, tone: "purple", hint: `${severities[0].count + severities[1].count} high / critical` }
  ];

  const modules = [
    { title: "Employee Management", description: "Create and manage employee accounts.", path: "/employees", icon: Users },
    { title: "Product Inspection", description: "Monitor and review product inspection activities.", path: "/inspection", icon: ClipboardCheck },
    { title: "Defect Management", description: "Review and manage reported product defects.", path: "/defects", icon: AlertTriangle },
    { title: "Quality Reports", description: "Daily, weekly and monthly quality summaries.", path: "/reports", icon: FileText },
    { title: "Analytics", description: "Analyze defect trends and quality performance.", path: "/analytics", icon: BarChart3 },
    { title: "Inspection History", description: "Search and review previous inspection records.", path: "/history", icon: History },
    { title: "Settings", description: "Manage your administrator profile and preferences.", path: "/settings", icon: Settings }
  ];

  return (
    <div className="role-dashboard">
      {/* ---------- Hero ---------- */}
      <section className="role-hero">
        <div>
          <span className="role-eyebrow">ADMINISTRATOR PORTAL</span>

          <h1>
            {greeting()}, {user?.name}!
          </h1>

          <p>
            Manage manufacturing inspections, defects and overall quality
            performance from one place.
          </p>

          <div className="role-hero-meta">
            <span className="role-chip">{todayLabel()}</span>
            <span className="role-chip">{total} inspections recorded</span>
          </div>

          <div className="role-hero-actions">
            <Link to="/inspection" className="role-btn primary">
              <Plus size={16} /> New Inspection
            </Link>
            <Link to="/reports" className="role-btn ghost">
              <FileText size={16} /> View Reports
            </Link>
          </div>
        </div>

        <PassRing value={passRate} label="Pass rate" />
      </section>

      {/* ---------- KPIs ---------- */}
      <div className="role-section-heading">
        <div>
          <h2>Quality Overview</h2>
          <p>Summary of the inspection records currently stored.</p>
        </div>
      </div>

      <section className="role-stat-grid">
        {stats.map((item) => (
          <StatCard key={item.label} {...item} />
        ))}
      </section>

      {/* ---------- Charts ---------- */}
      <section className="role-panel-grid">
        <div className="role-panel">
          <div className="role-panel-head">
            <h3>Inspections - Last 7 Days</h3>
            <span>By result</span>
          </div>

          {weeklyTotal ? (
            <div className="role-chart">
              <Bar data={barData} options={barOptions} />
            </div>
          ) : (
            <div className="role-empty">No inspections recorded in the last 7 days.</div>
          )}
        </div>

        <div className="role-panel">
          <div className="role-panel-head">
            <h3>Inspection Status</h3>
            <span>{total} total</span>
          </div>

          {total ? (
            <div className="role-chart">
              <Doughnut data={doughnutData} options={doughnutOptions} />
            </div>
          ) : (
            <div className="role-empty">Submit an inspection to see the status split.</div>
          )}
        </div>
      </section>

      {/* ---------- Defect insights ---------- */}
      <section className="role-panel-grid even">
        <div className="role-panel">
          <div className="role-panel-head">
            <h3>Defects by Severity</h3>
            <Link to="/defects" className="role-link">
              Manage <ArrowRight size={14} />
            </Link>
          </div>

          <div className="role-meter-list">
            {severities.map((s) => (
              <Meter key={s.key} label={s.key} count={s.count} max={maxSeverity} tone={s.tone} />
            ))}
          </div>
        </div>

        <div className="role-panel">
          <div className="role-panel-head">
            <h3>Top Defect Categories</h3>
            <span>Top 5</span>
          </div>

          {categories.length ? (
            <div className="role-meter-list">
              {categories.map(([name, n]) => (
                <Meter key={name} label={name} count={n} max={maxCategory} tone="blue" />
              ))}
            </div>
          ) : (
            <div className="role-empty">No defects reported yet.</div>
          )}
        </div>
      </section>

      {/* ---------- Recent inspections ---------- */}
      <section className="role-panel" style={{ marginTop: 18 }}>
        <div className="role-panel-head">
          <h3>Recent Inspections</h3>
          <Link to="/history" className="role-link">
            View all <ArrowRight size={14} />
          </Link>
        </div>

        {recent.length ? (
          <div className="role-table-wrap">
            <table className="role-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Batch</th>
                  <th>Inspector</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((item, index) => (
                  <tr key={item.id || index}>
                    <td><strong>{item.productName || item.product || "-"}</strong></td>
                    <td>{item.batchNumber || "-"}</td>
                    <td>{item.inspectorName || item.inspector || "-"}</td>
                    <td>{dayOf(item) || "-"}</td>
                    <td><StatusBadge status={item.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="role-empty">No inspections yet. Start with a new inspection.</div>
        )}
      </section>

      {/* ---------- Modules ---------- */}
      <div className="role-section-heading">
        <div>
          <h2>Management Modules</h2>
          <p>Open a module to manage your quality operations.</p>
        </div>
      </div>

      <section className="role-module-grid">
        {modules.map((item) => {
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

export default AdminDashboard;