import { memo } from "react";
import { PERIODS, getCategoryClass } from "../utils/dateUtils";

// The 10 x 7 timetable table. It lives in its own memoized component so typing in the
// "add / edit" modal (which re-renders WeeklyTimetable on every keystroke) does not
// re-render ~70 cells; it only updates when tasks, the week or the live period change.
function TimetableGrid({
  weekDays,
  dayGridMap,
  todayStr,
  selectedDate,
  activePeriodNum,
  onSelectDate,
  onOpenAddModal,
  onOpenEditModal,
  onToggleTask,
  onDeleteTask,
  onStartFocusTask,
}) {
  return (
  <div className="timetable-scroll">
    <table className="timetable-table">
      <thead>
        <tr>
          <th className="period-col-header">Tiết</th>
          {weekDays.map((day) => {
            const isToday = day.ymd === todayStr;
            const isSelected = day.ymd === selectedDate;
            return (
              <th
                key={day.ymd}
                onClick={() => onSelectDate(day.ymd)}
                className={`day-col-header ${isToday ? "today-col" : ""} ${
                  isSelected ? "selected-col" : ""
                }`}
              >
                <div className="day-col-name">{day.label}</div>
                <div className="day-col-date">{day.fullDate}</div>
              </th>
            );
          })}
        </tr>
      </thead>

      <tbody>
        {PERIODS.map((period, pIdx) => {
          const isLivePeriod = activePeriodNum === period.num;
          return (
            <tr key={period.num} className={isLivePeriod ? "live-period-row" : ""}>
              <td className={`period-cell ${isLivePeriod ? "live-period-cell" : ""}`}>
                <strong>Tiết {period.num}</strong>
                <span>{period.start}</span>
                {isLivePeriod && <em className="live-dot-badge">LIVE</em>}
              </td>

              {weekDays.map((day) => {
                const cellInfo = dayGridMap[day.ymd][pIdx];
                if (cellInfo.skip) return null;

                const isToday = day.ymd === todayStr;
                const hasBlock = cellInfo.tasks.length > 0;
                const hasOverlap = cellInfo.tasks.length > 1;

                return (
                  <td
                    key={`${day.ymd}-p${period.num}`}
                    rowSpan={cellInfo.rowSpan}
                    className={`slot-cell ${isToday ? "today-col" : ""} ${
                      hasBlock ? "has-block" : ""
                    }`}
                    onClick={() => onOpenAddModal(day, period)}
                    title={`Click để thêm lịch vào ${day.label} - Tiết ${period.num} (${period.start})`}
                  >
                    <div className="slot-cell-inner">
                      {hasOverlap && (
                        <span className="slot-overlap-flag">
                          ⚠️ {cellInfo.tasks.length} lịch trùng giờ
                        </span>
                      )}
                      {cellInfo.tasks.map((task) => (
                        <div
                          key={task.id}
                          className={`slot-event ${getCategoryClass(task)} ${
                            task.completed ? "done" : ""
                          }`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="slot-event-top">
                            <input
                              type="checkbox"
                              checked={task.completed}
                              onChange={() => onToggleTask(task.id)}
                              aria-label={`Đánh dấu hoàn thành ${task.title}`}
                              title="Đánh dấu hoàn thành"
                            />
                            <span className="slot-event-title">{task.title}</span>
                            <div className="slot-actions">
                              <button
                                type="button"
                                className="slot-action-btn"
                                onClick={() => onStartFocusTask(task)}
                                title="Học tập trung môn này (Focus Mode)"
                                aria-label="Học tập trung"
                              >
                                ▶
                              </button>
                              <button
                                type="button"
                                className="slot-action-btn"
                                onClick={() => onOpenEditModal(task, day)}
                                title="Chỉnh sửa"
                                aria-label="Chỉnh sửa"
                              >
                                ✎
                              </button>
                              <button
                                type="button"
                                className="slot-del-btn"
                                onClick={() => onDeleteTask(task.id)}
                                title="Xóa"
                                aria-label="Xóa"
                              >
                                ×
                              </button>
                            </div>
                          </div>
                          <small className="slot-event-time">
                            🕒 {task.startTime} - {task.endTime}
                            {task.seriesId ? " · 🔁" : ""}
                          </small>
                        </div>
                      ))}
                      <span className="slot-add-hint">+ Thêm</span>
                    </div>
                  </td>
                );
              })}
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
  );
}

export default memo(TimetableGrid);
