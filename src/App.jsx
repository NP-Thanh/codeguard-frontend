import { useState, useEffect, useRef } from "react";
import LoginPage from "./LoginPage";
import RegisterPage from "./RegisterPage";
import HomePage from "./HomePage";
import "./App.css";

/* ─────────────────────────────────────────
   Page transition wrapper
───────────────────────────────────────── */
function PageTransition({ pageKey, children }) {
  const [displayed, setDisplayed] = useState({ key: pageKey, node: children });
  const [phase, setPhase] = useState("in"); // "in" | "out"
  const pendingRef = useRef(null);

  useEffect(() => {
    if (pageKey === displayed.key) return;

    setPhase("out");
    pendingRef.current = { key: pageKey, node: children };

    const timer = setTimeout(() => {
      setDisplayed({ key: pendingRef.current.key, node: pendingRef.current.node });
      setPhase("in");
    }, 260);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageKey]);

  useEffect(() => {
    if (phase === "in" && pageKey === displayed.key) {
      setDisplayed({ key: pageKey, node: children });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [children]);

  return (
    <div
      className="page-layer"
      style={{
        opacity: phase === "in" ? 1 : 0,
        transform: phase === "in" ? "translateY(0)" : "translateY(16px)",
        transition: "opacity 0.26s ease, transform 0.26s cubic-bezier(0.4,0,0.2,1)",
      }}
    >
      {displayed.node}
    </div>
  );
}

/* ─────────────────────────────────────────
   Root App
───────────────────────────────────────── */
function App() {
  // Luôn bắt đầu ở "login", sau đó useEffect check token để redirect sang "home"
  const [page, setPage] = useState("login");
  const [loginData, setLoginData] = useState(null);

  // Sau khi render lần đầu (trang login đã hiện), kiểm tra token
  // Nếu còn hạn → chuyển thẳng sang home mà không flash màn hình login
  useEffect(() => {
    if (localStorage.getItem("access_token")) {
      setPage("home");
    }
  }, []);

  // Guard: nếu người dùng cố truy cập login/register khi đã có token → đẩy về home
  useEffect(() => {
    if (localStorage.getItem("access_token") && (page === "login" || page === "register")) {
      setPage("home");
    }
  }, [page]);

  function handleLoginSuccess(data) {
    setLoginData(data);
    setPage("home");
  }

  function handleRegisterSuccess() {
    // Sau khi đăng ký thành công chuyển về login (token chưa có)
    setPage("login");
  }

  function handleLogout() {
    localStorage.removeItem("access_token");
    setLoginData(null);
    setPage("login");
  }

  // Nếu token tồn tại nhưng loginData chưa có (ví dụ: reload trang),
  // vẫn hiển thị HomePage; HomePage tự gọi API để lấy dữ liệu.
  const content =
    page === "login" ? (
      <LoginPage
        onLoginSuccess={handleLoginSuccess}
        onGoRegister={() => setPage("register")}
      />
    ) : page === "register" ? (
      <RegisterPage
        onRegisterSuccess={handleRegisterSuccess}
        onGoLogin={() => setPage("login")}
      />
    ) : (
      <HomePage loginData={loginData} onLogout={handleLogout} />
    );

  return (
    <PageTransition pageKey={page}>
      {content}
    </PageTransition>
  );
}

export default App;
