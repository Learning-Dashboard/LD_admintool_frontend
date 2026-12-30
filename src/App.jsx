import React, { useEffect, useState } from "react";
import axios from "axios";
import AdminDashboard from "./views/AdminDashboard";
import { getCurrentUser, isAuthRequest, login, logout } from "./services/AuthService";
import "./App.css";
import "./styles.css";

const EMPTY_FORM = { username: "", password: "" };

function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Keep an open backend session after a page reload.
  useEffect(() => {
    let active = true;
    getCurrentUser().then((currentUser) => {
      if (active) {
        setUser(currentUser);
        setCheckingSession(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // When the session expires the API answers 401: go back to the login form.
  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (requestError) => {
        if (requestError.response?.status === 401 && !isAuthRequest(requestError.config)) {
          setUser(null);
          setError("Your session has expired. Please sign in again.");
        }
        return Promise.reject(requestError);
      }
    );
    return () => axios.interceptors.response.eject(interceptor);
  }, []);

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    const result = await login(formData.username, formData.password);
    setSubmitting(false);

    if (result.user) {
      setFormData(EMPTY_FORM);
      setError("");
      setUser(result.user);
      return;
    }

    setError(result.error);
  };

  const handleLogout = async () => {
    await logout();
    setFormData(EMPTY_FORM);
    setError("");
    setUser(null);
  };

  if (checkingSession) {
    return <div className="App" />;
  }

  return (
    <div className="App">
      {!user ? (
        <div className="login-wrapper">
          <form className="login-card" onSubmit={handleLogin}>
            <h2>Admin Tool Login</h2>
            <label htmlFor="username">Username</label>
            <input
              id="username"
              name="username"
              value={formData.username}
              onChange={handleInputChange}
              autoComplete="username"
              required
            />

            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleInputChange}
              autoComplete="current-password"
              required
            />

            {error && (
              <p className="login-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="custom-button login-button"
              disabled={submitting}
            >
              Sign In
            </button>
          </form>
        </div>
      ) : (
        <AdminDashboard onLogout={handleLogout} />
      )}
    </div>
  );
}
export default App;
