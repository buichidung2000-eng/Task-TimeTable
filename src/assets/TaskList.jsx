import { useState } from "react";

export default function TaskList({ tasks, onToggleTask, onDeleteTask }) {
  const [filter, setFilter] = useState("all"); // 'all' | 'active' | 'completed'

  // Sắp xếp theo giờ bắt đầu tăng dần
  const sortedTasks = [...tasks].sort((a, b) =>
    a.startTime.localeCompare(b.startTime)
  );

  // Lọc danh sách theo trạng thái đang chọn
  const filteredTasks = sortedTasks.filter((task) => {
    if (filter === "active") return !task.completed;
    if (filter === "completed") return task.completed;
    return true;
  });

  const activeCount = tasks.filter((t) => !t.completed).length;

  return (
    <div>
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

      {filteredTasks.length === 0 ? (
        <p style={{ color: "var(--text-muted)", textAlign: "center", padding: "20px 0" }}>
          Không có lịch trình hay công việc nào trong mục này.
        </p>
      ) : (
        filteredTasks.map((task) => (
          <div
            key={task.id}
            className={`task-item ${task.completed ? "completed" : ""}`}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <input
                type="checkbox"
                checked={task.completed}
                onChange={() => onToggleTask(task.id)}
              />
              <div>
                <div className="task-title">
                  <strong>{task.title}</strong>
                  <span className="badge">{task.category}</span>
                </div>
                <small style={{ color: "var(--text-muted)" }}>
                  🕒 {task.startTime} - {task.endTime}
                </small>
              </div>
            </div>
            <button
              type="button"
              className="btn-delete"
              onClick={() => onDeleteTask(task.id)}
            >
              Xóa
            </button>
          </div>
        ))
      )}
    </div>
  );
}