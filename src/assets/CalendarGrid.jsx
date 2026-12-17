import { useState, useMemo } from "react";
import { parseYMD } from "../utils/date";

const monthOf = (dateStr) => {
  const d = parseYMD(dateStr);
  return new Date(d.getFullYear(), d.getMonth(), 1);
};

export default function CalendarGrid({ selectedDate, onSelectDate, tasks }) {
  // Lưu tháng/năm đang xem trên lịch (bắt đầu từ tháng của ngày đang chọn)
  const [currentMonth, setCurrentMonth] = useState(() => monthOf(selectedDate));

  // Follow the selected date, so jumping to an exam in another month shows that month.
  const [prevSelectedDate, setPrevSelectedDate] = useState(selectedDate);
  if (selectedDate !== prevSelectedDate) {
    setPrevSelectedDate(selectedDate);
    const target = monthOf(selectedDate);
    if (target.getTime() !== currentMonth.getTime()) setCurrentMonth(target);
  }

  // One pass over tasks instead of tasks.some() for every day cell.
  const datesWithTasks = useMemo(() => new Set(tasks.map((t) => t.date)), [tasks]);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  // Tính ngày đầu tiên của tháng (0 = Chủ Nhật -> chuyển thành 6 để Thứ 2 đứng đầu)
  const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Chuyển tháng trước / sau
  const handlePrevMonth = () => setCurrentMonth(new Date(year, month - 1, 1));
  const handleNextMonth = () => setCurrentMonth(new Date(year, month + 1, 1));

  // Hàm format ngày thành chuỗi YYYY-MM-DD chuẩn HTML input[type="date"]
  const formatDateStr = (day) => {
    const m = String(month + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    return `${year}-${m}-${d}`;
  };

  // Tạo mảng các ô trống đầu tháng và các ngày trong tháng
  const emptyCells = Array.from({ length: firstDayIndex });
  const dayCells = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <section className="card">
      <div className="calendar-header">
        <button type="button" onClick={handlePrevMonth}>&lt; Tháng trước</button>
        <h2>
          Tháng {month + 1} / {year}
        </h2>
        <button type="button" onClick={handleNextMonth}>Tháng sau &gt;</button>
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
          // Kiểm tra ngày này có task hoặc lịch học nào không
          const hasTasks = datesWithTasks.has(dateStr);

          return (
            <button
              key={dateStr}
              type="button"
              className={`day-cell ${isSelected ? "selected" : ""}`}
              aria-pressed={isSelected}
              aria-label={`Ngày ${day}${hasTasks ? ", có lịch" : ""}`}
              onClick={() => onSelectDate(dateStr)}
            >
              <span>{day}</span>
              {hasTasks && <span className="dot-indicator" />}
            </button>
          );
        })}
      </div>
    </section>
  );
}