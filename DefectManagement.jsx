
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Upload,
  Image as ImageIcon,
  Trash2,
  Pencil,
  Plus,
  Save,
  Search
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { getSettings } from "../utils/settings";
import "../styles/DefectManagement.css";

const severities = ["Low", "Medium", "High", "Critical"];

const initialDefects = [
  {
    id: "DEF-001",
    inspectionId: "INS-1041",
    category: "Surface Defect",
    severity: "High",
    description:
      "Uneven surface finish detected during product inspection.",
    image: "",
    date: "2026-12-01",
    reportedById: "EMP001",
    reportedByName: "Rahul Kumar",
    reportedByEmail: "employee@quality.com"
  }
];

function DefectManagement() {
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";

  const fileRef = useRef(null);
  const formCardRef = useRef(null);

  const [categories] = useState(() => {
    try {
      return getSettings().categories || [];
    } catch {
      return [
        "Surface Defect",
        "Crack",
        "Dimension Defect",
        "Material Defect",
        "Assembly Defect"
      ];
    }
  });

  const [defects, setDefects] = useState(() => {
    try {
      const saved = localStorage.getItem("qualityDefects");
      return saved ? JSON.parse(saved) : initialDefects;
    } catch {
      return initialDefects;
    }
  });

  const [editingId, setEditingId] = useState(null);
  const [inspectionId, setInspectionId] = useState("");
  const [category, setCategory] = useState("");
  const [severity, setSeverity] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [storageError, setStorageError] = useState("");

  // Save defect records in browser storage
  useEffect(() => {
    try {
      localStorage.setItem(
        "qualityDefects",
        JSON.stringify(defects)
      );
      setStorageError("");
    } catch {
      setStorageError(
        "Browser storage is full. Remove older defect images to save new records."
      );
    }
  }, [defects]);

  // Categories from Settings
  const categoryOptions =
    category && !categories.includes(category)
      ? [...categories, category]
      : categories;

  // Clear form
  const clearForm = () => {
    setEditingId(null);
    setInspectionId("");
    setCategory("");
    setSeverity("");
    setDescription("");
    setImage("");
    setError("");

    if (fileRef.current) {
      fileRef.current.value = "";
    }
  };

  // Edit defect
  const handleEdit = (defect) => {
    if (!isAdmin) return;

    setEditingId(defect.id);
    setInspectionId(defect.inspectionId || "");
    setCategory(defect.category || "");
    setSeverity(defect.severity || "");
    setDescription(defect.description || "");
    setImage(defect.image || "");
    setError("");

    if (fileRef.current) {
      fileRef.current.value = "";
    }

    formCardRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  };

  // Upload and resize defect image
  const handleImageUpload = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const img = new Image();

      img.onload = () => {
        const scale = Math.min(1, 800 / img.width);

        const canvas = document.createElement("canvas");

        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        const context = canvas.getContext("2d");

        if (!context) {
          setError("Unable to process this image.");
          return;
        }

        context.drawImage(
          img,
          0,
          0,
          canvas.width,
          canvas.height
        );

        setImage(canvas.toDataURL("image/jpeg", 0.7));
        setError("");
      };

      img.onerror = () => {
        setError("This image could not be read.");
      };

      img.src = reader.result;
    };

    reader.onerror = () => {
      setError("Unable to upload this image.");
    };

    reader.readAsDataURL(file);
  };

  // Save or update defect
  const handleSubmit = (event) => {
    event.preventDefault();

    if (!category || !severity || !description.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    if (!user) {
      setError("Please log in before reporting a defect.");
      return;
    }

    if (editingId && !isAdmin) {
      setError("Only Admin can edit defect records.");
      return;
    }

    if (editingId) {
      setDefects((previous) =>
        previous.map((defect) =>
          defect.id === editingId
            ? {
                ...defect,
                inspectionId: inspectionId.trim(),
                category,
                severity,
                description: description.trim(),
                image
              }
            : defect
        )
      );
    } else {
      const newDefect = {
        id: `DEF-${String(Date.now()).slice(-6)}`,
        inspectionId: inspectionId.trim(),
        category,
        severity,
        description: description.trim(),
        image,
        date: new Date().toISOString().slice(0, 10),

        // Save employee details with the defect
        reportedById: user.employeeId || "",
        reportedByName: user.name || "",
        reportedByEmail: user.email || ""
      };

      setDefects((previous) => [
        newDefect,
        ...previous
      ]);
    }

    clearForm();
  };

  // Delete defect - Admin only
  const handleDelete = (id) => {
    if (!isAdmin) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this defect record?"
    );

    if (confirmed) {
      setDefects((previous) =>
        previous.filter((defect) => defect.id !== id)
      );

      if (editingId === id) {
        clearForm();
      }
    }
  };

  // Identify defects belonging to the logged-in employee
  const belongsToUser = (defect) => {
    const userId = String(user?.employeeId || "").toLowerCase();
    const userEmail = String(user?.email || "").toLowerCase();
    const userName = String(user?.name || "").toLowerCase();

    const ownerId = String(defect.reportedById || "").toLowerCase();
    const ownerEmail = String(
      defect.reportedByEmail || ""
    ).toLowerCase();
    const ownerName = String(
      defect.reportedByName || ""
    ).toLowerCase();

    return (
      (userId && ownerId === userId) ||
      (userEmail && ownerEmail === userEmail) ||
      (userName && ownerName === userName)
    );
  };

  // Admin sees all records; Employee sees own records
  const visibleDefects = isAdmin
    ? defects
    : defects.filter(belongsToUser);

  // Search defects
  const filteredDefects = visibleDefects.filter((defect) =>
    `${defect.id} ${defect.inspectionId || ""} ${
      defect.category
    } ${defect.severity} ${defect.description || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // Dashboard statistics
  const highSeverity = visibleDefects.filter(
    (defect) =>
      defect.severity === "High" ||
      defect.severity === "Critical"
  ).length;

  const defectsWithImages = visibleDefects.filter(
    (defect) => defect.image
  ).length;

  return (
    <div className="defect-page">

      {/* Page Heading */}
      <div className="defect-heading">
        <div>
          <h1>Defect Management</h1>
          <p>
            Record, classify and monitor manufacturing product defects.
          </p>
        </div>

        <div className="defect-heading-icon">
          <AlertTriangle size={30} />
        </div>
      </div>

      {/* Statistics */}
      <div className="defect-stats">

        <div className="defect-stat-card">
          <span>Total Defects</span>
          <h2>{visibleDefects.length}</h2>
        </div>

        <div className="defect-stat-card">
          <span>High / Critical</span>
          <h2 className="high-count">{highSeverity}</h2>
        </div>

        <div className="defect-stat-card">
          <span>With Images</span>
          <h2>{defectsWithImages}</h2>
        </div>

      </div>

      {/* Defect Form */}
      <div
        ref={formCardRef}
        className={`defect-form-card ${
          editingId ? "is-editing" : ""
        }`}
      >

        <div className="section-heading">
          <div>
            <h2>
              {editingId
                ? `Edit Defect ${editingId}`
                : "Report New Defect"}
            </h2>

            <p>
              {editingId
                ? "Change the details below, then select Update Defect."
                : "Enter the product defect information below."}
            </p>
          </div>

          {editingId ? (
            <Pencil size={23} />
          ) : (
            <Plus size={23} />
          )}
        </div>

        <form onSubmit={handleSubmit}>

          <div className="defect-form-grid">

            {/* Inspection ID */}
            <div className="form-group">
              <label htmlFor="inspectionId">
                Inspection ID (optional)
              </label>

              <input
                id="inspectionId"
                type="text"
                value={inspectionId}
                onChange={(e) =>
                  setInspectionId(e.target.value)
                }
                placeholder="For example INS-1041"
              />
            </div>

            {/* Defect Category */}
            <div className="form-group">
              <label htmlFor="category">
                Defect Category *
              </label>

              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">Select category</option>

                {categoryOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {/* Defect Severity */}
            <div className="form-group">
              <label htmlFor="severity">
                Defect Severity *
              </label>

              <select
                id="severity"
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
              >
                <option value="">Select severity</option>

                {severities.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

          </div>

          {/* Description */}
          <div className="form-group description-group">
            <label htmlFor="description">
              Defect Description *
            </label>

            <textarea
              id="description"
              value={description}
              onChange={(e) =>
                setDescription(e.target.value)
              }
              placeholder="Describe the defect, its location and how it affects product quality..."
              rows="5"
            />
          </div>

          {/* Image Upload */}
          <div className="form-group">
            <span className="field-label">
              Upload Defect Image
            </span>

            <label className="image-upload-box">

              {image ? (
                <img
                  src={image}
                  alt="Defect preview"
                  className="defect-image-preview"
                />
              ) : (
                <>
                  <Upload size={30} />
                  <strong>Click to upload defect image</strong>
                  <span>
                    PNG, JPG or WebP. Maximum size 5 MB.
                  </span>
                </>
              )}

              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageUpload}
                hidden
              />

            </label>

            {image && (
              <button
                type="button"
                className="remove-image-btn"
                onClick={() => {
                  setImage("");

                  if (fileRef.current) {
                    fileRef.current.value = "";
                  }
                }}
              >
                <Trash2 size={15} />
                Remove Image
              </button>
            )}
          </div>

          {/* Error Messages */}
          {error && (
            <p className="defect-error">{error}</p>
          )}

          {storageError && (
            <p className="defect-error">{storageError}</p>
          )}

          {/* Form Buttons */}
          <div className="form-actions">

            <button
              type="button"
              className="reset-btn"
              onClick={clearForm}
            >
              {editingId ? "Cancel Edit" : "Clear Form"}
            </button>

            <button
              type="submit"
              className="submit-defect-btn"
            >
              {editingId ? (
                <Save size={17} />
              ) : (
                <Plus size={17} />
              )}

              {editingId ? "Update Defect" : "Save Defect"}
            </button>

          </div>

        </form>
      </div>

      {/* Defect Records */}
      <div className="defect-records-card">

        <div className="section-heading">

          <div>
            <h2>Defect Records</h2>

            <p>
              {isAdmin
                ? "View and manage all reported defects."
                : "View your reported defect records."}
            </p>
          </div>

          {/* Search */}
          <div className="defect-search">
            <Search size={17} />

            <input
              type="text"
              aria-label="Search defects"
              placeholder="Search defects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

        </div>

        {/* Table */}
        <div className="defect-table-wrapper">

          <table className="defect-table">

            <thead>
              <tr>
                <th>Defect ID</th>
                <th>Inspection</th>
                <th>Category</th>
                <th>Severity</th>
                <th>Description</th>
                <th>Image</th>
                <th>Date</th>

                {isAdmin && <th>Reported By</th>}

                <th>Action</th>
              </tr>
            </thead>

            <tbody>

              {filteredDefects.length > 0 ? (

                filteredDefects.map((defect) => (

                  <tr
                    key={defect.id}
                    className={
                      editingId === defect.id
                        ? "editing-row"
                        : ""
                    }
                  >

                    <td>{defect.id}</td>

                    <td>{defect.inspectionId || "-"}</td>

                    <td>{defect.category}</td>

                    <td>
                      <span
                        className={`severity-badge ${(
                          defect.severity || "low"
                        ).toLowerCase()}`}
                      >
                        {defect.severity}
                      </span>
                    </td>

                    <td className="description-cell">
                      {defect.description}
                    </td>

                    <td>
                      {defect.image ? (
                        <a
                          href={defect.image}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <img
                            src={defect.image}
                            alt={`Defect ${defect.id}`}
                            className="table-defect-image"
                          />
                        </a>
                      ) : (
                        <ImageIcon
                          size={19}
                          color="#9ca3af"
                        />
                      )}
                    </td>

                    <td>{defect.date}</td>

                    {isAdmin && (
                      <td>
                        {defect.reportedByName || "-"}
                      </td>
                    )}

                    <td>
                      {isAdmin ? (
                        <div className="row-actions">

                          <button
                            type="button"
                            className="edit-defect-btn"
                            onClick={() => handleEdit(defect)}
                            aria-label={`Edit defect ${defect.id}`}
                            title="Edit defect"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            type="button"
                            className="delete-defect-btn"
                            onClick={() =>
                              handleDelete(defect.id)
                            }
                            aria-label={`Delete defect ${defect.id}`}
                            title="Delete defect"
                          >
                            <Trash2 size={17} />
                          </button>

                        </div>
                      ) : (
                        <span>Submitted</span>
                      )}
                    </td>

                  </tr>

                ))

              ) : (

                <tr>
                  <td
                    colSpan={isAdmin ? 9 : 8}
                    className="empty-defects"
                  >
                    No defect records found.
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

export default DefectManagement;
