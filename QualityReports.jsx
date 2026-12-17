
import { useMemo, useState } from "react";
import {
  FileText,
  Download,
  Printer,
  ClipboardList,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Percent
} from "lucide-react";

import "../styles/QualityReports.css";

const pad = (number) => String(number).padStart(2, "0");

const fmt = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}`;

const parse = (value) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const addDays = (date, amount) => {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
};

const nice = (date) =>
  date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });

const todayStr = fmt(new Date());

const INSPECTION_KEY = "qualityInspections";
const DEFECT_KEY = "qualityDefects";

/* Convert saved dates into YYYY-MM-DD format */

const normalizeDate = (value) => {
  if (!value) return "";

  const datePart = String(value).slice(0, 10);

  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    return datePart;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? "" : fmt(date);
};

/* Read saved localStorage records */

function load(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/* Normalize inspection fields */

function normalizeInspection(item) {
  return {
    ...item,

    id: item.id || item.inspectionId || "N/A",

    product:
      item.product ||
      item.productName ||
      item.productCode ||
      "Unknown Product",

    inspector:
      item.inspector ||
      item.inspectorName ||
      "Unknown Inspector",

    status: String(item.status || "pending").toLowerCase(),

    date: normalizeDate(
      item.date || item.inspectionDate || item.createdAt
    )
  };
}

/* Normalize defect fields */

function normalizeDefect(item) {
  return {
    ...item,

    id: item.id || item.defectId || "N/A",

    inspectionId:
      item.inspectionId ||
      item.inspection ||
      "",

    category:
      item.category ||
      item.defectCategory ||
      "Other",

    severity: String(
      item.severity || item.defectSeverity || ""
    ),

    description:
      item.description ||
      item.defectDescription ||
      "",

    date: normalizeDate(item.date || item.createdAt)
  };
}

/* Daily, weekly and monthly report ranges */

function getRange(type, dateStr, monthStr) {
  if (type === "daily") {
    const date = parse(dateStr);

    return {
      start: date,
      end: date,
      title: `Daily Report: ${nice(date)}`
    };
  }

  if (type === "weekly") {
    const date = parse(dateStr);

    const start = addDays(
      date,
      -((date.getDay() + 6) % 7)
    );

    const end = addDays(start, 6);

    return {
      start,
      end,
      title: `Weekly Report: ${nice(start)} to ${nice(end)}`
    };
  }

  const [year, month] = monthStr.split("-").map(Number);

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0);

  const monthName = start.toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric"
  });

  return {
    start,
    end,
    title: `Monthly Report: ${monthName}`
  };
}

const csvCell = (value) =>
  `"${String(value ?? "").replace(/"/g, '""')}"`;

function QualityReports() {
  const [type, setType] = useState("daily");
  const [dateStr, setDateStr] = useState(todayStr);
  const [monthStr, setMonthStr] = useState(
    todayStr.slice(0, 7)
  );

  /*
    Read actual records from localStorage.
    Refresh the page after submitting new inspections
    or defects to reload the latest records.
  */

  const allInspections = useMemo(
    () =>
      load(INSPECTION_KEY).map(normalizeInspection),
    []
  );

  const allDefects = useMemo(
    () => load(DEFECT_KEY).map(normalizeDefect),
    []
  );

  const report = useMemo(() => {
    const range = getRange(
      type,
      dateStr || todayStr,
      monthStr || todayStr.slice(0, 7)
    );

    const from = fmt(range.start);
    const to = fmt(range.end);

    /* Filter inspections for selected period */

    const inspections = allInspections
      .filter(
        (item) =>
          item.date &&
          item.date >= from &&
          item.date <= to
      )
      .sort((a, b) => b.date.localeCompare(a.date));

    /* Filter defects for selected period */

    const defects = allDefects.filter(
      (item) =>
        item.date &&
        item.date >= from &&
        item.date <= to
    );

    /* Count inspection statuses */

    const countStatus = (status) =>
      inspections.filter(
        (item) => item.status === status
      ).length;

    const passed = countStatus("passed");
    const failed = countStatus("failed");
    const pending = countStatus("pending");

    const completed = passed + failed;

    const passRate =
      completed > 0
        ? Math.round((passed / completed) * 100)
        : 0;

    /* Defects by severity */

    const bySeverity = [
      "Critical",
      "High",
      "Medium",
      "Low"
    ].map((severity) => ({
      label: severity,
      value: defects.filter(
        (item) =>
          item.severity.toLowerCase() ===
          severity.toLowerCase()
      ).length
    }));

    /* Defects by category */

    const categoryMap = {};

    defects.forEach((item) => {
      const category = item.category || "Other";

      categoryMap[category] =
        (categoryMap[category] || 0) + 1;
    });

    const byCategory = Object.entries(categoryMap)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);

    /* Daily chart */

    const days = [];

    for (
      let date = new Date(range.start);
      date <= range.end;
      date = addDays(date, 1)
    ) {
      const key = fmt(date);

      const items = inspections.filter(
        (item) => item.date === key
      );

      const statusCount = (status) =>
        items.filter(
          (item) => item.status === status
        ).length;

      days.push({
        key,

        label:
          type === "monthly"
            ? String(date.getDate())
            : date.toLocaleDateString("en-GB", {
                weekday: "short",
                day: "numeric"
              }),

        passed: statusCount("passed"),
        failed: statusCount("failed"),
        pending: statusCount("pending"),
        total: items.length
      });
    }

    return {
      ...range,
      inspections,
      defects,
      passed,
      failed,
      pending,
      passRate,
      bySeverity,
      byCategory,
      days,
      maxDay: Math.max(
        1,
        ...days.map((day) => day.total)
      )
    };
  }, [
    type,
    dateStr,
    monthStr,
    allInspections,
    allDefects
  ]);

  /* Download CSV */

  const downloadCSV = () => {
    const rows = [
      [report.title],
      [],
      ["Total inspections", report.inspections.length],
      ["Passed", report.passed],
      ["Failed", report.failed],
      ["Pending", report.pending],
      ["Pass rate (%)", report.passRate],
      ["Total defects", report.defects.length],
      [],
      ["INSPECTION RECORDS"],
      ["ID", "Product", "Inspector", "Status", "Date"],
      ...report.inspections.map((item) => [
        item.id,
        item.product,
        item.inspector,
        item.status,
        item.date
      ]),
      [],
      ["DEFECT RECORDS"],
      [
        "Defect ID",
        "Inspection ID",
        "Category",
        "Severity",
        "Description",
        "Date"
      ],
      ...report.defects.map((item) => [
        item.id,
        item.inspectionId,
        item.category,
        item.severity,
        item.description,
        item.date
      ])
    ];

    const csv = rows
      .map((row) => row.map(csvCell).join(","))
      .join("\n");

    const blob = new Blob(
      ["\uFEFF" + csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download =
      `quality-${type}-report-${fmt(report.start)}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  const maxSeverity = Math.max(
    1,
    ...report.bySeverity.map((item) => item.value)
  );

  const maxCategory = Math.max(
    1,
    ...report.byCategory.map((item) => item.value)
  );

  return (
    <div className="report-page">
      <div className="report-heading">
        <div>
          <h1>Quality Reports</h1>
          <p>
            Review automobile manufacturing inspection
            results and defects by day, week or month.
          </p>
        </div>

        <div className="report-heading-icon">
          <FileText size={30} />
        </div>
      </div>

      {/* Report controls */}

      <div className="report-toolbar no-print">
        <div
          className="report-tabs"
          role="group"
          aria-label="Report type"
        >
          {["daily", "weekly", "monthly"].map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={type === value}
              className={type === value ? "active" : ""}
              onClick={() => setType(value)}
            >
              {value[0].toUpperCase() + value.slice(1)}
            </button>
          ))}
        </div>

        <div className="report-picker">
          {type === "monthly" ? (
            <label>
              Month

              <input
                type="month"
                value={monthStr}
                max={todayStr.slice(0, 7)}
                onChange={(event) =>
                  setMonthStr(event.target.value)
                }
              />
            </label>
          ) : (
            <label>
              {type === "weekly"
                ? "Any date in the week"
                : "Date"}

              <input
                type="date"
                value={dateStr}
                max={todayStr}
                onChange={(event) =>
                  setDateStr(event.target.value)
                }
              />
            </label>
          )}
        </div>

        <div className="report-downloads">
          <button
            type="button"
            className="dl-btn"
            onClick={downloadCSV}
          >
            <Download size={16} />
            Download CSV
          </button>

          <button
            type="button"
            className="dl-btn primary"
            onClick={() => window.print()}
          >
            <Printer size={16} />
            Download PDF
          </button>
        </div>
      </div>

      {/* Report content */}

      <div className="report-sheet">
        <div className="report-sheet-head">
          <h2>{report.title}</h2>
          <span>Generated {nice(new Date())}</span>
        </div>

        {/* Summary cards */}

        <div className="report-stats">
          <div
            className="r-stat"
            style={{ "--c": "#2563eb" }}
          >
            <ClipboardList size={20} />
            <b>{report.inspections.length}</b>
            <span>Inspections</span>
          </div>

          <div
            className="r-stat"
            style={{ "--c": "#059669" }}
          >
            <CheckCircle2 size={20} />
            <b>{report.passed}</b>
            <span>Passed</span>
          </div>

          <div
            className="r-stat"
            style={{ "--c": "#dc2626" }}
          >
            <XCircle size={20} />
            <b>{report.failed}</b>
            <span>Failed</span>
          </div>

          <div
            className="r-stat"
            style={{ "--c": "#d97706" }}
          >
            <Clock size={20} />
            <b>{report.pending}</b>
            <span>Pending</span>
          </div>

          <div
            className="r-stat"
            style={{ "--c": "#7c3aed" }}
          >
            <Percent size={20} />
            <b>{report.passRate}%</b>
            <span>Pass rate</span>
          </div>

          <div
            className="r-stat"
            style={{ "--c": "#ea580c" }}
          >
            <AlertTriangle size={20} />
            <b>{report.defects.length}</b>
            <span>Defects</span>
          </div>
        </div>

        {/* Inspections chart */}

        <div className="report-card">
          <h3>Inspections per day</h3>

          {report.inspections.length > 0 ? (
            <div
              className="day-chart"
              role="img"
              aria-label="Inspections per day, split by status"
            >
              {report.days.map((day) => (
                <div
                  className="day-col"
                  key={day.key}
                  title={`${day.key}: ${day.total} inspections`}
                >
                  <div
                    className="day-bar"
                    style={{
                      height: `${
                        (day.total / report.maxDay) * 100
                      }%`
                    }}
                  >
                    <i
                      style={{
                        flex: day.failed,
                        background: "#dc2626"
                      }}
                    />

                    <i
                      style={{
                        flex: day.pending,
                        background: "#f59e0b"
                      }}
                    />

                    <i
                      style={{
                        flex: day.passed,
                        background: "#10b981"
                      }}
                    />
                  </div>

                  <small>{day.label}</small>
                </div>
              ))}
            </div>
          ) : (
            <p className="report-empty">
              No inspections in this period.
            </p>
          )}

          <div className="chart-legend">
            <span>
              <i style={{ background: "#10b981" }} />
              Passed
            </span>

            <span>
              <i style={{ background: "#dc2626" }} />
              Failed
            </span>

            <span>
              <i style={{ background: "#f59e0b" }} />
              Pending
            </span>
          </div>
        </div>

        {/* Defect charts */}

        <div className="report-two">
          <div className="report-card">
            <h3>Defects by severity</h3>

            {report.bySeverity.map((item) => (
              <div className="h-row" key={item.label}>
                <span>{item.label}</span>

                <div className="h-track">
                  <i
                    className={`sev-${item.label.toLowerCase()}`}
                    style={{
                      width: `${
                        (item.value / maxSeverity) * 100
                      }%`
                    }}
                  />
                </div>

                <b>{item.value}</b>
              </div>
            ))}
          </div>

          <div className="report-card">
            <h3>Defects by category</h3>

            {report.byCategory.length > 0 ? (
              report.byCategory.map((item) => (
                <div className="h-row" key={item.label}>
                  <span>{item.label}</span>

                  <div className="h-track">
                    <i
                      className="cat"
                      style={{
                        width: `${
                          (item.value / maxCategory) * 100
                        }%`
                      }}
                    />
                  </div>

                  <b>{item.value}</b>
                </div>
              ))
            ) : (
              <p className="report-empty">
                No defects reported in this period.
              </p>
            )}
          </div>
        </div>

        {/* Inspection records table */}

        <div className="report-card">
          <h3>
            Inspection records ({report.inspections.length})
          </h3>

          <div className="report-table-wrap">
            <table className="report-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Product</th>
                  <th>Inspector</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>

              <tbody>
                {report.inspections.length > 0 ? (
                  report.inspections.map((item) => (
                    <tr key={item.id}>
                      <td>{item.id}</td>
                      <td>{item.product}</td>
                      <td>{item.inspector}</td>

                      <td>
                        <span
                          className={`status-pill ${item.status}`}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td>{item.date}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan="5"
                      className="report-empty"
                    >
                      No inspections in this period.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Defect records table */}

        <div className="report-card">
          <h3>
            Defect records ({report.defects.length})
          </h3>

          <div className="report-table-wrap">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Defect ID</th>
                  <th>Inspection ID</th>
                  <th>Category</th>
                  <th>Severity</th>
                  <th>Description</th>
                  <th>Date</th>
                </tr>
              </thead>

              <tbody>
                {report.defects.length > 0 ? (
                  report.defects.map((item) => (
                    <tr key={item.id}>
                      <td>{item.id}</td>
                      <td>{item.inspectionId || "-"}</td>
                      <td>{item.category}</td>
                      <td>{item.severity || "-"}</td>
                      <td>{item.description || "-"}</td>
                      <td>{item.date}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan="6"
                      className="report-empty"
                    >
                      No defects reported in this period.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default QualityReports;
