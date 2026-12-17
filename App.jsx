
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";

import MainLayout from "./layouts/MainLayout";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import EmployeeManagement from "./pages/EmployeeManagement";
import ProductInspection from "./pages/ProductInspection";
import DefectManagement from "./pages/DefectManagement";
import QualityReports from "./pages/QualityReports";
import InspectionHistory from "./pages/InspectionHistory";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";

function ProtectedRoute({ children, allowedRoles }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      {/* Public Login */}
      <Route
        path="/login"
        element={
          user ? <Navigate to="/" replace /> : <Login />
        }
      />

      {/* Protected Application Layout */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        {/* Dashboard */}
        <Route index element={<Dashboard />} />

        {/* Employee Management - Admin Only */}
        <Route
          path="employees"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <EmployeeManagement />
            </ProtectedRoute>
          }
        />

        {/* Product Inspection */}
        <Route
          path="inspection"
          element={<ProductInspection />}
        />

        {/* Defect Management */}
        <Route
          path="defects"
          element={<DefectManagement />}
        />

        {/* Quality Reports - Admin Only */}
        <Route
          path="reports"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <QualityReports />
            </ProtectedRoute>
          }
        />

        {/* Inspection History */}
        <Route
          path="history"
          element={<InspectionHistory />}
        />

        {/* Analytics - Admin Only */}
        <Route
          path="analytics"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <Analytics />
            </ProtectedRoute>
          }
        />

        {/* Settings */}
        <Route
          path="settings"
          element={<Settings />}
        />

        {/* Invalid Routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
