import { useState, useRef, useEffect } from "react";
import WeatherWidget from "./WeatherWidget";

const THEMES = [
  { id: "light", label: "Sáng (Light)", color: "#2563eb" },
  { id: "dark", label: "Tối (Dark)", color: "#0f172a" },
  { id: "ocean", label: "Biển xanh (Ocean)", color: "#0891b2" },
  { id: "forest", label: "Rừng cây (Forest)", color: "#16a34a" },
  { id: "sunset", label: "Hoàng hôn (Sunset)", color: "#ea580c" },
  {
    id: "pixel",
    label: "Pixel (Retro 8-Bit)",
    color: "#3b5bdb",
    ring: "#f59e0b",
    isPixel: true,
  },
  {
    id: "high-contrast",
    label: "Tương phản cao (AAA)",
    color: "#000000",
    ring: "#ffff00",
  },
];

const FONT_OPTIONS = [
  { id: "system", label: "Mặc định hệ thống" },
  { id: "be-vietnam", label: "Be Vietnam Pro (Chuẩn tiếng Việt)" },
  { id: "inter", label: "Inter (Hiện đại, sắc nét)" },
  { id: "poppins", label: "Poppins (Hình học, nổi bật)" },
  { id: "roboto", label: "Roboto (Google phổ biến)" },
  { id: "montserrat", label: "Montserrat (Mạnh mẽ)" },
  { id: "nunito", label: "Nunito (Bo tròn, thân thiện)" },
  { id: "jakarta", label: "Plus Jakarta Sans (Trẻ trung)" },
  { id: "lexend", label: "Lexend (Hỗ trợ đọc nhanh)" },
  { id: "merriweather", label: "Merriweather (Serif cổ điển)" },
  { id: "jetbrains", label: "JetBrains Mono (Code / Mono)" },
  { id: "pixel", label: "Retro Pixel (VT323 / 8-Bit)" },
];

const FONT_SIZES = [
  { id: "normal", label: "A", title: "Cỡ chữ chuẩn (100%)" },
  { id: "large", label: "A+", title: "Cỡ chữ lớn (112%)" },
  { id: "xlarge", label: "A++", title: "Cỡ chữ rất lớn (125%)" },
];

export default function Header({
  theme,
  onSelectTheme,
  fontFamily,
  onSelectFontFamily,
  viewMode,
  onChangeViewMode,
  readableFont,
  onToggleReadableFont,
  fontSize,
  onChangeFontSize,
  onExportJSON,
  onImportJSON,
  onClearCompleted,
  completedCount,
  isNoticeDismissed,
  onRestoreNotice,
}) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isThemeExpanded, setIsThemeExpanded] = useState(false);
  const settingsRef = useRef(null);
  const fileInputRef = useRef(null);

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

  const handleFilePicked = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJSON(file);
      e.target.value = "";
      setIsSettingsOpen(false);
    }
  };

  return (
    <header className="header">
      <div className="header-brand">
        <h1>
          {theme === "pixel" && <span className="pixel-spark">👾 </span>}
          Timetable &amp; Task Manager
        </h1>
        <small className="header-subtitle">
          CSBU103 · Lịch học thông minh, Dự báo thời tiết &amp; Focus Mode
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
              {/* 1. Typography: Font Picker + Readable + Size */}
              <div className="settings-section">
                <div className="settings-label">Phông chữ &amp; Trợ năng</div>

                <label className="settings-field-label" htmlFor="font-family-select">
                  Chọn phông chữ:
                  <select
                    id="font-family-select"
                    value={fontFamily}
                    onChange={(e) => onSelectFontFamily(e.target.value)}
                    className="settings-select"
                  >
                    {FONT_OPTIONS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="settings-a11y-row">
                  <button
                    type="button"
                    className={`a11y-btn ${readableFont ? "active" : ""}`}
                    aria-pressed={readableFont}
                    onClick={onToggleReadableFont}
                    title="Tăng giãn cách chữ & dòng hỗ trợ người khó đọc (Dyslexia-friendly)"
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

              {/* 2. Collapsible Theme Picker (includes Pixel Theme) */}
              <div className="settings-section">
                <button
                  type="button"
                  className="settings-action-item"
                  aria-expanded={isThemeExpanded}
                  onClick={() => setIsThemeExpanded((prev) => !prev)}
                >
                  <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span>🎨 Giao diện (Theme)</span>
                    <span
                      className={`theme-dot-mini ${activeThemeObj.isPixel ? "pixel-swatch" : ""}`}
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
                          className={`theme-dot ${t.isPixel ? "pixel-swatch" : ""}`}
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

              {/* 3. Data Management (Export / Import JSON / Clean Done) */}
              <div className="settings-section">
                <div className="settings-label">Dữ liệu &amp; Sao lưu</div>
                <div className="settings-data-row">
                  <button
                    type="button"
                    className="settings-mini-btn"
                    onClick={() => {
                      onExportJSON();
                      setIsSettingsOpen(false);
                    }}
                  >
                    💾 Xuất .json
                  </button>
                  <button
                    type="button"
                    className="settings-mini-btn"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    📂 Nhập .json
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleFilePicked}
                    style={{ display: "none" }}
                  />
                </div>
                {completedCount > 0 && (
                  <button
                    type="button"
                    className="settings-mini-btn danger"
                    onClick={() => {
                      onClearCompleted();
                      setIsSettingsOpen(false);
                    }}
                  >
                    🧹 Xóa {completedCount} việc đã hoàn thành
                  </button>
                )}
                {isNoticeDismissed && (
                  <button
                    type="button"
                    className="settings-mini-btn"
                    onClick={() => {
                      onRestoreNotice();
                      setIsSettingsOpen(false);
                    }}
                  >
                    🔔 Hiện lại thanh lớp tiếp theo
                  </button>
                )}
              </div>

              {/* 4. Keyboard Shortcuts Cheatsheet */}
              <div className="settings-section" style={{ borderBottom: "none", paddingBottom: 0 }}>
                <div className="settings-label">Phím tắt nhanh</div>
                <div className="shortcuts-hint">
                  <span><kbd>T</kbd> Hôm nay</span>
                  <span><kbd>W</kbd> Tuần</span>
                  <span><kbd>M</kbd> Tháng</span>
                  <span><kbd>F</kbd> Focus</span>
                  <span><kbd>Esc</kbd> Đóng</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
