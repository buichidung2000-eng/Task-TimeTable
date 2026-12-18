import { memo, useState, useMemo } from "react";
import { getDaysUntilDate, isUrgentExamTask, toMinutes } from "../utils/dateUtils";

function TaskList({
  tasks,
  onToggleTask,
  onDeleteTask,
  onEditTask,
  onStartFocusTask,
}) {
  const [filter, setFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const completedCount = tasks.filter((t) => t.completed).length;
  const activeCount = tasks.length - completedCount;
  const progressPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...tasks]
      .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime))
      .filter((task) => {
        if (filter === "active" && task.completed) return false;
        if (filter === "completed" && !task.completed) return false;
        if (q && !task.title.toLowerCase().includes(q) && !task.category.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      });
  }, [tasks, filter, searchQuery]);

  return (
    <div>
      {/* Completion Progress Bar */}
      {tasks.length > 0 && (
        <div className="day-progress-box">
          <div className="day-progress-label">
            <span>Tiến độ trong ngày</span>
            <strong>
              {completedCount}/{tasks.length} ({progressPct}%)
            </strong>
          </div>
          <div className="day-progress-track">
            <div className="day-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      )}

      <div className="filter-bar">
        <span>
          Còn lại: <strong>{activeCount}</strong> việc chưa xong
        </span>
        <div className="filter-buttons">
          <button
            type="button"
            className={`filter-btn ${filter === "all" ? "active" : ""}`}
            onClick={() => setFilter("all")}
          >
            Tất cả ({tasks.length})
          </button>
          <button
            type="button"
            className={`filter-btn ${filter === "active" ? "active" : ""}`}
            onClick={() => setFilter("active")}
          >
            Chưa xong
          </button>
          <button
            type="button"
            className={`filter-btn ${filter === "completed" ? "active" : ""}`}
            onClick={() => setFilter("completed")}
          >
            Hoàn thành
          </button>
        </div>
      </div>

      {tasks.length > 2 && (
        <div style={{ marginBottom: "10px" }}>
          <input
            type="search"
            className="task-search-input"
            placeholder="🔍 Tìm nhanh trong ngày..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Tìm công việc"
          />
        </div>
      )}

      {filteredTasks.length === 0 ? (
        <p style={{ color: "var(--text-muted)", textAlign: "center", padding: "20px 0" }}>
          Không có lịch trình hay công việc nào trong mục này.
        </p>
      ) : (
        filteredTasks.map((task) => {
          const isExam = isUrgentExamTask(task);
          const daysLeft = getDaysUntilDate(task.date);

          return (
            <div
              key={task.id}
              className={`task-item ${isExam ? "urgent-exam-item" : ""} ${
                task.completed ? "completed" : ""
              }`}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() => onToggleTask(task.id)}
                  aria-label={`Đánh dấu hoàn thành ${task.title}`}
                />
                <div style={{ minWidth: 0 }}>
                  <div className="task-title">
                    <strong>{task.title}</strong>
                    <span className={`badge ${isExam ? "badge-exam" : ""}`}>
                      {isExam ? "🚨 Thi khẩn cấp" : task.category}
                    </span>
                    {task.seriesId && (
                      <span className="series-mini-badge" title="Lịch lặp lại theo học kỳ">
                        🔁
                      </span>
                    )}
                    {isExam && !task.completed && daysLeft >= 0 && (
                      <span className="exam-countdown-tag">
                        {daysLeft === 0 ? "HÔM NAY!" : `Còn ${daysLeft} ngày`}
                      </span>
                    )}
                  </div>
                  <small style={{ color: "var(--text-muted)" }}>
                    🕒 {task.startTime} - {task.endTime}
                    {isExam && task.notifyDaysBefore
                      ? ` · 🔔 Báo trước ${task.notifyDaysBefore} ngày`
                      : ""}
                  </small>
                </div>
              </div>

              <div className="task-item-actions">
                <button
                  type="button"
                  className="btn-task-icon"
                  onClick={() => onStartFocusTask(task)}
                  title="Tập trung làm việc này"
                  aria-label="Tập trung làm việc này"
                >
                  ▶
                </button>
                <button
                  type="button"
                  className="btn-task-icon"
                  onClick={() => onEditTask(task)}
                  title="Chỉnh sửa"
                  aria-label="Chỉnh sửa"
                >
                  ✎
                </button>
                <button
                  type="button"
                  className="btn-delete"
                  onClick={() => onDeleteTask(task.id)}
                >
                  Xóa
                </button>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

export default memo(TaskList);
