
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ClipboardCheck,
  Save,
  RotateCcw,
  Package,
  Factory,
  CheckCircle,
  XCircle,
  Clock,
  ArrowRight
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import "../styles/ProductInspection.css";

const getToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const makeInitialForm = (name = "") => ({
  productName: "",
  productCode: "",
  batchNumber: "",
  category: "",
  productionLine: "",
  shift: "",
  manufacturingDate: "",
  inspectionDate: getToday(),
  inspectorName: name,
  batchQuantity: "",
  sampleSize: "",
  status: "pending",
  notes: ""
});

const REQUIRED = [
  "productName",
  "productCode",
  "batchNumber",
  "category",
  "productionLine",
  "shift",
  "manufacturingDate",
  "inspectionDate",
  "inspectorName",
  "batchQuantity",
  "sampleSize"
];

const CATEGORIES = [
  "Automotive",
  "Mechanical Parts",
  "Electronics",
  "Textiles",
  "Packaging",
  "Food & Beverage",
  "Other"
];

const STATUS_OPTIONS = [
  {
    value: "passed",
    label: "Passed",
    hint: "Meets quality standard",
    icon: CheckCircle,
    tone: "green"
  },
  {
    value: "failed",
    label: "Failed",
    hint: "Does not meet standard",
    icon: XCircle,
    tone: "red"
  },
  {
    value: "pending",
    label: "Pending",
    hint: "Awaiting final result",
    icon: Clock,
    tone: "orange"
  }
];

function readInspections() {
  try {
    const data = JSON.parse(
      localStorage.getItem("qualityInspections") || "[]"
    );

    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export default function ProductInspection() {
  const { user } = useAuth();

  const [form, setForm] = useState(() =>
    makeInitialForm(user?.name || "")
  );

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const update = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value
    }));

    setError("");
    setMessage("");
  };

  const setStatus = (value) => {
    setForm((current) => ({
      ...current,
      status: value
    }));

    setError("");
    setMessage("");
  };

  const filled = useMemo(
    () =>
      REQUIRED.filter(
        (key) => String(form[key]).trim() !== ""
      ).length,
    [form]
  );

  const progress = Math.round(
    (filled / REQUIRED.length) * 100
  );

  const samplePercent =
    Number(form.batchQuantity) > 0 &&
    Number(form.sampleSize) > 0
      ? Math.round(
          (Number(form.sampleSize) /
            Number(form.batchQuantity)) *
            100
        )
      : null;

  const reset = () => {
    setForm(makeInitialForm(user?.name || ""));
    setMessage("");
    setError("");
  };

  const submit = (event) => {
    event.preventDefault();

    if (
      Number(form.batchQuantity) <= 0 ||
      Number(form.sampleSize) <= 0
    ) {
      setError("Batch quantity and sample size must be greater than zero.");
      return;
    }

    if (Number(form.sampleSize) > Number(form.batchQuantity)) {
      setError(
        "Sample size cannot be greater than the batch quantity."
      );
      return;
    }

    const records = readInspections();

    const record = {
      ...form,

      id: `INS-${Date.now()}`,

      product: form.productName,
      inspector: form.inspectorName,
      date: form.inspectionDate,

      batchQuantity: Number(form.batchQuantity),
      sampleSize: Number(form.sampleSize),

      status: form.status.toLowerCase(),

      inspectorEmail: user?.email || "",
      inspectorId: user?.employeeId || "",

      createdAt: new Date().toISOString()
    };

    try {
      localStorage.setItem(
        "qualityInspections",
        JSON.stringify([record, ...records])
      );

      setForm(makeInitialForm(user?.name || ""));
      setError("");
      setMessage(
        `Inspection ${record.id} submitted successfully.`
      );

      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });
    } catch {
      setError(
        "Unable to save inspection. Browser storage may be full."
      );
    }
  };

  return (
    <div className="inspection-page pi-page">
      <div className="inspection-heading">
        <div className="inspection-heading-icon">
          <ClipboardCheck size={28} />
        </div>

        <div>
          <h1>Product Inspection</h1>
          <p>
            Enter automobile product information and submit
            the inspection result.
          </p>
        </div>
      </div>

      {message && (
        <div className="pi-alert success" role="status">
          <CheckCircle size={18} />
          <span>{message}</span>

          <Link to="/history">
            View history <ArrowRight size={14} />
          </Link>
        </div>
      )}

      {error && (
        <div className="pi-alert error" role="alert">
          <XCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="pi-progress">
        <div className="pi-progress-text">
          <strong>Form completion</strong>
          <span>
            {filled} of {REQUIRED.length} required fields
          </span>
        </div>

        <div className="pi-progress-track">
          <i style={{ width: `${progress}%` }} />
        </div>

        <b>{progress}%</b>
      </div>

      <form className="pi-form" onSubmit={submit}>
        {/* Product Details */}

        <section className="pi-card">
          <div className="pi-card-head">
            <span className="pi-step">1</span>

            <div>
              <h2>Product Details</h2>
              <p>
                Identify the automobile product and batch
                being inspected.
              </p>
            </div>

            <Package size={22} className="pi-card-icon" />
          </div>

          <div className="pi-grid">
            <label>
              Product Name *
              <input
                name="productName"
                value={form.productName}
                onChange={update}
                required
                placeholder="e.g. Brake Disc"
              />
            </label>

            <label>
              Product ID / Code *
              <input
                name="productCode"
                value={form.productCode}
                onChange={update}
                required
                placeholder="e.g. BRK-001"
              />
            </label>

            <label>
              Batch Number *
              <input
                name="batchNumber"
                value={form.batchNumber}
                onChange={update}
                required
                placeholder="e.g. BATCH-1001"
              />
            </label>

            <label>
              Category *
              <select
                name="category"
                value={form.category}
                onChange={update}
                required
              >
                <option value="">Select category</option>

                {CATEGORIES.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Batch Quantity *
              <input
                type="number"
                min="1"
                name="batchQuantity"
                value={form.batchQuantity}
                onChange={update}
                required
                placeholder="e.g. 500"
              />
            </label>

            <label>
              Sample Size *
              <input
                type="number"
                min="1"
                name="sampleSize"
                value={form.sampleSize}
                onChange={update}
                required
                placeholder="e.g. 50"
              />

              {samplePercent !== null && (
                <small className="pi-hint">
                  Sample is {samplePercent}% of the batch
                </small>
              )}
            </label>
          </div>
        </section>

        {/* Production Information */}

        <section className="pi-card">
          <div className="pi-card-head">
            <span className="pi-step">2</span>

            <div>
              <h2>Production Information</h2>
              <p>
                Where, when and by whom the inspection
                was carried out.
              </p>
            </div>

            <Factory size={22} className="pi-card-icon" />
          </div>

          <div className="pi-grid">
            <label>
              Production Line *
              <select
                name="productionLine"
                value={form.productionLine}
                onChange={update}
                required
              >
                <option value="">Select line</option>

                {["Line 1", "Line 2", "Line 3", "Line 4"].map(
                  (value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  )
                )}
              </select>
            </label>

            <label>
              Shift *
              <select
                name="shift"
                value={form.shift}
                onChange={update}
                required
              >
                <option value="">Select shift</option>

                {["Morning", "Afternoon", "Night"].map(
                  (value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  )
                )}
              </select>
            </label>

            <label>
              Inspector Name *
              <input
                name="inspectorName"
                value={form.inspectorName}
                onChange={update}
                required
                placeholder="Enter inspector name"
              />
            </label>

            <label>
              Manufacturing Date *
              <input
                type="date"
                name="manufacturingDate"
                value={form.manufacturingDate}
                onChange={update}
                required
              />
            </label>

            <label>
              Inspection Date *
              <input
                type="date"
                name="inspectionDate"
                value={form.inspectionDate}
                onChange={update}
                required
              />
            </label>
          </div>
        </section>

        {/* Inspection Result */}

        <section className="pi-card">
          <div className="pi-card-head">
            <span className="pi-step">3</span>

            <div>
              <h2>Inspection Result</h2>
              <p>
                Choose the final result and add any
                observations.
              </p>
            </div>

            <ClipboardCheck
              size={22}
              className="pi-card-icon"
            />
          </div>

          <div className="pi-status-label">
            Pass / Fail Status *
          </div>

          <div
            className="pi-status-grid"
            role="radiogroup"
            aria-label="Inspection status"
          >
            {STATUS_OPTIONS.map((option) => {
              const Icon = option.icon;
              const active = form.status === option.value;

              return (
                <button
                  type="button"
                  key={option.value}
                  role="radio"
                  aria-checked={active}
                  className={`pi-status tone-${option.tone} ${
                    active ? "active" : ""
                  }`}
                  onClick={() => setStatus(option.value)}
                >
                  <span className="pi-status-icon">
                    <Icon size={22} />
                  </span>

                  <span>
                    <strong>{option.label}</strong>
                    <small>{option.hint}</small>
                  </span>
                </button>
              );
            })}
          </div>

          <label className="pi-notes">
            Inspection Notes

            <textarea
              name="notes"
              value={form.notes}
              onChange={update}
              rows="4"
              maxLength={500}
              placeholder="Add inspection observations or comments"
            />

            <small className="pi-hint right">
              {form.notes.length} / 500
            </small>
          </label>
        </section>

        <div className="pi-actions">
          <button
            type="button"
            className="pi-btn secondary"
            onClick={reset}
          >
            <RotateCcw size={16} />
            Clear Form
          </button>

          <button type="submit" className="pi-btn primary">
            <Save size={17} />
            Submit Inspection
          </button>
        </div>
      </form>
    </div>
  );
}
