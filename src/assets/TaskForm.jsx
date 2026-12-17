import { useState } from "react";

export default function TaskForm({ selectedDate, onAddTask }) {
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("07:30");
  const [endTime, setEndTime] = useState("09:45");
  const [category, setCategory] = useState("Lịch học");
  const [notifyDaysBefore, setNotifyDaysBefore] = useState(3);

  // End time must be after start time (previously a task could end before it started).
  const timeError = endTime <= startTime ? "Giờ kết thúc phải sau giờ bắt đầu." : "";

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || timeError) return;

    const isExam = category === "Lịch thi";
    onAddTask({
      title: title.trim(),
      date: selectedDate,
      startTime,
      endTime,
      category,
      isUrgentExam: isExam,
      notifyDaysBefore: isExam ? Number(notifyDaysBefore) : 0,
      completed: false,
    });
    setTitle("");
  };

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <h3>Thêm lịch / công việc ngày {selectedDate}</h3>
      <div className="form-row">
        <input
          type="text"
          placeholder="Nhập tên môn học, phòng thi hoặc công việc..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>
      <div className="form-row" style={{ flexWrap: "wrap" }}>
        <input
          type="time"
          value={startTime}
          onChange={(e) => setStartTime(e.target.value)}
          aria-label="Giờ bắt đầu"
          required
        />
        <input
          type="time"
          value={endTime}
          onChange={(e) => setEndTime(e.target.value)}
          aria-label="Giờ kết thúc"
          aria-invalid={Boolean(timeError)}
          required
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="Lịch học">📚 Lịch học</option>
          <option value="Lịch thi">🚨 Thi khẩn cấp</option>
          <option value="Đồ án">💻 Đồ án</option>
          <option value="Cá nhân">📌 Cá nhân</option>
        </select>

        {category === "Lịch thi" && (
          <select
            value={notifyDaysBefore}
            onChange={(e) => setNotifyDaysBefore(Number(e.target.value))}
            title="Số ngày báo trước kỳ thi"
          >
            {[1, 2, 3, 4, 5, 6, 7].map((day) => (
              <option key={day} value={day}>
                🔔 Báo trước {day} ngày
              </option>
            ))}
          </select>
        )}

        <button type="submit" className="btn-primary" disabled={Boolean(timeError)}>
          + Thêm
        </button>
      </div>
      {timeError && (
        <p role="alert" style={{ color: "var(--danger)", fontSize: "0.85rem", margin: "4px 0 0" }}>
          {timeError}
        </p>
      )}
    </form>
  );
}