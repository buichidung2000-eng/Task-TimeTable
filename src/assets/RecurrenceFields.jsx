import { WEEKDAY_SHORT, addDaysYMD } from "../utils/dateUtils";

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
  previewDates,
  capped,
}) {
  const isWeeklyLike = repeatMode === "weekly" || repeatMode === "biweekly";
  const presets = repeatMode === "daily" ? DAILY_PRESETS : WEEK_PRESETS;
  const countLabel = repeatMode === "daily" ? "Số buổi:" : "Số tuần:";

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

          {previewDates.length > 0 && (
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
            </div>
          )}
        </div>
      )}
    </div>
  );
}
