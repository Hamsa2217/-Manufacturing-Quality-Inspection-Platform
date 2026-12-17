
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  ClipboardCheck,
  AlertTriangle,
  FileText,
  History,
  BarChart3,
  Factory,
  Settings,
  LogOut,
  UserCircle,
  Users
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import "../styles/Sidebar.css";

function Sidebar() {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === "admin";

  const adminLinks = [
    { label: "Dashboard", path: "/", icon: LayoutDashboard, end: true },
    { label: "Employee Management", path: "/employees", icon: Users },
    { label: "Product Inspection", path: "/inspection", icon: ClipboardCheck },
    { label: "Defect Management", path: "/defects", icon: AlertTriangle },
    { label: "Quality Reports", path: "/reports", icon: FileText },
    { label: "Inspection History", path: "/history", icon: History },
    { label: "Analytics", path: "/analytics", icon: BarChart3 }
  ];

  const employeeLinks = [
    { label: "My Dashboard", path: "/", icon: LayoutDashboard, end: true },
    { label: "My Inspections", path: "/inspection", icon: ClipboardCheck },
    { label: "Record Defect", path: "/defects", icon: AlertTriangle },
    { label: "My History", path: "/history", icon: History }
  ];

  const links = isAdmin ? adminLinks : employeeLinks;

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">
          <Factory size={25} />
        </div>

        <div>
          <h2>QualiTrack</h2>
          <span>Quality Management</span>
        </div>
      </div>

      <div className="sidebar-section">
        {isAdmin ? "ADMIN MENU" : "EMPLOYEE MENU"}
      </div>

      <nav className="sidebar-nav">
        {links.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              <Icon size={19} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="quality-support">
          <UserCircle size={23} />

          <div>
            <strong>{user?.name}</strong>
            <p>{isAdmin ? "Administrator" : "Employee"}</p>
          </div>
        </div>

        <NavLink
          to="/settings"
          className={({ isActive }) =>
            isActive ? "sidebar-footer active" : "sidebar-footer"
          }
        >
          <Settings size={17} />
          <span>My Profile & Settings</span>
        </NavLink>

        <button
          type="button"
          className="sidebar-footer"
          onClick={logout}
          style={{
            width: "100%",
            border: 0,
            background: "transparent",
            cursor: "pointer",
            textAlign: "left"
          }}
        >
          <LogOut size={17} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
