
import { useMemo, useState } from "react";
import {
  BarChart3,
  ClipboardList,
  TrendingUp,
  TrendingDown,
  Percent,
  AlertTriangle,
  CalendarDays,
  Gauge,
  RefreshCw
} from "lucide-react";
import "../styles/Analytics.css";

const INSPECTION_KEY = "qualityInspections";
const DEFECT_KEY = "qualityDefects";

/* ---------------- DATE HELPERS ---------------- */

const pad = (number) => String(number).padStart(2, "0");

const formatDate = (date) => {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const addDays = (date, number) => {
  const result = new Date(date);
  result.setDate(result.getDate() + number);
  return result;
};

const parseDate = (value) => {
  if (!value) return "";

  // Supports YYYY-MM-DD and ISO date strings.
  const text = String(value).trim();
  const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  // Supports DD/MM/YYYY.
  const slashMatch = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

  if (slashMatch) {
    return `${slashMatch[3]}-${slashMatch[2]}-${slashMatch[1]}`;
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) return "";

  return formatDate(parsed);
};

/* ---------------- DATA HELPERS ---------------- */

const readLocalData = (key) => {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.error(`Unable to read ${key}:`, error);
    return [];
  }
};

const normalizeStatus = (value) => {
  const status = String(value || "").trim().toLowerCase();

  if (["passed", "pass", "approved"].includes(status)) return "passed";
  if (["failed", "fail", "rejected"].includes(status)) return "failed";
  if (["pending", "in progress", "in-progress"].includes(status)) return "pending";

  return status || "pending";
};

const normalizeInspection = (item, index) => ({
  id: item.id || item.inspectionId || `inspection-${index}`,
  product:
    item.product ||
    item.productName ||
    item.productCode ||
    item.productId ||
    "Unknown Product",
  inspector:
    item.inspector ||
    item.inspectorName ||
    item.employeeName ||
    "Unknown Inspector",
  status: normalizeStatus(item.status || item.inspectionStatus),
  date: parseDate(
    item.date ||
    item.inspectionDate ||
    item.createdAt ||
    item.updatedAt
  )
});

const normalizeDefect = (item, index) => ({
  id: item.id || item.defectId || `defect-${index}`,
  category:
    item.category ||
    item.defectCategory ||
    item.type ||
    "Uncategorized",
  severity: String(
    item.severity ||
    item.defectSeverity ||
    "Low"
  ).trim(),
  date: parseDate(
    item.date ||
    item.defectDate ||
    item.reportedAt ||
    item.createdAt ||
    item.inspectionDate
  )
});

const isWithinRange = (date, from, to) => {
  // Keep records with no date visible in totals and breakdowns.
  // They cannot be assigned to a specific chart day.
  if (!date) return true;
  return date >= from && date <= to;
};

/* ---------------- LINE CHART ---------------- */

function LineChart({ data, color, id, max, suffix = "" }) {
  const width = 640;
  const height = 230;
  const left = 38;
  const right = 14;
  const top = 14;
  const bottom = 30;

  const innerWidth = width - left - right;
  const innerHeight = height - top - bottom;

  const values = data.map((item) => item.value);
  const peak = Math.max(1, ...values);
  const ceiling = max || Math.max(4, Math.ceil(peak / 4) * 4);

  const x = (index) =>
    left +
    (data.length <= 1
      ? innerWidth / 2
      : (index * innerWidth) / (data.length - 1));

  const y = (value) =>
    top + innerHeight - (value / ceiling) * innerHeight;

  const line = data
    .map(
      (item, index) =>
        `${index === 0 ? "M" : "L"}${x(index).toFixed(1)},${y(
          item.value
        ).toFixed(1)}`
    )
    .join(" ");

  const area = data.length
    ? `${line} L${x(data.length - 1)},${top + innerHeight} L${x(
        0
      )},${top + innerHeight} Z`
    : "";

  const labelStep = Math.max(1, Math.ceil(data.length / 8));

  return (
    <svg className="an-svg" viewBox={`0 0 ${width} ${height}`} role="img">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {[0, 1, 2, 3, 4].map((tick) => {
        const value = (ceiling * tick) / 4;

        return (
          <g key={tick}>
            <line
              x1={left}
              x2={width - right}
              y1={y(value)}
              y2={y(value)}
              className="an-grid"
            />
            <text
              x={left - 8}
              y={y(value) + 4}
              textAnchor="end"
              className="an-axis"
            >
              {Math.round(value)}
              {suffix}
            </text>
          </g>
        );
      })}

      {area && <path d={area} fill={`url(#${id})`} />}

      {line && (
        <path
          d={line}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}

      {data.map((item, index) => (
        <g key={`${item.label}-${index}`}>
          <circle
            cx={x(index)}
            cy={y(item.value)}
            r={data.length > 40 ? 2 : 4}
            fill="#fff"
            stroke={color}
            strokeWidth="2"
          >
            <title>{`${item.label}: ${item.value}${suffix}`}</title>
          </circle>

          {index % labelStep === 0 && (
            <text
              x={x(index)}
              y={height - 8}
              textAnchor="middle"
              className="an-axis"
            >
              {item.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

/* ---------------- DONUT CHART ---------------- */

function Donut({ parts, centerValue, centerLabel }) {
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const actualTotal = parts.reduce((sum, part) => sum + part.value, 0);
  const total = actualTotal || 1;

  let offset = 0;

  return (
    <svg
      className="an-donut"
      viewBox="0 0 200 200"
      role="img"
      aria-label={`${centerLabel} ${centerValue}`}
    >
      <circle
        cx="100"
        cy="100"
        r={radius}
        fill="none"
        stroke="#eef2f8"
        strokeWidth="24"
      />

      {actualTotal > 0 &&
        parts.map((part) => {
          if (!part.value) return null;

          const length = (part.value / total) * circumference;

          const segment = (
            <circle
              key={part.label}
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke={part.color}
              strokeWidth="24"
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 100 100)"
            >
              <title>{`${part.label}: ${part.value}`}</title>
            </circle>
          );

          offset += length;
          return segment;
        })}

      <text
        x="100"
        y="98"
        textAnchor="middle"
        className="an-donut-value"
      >
        {centerValue}
      </text>

      <text
        x="100"
        y="120"
        textAnchor="middle"
        className="an-donut-label"
      >
        {centerLabel}
      </text>
    </svg>
  );
}

/* ---------------- MAIN ANALYTICS PAGE ---------------- */

function Analytics() {
  const [days, setDays] = useState(30);
  const [refreshKey, setRefreshKey] = useState(0);

  const inspections = useMemo(() => {
    return readLocalData(INSPECTION_KEY).map(normalizeInspection);
  }, [refreshKey]);

  const defects = useMemo(() => {
    return readLocalData(DEFECT_KEY).map(normalizeDefect);
  }, [refreshKey]);

  const analytics = useMemo(() => {
    const today = new Date();
    const start = addDays(today, -(days - 1));

    const from = formatDate(start);
    const to = formatDate(today);

    const previousFrom = formatDate(addDays(start, -days));
    const previousTo = formatDate(addDays(start, -1));

    const inspectionRange = inspections.filter((item) =>
      isWithinRange(item.date, from, to)
    );

    const defectRange = defects.filter((item) =>
      isWithinRange(item.date, from, to)
    );

    const previousInspections = inspections.filter((item) => {
      return (
        item.date &&
        item.date >= previousFrom &&
        item.date <= previousTo
      );
    });

    const countStatus = (list, status) =>
      list.filter((item) => item.status === status).length;

    const calculatePassRate = (list) => {
      const passed = countStatus(list, "passed");
      const failed = countStatus(list, "failed");
      const completed = passed + failed;

      return completed
        ? Math.round((passed / completed) * 100)
        : 0;
    };

    const passed = countStatus(inspectionRange, "passed");
    const failed = countStatus(inspectionRange, "failed");
    const pending = countStatus(inspectionRange, "pending");

    const passRate = calculatePassRate(inspectionRange);
    const previousPassRate = calculatePassRate(previousInspections);
    const delta = passRate - previousPassRate;

    // Create daily buckets for 7 and 30 days.
    // For 90 days, group records by week.
    const bucketSize = days <= 30 ? 1 : 7;
    const buckets = [];

    for (let index = 0; index * bucketSize < days; index++) {
      const bucketStart = addDays(start, index * bucketSize);
      const bucketEnd = new Date(
        Math.min(
          addDays(bucketStart, bucketSize - 1).getTime(),
          today.getTime()
        )
      );

      const bucketFrom = formatDate(bucketStart);
      const bucketTo = formatDate(bucketEnd);

      const bucketInspections = inspectionRange.filter(
        (item) =>
          item.date &&
          item.date >= bucketFrom &&
          item.date <= bucketTo
      );

      const bucketDefects = defectRange.filter(
        (item) =>
          item.date &&
          item.date >= bucketFrom &&
          item.date <= bucketTo
      );

      const bucketPassed = countStatus(bucketInspections, "passed");
      const bucketFailed = countStatus(bucketInspections, "failed");

      buckets.push({
        label: `${bucketStart.getDate()}/${bucketStart.getMonth() + 1}`,
        defects: bucketDefects.length,
        passRate:
          bucketPassed + bucketFailed
            ? Math.round(
                (bucketPassed / (bucketPassed + bucketFailed)) * 100
              )
            : 0
      });
    }

    // Group inspections by product or inspector.
    const groupInspections = (field) => {
      const grouped = {};

      inspectionRange.forEach((item) => {
        const name = item[field] || "Unknown";

        if (!grouped[name]) {
          grouped[name] = {
            label: name,
            passed: 0,
            failed: 0,
            pending: 0,
            total: 0
          };
        }

        grouped[name].total++;

        if (item.status === "passed") {
          grouped[name].passed++;
        } else if (item.status === "failed") {
          grouped[name].failed++;
        } else {
          grouped[name].pending++;
        }
      });

      return Object.values(grouped)
        .map((group) => ({
          ...group,
          rate:
            group.passed + group.failed
              ? Math.round(
                  (group.passed / (group.passed + group.failed)) * 100
                )
              : 0
        }))
        .sort((a, b) => b.total - a.total);
    };

    // Defect category breakdown.
    const categoryMap = {};

    defectRange.forEach((item) => {
      const category = item.category || "Uncategorized";
      categoryMap[category] = (categoryMap[category] || 0) + 1;
    });

    const byCategory = Object.entries(categoryMap)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);

    // Defect severity breakdown.
    const bySeverity = ["Critical", "High", "Medium", "Low"].map(
      (severity) => ({
        label: severity,
        value: defectRange.filter(
          (item) =>
            item.severity.toLowerCase() === severity.toLowerCase()
        ).length
      })
    );

    return {
      total: inspectionRange.length,
      passed,
      failed,
      pending,
      passRate,
      delta,
      defects: defectRange.length,
      perDay: (inspectionRange.length / days).toFixed(1),
      defectsPer100: inspectionRange.length
        ? ((defectRange.length / inspectionRange.length) * 100).toFixed(1)
        : "0.0",
      buckets,
      byProduct: groupInspections("product"),
      byInspector: groupInspections("inspector"),
      byCategory,
      bySeverity
    };
  }, [days, inspections, defects]);

  const maxCategory = Math.max(
    1,
    ...analytics.byCategory.map((item) => item.value)
  );

  const maxSeverity = Math.max(
    1,
    ...analytics.bySeverity.map((item) => item.value)
  );

  const positiveDelta = analytics.delta >= 0;

  return (
    <div className="an-page">
      {/* Page heading */}
      <div className="an-heading">
        <div>
          <h1>Quality Analytics</h1>
          <p>
            Track defect trends and manufacturing quality performance.
          </p>
        </div>

        <div className="an-heading-icon">
          <BarChart3 size={30} />
        </div>
      </div>

      {/* Date filter and refresh */}
      <div className="an-toolbar">
        <div className="an-range" role="group" aria-label="Time range">
          <CalendarDays size={16} />

          {[7, 30, 90].map((number) => (
            <button
              key={number}
              type="button"
              aria-pressed={days === number}
              className={days === number ? "active" : ""}
              onClick={() => setDays(number)}
            >
              Last {number} days
            </button>
          ))}
        </div>

        <button
          type="button"
          className="an-refresh"
          onClick={() => setRefreshKey((value) => value + 1)}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {/* Summary cards */}
      <div className="an-stats">
        <div className="an-stat" style={{ "--c": "#2563eb" }}>
          <ClipboardList size={20} />
          <b>{analytics.total}</b>
          <span>Total inspections</span>
          <small>{analytics.perDay} per day on average</small>
        </div>

        <div className="an-stat" style={{ "--c": "#059669" }}>
          <Percent size={20} />
          <b>{analytics.passRate}%</b>
          <span>Pass rate</span>
          <small className={positiveDelta ? "good" : "bad"}>
            {positiveDelta ? (
              <TrendingUp size={13} />
            ) : (
              <TrendingDown size={13} />
            )}
            {positiveDelta ? "+" : ""}
            {analytics.delta} pts vs previous {days} days
          </small>
        </div>

        <div className="an-stat" style={{ "--c": "#dc2626" }}>
          <AlertTriangle size={20} />
          <b>{analytics.defects}</b>
          <span>Defects reported</span>
          <small>{analytics.failed} failed inspections</small>
        </div>

        <div className="an-stat" style={{ "--c": "#7c3aed" }}>
          <Gauge size={20} />
          <b>{analytics.defectsPer100}</b>
          <span>Defects per 100 inspections</span>
          <small>Lower is better</small>
        </div>
      </div>

      {/* Trends */}
      <div className="an-grid-2">
        <div className="an-card">
          <div className="an-card-head">
            <h2>Defect trend</h2>
            <span>
              {days <= 30 ? "Defects per day" : "Defects per week"}
            </span>
          </div>

          <LineChart
            id="gDefects"
            color="#ea580c"
            data={analytics.buckets.map((item) => ({
              label: item.label,
              value: item.defects
            }))}
          />
        </div>

        <div className="an-card">
          <div className="an-card-head">
            <h2>Quality performance</h2>
            <span>Pass rate (%)</span>
          </div>

          <LineChart
            id="gRate"
            color="#059669"
            max={100}
            suffix="%"
            data={analytics.buckets.map((item) => ({
              label: item.label,
              value: item.passRate
            }))}
          />
        </div>
      </div>

      {/* Pass / fail analysis */}
      <div className="an-grid-3">
        <div className="an-card">
          <div className="an-card-head">
            <h2>Pass / fail analysis</h2>
          </div>

          <div className="an-donut-wrap">
            <Donut
              centerValue={`${analytics.passRate}%`}
              centerLabel="pass rate"
              parts={[
                {
                  label: "Passed",
                  value: analytics.passed,
                  color: "#10b981"
                },
                {
                  label: "Failed",
                  value: analytics.failed,
                  color: "#dc2626"
                },
                {
                  label: "Pending",
                  value: analytics.pending,
                  color: "#f59e0b"
                }
              ]}
            />

            <ul className="an-legend">
              <li>
                <i style={{ background: "#10b981" }} />
                Passed <b>{analytics.passed}</b>
              </li>
              <li>
                <i style={{ background: "#dc2626" }} />
                Failed <b>{analytics.failed}</b>
              </li>
              <li>
                <i style={{ background: "#f59e0b" }} />
                Pending <b>{analytics.pending}</b>
              </li>
            </ul>
          </div>
        </div>

        {/* Product performance */}
        <div className="an-card an-span-2">
          <div className="an-card-head">
            <h2>Pass / fail by product</h2>
            <span>Pass rate per product</span>
          </div>

          {analytics.byProduct.length > 0 ? (
            analytics.byProduct.map((product) => (
              <div className="an-prod" key={product.label}>
                <div className="an-prod-top">
                  <span>{product.label}</span>
                  <b>{product.rate}% pass</b>
                </div>

                <div
                  className="an-stack"
                  role="img"
                  aria-label={`${product.passed} passed, ${product.failed} failed, ${product.pending} pending`}
                >
                  <i
                    style={{
                      flex: product.passed,
                      background: "#10b981"
                    }}
                  />
                  <i
                    style={{
                      flex: product.failed,
                      background: "#dc2626"
                    }}
                  />
                  <i
                    style={{
                      flex: product.pending,
                      background: "#f59e0b"
                    }}
                  />
                </div>

                <small>
                  {product.passed} passed, {product.failed} failed,{" "}
                  {product.pending} pending
                </small>
              </div>
            ))
          ) : (
            <p className="an-empty">
              No inspections in this period.
            </p>
          )}
        </div>
      </div>

      {/* Defect breakdown */}
      <div className="an-grid-2">
        <div className="an-card">
          <div className="an-card-head">
            <h2>Defects by category</h2>
          </div>

          {analytics.byCategory.length > 0 ? (
            analytics.byCategory.map((category) => (
              <div className="an-hrow" key={category.label}>
                <span>{category.label}</span>

                <div className="an-track">
                  <i
                    className="cat"
                    style={{
                      width: `${
                        (category.value / maxCategory) * 100
                      }%`
                    }}
                  />
                </div>

                <b>{category.value}</b>
              </div>
            ))
          ) : (
            <p className="an-empty">No defects in this period.</p>
          )}
        </div>

        <div className="an-card">
          <div className="an-card-head">
            <h2>Defects by severity</h2>
          </div>

          {analytics.bySeverity.map((severity) => (
            <div className="an-hrow" key={severity.label}>
              <span>{severity.label}</span>

              <div className="an-track">
                <i
                  className={`sev-${severity.label.toLowerCase()}`}
                  style={{
                    width: `${
                      (severity.value / maxSeverity) * 100
                    }%`
                  }}
                />
              </div>

              <b>{severity.value}</b>
            </div>
          ))}
        </div>
      </div>

      {/* Inspector statistics */}
      <div className="an-card">
        <div className="an-card-head">
          <h2>Inspector statistics</h2>
          <span>Inspections in the selected period</span>
        </div>

        <div className="an-table-wrap">
          <table className="an-table">
            <thead>
              <tr>
                <th>Inspector</th>
                <th>Inspections</th>
                <th>Passed</th>
                <th>Failed</th>
                <th>Pending</th>
                <th>Pass rate</th>
              </tr>
            </thead>

            <tbody>
              {analytics.byInspector.length > 0 ? (
                analytics.byInspector.map((inspector) => (
                  <tr key={inspector.label}>
                    <td>{inspector.label}</td>
                    <td>{inspector.total}</td>
                    <td>{inspector.passed}</td>
                    <td>{inspector.failed}</td>
                    <td>{inspector.pending}</td>
                    <td>
                      <span
                        className={`an-pill ${
                          inspector.rate >= 85
                            ? "ok"
                            : inspector.rate >= 70
                            ? "mid"
                            : "low"
                        }`}
                      >
                        {inspector.rate}%
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="an-empty">
                    No inspections in this period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Analytics;
