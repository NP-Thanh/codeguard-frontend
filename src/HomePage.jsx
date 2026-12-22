import { useState, useEffect, useRef } from "react";
import "./HomePage.css";
import ProfilePage from "./ProfilePage";
import SecurityPage from "./SecurityPage";
import "./ProfileSecurityPages.css";

// ── Helpers ───────────────────────────────────────────────────────────────────

function getToken() {
  return localStorage.getItem("access_token") || "";
}

function authHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${getToken()}`,
  };
}

// ── Confirm Dialog ────────────────────────────────────────────────────────────

function ConfirmDialog({ message, onConfirm, onCancel }) {
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div
        className="confirm-dialog animate-modal"
        onClick={(e) => e.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
      >
        <div className="confirm-icon-wrap">
          <i className="bi bi-exclamation-triangle-fill confirm-icon" />
        </div>
        <h3 id="confirm-title" className="confirm-title">
          Xác nhận xóa
        </h3>
        <p className="confirm-message">{message}</p>
        <div className="confirm-actions">
          <button className="btn btn-secondary" onClick={onCancel}>
            Hủy
          </button>
          <button className="btn btn-danger" onClick={onConfirm}>
            Xóa
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Repo Modal (Thêm / Sửa) ───────────────────────────────────────────────────

// is_private: false = public, true = private
const VISIBILITY_OPTIONS = [
  { value: false, label: "Công khai" },
  { value: true, label: "Riêng tư" },
];

function RepoModal({ mode, initial, onClose, onSaved }) {
  const isEdit = mode === "edit";
  const [form, setForm] = useState({
    name: initial?.name || "",
    description: initial?.description || "",
    is_private: initial?.is_private ?? false,
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const firstInputRef = useRef(null);

  useEffect(() => {
    firstInputRef.current?.focus();
  }, []);

  function validate() {
    const e = {};
    if (!isEdit) {
      const name = form.name.trim();
      if (!name) {
        e.name = "Tên repository không được để trống.";
      } else if (!/^[a-zA-Z0-9_.-]+$/.test(name)) {
        e.name = "Tên chỉ được chứa chữ, số, dấu . _ -";
      } else if (name.length > 100) {
        e.name = "Tên không được vượt quá 100 ký tự.";
      }
    }
    if (form.description.length > 500) {
      e.description = "Mô tả không được vượt quá 500 ký tự.";
    }
    return e;
  }

  function handleChange(e) {
    const { name, value, type } = e.target;
    // radio value từ DOM luôn là string, cần convert boolean cho is_private
    const parsed = type === "radio" && name === "is_private"
      ? value === "true"
      : value;
    setForm((prev) => ({ ...prev, [name]: parsed }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
    if (serverError) setServerError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setServerError("");

    try {
      let url, method, payload;

      if (isEdit) {
        // PATCH — chỉ được sửa description và is_private (backend không cho sửa name)
        url = `/api/v1/repositories/${initial.id}`;
        method = "PATCH";
        payload = {
          description: form.description.trim() || null,
          is_private: form.is_private,
        };
      } else {
        // POST — tạo mới
        url = "/api/v1/repositories";
        method = "POST";
        payload = {
          name: form.name.trim(),
          description: form.description.trim() || null,
          is_private: form.is_private,
        };
      }

      const res = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setServerError(
          data.detail || (isEdit ? "Cập nhật thất bại." : "Tạo repository thất bại.")
        );
        setSubmitting(false);
        return;
      }

      onSaved(data);
    } catch {
      setServerError("Không thể kết nối đến máy chủ.");
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-box animate-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div className="modal-header">
          <h2 id="modal-title" className="modal-title">
            {isEdit ? "Chỉnh sửa repository" : "Tạo repository mới"}
          </h2>
          <button
            className="modal-close"
            onClick={onClose}
            aria-label="Đóng"
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit} noValidate>
          {/* Name — chỉ hiển thị khi tạo mới, backend không cho phép sửa tên */}
          {!isEdit && (
          <div className="field-group">
            <label htmlFor="repo-name">
              Tên repository <span className="required">*</span>
            </label>
            <div
              className={`input-wrap ${errors.name ? "input-wrap--error" : ""}`}
            >
              <i className="bi bi-folder input-icon" />
              <input
                ref={firstInputRef}
                id="repo-name"
                name="name"
                type="text"
                placeholder="my-awesome-project"
                value={form.name}
                onChange={handleChange}
                disabled={submitting}
                autoComplete="off"
              />
            </div>
            {errors.name && (
              <span className="field-error">{errors.name}</span>
            )}
          </div>
          )}

          {/* Khi edit: hiển thị tên repo ở dạng read-only để người dùng biết đang sửa cái gì */}
          {isEdit && (
            <div className="field-group">
              <label>Tên repository</label>
              <div className="repo-name-readonly">
                <i className="bi bi-folder" />
                <span>{initial.name}</span>
              </div>
            </div>
          )}

          {/* Description */}
          <div className="field-group">
            <label htmlFor="repo-desc">Mô tả</label>
            <div
              className={`input-wrap input-wrap--textarea ${
                errors.description ? "input-wrap--error" : ""
              }`}
            >
              <textarea
                id="repo-desc"
                name="description"
                rows={3}
                placeholder="Mô tả ngắn về repository (tùy chọn)"
                value={form.description}
                onChange={handleChange}
                disabled={submitting}
              />
            </div>
            {errors.description && (
              <span className="field-error">{errors.description}</span>
            )}
          </div>

          {/* Visibility */}
          <div className="field-group">
            <label>Phạm vi truy cập</label>
            <div className="visibility-options">
              {VISIBILITY_OPTIONS.map((opt) => (
                <label
                  key={String(opt.value)}
                  className={`visibility-option ${
                    form.is_private === opt.value ? "visibility-option--active" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="is_private"
                    value={String(opt.value)}
                    checked={form.is_private === opt.value}
                    onChange={handleChange}
                    disabled={submitting}
                  />
                  <i
                    className={`bi ${
                      opt.value === false ? "bi-globe2" : "bi-lock-fill"
                    }`}
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>

          {/* Server error */}
          {serverError && (
            <div className="alert alert-error" role="alert">
              <i className="bi bi-exclamation-circle-fill alert-icon" />
              {serverError}
            </div>
          )}

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? (
                <span className="btn-loading">
                  <span className="spinner" />
                  {isEdit ? "Đang lưu…" : "Đang tạo…"}
                </span>
              ) : isEdit ? (
                "Lưu thay đổi"
              ) : (
                "Tạo repository"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Repo Card ─────────────────────────────────────────────────────────────────

function RepoCard({ repo, onEdit, onDelete }) {
  const isPrivate = repo.is_private;

  return (
    <div className="repo-card">
      <div className="repo-card-main">
        <div className="repo-card-header">
          <span className="repo-name">{repo.name}</span>
          <span className={`repo-badge ${isPrivate ? "badge-private" : "badge-public"}`}>
            <i className={`bi ${isPrivate ? "bi-lock-fill" : "bi-globe2"}`} />
            {isPrivate ? "Riêng tư" : "Công khai"}
          </span>
        </div>
        {repo.description && (
          <p className="repo-description">{repo.description}</p>
        )}
        <div className="repo-meta">
          <span className="repo-meta-item">
            <i className="bi bi-calendar3" />
            {new Date(repo.created_at).toLocaleDateString("vi-VN")}
          </span>
          {repo.language && (
            <span className="repo-meta-item">
              <i className="bi bi-code-slash" />
              {repo.language}
            </span>
          )}
        </div>
      </div>
      <div className="repo-card-actions">
        <button
          className="btn-icon btn-icon--edit"
          onClick={() => onEdit(repo)}
          aria-label={`Sửa ${repo.name}`}
          title="Chỉnh sửa"
        >
          <i className="bi bi-pencil" />
        </button>
        <button
          className="btn-icon btn-icon--delete"
          onClick={() => onDelete(repo)}
          aria-label={`Xóa ${repo.name}`}
          title="Xóa"
        >
          <i className="bi bi-trash3" />
        </button>
      </div>
    </div>
  );
}

// ── Sidebar ───────────────────────────────────────────────────────────────────

function Sidebar({ open, onClose, activePage, onNavigate, username }) {
  const [securityOpen, setSecurityOpen] = useState(
    activePage === "change-password" || activePage === "delete-account" || activePage === "security"
  );

  // Mở dropdown khi active page là sub-menu của security
  useEffect(() => {
    if (
      activePage === "change-password" ||
      activePage === "delete-account" ||
      activePage === "security"
    ) {
      setSecurityOpen(true);
    }
  }, [activePage]);

  const isSecurityActive =
    activePage === "change-password" ||
    activePage === "delete-account" ||
    activePage === "security";

  return (
    <>
      {open && (
        <div className="sidebar-overlay" onClick={onClose} aria-hidden="true" />
      )}

      <aside className={`sidebar ${open ? "sidebar--open" : "sidebar--closed"}`}>
        {/* Logo */}
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <i className="bi bi-shield-shaded" />
            </div>
            CodeGuard
          </div>
          <button className="sidebar-close-btn" onClick={onClose} aria-label="Đóng menu">
            <i className="bi bi-x-lg" />
          </button>
        </div>

        {/* User */}
        {username && (
          <div className="sidebar-user">
            <div className="sidebar-avatar">
              <i className="bi bi-person-fill" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-username">{username}</span>
              <span className="sidebar-user-label">Tài khoản</span>
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className="sidebar-nav" aria-label="Điều hướng chính">
          <span className="sidebar-nav-label">Menu</span>

          {/* Home */}
          <button
            className={`sidebar-nav-item ${activePage === "home" ? "sidebar-nav-item--active" : ""}`}
            onClick={() => { onNavigate("home"); if (window.innerWidth < 768) onClose(); }}
            aria-current={activePage === "home" ? "page" : undefined}
          >
            <i className="bi bi-house-door-fill" />
            <span>Home</span>
          </button>

          {/* Profile */}
          <button
            className={`sidebar-nav-item ${activePage === "profile" ? "sidebar-nav-item--active" : ""}`}
            onClick={() => { onNavigate("profile"); if (window.innerWidth < 768) onClose(); }}
            aria-current={activePage === "profile" ? "page" : undefined}
          >
            <i className="bi bi-person-circle" />
            <span>Thông tin tài khoản</span>
          </button>

          {/* Bảo mật — toggle dropdown */}
          <button
            className={`sidebar-nav-item sidebar-nav-item--parent ${isSecurityActive ? "sidebar-nav-item--active" : ""}`}
            onClick={() => setSecurityOpen((v) => !v)}
            aria-expanded={securityOpen}
          >
            <i className="bi bi-shield-lock-fill" />
            <span>Bảo mật</span>
            <i className={`bi ${securityOpen ? "bi-chevron-up" : "bi-chevron-down"} sidebar-chevron`} />
          </button>

          {/* Sub-menu */}
          {securityOpen && (
            <div className="sidebar-submenu">
              <button
                className={`sidebar-nav-item sidebar-nav-item--sub ${activePage === "change-password" ? "sidebar-nav-item--sub-active" : ""}`}
                onClick={() => { onNavigate("change-password"); if (window.innerWidth < 768) onClose(); }}
                aria-current={activePage === "change-password" ? "page" : undefined}
              >
                <i className="bi bi-key-fill" />
                <span>Đổi mật khẩu</span>
              </button>
              <button
                className={`sidebar-nav-item sidebar-nav-item--sub ${activePage === "delete-account" ? "sidebar-nav-item--sub-active" : ""}`}
                onClick={() => { onNavigate("delete-account"); if (window.innerWidth < 768) onClose(); }}
                aria-current={activePage === "delete-account" ? "page" : undefined}
              >
                <i className="bi bi-person-x-fill" />
                <span>Xóa tài khoản</span>
              </button>
            </div>
          )}
        </nav>

        {/* Logout */}
        <div className="sidebar-bottom">
          <button
            className="sidebar-nav-item sidebar-logout"
            onClick={() => onNavigate("logout")}
          >
            <i className="bi bi-box-arrow-left" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>
    </>
  );
}

// ── Toast Notification ────────────────────────────────────────────────────────

function Toast({ toasts, onDismiss }) {
  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast toast--${t.type} toast--show`}
          role={t.type === "error" ? "alert" : "status"}
        >
          <i
            className={`bi ${
              t.type === "success" ? "bi-check-circle-fill" : "bi-exclamation-circle-fill"
            } toast-icon`}
          />
          <span className="toast-msg">{t.message}</span>
          <button
            className="toast-close"
            onClick={() => onDismiss(t.id)}
            aria-label="Đóng thông báo"
          >
            <i className="bi bi-x" />
          </button>
        </div>
      ))}
    </div>
  );
}

// ── Placeholder pages ─────────────────────────────────────────────────────────

function PlaceholderPage({ icon, title, description }) {
  return (
    <div className="placeholder-page">
      <i className={`bi ${icon} placeholder-icon`} />
      <h2 className="placeholder-title">{title}</h2>
      <p className="placeholder-desc">{description}</p>
    </div>
  );
}

// ── Main HomePage ─────────────────────────────────────────────────────────────

let toastIdCounter = 0;

function HomePage({ loginData, onLogout }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activePage, setActivePage] = useState("home");

  // Repo state
  const [repos, setRepos] = useState([]);
  const [reposLoading, setReposLoading] = useState(true);
  const [reposError, setReposError] = useState("");

  // Modal state
  const [repoModal, setRepoModal] = useState(null); // null | { mode, repo? }

  // Confirm delete state
  const [confirmDelete, setConfirmDelete] = useState(null); // null | repo

  // Toast state
  const [toasts, setToasts] = useState([]);

  // Search/filter
  const [search, setSearch] = useState("");

  const username = loginData?.username || loginData?.user?.username || "";

  // Load repos on mount
  useEffect(() => {
    if (activePage === "home") {
      loadRepos();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePage]);

  async function loadRepos() {
    setReposLoading(true);
    setReposError("");
    try {
      const res = await fetch("/api/v1/repositories", {
        headers: authHeaders(),
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setReposError(data.detail || "Không thể tải danh sách repository.");
        setReposLoading(false);
        return;
      }
      setRepos(Array.isArray(data) ? data : data.repos || []);
    } catch {
      setReposError("Không thể kết nối đến máy chủ.");
    } finally {
      setReposLoading(false);
    }
  }

  function pushToast(message, type = "success") {
    const id = ++toastIdCounter;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => dismissToast(id), 4000);
  }

  function dismissToast(id) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  function handleNavigate(page) {
    if (page === "logout") {
      localStorage.removeItem("access_token");
      onLogout();
      return;
    }
    setActivePage(page);
    // Auto-close sidebar on mobile
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  }

  // Repo CRUD
  function handleSaved(savedRepo) {
    const isEdit = repoModal?.mode === "edit";
    if (isEdit) {
      setRepos((prev) =>
        prev.map((r) => (r.id === savedRepo.id ? savedRepo : r))
      );
      pushToast(`Repository "${savedRepo.name}" đã được cập nhật.`);
    } else {
      setRepos((prev) => [savedRepo, ...prev]);
      pushToast(`Repository "${savedRepo.name}" đã được tạo thành công.`);
    }
    setRepoModal(null);
  }

  function handleDeleteConfirmed() {
    const repo = confirmDelete;
    setConfirmDelete(null);
    deleteRepo(repo);
  }

  async function deleteRepo(repo) {
    try {
      const res = await fetch(`/api/v1/repositories/${repo.id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        pushToast(data.detail || "Xóa repository thất bại.", "error");
        return;
      }
      setRepos((prev) => prev.filter((r) => r.id !== repo.id));
      pushToast(`Repository "${repo.name}" đã được xóa.`);
    } catch {
      pushToast("Không thể kết nối đến máy chủ.", "error");
    }
  }

  // Filter repos by search
  const filteredRepos = repos.filter(
    (r) =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      (r.description || "").toLowerCase().includes(search.toLowerCase())
  );

  // ── Render ──────────────────────────────────────────────────────────────────

  function renderContent() {
    if (activePage === "profile") {
      return <ProfilePage onLogout={onLogout} pushToast={pushToast} onNavigate={handleNavigate} />;
    }
    if (activePage === "change-password" || activePage === "security") {
      return <SecurityPage onLogout={onLogout} pushToast={pushToast} />;
    }
    if (activePage === "delete-account") {
      return (
        <PlaceholderPage
          icon="bi-person-x-fill"
          title="Xóa tài khoản"
          description="Tính năng đang được phát triển."
        />
      );
    }

    // Home page — repo list
    const totalRepos   = repos.length;
    const publicRepos  = repos.filter((r) => !r.is_private).length;
    const privateRepos = repos.filter((r) => r.is_private).length;

    return (
      <div className="home-content">
        {/* Page heading */}
        <div className="page-header">
          <div className="page-header-left">
            <h1 className="page-title">Repositories</h1>
            <p className="page-subtitle">Quản lý toàn bộ source code của bạn</p>
          </div>
          <button
            className="btn btn-primary btn-new-repo"
            onClick={() => setRepoModal({ mode: "create" })}
          >
            <i className="bi bi-plus-lg" />
            Tạo mới
          </button>
        </div>

        {/* 2 cột: main + side */}
        <div className="home-columns">

          {/* Cột trái — search + repo list */}
          <div className="home-col-main">
            {/* Toolbar */}
            <div className="toolbar">
              <div className="search-wrap">
                <i className="bi bi-search search-icon" />
                <input
                  type="search"
                  className="search-input"
                  placeholder="Tìm kiếm repository…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Tìm kiếm repository"
                />
                {search && (
                  <button
                    className="search-clear"
                    onClick={() => setSearch("")}
                    aria-label="Xóa tìm kiếm"
                  >
                    <i className="bi bi-x-circle-fill" />
                  </button>
                )}
              </div>
            </div>

            {/* Repo list */}
            {reposLoading ? (
              <div className="state-box">
                <span className="spinner spinner--dark" />
                <span>Đang tải danh sách repository…</span>
              </div>
            ) : reposError ? (
              <div className="state-box state-box--error">
                <i className="bi bi-exclamation-circle-fill" />
                <span>{reposError}</span>
                <button className="btn btn-secondary" onClick={loadRepos}>
                  Thử lại
                </button>
              </div>
            ) : filteredRepos.length === 0 ? (
              <div className="state-box state-box--empty">
                {search ? (
                  <>
                    <i className="bi bi-search" />
                    <span>Không tìm thấy repository nào khớp với &ldquo;{search}&rdquo;</span>
                  </>
                ) : (
                  <>
                    <i className="bi bi-folder-x" />
                    <span>Bạn chưa có repository nào.</span>
                    <button
                      className="btn btn-primary"
                      onClick={() => setRepoModal({ mode: "create" })}
                    >
                      <i className="bi bi-plus-lg" />
                      Tạo repository đầu tiên
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div className="repo-list">
                <div className="repo-stats">
                  <span className="repo-count">
                    <strong>{filteredRepos.length}</strong> repository
                    {search ? ` khớp với "${search}"` : ""}
                  </span>
                </div>
                {filteredRepos.map((repo) => (
                  <RepoCard
                    key={repo.id}
                    repo={repo}
                    onEdit={(r) => setRepoModal({ mode: "edit", repo: r })}
                    onDelete={(r) => setConfirmDelete(r)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Cột phải — stats + quick actions */}
          <div className="home-col-side">

            {/* Thống kê */}
            <div className="side-card">
              <p className="side-card-title">Thống kê</p>
              <div className="stats-grid">
                <div className="stat-item stat-item--accent">
                  <span className="stat-value">{totalRepos}</span>
                  <span className="stat-label">Tổng repo</span>
                </div>
                <div className="stat-item stat-item--green">
                  <span className="stat-value">{publicRepos}</span>
                  <span className="stat-label">Công khai</span>
                </div>
                <div className="stat-item stat-item--amber">
                  <span className="stat-value">{privateRepos}</span>
                  <span className="stat-label">Riêng tư</span>
                </div>
                <div className="stat-item">
                  <span className="stat-value">
                    {totalRepos > 0 ? Math.round((publicRepos / totalRepos) * 100) : 0}%
                  </span>
                  <span className="stat-label">Công khai</span>
                </div>
              </div>
            </div>

            {/* Thao tác nhanh */}
            <div className="side-card">
              <p className="side-card-title">Thao tác nhanh</p>
              <div className="quick-actions">
                <button
                  className="quick-action-btn"
                  onClick={() => setRepoModal({ mode: "create" })}
                >
                  <i className="bi bi-plus-circle" />
                  Tạo repository mới
                </button>
                <button
                  className="quick-action-btn"
                  onClick={() => setSearch("")}
                >
                  <i className="bi bi-arrow-clockwise" />
                  Làm mới danh sách
                </button>
                <button
                  className="quick-action-btn"
                  onClick={() => loadRepos()}
                >
                  <i className="bi bi-cloud-download" />
                  Tải lại từ server
                </button>
              </div>
            </div>

          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activePage={activePage}
        onNavigate={handleNavigate}
        username={username}
      />

      {/* Main area */}
      <div className={`main-area ${sidebarOpen ? "main-area--shifted" : ""}`}>
        {/* Top bar */}
        <header className="topbar">
          <button
            className="topbar-toggle"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label={sidebarOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={sidebarOpen}
          >
            <i className="bi bi-list" />
          </button>
          <span className="topbar-brand">
            Code<span>Guard</span>
          </span>
        </header>

        {/* Page content */}
        <main className="page-body">{renderContent()}</main>
      </div>

      {/* Modals */}
      {repoModal && (
        <RepoModal
          mode={repoModal.mode}
          initial={repoModal.repo}
          onClose={() => setRepoModal(null)}
          onSaved={handleSaved}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          message={`Bạn có chắc chắn muốn xóa repository "${confirmDelete.name}"? Hành động này không thể hoàn tác.`}
          onConfirm={handleDeleteConfirmed}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      {/* Toast notifications */}
      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default HomePage;
