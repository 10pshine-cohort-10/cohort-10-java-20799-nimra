import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginUser } from "../services/authService";

export default function Login() {
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isActiveRef = useRef(true);

  useEffect(() => {
    isActiveRef.current = true;

    return () => {
      isActiveRef.current = false;
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!identifier.trim() || !password) {
      setError("Please enter your email/phone and password.");
      return;
    }

    try {
      setLoading(true);

      const user = await loginUser({
        identifier: identifier.trim(),
        password,
      });

      if (!isActiveRef.current) {
        return;
      }

      // PR#03: retain basic user information for the next screen.
      // JWT/session authentication will be implemented in PR#04.
      sessionStorage.setItem("currentUser", JSON.stringify(user));

      navigate("/contacts");
    } catch (err) {
      if (!isActiveRef.current) {
        return;
      }

      setError(err.message);
    } finally {
      if (isActiveRef.current) {
        setLoading(false);
      }
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card login-card">
        <div className="brand">
          <div className="brand-icon">C</div>
          <span>Contact<span className="brand-highlight">Hub</span></span>
        </div>

        <div className="auth-heading">
          <p className="eyebrow">WELCOME BACK</p>
          <h1>Sign in to your account</h1>
          <p>Your contacts, all in one place.</p>
        </div>

        {error && <div className="message error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="login-identifier">Email or phone number</label>
            <input
              id="login-identifier"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                if (error) {
                  setError("");
                }
              }}
              placeholder="Enter your email or phone"
              autoComplete="username"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) {
                  setError("");
                }
              }}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
          </div>

          <button className="primary-button" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="auth-footer">
          Don't have an account? <Link to="/register">Create one</Link>
        </p>
      </section>
    </main>
  );
}