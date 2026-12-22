import { useState, useEffect } from "react";

/**
 * ProfilePage — Thông tin tài khoản
 * API: GET /api/v1/auth/me
 */
function ProfilePage({ onLogout, pushToast, onNavigate }) {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/v1/auth/me", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("access_token") || ""}`,
        },
      });
      if (res.status === 401) { onLogout(); return; }
      const data = await res.json();
      if (!res.ok) { setError(data.detail || "Không thể tải thông tin tài khoản."); return; }
      setUser(data);
    } catch {
      setError("Không thể kết nối đến máy chủ.");
    } finally {
      setLoading(false);
    }
  }

  // ── Loading ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="profile-loading">
        <span className="spinner spinner--dark" />
        <span>Đang tải thông tin tài khoản…</span>
      </div>
    );
  }

  // ── Error ────────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="state-box state-box--error">
        <i className="bi bi-exclamation-circle-fill" />
        <span>{error}</span>
        <button className="btn btn-secondary" onClick={loadProfile}>
          Thử lại
        </button>
      </div>
    );
  }

  if (!user) return null;

  const roleLabelMap = { admin: "Quản trị viên", user: "Người dùng" };
  const roleLabel = roleLabelMap[user.role] ?? user.role;

  return (
    <div className="profile-page">
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 24 }}>
        <div className="page-header-left">
          <h1 className="page-title">Thông tin tài khoản</h1>
          <p className="page-subtitle">Xem thông tin hồ sơ của bạn</p>
        </div>
      </div>

      <div className="profile-layout">
        {/* Avatar card */}
        <div className="profile-avatar-card">
          <div className="profile-avatar-wrap">
            <div className="profile-avatar">
              <i className="bi bi-person-fill" />
            </div>
            {user.is_active && (
              <span className="profile-active-dot" title="Tài khoản đang hoạt động" />
            )}
          </div>
          <p className="profile-display-name">{user.full_name}</p>
          <p className="profile-display-username">@{user.username}</p>
          <span className={`profile-role-badge ${user.role === "admin" ? "badge-admin" : "badge-user"}`}>
            <i className={`bi ${user.role === "admin" ? "bi-shield-fill-check" : "bi-person-badge"}`} />
            {roleLabel}
          </span>
          <div className={`profile-status-line ${user.is_active ? "status--active" : "status--inactive"}`}>
            <span className="status-dot" />
            {user.is_active ? "Tài khoản đang hoạt động" : "Tài khoản bị tạm khóa"}
          </div>
        </div>

        {/* Info card */}
        <div className="profile-info-card">
          <div className="profile-section-title">
            <i className="bi bi-person-lines-fill" />
            Thông tin cá nhân
          </div>

          <div className="profile-fields">
            <ProfileField
              icon="bi-person-fill"
              label="Họ và tên"
              value={user.full_name}
            />
            <ProfileField
              icon="bi-at"
              label="Tên đăng nhập"
              value={user.username}
              mono
            />
            <ProfileField
              icon="bi-envelope-fill"
              label="Email"
              value={user.email}
            />
            <ProfileField
              icon="bi-shield-fill"
              label="Vai trò"
              value={roleLabel}
            />
            <ProfileField
              icon="bi-check-circle-fill"
              label="Trạng thái"
              value={user.is_active ? "Đang hoạt động" : "Bị tạm khóa"}
              valueColor={user.is_active ? "#15803d" : "#b91c1c"}
            />
          </div>

          <div className="profile-note">
            <i className="bi bi-info-circle" />
            Để thay đổi mật khẩu, vui lòng vào mục{" "}
            <button className="profile-note-link" onClick={() => onNavigate("change-password")}>
              Bảo mật → Đổi mật khẩu
            </button>.
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileField({ icon, label, value, mono = false, valueColor }) {
  return (
    <div className="profile-field">
      <div className="profile-field-label">
        <i className={`bi ${icon}`} />
        {label}
      </div>
      <div
        className={`profile-field-value ${mono ? "profile-field-value--mono" : ""}`}
        style={valueColor ? { color: valueColor, fontWeight: 600 } : undefined}
      >
        {value}
      </div>
    </div>
  );
}

export default ProfilePage;
