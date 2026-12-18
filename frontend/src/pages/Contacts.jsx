import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { authRequest } from "../services/authService";
import "../styles/Contacts.css";

const emptyForm = {
  firstName: "",
  lastName: "",
  title: "",
  email: "",
  phone: ""
};

function Contacts() {
  const navigate = useNavigate();

  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalContacts, setTotalContacts] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const pageSize = 5;

  useEffect(() => {
    loadContacts();
  }, [search, page]);

  async function loadContacts() {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        keyword: search,
        page: String(page),
        size: String(pageSize)
      });

      const result = await authRequest(
        `/api/contacts?${params.toString()}`
      );

      setContacts(result.content || []);
      setTotalPages(result.totalPages || 0);
      setTotalContacts(result.totalElements || 0);
    } catch (err) {
      setError(err.message || "Could not load contacts.");
    } finally {
      setLoading(false);
    }
  }

  function handleSearch(value) {
    setSearch(value);
    setPage(0);
  }

  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
    setShowForm(true);
  }

  function openEditForm(contact) {
    setEditingId(contact.id);
    setForm({
      firstName: contact.firstName || "",
      lastName: contact.lastName || "",
      title: contact.title || "",
      email: contact.email || "",
      phone: contact.phone || ""
    });
    setFormError("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
  }

  function handleFormChange(e) {
    const { name, value } = e.target;
    setForm((oldForm) => ({
      ...oldForm,
      [name]: value
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setFormError("First name and last name are required.");
      return;
    }

    if (form.firstName.length > 100 || form.lastName.length > 100) {
      setFormError("Names cannot be longer than 100 characters.");
      return;
    }

    const contactData = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      title: form.title.trim(),
      email: form.email.trim(),
      phone: form.phone.trim()
    };

    setSaving(true);

    try {
      if (editingId) {
        await authRequest(
          `/api/contacts/${editingId}`,
          "PUT",
          contactData
        );
      } else {
        await authRequest(
          "/api/contacts",
          "POST",
          contactData
        );
      }

      closeForm();

      if (!editingId && page !== 0) {
        setPage(0);
      } else {
        await loadContacts();
      }
    } catch (err) {
      setFormError(err.message || "Could not save this contact.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this contact?"
    );

    if (!confirmed) return;

    setError("");

    try {
      await authRequest(`/api/contacts/${id}`, "DELETE");

      if (contacts.length === 1 && page > 0) {
        setPage(page - 1);
      } else {
        await loadContacts();
      }
    } catch (err) {
      setError(err.message || "Could not delete this contact.");
    }
  }

  function handleLogout() {
    sessionStorage.removeItem("currentUser");
    navigate("/login");
  }

  return (
    <div className="contacts-page">
      <header className="site-header">
        <div className="site-nav">
          <a href="/contacts" className="site-logo">
            contact<span>hub.</span>
          </a>

          <nav className="nav-links">
            <a href="/contacts" className="nav-active">Directory</a>
            <span className="nav-divider"></span>
            <button onClick={handleLogout}>Sign out ↗</button>
          </nav>
        </div>
      </header>

      <main>
        <section className="hero-section">
          <div className="hero-inner">
            <div className="hero-copy">
              <p className="section-label">
                <span className="label-dot"></span>
                YOUR PEOPLE, YOUR SPACE
              </p>

              <h1>
                Good people.
                <br />
                <span>Great connections.</span>
              </h1>

              <p className="hero-description">
                A little place for everyone worth keeping in touch with.
                Organize your contacts and keep the important details close.
              </p>

              <a href="#directory" className="hero-link">
                Explore your directory <span>↓</span>
              </a>
            </div>

            <div className="hero-art">
              <div className="art-top">
                <span>THE PEOPLE FILE</span>
                <span>NO. 001</span>
              </div>

              <div className="art-center">
                <div className="circle circle-one">A</div>
                <div className="circle circle-two">S</div>
                <div className="circle circle-three">J</div>
                <div className="circle circle-four">E</div>
              </div>

              <div className="art-bottom">
                <div>
                  <span className="art-caption">A DIRECTORY OF</span>
                  <strong>YOUR CONNECTIONS</strong>
                </div>
                <span className="art-star">✳</span>
              </div>
            </div>
          </div>
        </section>

        <section className="directory-section" id="directory">
          <div className="directory-heading">
            <div>
              <p className="section-label">01 / THE DIRECTORY</p>
              <h2>All your people.</h2>
            </div>

            <p className="directory-note">
              The names, numbers and details
              <br />
              that make staying connected easier.
            </p>
          </div>

          <div className="directory-toolbar">
            <div className="search-area">
              <span>⌕</span>
              <input
                type="text"
                placeholder="Find someone..."
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
              />
            </div>

            <button className="add-contact-button" onClick={openAddForm}>
              + Add contact
            </button>

            <p className="result-count">
              <strong>{totalContacts}</strong>
              {" "}people in your directory
            </p>
          </div>

          {error && (
            <p className="contacts-error" role="alert">{error}</p>
          )}

          <div className="table-container">
            <table className="contacts-table">
              <thead>
                <tr>
                  <th className="number-column">NO.</th>
                  <th>NAME</th>
                  <th>EMAIL ADDRESS</th>
                  <th>PHONE NUMBER</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" className="empty-state">
                      <span>Loading your people...</span>
                    </td>
                  </tr>
                ) : contacts.length > 0 ? (
                  contacts.map((contact, index) => (
                    <tr key={contact.id}>
                      <td className="number-cell">
                        {String(page * pageSize + index + 1).padStart(2, "0")}
                      </td>

                      <td className="person-cell">
                        <span className="person-initials">
                          {contact.firstName?.charAt(0)}
                          {contact.lastName?.charAt(0)}
                        </span>

                        <span>
                          <strong>
                            {contact.firstName} {contact.lastName}
                          </strong>
                          {contact.title && (
                            <small className="contact-title">{contact.title}</small>
                          )}
                        </span>
                      </td>

                      <td>{contact.email || "—"}</td>
                      <td>{contact.phone || "—"}</td>

                      <td className="contact-actions">
                        <button onClick={() => openEditForm(contact)}>
                          Edit
                        </button>
                        <button
                          className="delete-contact-button"
                          onClick={() => handleDelete(contact.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="empty-state">
                      <span>Nothing here yet.</span>
                      <p>
                        {search
                          ? "Try searching with a different name or detail."
                          : "Add your first contact to get started."}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="directory-footer">
            <p>
              Showing {totalContacts === 0 ? 0 : page * pageSize + 1}
              {"–"}
              {Math.min((page + 1) * pageSize, totalContacts)}
              {" "}of {totalContacts}
            </p>

            <div className="page-controls">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 0 || loading}
                aria-label="Previous page"
              >
                ←
              </button>

              <span>
                {String(totalPages === 0 ? 0 : page + 1).padStart(2, "0")}
                {" / "}
                {String(totalPages).padStart(2, "0")}
              </span>

              <button
                onClick={() => setPage(page + 1)}
                disabled={page >= totalPages - 1 || loading}
                aria-label="Next page"
              >
                →
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <a href="/contacts" className="footer-logo">
          contact<span>hub.</span>
        </a>

        <p>Keep the good connections close.</p>

        <span className="footer-mark">✳</span>
      </footer>

      {showForm && (
        <div className="contact-modal-backdrop">
          <div className="contact-modal">
            <div className="contact-modal-heading">
              <div>
                <p className="section-label">THE PEOPLE FILE</p>
                <h2>{editingId ? "Edit contact." : "Add someone."}</h2>
              </div>

              <button
                className="contact-modal-close"
                onClick={closeForm}
                aria-label="Close form"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="contact-form-grid">
                <label>
                  First name *
                  <input
                    name="firstName"
                    value={form.firstName}
                    onChange={handleFormChange}
                    maxLength="100"
                    required
                  />
                </label>

                <label>
                  Last name *
                  <input
                    name="lastName"
                    value={form.lastName}
                    onChange={handleFormChange}
                    maxLength="100"
                    required
                  />
                </label>

                <label className="contact-form-wide">
                  Job title
                  <input
                    name="title"
                    value={form.title}
                    onChange={handleFormChange}
                    placeholder="e.g. Product Designer"
                  />
                </label>

                <label className="contact-form-wide">
                  Email address
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleFormChange}
                    placeholder="name@example.com"
                  />
                </label>

                <label className="contact-form-wide">
                  Phone number
                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleFormChange}
                    placeholder="+1 202 555 0141"
                  />
                </label>
              </div>

              {formError && (
                <p className="contacts-error" role="alert">{formError}</p>
              )}

              <div className="contact-form-actions">
                <button
                  type="button"
                  className="contact-cancel-button"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="add-contact-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save changes"
                      : "Add contact"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Contacts;
