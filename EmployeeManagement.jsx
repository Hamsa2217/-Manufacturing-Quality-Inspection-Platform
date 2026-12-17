
import { useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  Search,
  Pencil,
  UserCheck,
  UserX,
  X,
  Mail,
  Building2,
  IdCard
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import "../styles/EmployeeManagement.css";

const STORAGE_KEY = "qualityEmployees";

const initialEmployees = [
  {
    id: "EMP001",
    name: "Existing Employee",
    email: "employee@quality.com",
    department: "Quality Control",
    designation: "Quality Inspector",
    password: "emp123",
    active: true
  }
];

function EmployeeManagement() {
  const { user } = useAuth();

  const [employees, setEmployees] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : initialEmployees;
    } catch {
      return initialEmployees;
    }
  });

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const emptyForm = {
    name: "",
    email: "",
    department: "",
    designation: "",
    password: ""
  };

  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(employees));
  }, [employees]);

  // Only Admin can access this page
  if (user?.role !== "admin") {
    return (
      <div className="employee-access-denied">
        <h2>Access Denied</h2>
        <p>Only Admin can manage employees.</p>
      </div>
    );
  }

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const openAddForm = () => {
    setEditId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEditForm = (employee) => {
    setEditId(employee.id);

    setForm({
      name: employee.name,
      email: employee.email,
      department: employee.department,
      designation: employee.designation,
      password: ""
    });

    setError("");
    setShowForm(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const cleanEmail = form.email.trim().toLowerCase();

    const emailExists = employees.some(
      (employee) =>
        employee.email.toLowerCase() === cleanEmail &&
        employee.id !== editId
    );

    if (emailExists) {
      setError("This email is already registered.");
      return;
    }

    if (!editId && !form.password.trim()) {
      setError("Please enter a temporary password.");
      return;
    }

    if (editId) {
      setEmployees((previous) =>
        previous.map((employee) =>
          employee.id === editId
            ? {
                ...employee,
                name: form.name.trim(),
                email: cleanEmail,
                department: form.department,
                designation: form.designation,
                ...(form.password.trim()
                  ? { password: form.password }
                  : {})
              }
            : employee
        )
      );

      setSuccess("Employee details updated successfully.");
    } else {
      const nextNumber =
        employees.reduce((max, employee) => {
          const number = Number(employee.id.replace("EMP", ""));
          return Math.max(max, number || 0);
        }, 0) + 1;

      const newEmployee = {
        id: `EMP${String(nextNumber).padStart(3, "0")}`,
        name: form.name.trim(),
        email: cleanEmail,
        department: form.department,
        designation: form.designation,
        password: form.password,
        active: true
      };

      setEmployees((previous) => [...previous, newEmployee]);
      setSuccess("New employee added successfully.");
    }

    setShowForm(false);
    setForm(emptyForm);
    setEditId(null);
  };

  const toggleStatus = (id) => {
    setEmployees((previous) =>
      previous.map((employee) =>
        employee.id === id
          ? { ...employee, active: !employee.active }
          : employee
      )
    );
  };

  const filteredEmployees = employees.filter((employee) =>
    [
      employee.id,
      employee.name,
      employee.email,
      employee.department,
      employee.designation
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const activeCount = employees.filter(
    (employee) => employee.active
  ).length;

  return (
    <div className="employee-management">

      {/* Page Header */}
      <div className="employee-page-header">
        <div>
          <h1>Employee Management</h1>
          <p>Manage employee accounts and company information.</p>
        </div>

        <button
          className="add-employee-btn"
          onClick={openAddForm}
        >
          <UserPlus size={18} />
          Add Employee
        </button>
      </div>

      {/* Success Message */}
      {success && (
        <div className="employee-success">
          {success}
        </div>
      )}

      {/* Statistics */}
      <div className="employee-stats">

        <div className="employee-stat-card">
          <div className="employee-stat-icon blue">
            <Users size={24} />
          </div>
          <div>
            <h2>{employees.length}</h2>
            <p>Total Employees</p>
          </div>
        </div>

        <div className="employee-stat-card">
          <div className="employee-stat-icon green">
            <UserCheck size={24} />
          </div>
          <div>
            <h2>{activeCount}</h2>
            <p>Active Employees</p>
          </div>
        </div>

        <div className="employee-stat-card">
          <div className="employee-stat-icon red">
            <UserX size={24} />
          </div>
          <div>
            <h2>{employees.length - activeCount}</h2>
            <p>Inactive Employees</p>
          </div>
        </div>

      </div>

      {/* Employee Table */}
      <div className="employee-table-card">

        <div className="employee-table-header">
          <div>
            <h2>Employee List</h2>
            <p>View and manage registered employees.</p>
          </div>

          <div className="employee-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search employees..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="employee-table-wrapper">
          <table className="employee-table">
            <thead>
              <tr>
                <th>Employee ID</th>
                <th>Employee Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredEmployees.map((employee) => (
                <tr key={employee.id}>
                  <td>
                    <strong>{employee.id}</strong>
                  </td>

                  <td>{employee.name}</td>

                  <td>{employee.email}</td>

                  <td>{employee.department}</td>

                  <td>{employee.designation}</td>

                  <td>
                    <span
                      className={
                        employee.active
                          ? "employee-status active"
                          : "employee-status inactive"
                      }
                    >
                      {employee.active ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td>
                    <div className="employee-action-buttons">
                      <button
                        type="button"
                        title="Edit Employee"
                        onClick={() => openEditForm(employee)}
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        type="button"
                        title={
                          employee.active
                            ? "Deactivate Employee"
                            : "Activate Employee"
                        }
                        onClick={() => toggleStatus(employee.id)}
                      >
                        {employee.active
                          ? <UserX size={17} />
                          : <UserCheck size={17} />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredEmployees.length === 0 && (
                <tr>
                  <td colSpan="7" className="employee-no-data">
                    No employees found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* Add / Edit Employee Modal */}
      {showForm && (
        <div className="employee-modal-overlay">
          <div className="employee-modal">

            <div className="employee-modal-header">
              <div>
                <h2>
                  {editId ? "Edit Employee" : "Add New Employee"}
                </h2>
                <p>Enter employee details below.</p>
              </div>

              <button
                type="button"
                className="employee-close-btn"
                onClick={() => setShowForm(false)}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <label>
                Employee Name
              </label>
              <div className="employee-input">
                <UserCircleIcon />
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter employee name"
                  required
                />
              </div>

              <label>Email Address</label>
              <div className="employee-input">
                <Mail size={18} />
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Enter employee email"
                  required
                />
              </div>

              <label>Department</label>
              <div className="employee-input">
                <Building2 size={18} />
                <select
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Department</option>
                  <option value="Quality Control">Quality Control</option>
                  <option value="Production">Production</option>
                  <option value="Inspection">Inspection</option>
                  <option value="Packaging">Packaging</option>
                  <option value="Maintenance">Maintenance</option>
                </select>
              </div>

              <label>Designation</label>
              <div className="employee-input">
                <IdCard size={18} />
                <input
                  name="designation"
                  value={form.designation}
                  onChange={handleChange}
                  placeholder="Enter designation"
                  required
                />
              </div>

              <label>
                {editId ? "New Password (optional)" : "Temporary Password"}
              </label>
              <input
                className="employee-password"
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Enter temporary password"
                required={!editId}
                minLength={6}
              />

              {error && (
                <p className="employee-error">{error}</p>
              )}

              <div className="employee-modal-actions">
                <button
                  type="button"
                  className="employee-cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="employee-submit-btn"
                >
                  {editId ? "Update Employee" : "Create Employee"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}

function UserCircleIcon() {
  return <Users size={18} />;
}

export default EmployeeManagement;
