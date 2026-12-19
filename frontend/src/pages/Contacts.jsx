import { useCallback, useEffect, useRef, useState } from "react";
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

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])"
].join(", ");

function Contacts() {
  const navigate = useNavigate();

  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalContacts, setTotalContacts] = useState(0);
  const [refreshTick, setRefreshTick] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingIds, setDeletingIds] = useState(() => new Set());

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const pageSize = 5;

  const queryRef = useRef({ search: "", page: 0 });
  const loadRequestIdRef = useRef(0);
  const formSessionRef = useRef(0);
  const savingRef = useRef(false);
  const modalRef = useRef(null);
  const openerRef = useRef(null);

  useEffect(() => {
    queryRef.current = { search, page };
  }, [search, page]);

  const fetchContactsPage = useCallback(
    async (keyword, targetPage, { reconcilePage = false } = {}) => {
      const requestId = ++loadRequestIdRef.current;
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          keyword,
          page: String(targetPage),
          size: String(pageSize)
        });

        const result = await authRequest(
          `/api/contacts?${params.toString()}`
        );

        if (requestId !== loadRequestIdRef.current) return;

        const nextTotalPages = result.totalPages || 0;
        const nextTotalContacts = result.totalElements || 0;

        if (
          reconcilePage &&
          nextTotalPages > 0 &&
          targetPage >= nextTotalPages
        ) {
          const clampedPage = nextTotalPages - 1;
          queryRef.current = { search: keyword, page: clampedPage };
          setPage(clampedPage);
          return;
        }

        setContacts(result.content || []);
        setTotalPages(nextTotalPages);
        setTotalContacts(nextTotalContacts);
      } catch (err) {
        if (requestId !== loadRequestIdRef.current) return;
        setError(err.message || "Could not load contacts.");
      } finally {
        if (requestId === loadRequestIdRef.current) {
          setLoading(false);
        }
      }
    },
    [pageSize]
  );

  useEffect(() => {
    fetchContactsPage(search, page);
  }, [search, page, refreshTick, fetchContactsPage]);

  const refreshCurrentQuery = useCallback(
    async ({ resetToFirstPage = false, reconcilePage = false } = {}) => {
      const currentKeyword = queryRef.current.search;
      const currentPage = resetToFirstPage ? 0 : queryRef.current.page;

      if (resetToFirstPage && queryRef.current.page !== 0) {
        queryRef.current = { search: currentKeyword, page: 0 };
        setPage(0);
        return;
      }

      await fetchContactsPage(currentKeyword, currentPage, { reconcilePage });
    },
    [fetchContactsPage]
  );

  const closeForm = useCallback(() => {
    if (savingRef.current) return;
    formSessionRef.current += 1;
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
  }, []);

  useEffect(() => {
    if (!showForm) return;

    const previousOpener = openerRef.current;
    const modalEl = modalRef.current;

    const focusTimer = window.requestAnimationFrame(() => {
      if (!modalEl) return;
      const firstInput = modalEl.querySelector(
        "input[name='firstName'], button, input, select, textarea"
      );
      if (firstInput && typeof firstInput.focus === "function") {
        firstInput.focus();
      }
    });

    function handleKeyDown(e) {
      if (e.key === "Escape") {
        if (!savingRef.current) {
          e.preventDefault();
          closeForm();
        }
        return;
      }

      if (e.key !== "Tab" || !modalRef.current) return;

      const focusable = Array.from(
        modalRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
      ).filter((el) => el.offsetParent !== null);

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
      if (previousOpener && typeof previousOpener.focus === "function") {
        window.requestAnimationFrame(() => {
          previousOpener.focus();
        });
      }
    };
  }, [showForm, closeForm]);

  function handleSearch(value) {
    setSearch(value);
    setPage(0);
  }

  function openAddForm(e) {
    openerRef.current = e?.currentTarget || document.activeElement;
    formSessionRef.current += 1;
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
    setShowForm(true);
  }

  function openEditForm(contact, e) {
    openerRef.current = e?.currentTarget || document.activeElement;
    formSessionRef.current += 1;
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

  function handleFormChange(e) {
    const { name, value } = e.target;
    setForm((oldForm) => ({
      ...oldForm,
      [name]: value
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (savingRef.current) return;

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

    const sessionId = ++formSessionRef.current;
    savingRef.current = true;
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

      if (sessionId !== formSessionRef.current) return;

      savingRef.current = false;
      setSaving(false);
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      setFormError("");

      await refreshCurrentQuery({
        resetToFirstPage: !editingId,
        reconcilePage: true
      });
    } catch (err) {
      if (sessionId !== formSessionRef.current) return;
      setFormError(err.message || "Could not save this contact.");
    } finally {
      if (sessionId === formSessionRef.current) {
        savingRef.current = false;
        setSaving(false);
      }
    }
  }

  async function handleDelete(id) {
    if (deletingIds.has(id)) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this contact?"
    );

    if (!confirmed) return;

    setError("");
    setDeletingIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });

    try {
      await authRequest(`/api/contacts/${id}`, "DELETE");

      const currentPage = queryRef.current.page;
      if (contacts.length === 1 && currentPage > 0) {
        const nextPage = currentPage - 1;
        queryRef.current = {
          search: queryRef.current.search,
          page: nextPage
        };
        setPage(nextPage);
        setRefreshTick((tick) => tick + 1);
      } else {
        await refreshCurrentQuery({ reconcilePage: true });
      }
    } catch (err) {
      setError(err.message || "Could not delete this contact.");
    } finally {
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }

  function handleLogout() {
    try {
      sessionStorage.removeItem("currentUser");
    } catch {
      // Ignore storage access errors so navigation still proceeds.
    }
    navigate("/login");
  }

  return (
    <div className="contacts-page">
      <div inert={showForm ? "" : undefined}>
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
                    contacts.map((contact, index) => {
                      const isDeleting = deletingIds.has(contact.id);
                      return (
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
                            <button
                              onClick={(e) => openEditForm(contact, e)}
                              disabled={isDeleting}
                            >
                              Edit
                            </button>
                            <button
                              className="delete-contact-button"
                              onClick={() => handleDelete(contact.id)}
                              disabled={isDeleting}
                            >
                              {isDeleting ? "Deleting..." : "Delete"}
                            </button>
                          </td>
                        </tr>
                      );
                    })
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
      </div>

      {showForm && (
        <div className="contact-modal-backdrop">
          <div
            ref={modalRef}
            className="contact-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-modal-title"
          >
            <div className="contact-modal-heading">
              <div>
                <p className="section-label">THE PEOPLE FILE</p>
                <h2 id="contact-modal-title">
                  {editingId ? "Edit contact." : "Add someone."}
                </h2>
              </div>

              <button
                type="button"
                className="contact-modal-close"
                onClick={closeForm}
                disabled={saving}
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