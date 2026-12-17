import { useState, useEffect } from "react";
import { pad2, toYMD, getMondayOfWeek, toMinutes } from "../utils/date";

const PERIODS = [
  { num: 1, start: "07:30", end: "08:15" },
  { num: 2, start: "08:15", end: "09:00" },
  { num: 3, start: "09:00", end: "09:45" },
  { num: 4, start: "10:00", end: "10:45" },
  { num: 5, start: "10:45", end: "11:30" },
  { num: 6, start: "13:00", end: "13:45" },
  { num: 7, start: "13:45", end: "14:30" },
  { num: 8, start: "14:30", end: "15:15" },
  { num: 9, start: "15:30", end: "16:15" },
  { num: 10, start: "16:15", end: "17:00" },
];

const WEEKDAY_NAMES = [
  "Thứ 2",
  "Thứ 3",
  "Thứ 4",
  "Thứ 5",
  "Thứ 6",
  "Thứ 7",
  "Chủ nhật",
];

const toShortDM = (dateObj) => `${pad2(dateObj.getDate())}/${pad2(dateObj.getMonth() + 1)}`;

const toFullDMY = (dateObj) => `${toShortDM(dateObj)}/${dateObj.getFullYear()}`;

const getTaskPeriodSpan = (task) => {
  const tStart = toMinutes(task.startTime);
  const tEnd = toMinutes(task.endTime);

  const overlappingIndices = [];
  PERIODS.forEach((p, idx) => {
    const pStart = toMinutes(p.start);
    const pEnd = toMinutes(p.end);
    if (tStart < pEnd && tEnd > pStart) {
      overlappingIndices.push(idx);
    }
  });

  if (overlappingIndices.length === 0) return null;
  return {
    startIdx: overlappingIndices[0],
    span: overlappingIndices.length,
  };
};

export default function WeeklyTimetable({
  selectedDate,
  onSelectDate,
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
}) {
  const todayStr = toYMD(new Date());
  const [weekStart, setWeekStart] = useState(() => getMondayOfWeek(selectedDate));

  // Follow the selected date: e.g. clicking an exam chip in the urgent banner must
  // show the week that contains the exam (previously the grid stayed on the old week).
  const [prevSelectedDate, setPrevSelectedDate] = useState(selectedDate);
  if (selectedDate !== prevSelectedDate) {
    setPrevSelectedDate(selectedDate);
    const targetMonday = getMondayOfWeek(selectedDate);
    if (toYMD(targetMonday) !== toYMD(weekStart)) setWeekStart(targetMonday);
  }

  const [quickSlot, setQuickSlot] = useState(null);
  const [quickTitle, setQuickTitle] = useState("");
  const [quickEndPeriod, setQuickEndPeriod] = useState(1);
  const [quickCategory, setQuickCategory] = useState("Lịch học");
  const [quickNotifyDays, setQuickNotifyDays] = useState(3);

  const weekDays = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + idx);
    return {
      label: WEEKDAY_NAMES[idx],
      ymd: toYMD(d),
      fullDate: toFullDMY(d),
      shortDate: toShortDM(d),
    };
  });

  const handlePrevWeek = () => {
    const prev = new Date(weekStart);
    prev.setDate(weekStart.getDate() - 7);
    setWeekStart(prev);
  };

  const handleNextWeek = () => {
    const next = new Date(weekStart);
    next.setDate(weekStart.getDate() + 7);
    setWeekStart(next);
  };

  const handleThisWeek = () => {
    setWeekStart(getMondayOfWeek(todayStr));
    onSelectDate(todayStr);
  };

  const openCellModal = (dayObj, periodObj) => {
    onSelectDate(dayObj.ymd);
    setQuickSlot({
      date: dayObj.ymd,
      dayLabel: `${dayObj.label} (${dayObj.fullDate})`,
      period: periodObj,
    });
    setQuickEndPeriod(Math.min(periodObj.num + 2, 10));
    setQuickTitle("");
  };

  const handleSaveQuickTask = (e) => {
    e.preventDefault();
    if (!quickTitle.trim() || !quickSlot) return;

    const endPeriodObj =
      PERIODS.find((p) => p.num === Number(quickEndPeriod)) || quickSlot.period;
    const isExam = quickCategory === "Lịch thi";

    onAddTask({
      title: quickTitle.trim(),
      date: quickSlot.date,
      startTime: quickSlot.period.start,
      endTime: endPeriodObj.end,
      category: quickCategory,
      isUrgentExam: isExam,
      notifyDaysBefore: isExam ? Number(quickNotifyDays) : 0,
      completed: false,
    });
    setQuickSlot(null);
    setQuickTitle("");
  };

  // Close the quick-add dialog with Escape.
  useEffect(() => {
    if (!quickSlot) return;
    const onKey = (e) => {
      if (e.key === "Escape") setQuickSlot(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [quickSlot]);

  const dayGridMap = {};
  const offGridTasks = []; // tasks whose time does not fall into any period (e.g. 18:00)
  weekDays.forEach((day) => {
    const cells = Array.from({ length: PERIODS.length }, () => ({
      skip: false,
      rowSpan: 1,
      tasks: [],
    }));

    const placed = [];
    tasks
      .filter((t) => t.date === day.ymd)
      .forEach((task) => {
        const info = getTaskPeriodSpan(task);
        if (info) placed.push({ task, ...info });
        else offGridTasks.push(task);
      });

    // Merge tasks that overlap in time into ONE block. Before, a task that started
    // inside another task's span landed in a skipped cell and silently disappeared.
    placed.sort((a, b) => a.startIdx - b.startIdx || b.span - a.span);
    const groups = [];
    placed.forEach(({ task, startIdx, span }) => {
      const last = groups[groups.length - 1];
      if (last && startIdx < last.end) {
        last.tasks.push(task);
        last.end = Math.max(last.end, startIdx + span);
      } else {
        groups.push({ start: startIdx, end: startIdx + span, tasks: [task] });
      }
    });
    groups.forEach((g) => {
      cells[g.start].tasks = g.tasks;
      cells[g.start].rowSpan = g.end - g.start;
      for (let i = g.start + 1; i < g.end; i++) cells[i].skip = true;
    });

    dayGridMap[day.ymd] = cells;
  });
  offGridTasks.sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));

  return (
    <section className="card weekly-card">
      <div className="weekly-nav">
        <button type="button" className="btn-week-nav" onClick={handlePrevWeek}>
          &lt; Tuần trước
        </button>

        <div className="weekly-title-group">
          <h2>
            Tuần {weekDays[0].shortDate} – {weekDays[6].fullDate}
          </h2>
          <button type="button" className="btn-this-week" onClick={handleThisWeek}>
            Về tuần này
          </button>
        </div>

        <button type="button" className="btn-week-nav" onClick={handleNextWeek}>
          Tuần sau &gt;
        </button>
      </div>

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
            {PERIODS.map((period, pIdx) => (
              <tr key={period.num}>
                <td className="period-cell">
                  <strong>Tiết {period.num}</strong>
                  <span>{period.start}</span>
                </td>

                {weekDays.map((day) => {
                  const cellInfo = dayGridMap[day.ymd][pIdx];
                  if (cellInfo.skip) return null;

                  const isToday = day.ymd === todayStr;
                  const hasBlock = cellInfo.tasks.length > 0;

                  return (
                    <td
                      key={`${day.ymd}-p${period.num}`}
                      rowSpan={cellInfo.rowSpan}
                      className={`slot-cell ${isToday ? "today-col" : ""} ${
                        hasBlock ? "has-block" : ""
                      }`}
                      onClick={() => openCellModal(day, period)}
                      title={`Click để thêm lịch vào ${day.label} - Tiết ${period.num} (${period.start})`}
                    >
                      <div className="slot-cell-inner">
                        {cellInfo.tasks.map((task) => {
                          const catClass =
                            task.category === "Lịch thi" || task.isUrgentExam
                              ? "cat-exam"
                              : task.category === "Đồ án"
                              ? "cat-project"
                              : task.category === "Cá nhân"
                              ? "cat-personal"
                              : "cat-study";

                          return (
                            <div
                              key={task.id}
                              className={`slot-event ${catClass} ${
                                task.completed ? "done" : ""
                              }`}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="slot-event-top">
                                <input
                                  type="checkbox"
                                  checked={task.completed}
                                  onChange={() => onToggleTask(task.id)}
                                  title="Đánh dấu hoàn thành"
                                />
                                <span className="slot-event-title">{task.title}</span>
                                <button
                                  type="button"
                                  className="slot-del-btn"
                                  onClick={() => onDeleteTask(task.id)}
                                  title="Xóa"
                                >
                                  ×
                                </button>
                              </div>
                              <small className="slot-event-time">
                                🕒 {task.startTime} - {task.endTime}
                              </small>
                            </div>
                          );
                        })}
                        <button
                          type="button"
                          className="slot-add-hint"
                          aria-label={`Thêm lịch vào ${day.label} ${day.fullDate}, Tiết ${period.num}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            openCellModal(day, period);
                          }}
                        >
                          + Thêm
                        </button>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {offGridTasks.length > 0 && (
        <div className="offgrid-box">
          <strong>🕒 Lịch ngoài khung tiết trong tuần này</strong>
          <ul className="offgrid-list">
            {offGridTasks.map((task) => (
              <li key={task.id} className={task.completed ? "done" : ""}>
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() => onToggleTask(task.id)}
                  aria-label={`Hoàn thành: ${task.title}`}
                />
                <span>
                  {task.date} · {task.startTime}–{task.endTime} · <strong>{task.title}</strong>
                </span>
                <button
                  type="button"
                  className="slot-del-btn"
                  onClick={() => onDeleteTask(task.id)}
                  aria-label={`Xóa: ${task.title}`}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {quickSlot && (
        <div className="modal-backdrop" onClick={() => setQuickSlot(null)}>
          <div
            className="modal-box"
            style={{ maxWidth: "440px" }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-add-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="quick-add-title">➕ Thêm lịch học / công việc</h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", margin: "6px 0 14px" }}>
              Ngày: <strong>{quickSlot.dayLabel}</strong> · Bắt đầu:{" "}
              <strong>
                Tiết {quickSlot.period.num} ({quickSlot.period.start})
              </strong>
            </p>

            <form
              onSubmit={handleSaveQuickTask}
              className="task-form"
              style={{ border: "none", padding: 0, margin: 0 }}
            >
              <input
                type="text"
                placeholder="Tên môn học, phòng thi hoặc công việc..."
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                autoFocus
                required
              />

              <div className="form-row">
                <label
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px",
                    flex: 1,
                    fontSize: "0.85rem",
                  }}
                >
                  Kết thúc lúc:
                  <select
                    value={quickEndPeriod}
                    onChange={(e) => setQuickEndPeriod(e.target.value)}
                  >
                    {PERIODS.filter((p) => p.num >= quickSlot.period.num).map((p) => (
                      <option key={p.num} value={p.num}>
                        Tiết {p.num} ({p.end})
                      </option>
                    ))}
                  </select>
                </label>

                <label
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px",
                    flex: 1,
                    fontSize: "0.85rem",
                  }}
                >
                  Phân loại:
                  <select
                    value={quickCategory}
                    onChange={(e) => setQuickCategory(e.target.value)}
                  >
                    <option value="Lịch học">📚 Lịch học</option>
                    <option value="Lịch thi">🚨 Thi khẩn cấp</option>
                    <option value="Đồ án">💻 Đồ án</option>
                    <option value="Cá nhân">📌 Cá nhân</option>
                  </select>
                </label>
              </div>

              {quickCategory === "Lịch thi" && (
                <div className="form-row">
                  <label
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                      flex: 1,
                      fontSize: "0.85rem",
                    }}
                  >
                    Nhắc trước kỳ thi (1–7 ngày):
                    <select
                      value={quickNotifyDays}
                      onChange={(e) => setQuickNotifyDays(Number(e.target.value))}
                    >
                      {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                        <option key={d} value={d}>
                          🔔 Báo trước {d} ngày
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "8px" }}>
                <button type="button" onClick={() => setQuickSlot(null)} style={{ cursor: "pointer" }}>
                  Hủy
                </button>
                <button type="submit" className="btn-primary">
                  Lưu vào lịch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}