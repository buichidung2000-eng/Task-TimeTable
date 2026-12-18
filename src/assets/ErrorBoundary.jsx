import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "Đã xảy ra lỗi không mong muốn.",
    };
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) {
      console.error("App ErrorBoundary caught:", error, info);
    }
  }

  handleReload = () => {
    this.setState({ hasError: false, errorMessage: "" });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            fontFamily: "system-ui, -apple-system, sans-serif",
          }}
        >
          <div
            style={{
              maxWidth: "440px",
              width: "100%",
              padding: "24px",
              borderRadius: "12px",
              border: "1px solid #cbd5e1",
              textAlign: "center",
            }}
          >
            <h2 style={{ marginBottom: "8px" }}>⚠️ Không thể hiển thị giao diện</h2>
            <p style={{ color: "#64748b", fontSize: "0.9rem", marginBottom: "16px" }}>
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              style={{
                padding: "10px 16px",
                borderRadius: "8px",
                border: "none",
                backgroundColor: "#2563eb",
                color: "#ffffff",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
