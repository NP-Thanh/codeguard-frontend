import { useState, useRef, useEffect } from "react";

/**
 * SecurityPage — Đổi mật khẩu
 * API: POST /api/v1/auth/change-password
 */
function SecurityPage({ onLogout, pushToast }) {
  const [form, setForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [show, setShow] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [errors, setErrors]         = useState({});
  const [serverMsg, setServerMsg]   = useState(null); // { type: "success"|"error", text }
  const [submitting, setSubmitting] = useState(false);

  const firstRef = useRef(null);
  useEffect(() => { firstRef.current?.focus(); }, []);

  // ── Password strength ────────────────────────────────────────────────────
  function getStrength(pwd) {
    if (!pwd) return { level: 0, label: "", color: "" };
    let score = 0;
    if (pwd.length >= 8)              score++;
    if (pwd.length >= 12)             score++;
    if (/[A-Z]/.test(pwd))            score++;
    if (/[0-9]/.test(pwd))            score++;
    if (/[^A-Za-z0-9]/.test(pwd))    score++;
    if (score <= 1) return { level: 1, label: "Yếu",       color: "#dc2626" };
    if (score <= 2) return { level: 2, label: "Trung bình", color: "#f59e0b" };
    if (score <= 3) return { level: 3, label: "Khá",        color: "#3b82f6" };
    return               { level: 4, label: "Mạnh",        color: "#15803d" };
  }

  const strength = getStrength(form.new_password);

  // ── Validation ───────────────────────────────────────────────────────────
  function validate() {
    const e = {};
    if (!form.current_password.trim())
      e.current_password = "Vui lòng nhập mật khẩu hiện tại.";
    if (!form.new_password)
      e.new_password = "Vui lòng nhập mật khẩu mới.";
    else if (form.new_password.length < 8)
      e.new_password = "Mật khẩu mới phải có ít nhất 8 ký tự.";
    else if (form.new_password.length > 128)
      e.new_password = "Mật khẩu mới không được vượt quá 128 ký tự.";
    if (!form.confirm_password)
      e.confirm_password = "Vui lòng xác nhận mật khẩu mới.";
    else if (form.new_password !== form.confirm_password)
      e.confirm_password = "Xác nhận mật khẩu không khớp.";
    return e;
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
    if (serverMsg)    setServerMsg(null);
  }

  function toggleShow(field) {
    setShow((prev) => ({ ...prev, [field]: !prev[field] }));
  }

  function handleReset() {
    setForm({ current_password: "", new_password: "", confirm_password: "" });
    setErrors({});
    setServerMsg(null);
    firstRef.current?.focus();
  }

  // ── Submit ───────────────────────────────────────────────────────────────
  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setServerMsg(null);

    try {
      const res = await fetch("/api/v1/auth/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("access_token") || ""}`,
        },
        body: JSON.stringify({
          current_password: form.current_password,
          new_password:     form.new_password,
          confirm_password: form.confirm_password,
        }),
      });

      if (res.status === 401) { onLogout(); return; }

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const detail = data.detail;
        const msg = Array.isArray(detail)
          ? detail.map((d) => d.msg).join("; ")
          : detail || "Đổi mật khẩu thất bại.";

        if (msg.toLowerCase().includes("current password") || msg.toLowerCase().includes("incorrect")) {
          setErrors({ current_password: "Mật khẩu hiện tại không đúng." });
        } else if (msg.toLowerCase().includes("confirm")) {
          setErrors({ confirm_password: "Xác nhận mật khẩu không khớp." });
        } else {
          setServerMsg({ type: "error", text: msg });
        }
        setSubmitting(false);
        return;
      }

      setServerMsg({ type: "success", text: "Đổi mật khẩu thành công!" });
      pushToast("Mật khẩu đã được thay đổi thành công.", "success");
      setForm({ current_password: "", new_password: "", confirm_password: "" });
      setErrors({});
    } catch {
      setServerMsg({ type: "error", text: "Không thể kết nối đến máy chủ." });
    } finally {
      setSubmitting(false);
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="security-page">
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 24 }}>
        <div className="page-header-left">
          <h1 className="page-title">Bảo mật</h1>
          <p className="page-subtitle">Quản lý mật khẩu và bảo mật tài khoản</p>
        </div>
      </div>

      {/* Form card */}
      <div className="security-form-card">
        <div className="profile-section-title">
          <i className="bi bi-key-fill" />
          Đổi mật khẩu
        </div>

        <form onSubmit={handleSubmit} noValidate className="security-form">

          {/* ── Hàng ngang: 3 field mật khẩu ── */}
          <div className="security-fields-row">

            {/* Mật khẩu hiện tại */}
            <div className="field-group">
              <label htmlFor="current_password">
                Mật khẩu hiện tại <span className="required">*</span>
              </label>
              <div className={`input-wrap ${errors.current_password ? "input-wrap--error" : ""}`}>
                <i className="bi bi-lock input-icon" />
                <input
                  ref={firstRef}
                  id="current_password"
                  name="current_password"
                  type={show.current ? "text" : "password"}
                  placeholder="Nhập mật khẩu hiện tại"
                  value={form.current_password}
                  onChange={handleChange}
                  disabled={submitting}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="pwd-toggle"
                  onClick={() => toggleShow("current")}
                  aria-label={show.current ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  tabIndex={-1}
                >
                  <i className={`bi ${show.current ? "bi-eye-slash" : "bi-eye"}`} />
                </button>
              </div>
              {errors.current_password && (
                <span className="field-error">{errors.current_password}</span>
              )}
            </div>

            {/* Mật khẩu mới */}
            <div className="field-group">
              <label htmlFor="new_password">
                Mật khẩu mới <span className="required">*</span>
              </label>
              <div className={`input-wrap ${errors.new_password ? "input-wrap--error" : ""}`}>
                <i className="bi bi-lock-fill input-icon" />
                <input
                  id="new_password"
                  name="new_password"
                  type={show.new ? "text" : "password"}
                  placeholder="Ít nhất 8 ký tự"
                  value={form.new_password}
                  onChange={handleChange}
                  disabled={submitting}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="pwd-toggle"
                  onClick={() => toggleShow("new")}
                  aria-label={show.new ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  tabIndex={-1}
                >
                  <i className={`bi ${show.new ? "bi-eye-slash" : "bi-eye"}`} />
                </button>
              </div>
              {errors.new_password && (
                <span className="field-error">{errors.new_password}</span>
              )}
              {/* Strength meter — hiện ngay dưới field mật khẩu mới */}
              {form.new_password && (
                <div className="strength-meter">
                  <div className="strength-bars">
                    {[1, 2, 3, 4].map((n) => (
                      <div
                        key={n}
                        className="strength-bar"
                        style={{ background: n <= strength.level ? strength.color : "#e2e8f0" }}
                      />
                    ))}
                  </div>
                  <span className="strength-label" style={{ color: strength.color }}>
                    {strength.label}
                  </span>
                </div>
              )}
            </div>

            {/* Xác nhận mật khẩu */}
            <div className="field-group">
              <label htmlFor="confirm_password">
                Xác nhận mật khẩu mới <span className="required">*</span>
              </label>
              <div className={`input-wrap ${errors.confirm_password ? "input-wrap--error" : ""}`}>
                <i className="bi bi-shield-lock input-icon" />
                <input
                  id="confirm_password"
                  name="confirm_password"
                  type={show.confirm ? "text" : "password"}
                  placeholder="Nhập lại mật khẩu mới"
                  value={form.confirm_password}
                  onChange={handleChange}
                  disabled={submitting}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="pwd-toggle"
                  onClick={() => toggleShow("confirm")}
                  aria-label={show.confirm ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  tabIndex={-1}
                >
                  <i className={`bi ${show.confirm ? "bi-eye-slash" : "bi-eye"}`} />
                </button>
              </div>
              {errors.confirm_password && (
                <span className="field-error">{errors.confirm_password}</span>
              )}
              {form.confirm_password && !errors.confirm_password && (
                <span
                  className="field-match"
                  style={{ color: form.new_password === form.confirm_password ? "#15803d" : "#dc2626" }}
                >
                  <i className={`bi ${form.new_password === form.confirm_password ? "bi-check-circle-fill" : "bi-x-circle-fill"}`} />
                  {form.new_password === form.confirm_password ? "Mật khẩu khớp" : "Mật khẩu chưa khớp"}
                </span>
              )}
            </div>
          </div>

          {/* ── Điều kiện mật khẩu: grid 2×2 ── */}
          <div className="pwd-hints-section">
            <p className="pwd-hints-title">Điều kiện mật khẩu mới:</p>
            <ul className="pwd-hints pwd-hints--grid">
              <PwdHint ok={form.new_password.length >= 8}         text="Ít nhất 8 ký tự" />
              <PwdHint ok={/[A-Z]/.test(form.new_password)}       text="Có chữ hoa (A–Z)" />
              <PwdHint ok={/[0-9]/.test(form.new_password)}       text="Có chữ số (0–9)" />
              <PwdHint ok={/[^A-Za-z0-9]/.test(form.new_password)} text="Có ký tự đặc biệt (!@#…)" />
            </ul>
          </div>

          {/* Server message */}
          {serverMsg && (
            <div
              className={`alert ${serverMsg.type === "success" ? "alert-success" : "alert-error"}`}
              role={serverMsg.type === "error" ? "alert" : "status"}
            >
              <i
                className={`bi ${
                  serverMsg.type === "success" ? "bi-check-circle-fill" : "bi-exclamation-circle-fill"
                } alert-icon`}
              />
              {serverMsg.text}
            </div>
          )}

          {/* Actions */}
          <div className="security-form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? (
                <span className="btn-loading">
                  <span className="spinner" />
                  Đang lưu…
                </span>
              ) : (
                "Đổi mật khẩu"
              )}
            </button>
          </div>
        </form>
      </div>

      {/* ── Tips card — dưới form, grid 3×2 ── */}
      <div className="security-tips-card">
        <div className="profile-section-title">
          <i className="bi bi-lightbulb-fill" />
          Lời khuyên bảo mật
        </div>
        <div className="security-tips-grid">
          <TipItem text="Dùng mật khẩu dài ít nhất 12 ký tự." />
          <TipItem text="Kết hợp chữ hoa, thường, số và ký tự đặc biệt." />
          <TipItem text="Không dùng lại mật khẩu từ tài khoản khác." />
          <TipItem text="Không chia sẻ mật khẩu với người khác." />
          <TipItem text="Thay đổi mật khẩu định kỳ 3–6 tháng một lần." />
        </div>
      </div>
    </div>
  );
}

function PwdHint({ ok, text }) {
  return (
    <li className={`pwd-hint ${ok ? "pwd-hint--ok" : ""}`}>
      <i className={`bi ${ok ? "bi-check-circle-fill" : "bi-circle"}`} />
      {text}
    </li>
  );
}

function TipItem({ text }) {
  return (
    <div className="security-tip-item">
      <i className="bi bi-check2-circle security-tip-icon" />
      <span>{text}</span>
    </div>
  );
}

export default SecurityPage;
