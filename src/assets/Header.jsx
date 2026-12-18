import { memo, useState, useRef, useEffect } from "react";
import WeatherWidget from "./WeatherWidget";
import { THEMES, FONT_OPTIONS, FONT_SIZES } from "../utils/preferences";

function Header({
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
            aria-haspopup="dialog"
            onClick={() => setIsSettingsOpen((prev) => !prev)}
          >
            ⚙️ Cài đặt
          </button>

          {isSettingsOpen && (
            <div className="settings-popover" role="dialog" aria-label="Cài đặt giao diện và dữ liệu">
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

export default memo(Header);
