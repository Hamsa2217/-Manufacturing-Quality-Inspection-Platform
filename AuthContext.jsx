
import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

const demoUsers = [
  {
    id: 1,
    name: "Admin User",
    email: "admin@quality.com",
    password: "admin123",
    role: "admin",
    employeeId: "ADM001",
    department: "Management"
  },
  {
    id: 2,
    name: "Rahul Kumar",
    email: "employee@quality.com",
    password: "emp123",
    role: "employee",
    employeeId: "EMP001",
    department: "Quality Control"
  }
];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("qualityUser")) || null;
    } catch {
      return null;
    }
  });

  const login = (email, password) => {
    const foundUser = demoUsers.find(
      (item) =>
        item.email.toLowerCase() === email.trim().toLowerCase() &&
        item.password === password
    );

    if (!foundUser) {
      return {
        success: false,
        message: "Invalid email address or password."
      };
    }

    const { password: removedPassword, ...safeUser } = foundUser;

    localStorage.setItem("qualityUser", JSON.stringify(safeUser));
    setUser(safeUser);

    return { success: true, user: safeUser };
  };

  const updateUser = (updatedDetails) => {
    if (!user) return;

    const updatedUser = {
      ...user,
      ...updatedDetails,
      role: user.role,
      employeeId: user.employeeId
    };

    localStorage.setItem("qualityUser", JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  const logout = () => {
    localStorage.removeItem("qualityUser");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
