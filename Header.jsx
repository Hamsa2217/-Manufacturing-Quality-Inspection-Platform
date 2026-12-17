
import { Search, UserCircle } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import NotificationCenter from "./NotificationCenter";

import "../styles/Header.css";

const pageNames = {
  "/": "Dashboard",
  "/inspection": "Product Inspection",
  "/defects": "Defect Management",
  "/reports": "Quality Reports",
  "/history": "Inspection History",
  "/analytics": "Analytics",
  "/settings": "Profile & Settings"
};

function Header() {
  const location = useLocation();
  const { user } = useAuth();

  const pageTitle =
    pageNames[location.pathname] || "Dashboard";

  return (
    <header className="top-header">

      <div className="header-left">
        <div>
          <h2>{pageTitle}</h2>
          <p>Manufacturing Quality Inspection Platform</p>
        </div>
      </div>

      <div className="header-right">

        <div className="header-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search here..."
          />
        </div>

        {/* Functional Notification Bell */}
        <NotificationCenter />

        {/* Logged-in User */}
        <div className="profile-section">
          <UserCircle size={35} />

          <div>
            <strong>{user?.name || "User"}</strong>
            <span>
              {user?.role === "admin"
                ? "Administrator"
                : "Employee"}
            </span>
          </div>
        </div>

      </div>

    </header>
  );
}

export default Header;
