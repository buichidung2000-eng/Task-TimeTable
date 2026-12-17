import { useState, useMemo } from "react";
import {
  WEEKDAY_SHORT,
  addDaysYMD,
  formatHolidayRange,
  getSolarHolidayPresets,
} from "../utils/dateUtils";

const REPEAT_MODES = [
  { id: "none", label: "Không lặp (Chỉ buổi này)" },
  { id: "weekly", label: "🔁 Hàng tuần (chuẩn học kỳ)" },
  { id: "biweekly", label: "🔁 Cách tuần (2 tuần / lần)" },
  { id: "daily", label: "🔁 Hàng ngày" },
];

const WEEK_PRESETS = [
  { value: 4, label: "4t" },
  { value: 10, label: "10t" },
  { value: 15, label: "15t (1 HK)" },
  { value: 16, label: "16t" },
];

const DAILY_PRESETS = [
  { value: 5, label: "5b" },
  { value: 7, label: "7b" },
  { value: 14, label: "14b" },
  { value: 30, label: "30b" },
];

export default function RecurrenceFields({
  startDate,
  repeatMode,
  onChangeMode,
  repeatEndType,
  onChangeEndType,
  repeatCount,
  onChangeCount,
  repeatUntil,
  onChangeUntil,
  repeatDays,
  onToggleDay,
  skipHolidays = true,
  onToggleSkipHolidays,
  extendOnSkip = true,
  onToggleExtendOnSkip,
  holidays = [],
  onAddHoliday,
  onToggleHoliday,
  onRemoveHoliday,
  previewDates,
  skippedDates = [],
  capped,
}) {
  const [isHolidayOpen, setIsHolidayOpen] = useState(false);
  const [holLabel, setHolLabel] = useState("");
  const [holStart, setHolStart] = useState("");
  const [holEnd, setHolEnd] = useState("");
  const [holError, setHolError] = useState("");

  const isWeeklyLike = repeatMode === "weekly" || repeatMode === "biweekly";
  const presets = repeatMode === "daily" ? DAILY_PRESETS : WEEK_PRESETS;
  const countLabel = repeatMode === "daily" ? "Số buổi:" : "Số tuần:";

  const enabledHolidayCount = useMemo(
    () => holidays.filter((h) => h.enabled !== false).length,
    [holidays]
  );

  const solarPresets = useMemo(() => getSolarHolidayPresets(startDate), [startDate]);

  const handleHolidayToggleCheck = (checked) => {
    if (onToggleSkipHolidays) onToggleSkipHolidays(checked);
    if (checked && holidays.length === 0) {
      setIsHolidayOpen(true);
    }
  };

  const handleStartPick = (val) => {
    setHolStart(val);
    if (!holEnd || (val && holEnd < val)) {
      setHolEnd(val);
    }
    setHolError("");
  };

  const handleAddCustomHoliday = () => {
    if (!holStart) {
      setHolError("Hãy chọn ngày bắt đầu nghỉ.");
      return;
    }
    const finalEnd = holEnd && holEnd >= holStart ? holEnd : holStart;
    if (onAddHoliday) {
      onAddHoliday({
        label: holLabel.trim() || "Ngày nghỉ",
        startDate: holStart,
        endDate: finalEnd,
      });
    }
    setHolLabel("");
    setHolStart("");
    setHolEnd("");
    setHolError("");
  };

  const handleHolidayKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddCustomHoliday();
    }
  };

  const isPresetAdded = (preset) =>
    holidays.some((h) => h.startDate === preset.startDate && h.endDate === preset.endDate);

  const skippedTitleTooltip = skippedDates
    .map((s) => `${s.date} (${s.label})`)
    .join(", ");

  return (
    <div className="recurrence-box">
      <div className="form-row recurrence-head-row">
        <label className="field-col">
          Lặp lại (tạo lịch cả học kỳ):
          <select
            value={repeatMode}
            onChange={(e) => onChangeMode(e.target.value)}
            aria-label="Chế độ lặp lại"
          >
            {REPEAT_MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {repeatMode !== "none" && (
        <div className="recurrence-options">
          {isWeeklyLike && (
            <div className="recurrence-days-wrap">
              <span className="recurrence-sub-label">Chọn các thứ trong tuần:</span>
              <div className="recurrence-days-row" role="group" aria-label="Chọn ngày lặp lại">
                {WEEKDAY_SHORT.map((label, idx) => {
                  const active = repeatDays.includes(idx);
                  return (
                    <button
                      key={label}
                      type="button"
                      className={`recurrence-day-chip ${active ? "active" : ""}`}
                      aria-pressed={active}
                      onClick={() => onToggleDay(idx)}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="recurrence-end-row">
            <select
              value={repeatEndType}
              onChange={(e) => onChangeEndType(e.target.value)}
              aria-label="Điều kiện kết thúc lặp lại"
              className="recurrence-end-select"
            >
              <option value="count">{countLabel}</option>
              <option value="until">Đến ngày:</option>
            </select>

            {repeatEndType === "count" ? (
              <div className="recurrence-count-group">
                <input
                  type="number"
                  min="1"
                  max={repeatMode === "daily" ? 180 : 52}
                  value={repeatCount}
                  onChange={(e) => onChangeCount(e.target.value)}
                  aria-label={countLabel}
                  className="recurrence-num-input"
                />
                <div className="recurrence-presets">
                  {presets.map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      className={`recurrence-preset-btn ${
                        Number(repeatCount) === p.value ? "active" : ""
                      }`}
                      onClick={() => onChangeCount(p.value)}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="recurrence-until-group">
                <input
                  type="date"
                  min={startDate}
                  value={repeatUntil}
                  onChange={(e) => onChangeUntil(e.target.value)}
                  aria-label="Ngày kết thúc học kỳ"
                />
                <div className="recurrence-presets">
                  <button
                    type="button"
                    className="recurrence-preset-btn"
                    onClick={() => onChangeUntil(addDaysYMD(startDate, 9 * 7))}
                  >
                    +10t
                  </button>
                  <button
                    type="button"
                    className="recurrence-preset-btn"
                    onClick={() => onChangeUntil(addDaysYMD(startDate, 14 * 7))}
                  >
                    +15t (1 HK)
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Holiday / Break Skip List */}
          <div className="holiday-skip-box">
            <div className="holiday-skip-header">
              <label className="holiday-skip-toggle">
                <input
                  type="checkbox"
                  checked={skipHolidays}
                  onChange={(e) => handleHolidayToggleCheck(e.target.checked)}
                />
                <span>
                  🏖️ Bỏ qua ngày nghỉ / nghỉ Tết
                  {enabledHolidayCount > 0 ? ` (${enabledHolidayCount} đang bật)` : ""}
                </span>
              </label>
              <button
                type="button"
                className="holiday-manage-btn"
                aria-expanded={isHolidayOpen}
                onClick={() => setIsHolidayOpen((prev) => !prev)}
              >
                {isHolidayOpen ? "Ẩn ▲" : "Quản lý ▼"}
              </button>
            </div>

            {isHolidayOpen && (
              <div className="holiday-panel">
                {holidays.length > 0 ? (
                  <div className="holiday-list">
                    {holidays.map((h) => (
                      <div
                        key={h.id}
                        className={`holiday-item-row ${h.enabled === false ? "disabled" : ""}`}
                      >
                        <label className="holiday-item-label">
                          <input
                            type="checkbox"
                            checked={h.enabled !== false}
                            onChange={() => onToggleHoliday && onToggleHoliday(h.id)}
                          />
                          <span className="holiday-item-text">
                            <strong>{h.label}</strong>{" "}
                            <small>({formatHolidayRange(h)})</small>
                          </span>
                        </label>
                        <button
                          type="button"
                          className="holiday-del-btn"
                          onClick={() => onRemoveHoliday && onRemoveHoliday(h.id)}
                          title="Xóa ngày nghỉ này"
                          aria-label={`Xóa ${h.label}`}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="holiday-empty-hint">
                    Chưa có ngày nghỉ nào. Hãy thêm lịch nghỉ Tết hoặc chọn nhanh lễ cố định bên
                    dưới (được lưu cho tất cả các môn).
                  </p>
                )}

                <div className="holiday-preset-row">
                  <span className="recurrence-sub-label">Thêm nhanh lễ cố định:</span>
                  <div className="recurrence-presets">
                    {solarPresets.map((preset) => {
                      const added = isPresetAdded(preset);
                      return (
                        <button
                          key={preset.key}
                          type="button"
                          className={`holiday-preset-btn ${added ? "added" : ""}`}
                          disabled={added}
                          onClick={() =>
                            onAddHoliday &&
                            onAddHoliday({
                              label: preset.label,
                              startDate: preset.startDate,
                              endDate: preset.endDate,
                            })
                          }
                          title={`${preset.label} (${formatHolidayRange(preset)})`}
                        >
                          {added ? `✓ ${preset.buttonLabel}` : `+ ${preset.buttonLabel}`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="holiday-add-form">
                  <input
                    type="text"
                    placeholder="Tên kỳ nghỉ (vd: Nghỉ Tết, Nghỉ giữa kỳ)..."
                    value={holLabel}
                    onChange={(e) => setHolLabel(e.target.value)}
                    onKeyDown={handleHolidayKeyDown}
                    aria-label="Tên ngày nghỉ"
                  />
                  <div className="holiday-date-row">
                    <input
                      type="date"
                      value={holStart}
                      onChange={(e) => handleStartPick(e.target.value)}
                      onKeyDown={handleHolidayKeyDown}
                      aria-label="Từ ngày nghỉ"
                      title="Từ ngày"
                    />
                    <span className="holiday-arrow">→</span>
                    <input
                      type="date"
                      min={holStart || undefined}
                      value={holEnd}
                      onChange={(e) => {
                        setHolEnd(e.target.value);
                        setHolError("");
                      }}
                      onKeyDown={handleHolidayKeyDown}
                      aria-label="Đến ngày nghỉ"
                      title="Đến ngày"
                    />
                    <button
                      type="button"
                      className="holiday-add-btn"
                      onClick={handleAddCustomHoliday}
                    >
                      + Thêm
                    </button>
                  </div>
                  {holError && <small className="form-error-msg">{holError}</small>}
                </div>

                {repeatEndType === "count" && (
                  <label className="holiday-extend-toggle">
                    <input
                      type="checkbox"
                      checked={extendOnSkip}
                      onChange={(e) =>
                        onToggleExtendOnSkip && onToggleExtendOnSkip(e.target.checked)
                      }
                    />
                    <span>
                      {repeatMode === "daily"
                        ? `Bù buổi khi trùng ngày nghỉ (giữ đủ ${Math.max(
                            1,
                            Number(repeatCount) || 1
                          )} buổi)`
                        : `Bù tuần khi trùng ngày nghỉ (giữ đủ ${Math.max(
                            1,
                            Number(repeatCount) || 1
                          )} tuần học)`}
                    </span>
                  </label>
                )}
              </div>
            )}
          </div>

          {previewDates.length > 0 ? (
            <div className="recurrence-preview">
              <div>
                📅 Sẽ tạo <strong>{previewDates.length} buổi</strong>:{" "}
                <span>
                  {previewDates[0]} → {previewDates[previewDates.length - 1]}
                </span>
                {capped && (
                  <span className="recurrence-capped-note"> (đạt giới hạn tối đa 180 buổi)</span>
                )}
              </div>
              {skippedDates.length > 0 && (
                <div className="holiday-skipped-note" title={skippedTitleTooltip}>
                  🏖️ Đã bỏ qua <strong>{skippedDates.length} buổi nghỉ</strong>:{" "}
                  {skippedDates
                    .slice(0, 3)
                    .map((s) => `${s.date} (${s.label})`)
                    .join(", ")}
                  {skippedDates.length > 3 ? ` và ${skippedDates.length - 3} buổi khác` : ""}
                </div>
              )}
            </div>
          ) : (
            skippedDates.length > 0 && (
              <div className="conflict-warning" role="alert">
                ⚠️ Tất cả <strong>{skippedDates.length} buổi</strong> đều rơi vào ngày nghỉ đã chọn.
                Hãy tắt bớt ngày nghỉ hoặc kéo dài khoảng lặp.
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
