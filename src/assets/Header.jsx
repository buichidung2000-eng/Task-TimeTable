import { useState, useRef, useEffect } from "react";
import WeatherWidget from "./WeatherWidget";

const THEMES = [
  { id: "light", label: "Sáng (Light)", color: "#2563eb" },
  { id: "dark", label: "Tối (Dark)", color: "#0f172a" },
  { id: "ocean", label: "Biển xanh (Ocean)", color: "#0891b2" },
  { id: "forest", label: "Rừng cây (Forest)", color: "#16a34a" },
  { id: "sunset", label: "Hoàng hôn (Sunset)", color: "#ea580c" },
  {
    id: "high-contrast",
    label: "Tương phản cao (AAA)",
    color: "#000000",
    ring: "#ffff00",
  },
];

const FONT_SIZES = [
  { id: "normal", label: "A", title: "Cỡ chữ chuẩn (100%)" },
  { id: "large", label: "A+", title: "Cỡ chữ lớn (112%)" },
  { id: "xlarge", label: "A++", title: "Cỡ chữ rất lớn (125%)" },
];

export default function Header({
  theme,
  onSelectTheme,
  viewMode,
  onChangeViewMode,
  readableFont,
  onToggleReadableFont,
  fontSize,
  onChangeFontSize,
}) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isThemeExpanded, setIsThemeExpanded] = useState(false);
  const settingsRef = useRef(null);

  const activeThemeObj = THEMES.find((t) => t.id === theme) || THEMES[0];

  useEffect(() => {
    if (!isSettingsOpen) return;

    const handleClickOutside = (e) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target)) {
        setIsSettingsOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setIsSettingsOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [isSettingsOpen]);

  return (
    <header className="header">
      <div>
        <h1>Timetable & Task Manager</h1>
        <small style={{ color: "var(--text-muted)" }}>
          CSBU103 · Lịch học thông minh, Dự báo thời tiết & Custom Themes
        </small>
      </div>

      <div className="header-controls">
        <WeatherWidget />

        <div className="view-switcher" role="group" aria-label="Chế độ hiển thị lịch">
          <button
            type="button"
            className={`filter-btn ${viewMode === "weekly" ? "active" : ""}`}
            onClick={() => onChangeViewMode("weekly")}
          >
            🗓️ Thời khóa biểu
          </button>
          <button
            type="button"
            className={`filter-btn ${viewMode === "monthly" ? "active" : ""}`}
            onClick={() => onChangeViewMode("monthly")}
          >
            📅 Lịch tháng
          </button>
        </div>

        <div className="settings-wrapper" ref={settingsRef}>
          <button
            type="button"
            className={`btn-outline settings-trigger-btn ${isSettingsOpen ? "active" : ""}`}
            aria-expanded={isSettingsOpen}
            aria-haspopup="true"
            onClick={() => setIsSettingsOpen((prev) => !prev)}
          >
            ⚙️ Cài đặt
          </button>

          {isSettingsOpen && (
            <div className="settings-popover" role="menu">
              {/* 1. Accessibility: Readable Font & Text Size */}
              <div className="settings-section">
                <div className="settings-label">Trợ năng & Hiển thị chữ</div>
                <div className="settings-a11y-row">
                  <button
                    type="button"
                    className={`a11y-btn ${readableFont ? "active" : ""}`}
                    aria-pressed={readableFont}
                    onClick={onToggleReadableFont}
                    title="Bật/tắt phông chữ giãn cách rộng (Dyslexia-friendly)"
                  >
                    📖 Dễ đọc
                  </button>

                  <div className="settings-size-group">
                    {FONT_SIZES.map((sz) => (
                      <button
                        key={sz.id}
                        type="button"
                        className={`a11y-btn ${fontSize === sz.id ? "active" : ""}`}
                        aria-pressed={fontSize === sz.id}
                        title={sz.title}
                        onClick={() => onChangeFontSize(sz.id)}
                      >
                        {sz.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 2. Collapsible Theme Picker */}
              <div className="settings-section" style={{ borderBottom: "none", paddingBottom: 0 }}>
                <button
                  type="button"
                  className="settings-action-item"
                  aria-expanded={isThemeExpanded}
                  onClick={() => setIsThemeExpanded((prev) => !prev)}
                >
                  <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span>🎨 Giao diện (Theme)</span>
                    <span
                      className="theme-dot-mini"
                      style={{
                        backgroundColor: activeThemeObj.color,
                        boxShadow: activeThemeObj.ring
                          ? `inset 0 0 0 2px ${activeThemeObj.ring}`
                          : undefined,
                      }}
                    />
                  </span>
                  <span>{isThemeExpanded ? "▲" : "▼"}</span>
                </button>

                {isThemeExpanded && (
                  <div className="settings-theme-grid" role="group" aria-label="Chọn giao diện màu">
                    {THEMES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={theme === t.id}
                        className={`settings-theme-option ${theme === t.id ? "active" : ""}`}
                        onClick={() => onSelectTheme(t.id)}
                      >
                        <span
                          className="theme-dot"
                          style={{
                            backgroundColor: t.color,
                            boxShadow: t.ring ? `inset 0 0 0 2px ${t.ring}` : undefined,
                          }}
                        />
                        <span>{t.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}