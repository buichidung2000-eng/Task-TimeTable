import { memo, useState, useMemo } from "react";
import { getTodayStr, parseLocalDate, isUrgentExamTask } from "../utils/dateUtils";

function CalendarGrid({ selectedDate, onSelectDate, tasks }) {
  const todayStr = getTodayStr();
  const [currentMonth, setCurrentMonth] = useState(() => {
    const base = parseLocalDate(selectedDate);
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  // Auto-navigate the month when selectedDate jumps externally (e.g. an exam chip).
  // Adjusting state during render avoids the extra paint an effect would cause.
  const [syncedDate, setSyncedDate] = useState(selectedDate);
  if (syncedDate !== selectedDate) {
    setSyncedDate(selectedDate);
    const base = parseLocalDate(selectedDate);
    if (base.getFullYear() !== currentMonth.getFullYear() || base.getMonth() !== currentMonth.getMonth()) {
      setCurrentMonth(new Date(base.getFullYear(), base.getMonth(), 1));
    }
  }

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Group tasks by date once per tasks change (O(n) instead of O(days * n))
  const dayStatsMap = useMemo(() => {
    const stats = {};
    tasks.forEach((t) => {
      if (!stats[t.date]) {
        stats[t.date] = { count: 0, hasUrgentExam: false };
      }
      stats[t.date].count += 1;
      if (isUrgentExamTask(t) && !t.completed) {
        stats[t.date].hasUrgentExam = true;
      }
    });
    return stats;
  }, [tasks]);

  const handlePrevMonth = () => setCurrentMonth(new Date(year, month - 1, 1));
  const handleNextMonth = () => setCurrentMonth(new Date(year, month + 1, 1));
  const handleGoToday = () => {
    const today = parseLocalDate(todayStr);
    setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    onSelectDate(todayStr);
  };

  const formatDateStr = (day) => {
    const m = String(month + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    return `${year}-${m}-${d}`;
  };

  const emptyCells = Array.from({ length: firstDayIndex });
  const dayCells = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <section className="card">
      <div className="calendar-header">
        <button type="button" onClick={handlePrevMonth} aria-label="Tháng trước" style={{ cursor: "pointer" }}>
          &lt; Trước
        </button>
        <div className="calendar-title-group">
          <h2>
            Tháng {month + 1} / {year}
          </h2>
          <button type="button" className="btn-this-week" onClick={handleGoToday}>
            Hôm nay
          </button>
        </div>
        <button type="button" onClick={handleNextMonth} aria-label="Tháng sau" style={{ cursor: "pointer" }}>
          Sau &gt;
        </button>
      </div>

      <div className="calendar-grid">
        {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((dayName) => (
          <div key={dayName} className="weekday-label">
            {dayName}
          </div>
        ))}

        {emptyCells.map((_, index) => (
          <div key={`empty-${index}`} className="day-cell empty" />
        ))}

        {dayCells.map((day) => {
          const dateStr = formatDateStr(day);
          const isSelected = dateStr === selectedDate;
          const isToday = dateStr === todayStr;
          const info = dayStatsMap[dateStr];
          return (
            <button
              key={dateStr}
              type="button"
              className={`day-cell ${isSelected ? "selected" : ""} ${isToday ? "today" : ""}`}
              onClick={() => onSelectDate(dateStr)}
              aria-label={`Ngày ${day}/${month + 1}/${year}${
                info ? `, có ${info.count} mục` : ""
              }`}
            >
              <span>{day}</span>
              {info && (
                <div className="day-cell-indicators">
                  <span
                    className={`dot-indicator ${info.hasUrgentExam ? "exam-dot" : ""}`}
                  />
                  {info.count > 1 && <small className="day-count-mini">{info.count}</small>}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default memo(CalendarGrid);
