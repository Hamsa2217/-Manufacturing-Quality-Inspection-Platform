
import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/Login.css";

function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  if (user) {
    return (
      <Navigate
        to={user.role === "admin" ? "/admin" : "/employee"}
        replace
      />
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    const result = login(email, password);

    if (!result.success) {
      setError(result.message);
      return;
    }

    navigate(result.user.role === "admin" ? "/admin" : "/employee");
  };

  const fillDemo = (role) => {
    if (role === "admin") {
      setEmail("admin@quality.com");
      setPassword("admin123");
    } else {
      setEmail("employee@quality.com");
      setPassword("emp123");
    }
    setError("");
  };

  return (
    <div className="login-page">
      <div className="login-decoration">
        <div className="login-brand">
          <div className="brand-mark">Q</div>
          <span>QualityControl</span>
        </div>

        <div className="login-intro">
          <span className="intro-label">MANUFACTURING QUALITY PLATFORM</span>
          <h1>Quality begins with every inspection.</h1>
          <p>
            Monitor product quality, manage inspections, track defects
            and improve manufacturing performance.
          </p>
          <div className="intro-line" />
          <span className="intro-caption">
            Smart inspection. Better quality. Reliable production.
          </span>
        </div>
      </div>

      <div className="login-form-area">
        <form className="login-card" onSubmit={handleSubmit}>
          <div className="login-mobile-brand">
            <div className="brand-mark">Q</div>
            <span>QualityControl</span>
          </div>

          <span className="welcome-label">WELCOME BACK</span>
          <h2>Sign in to your account</h2>
          <p className="login-description">
            Enter your account details to continue.
          </p>

          {error && <div className="login-error">{error}</div>}

          <label htmlFor="email">Email Address</label>
          <input
            id="email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label htmlFor="password">Password</label>
          <div className="password-field">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          <button type="submit" className="login-submit">
            Sign In
          </button>

          <div className="demo-divider">
            <span>DEMO ACCOUNTS</span>
          </div>

          <div className="demo-buttons">
            <button type="button" onClick={() => fillDemo("admin")}>
              Use Admin Account
            </button>
            <button type="button" onClick={() => fillDemo("employee")}>
              Use Employee Account
            </button>
          </div>

          <p className="login-footer">
            Manufacturing Quality Inspection Platform
          </p>
        </form>
      </div>
    </div>
  );
}

export default Login;
