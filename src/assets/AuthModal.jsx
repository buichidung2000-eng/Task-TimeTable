import { useState } from "react";
import { supabase } from "../lib/supabase";

export default function AuthModal({ isOpen, onClose, user }) {
  const [mode, setMode] = useState("signin"); // "signin" | "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      if (mode === "signup") {
        const { error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (signUpError) throw signUpError;
        setMessage("Tạo tài khoản thành công! Nếu hệ thống yêu cầu, hãy kiểm tra email để xác nhận.");
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        onClose();
      }
    } catch (err) {
      setError(err.message || "Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    setLoading(false);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-box"
        role="dialog"
        aria-modal="true"
        aria-label="Tài khoản & Đồng bộ đám mây"
        style={{ maxWidth: "400px" }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3>{user ? "☁️ Tài khoản đang đăng nhập" : mode === "signin" ? "🔑 Đăng nhập" : "✨ Tạo tài khoản"}</h3>

        {user ? (
          <div style={{ marginTop: "12px", display: "flex", flexDirection: "column", gap: "12px" }}>
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
              Đang đồng bộ đám mây cho: <strong>{user.email}</strong>
            </p>
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              <button type="button" onClick={onClose}>Đóng</button>
              <button type="button" className="btn-delete" onClick={handleSignOut} disabled={loading}>
                {loading ? "Đang thoát..." : "Đăng xuất"}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="task-form" style={{ border: "none", padding: 0, marginTop: "12px", marginBottom: 0 }}>
            <input
              type="email"
              placeholder="Email của bạn..."
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Mật khẩu (tối thiểu 6 ký tự)"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {error && <p className="form-error-msg">{error}</p>}
            {message && (
              <p style={{ color: "var(--success)", fontSize: "0.84rem", fontWeight: 600 }}>
                {message}
              </p>
            )}

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Đang xử lý..." : mode === "signin" ? "Đăng nhập & Đồng bộ" : "Đăng ký tài khoản"}
            </button>

            <button
              type="button"
              className="btn-this-week"
              style={{ alignSelf: "center" }}
              onClick={() => {
                setMode((m) => (m === "signin" ? "signup" : "signin"));
                setError("");
                setMessage("");
              }}
            >
              {mode === "signin" ? "Chưa có tài khoản? Đăng ký ngay" : "Đã có tài khoản? Đăng nhập"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}