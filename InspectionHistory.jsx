import { useMemo, useState } from "react";
import { History, Search, ClipboardList, Pencil, Trash2, X, Save } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "../styles/InspectionModules.css";

function getRecords() {
  try { const data = JSON.parse(localStorage.getItem("qualityInspections") || "[]"); return Array.isArray(data) ? data : []; }
  catch { return []; }
}

const editableFields = [
  ["productName", "Product Name", "text"], ["productCode", "Product ID / Code", "text"],
  ["batchNumber", "Batch Number", "text"], ["category", "Category", "select", ["Electronics", "Mechanical Parts", "Automotive", "Textiles", "Packaging", "Food & Beverage", "Other"]],
  ["productionLine", "Production Line", "select", ["Line 1", "Line 2", "Line 3", "Line 4"]],
  ["shift", "Shift", "select", ["Morning", "Afternoon", "Night"]],
  ["manufacturingDate", "Manufacturing Date", "date"], ["inspectionDate", "Inspection Date", "date"],
  ["inspectorName", "Inspector Name", "text"], ["batchQuantity", "Batch Quantity", "number"],
  ["sampleSize", "Sample Size", "number"], ["status", "Pass / Fail Status", "select", ["pending", "passed", "failed"]],
];

export default function InspectionHistory() {
  const { user } = useAuth();
  const [records, setRecords] = useState(getRecords);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [date, setDate] = useState("");
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const isAdmin = user?.role === "admin";
  const canManage = (item) => isAdmin || [user?.email, user?.name, user?.employeeId].filter(Boolean).some((value) => String(item.inspectorEmail || item.createdByEmail || item.inspector || item.inspectorName || "").toLowerCase() === String(value).toLowerCase());

  const visibleRecords = useMemo(() => records.filter((item) => {
    const matchesSearch = [item.id, item.productName, item.productCode, item.batchNumber, item.inspectorName, item.inspector].some((value) => String(value || "").toLowerCase().includes(search.toLowerCase()));
    const matchesStatus = status === "all" || String(item.status || "").toLowerCase() === status;
    const matchesDate = !date || item.inspectionDate === date;
    return (isAdmin || canManage(item)) && matchesSearch && matchesStatus && matchesDate;
  }), [records, search, status, date, isAdmin, user]);

  const saveRecords = (next) => { localStorage.setItem("qualityInspections", JSON.stringify(next)); setRecords(next); };
  const saveEdit = (event) => {
    event.preventDefault();
    if (Number(editing.sampleSize) > Number(editing.batchQuantity)) { setMessage("Sample Size cannot be greater than Batch Quantity."); return; }
    if (editing.manufacturingDate && editing.inspectionDate < editing.manufacturingDate) { setMessage("Inspection Date cannot be before Manufacturing Date."); return; }
    saveRecords(records.map((item) => item.id === editing.id ? { ...item, ...editing } : item));
    setEditing(null); setMessage("Inspection record updated successfully.");
  };
  const deleteRecord = (item) => {
    if (!window.confirm(`Delete inspection ${item.id || "record"}? This action cannot be undone.`)) return;
    saveRecords(records.filter((record) => record.id !== item.id));
    setMessage("Inspection record deleted successfully.");
  };

  return <div className="inspection-page">
    <div className="inspection-heading"><div className="inspection-heading-icon"><History size={25} /></div><div><h1>Inspection History</h1><p>{isAdmin ? "Search and manage all submitted inspection records." : "Search and manage your submitted inspection records."}</p></div></div>
    {message && <div className="inspection-success history-message" role="status">{message}<button type="button" onClick={() => setMessage("")} aria-label="Dismiss message"><X size={16}/></button></div>}
    <div className="history-toolbar"><label className="history-search"><Search size={18} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search product, code, batch or inspector..." /></label><label>Status<select value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">All Statuses</option><option value="passed">Passed</option><option value="failed">Failed</option><option value="pending">Pending</option></select></label><label>Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label><button className="history-clear" onClick={() => { setSearch(""); setStatus("all"); setDate(""); }}>Clear Filters</button></div>
    <div className="history-table-wrap"><table className="history-table"><thead><tr><th>Inspection ID</th><th>Product</th><th>Product Code</th><th>Batch Number</th><th>Inspection Date</th><th>Inspector</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      {visibleRecords.length ? visibleRecords.map((item) => <tr key={item.id}><td>{item.id || "—"}</td><td>{item.productName || "—"}</td><td>{item.productCode || "—"}</td><td>{item.batchNumber || "—"}</td><td>{item.inspectionDate || "—"}</td><td>{item.inspectorName || item.inspector || "—"}</td><td><span className={`history-status ${String(item.status || "pending").toLowerCase()}`}>{item.status || "Pending"}</span></td><td><div className="history-actions"><button type="button" className="history-edit" onClick={() => { setEditing({ ...item }); setMessage(""); }} title="Edit inspection"><Pencil size={15}/> Edit</button><button type="button" className="history-delete" onClick={() => deleteRecord(item)} title="Delete inspection"><Trash2 size={15}/> Delete</button></div></td></tr>) : <tr><td colSpan="8" className="history-empty"><ClipboardList size={25} /><strong>No inspection records found</strong><span>Try changing your search or filters, or submit a new inspection.</span></td></tr>}
    </tbody></table></div>
    <p className="history-count">Showing {visibleRecords.length} of {records.length} inspection record(s).</p>

    {editing && <div className="history-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(null); }}><section className="history-edit-modal" role="dialog" aria-modal="true" aria-labelledby="edit-inspection-title"><div className="history-modal-heading"><div><h2 id="edit-inspection-title">Edit Inspection</h2><p>Update the product and inspection details.</p></div><button type="button" className="history-modal-close" onClick={() => setEditing(null)} aria-label="Close"><X size={20}/></button></div><form onSubmit={saveEdit}><div className="history-edit-grid">{editableFields.map(([name, label, type, options]) => <label key={name}>{label} *{type === "select" ? <select required value={editing[name] || ""} onChange={(e) => setEditing((current) => ({ ...current, [name]: e.target.value }))}><option value="">Select {label.toLowerCase()}</option>{options.map((option) => <option key={option} value={option}>{option.charAt(0).toUpperCase() + option.slice(1)}</option>)}</select> : <input required type={type} min={type === "number" ? "1" : undefined} value={editing[name] ?? ""} onChange={(e) => setEditing((current) => ({ ...current, [name]: e.target.value }))}/>}</label>)}</div><label className="history-edit-notes">Inspection Notes<textarea rows="3" value={editing.notes || ""} onChange={(e) => setEditing((current) => ({ ...current, notes: e.target.value }))}/></label><div className="history-modal-actions"><button type="button" className="history-clear" onClick={() => setEditing(null)}>Cancel</button><button type="submit" className="inspection-submit"><Save size={16}/> Save Changes</button></div></form></section></div>}
  </div>;
}
