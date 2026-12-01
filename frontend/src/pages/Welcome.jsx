
import { useNavigate } from "react-router-dom";

export default function Welcome() {
  const navigate = useNavigate();

  const user = JSON.parse(sessionStorage.getItem("currentUser") || "null");

  return (
    <main className="auth-page">
      <section className="auth-card welcome-card">
        <div className="brand">
          <div className="brand-icon">C</div>
          <span>Contact<span className="brand-highlight">Hub</span></span>
        </div>

        <div className="auth-heading">
          <p className="eyebrow">LOGIN SUCCESSFUL</p>
          <h1>Welcome{user?.firstName ? `, ${user.firstName}` : ""}!</h1>
          <p>Your account is ready. The contacts dashboard will come in a later PR.</p>
        </div>

        <button
          className="primary-button"
          onClick={() => {
            sessionStorage.removeItem("currentUser");
            navigate("/login");
          }}
        >
          Back to login
        </button>
      </section>
    </main>
  );
}
