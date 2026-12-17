/* Small helpers + parts shared by Admin and Employee dashboards */

export function readList(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export const statusOf = (item) => String(item?.status || "").toLowerCase();

export const dayOf = (item) =>
  String(item?.inspectionDate || item?.date || item?.createdAt || "").slice(0, 10);

export const sortRecent = (list) =>
  [...list].sort((a, b) =>
    String(b.createdAt || dayOf(b)).localeCompare(String(a.createdAt || dayOf(a)))
  );

export function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function todayLabel() {
  return new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

export function StatusBadge({ status }) {
  const value = String(status || "pending").toLowerCase();
  return <span className={`role-badge ${value}`}>{value}</span>;
}

export function PassRing({ value = 0, label = "Pass rate" }) {
  const R = 44;
  const C = 2 * Math.PI * R;

  return (
    <div className="role-ring">
      <svg viewBox="0 0 110 110">
        <circle cx="55" cy="55" r={R} className="role-ring-track" />
        <circle
          cx="55"
          cy="55"
          r={R}
          className="role-ring-fill"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - value / 100)}
          transform="rotate(-90 55 55)"
        />
      </svg>

      <div className="role-ring-text">
        <strong>{value}%</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

export function Meter({ label, count, max, tone }) {
  return (
    <div className={`role-meter tone-${tone}`}>
      <span className="role-meter-label">{label}</span>
      <div className="role-meter-track">
        <i style={{ width: `${max ? (count / max) * 100 : 0}%` }} />
      </div>
      <b>{count}</b>
    </div>
  );
}