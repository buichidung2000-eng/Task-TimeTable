import { useState, useMemo, useEffect, useCallback } from "react";
import RecurrenceFields from "./RecurrenceFields";
import TimetableGrid from "./TimetableGrid";
import {
  PERIODS,
  WEEKDAY_NAMES,
  CATEGORIES,
  getTodayStr,
  getMondayOfWeek,
  getMondayIndex,
  addDaysYMD,
  toLocalYMD,
  toShortDM,
  toFullDMY,
  toMinutes,
  buildDayGridCells,
  findConflictingTasks,
  findSeriesConflicts,
  getCurrentPeriodNum,
  getTaskPeriodSpan,
  generateRecurringDates,
  expandRecurringTasks,
} from "../utils/dateUtils";

export default function WeeklyTimetable({
  selectedDate,
  onSelectDate,
  tasks,
  onAddTask,
  onAddTasks,
  onUpdateTask,
  onToggleTask,
  onDeleteTask,
  onStartFocusTask,
  nowDate,
}) {
  const todayStr = getTodayStr();
  const [weekStart, setWeekStart] = useState(() => getMondayOfWeek(selectedDate));

  // Modal state handles both Quick-Add (with recurrence) and Edit (with series scope)
  const [modalSlot, setModalSlot] = useState(null);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editingSeriesId, setEditingSeriesId] = useState(null);
  const [editScope, setEditScope] = useState("single");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayStr);
  const [startTime, setStartTime] = useState("07:30");
  const [endTime, setEndTime] = useState("09:45");
  const [category, setCategory] = useState("Lịch học");
  const [notifyDaysBefore, setNotifyDaysBefore] = useState(3);
  const [formError, setFormError] = useState("");

  // Recurrence state for creating a semester schedule
  const [repeatMode, setRepeatMode] = useState("none");
  const [repeatEndType, setRepeatEndType] = useState("count");
  const [repeatCount, setRepeatCount] = useState(15);
  const [repeatUntil, setRepeatUntil] = useState(() => addDaysYMD(todayStr, 14 * 7));
  const [repeatDays, setRepeatDays] = useState(() => [getMondayIndex(todayStr)]);

  // Jump the displayed week when selectedDate changes externally (e.g. an Urgent Exam chip).
  // Done during render (not in an effect) so the grid never paints the stale week first.
  const [syncedDate, setSyncedDate] = useState(selectedDate);
  if (syncedDate !== selectedDate) {
    setSyncedDate(selectedDate);
    const targetMonday = getMondayOfWeek(selectedDate);
    if (toLocalYMD(targetMonday) !== toLocalYMD(weekStart)) setWeekStart(targetMonday);
  }

  // Close modal with Escape key
  useEffect(() => {
    if (!modalSlot) return;
    const handleEsc = (e) => {
      if (e.key === "Escape") setModalSlot(null);
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [modalSlot]);

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + idx);
      const ymd = toLocalYMD(d);
      return {
        label: WEEKDAY_NAMES[idx],
        ymd,
        fullDate: toFullDMY(d),
        shortDate: toShortDM(d),
      };
    });
  }, [weekStart]);

  const isCurrentWeekVisible = weekDays.some((d) => d.ymd === todayStr);
  const activePeriodNum = isCurrentWeekVisible ? getCurrentPeriodNum(nowDate) : null;

  // Group tasks by date once (O(n)) instead of filtering the full list for each of the 7 days.
  const tasksByDate = useMemo(() => {
    const groups = new Map();
    tasks.forEach((t) => {
      if (!groups.has(t.date)) groups.set(t.date, []);
      groups.get(t.date).push(t);
    });
    return groups;
  }, [tasks]);

  const dayGridMap = useMemo(() => {
    const map = {};
    weekDays.forEach((day) => {
      map[day.ymd] = buildDayGridCells(tasksByDate.get(day.ymd) || []);
    });
    return map;
  }, [weekDays, tasksByDate]);

  const editingSeriesCount = useMemo(() => {
    if (!editingSeriesId) return 0;
    return tasks.filter((t) => t.seriesId === editingSeriesId).length;
  }, [editingSeriesId, tasks]);

  const recurrencePreview = useMemo(() => {
    if (!modalSlot || editingTaskId !== null || repeatMode === "none") {
      return { dates: [date], capped: false };
    }
    return generateRecurringDates(date, {
      mode: repeatMode,
      endType: repeatEndType,
      count: repeatCount,
      untilDate: repeatUntil,
      daysOfWeek: repeatDays,
    });
  }, [modalSlot, editingTaskId, date, repeatMode, repeatEndType, repeatCount, repeatUntil, repeatDays]);

  const conflicts = useMemo(() => {
    if (!modalSlot || (editingTaskId === null && repeatMode !== "none")) return [];
    return findConflictingTasks(tasks, { date, startTime, endTime }, editingTaskId);
  }, [modalSlot, tasks, date, startTime, endTime, editingTaskId, repeatMode]);

  const seriesConflictSummary = useMemo(() => {
    if (
      !modalSlot ||
      editingTaskId !== null ||
      repeatMode === "none" ||
      recurrencePreview.dates.length === 0
    ) {
      return { count: 0, sampleDates: [], sampleTitle: "" };
    }
    return findSeriesConflicts(tasks, recurrencePreview.dates, startTime, endTime);
  }, [modalSlot, editingTaskId, repeatMode, tasks, recurrencePreview.dates, startTime, endTime]);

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

  const handleDateChange = (newDate) => {
    setDate(newDate);
    if (editingTaskId === null && newDate) {
      setRepeatDays((prev) => (prev.length <= 1 ? [getMondayIndex(newDate)] : prev));
      setRepeatUntil(addDaysYMD(newDate, 14 * 7));
    }
  };

  const handleToggleDay = (dayIdx) => {
    setRepeatDays((prev) => {
      if (prev.includes(dayIdx)) {
        return prev.length > 1 ? prev.filter((d) => d !== dayIdx) : prev;
      }
      return [...prev, dayIdx].sort((a, b) => a - b);
    });
  };

  const openAddModal = useCallback(
    (dayObj, periodObj) => {
      onSelectDate(dayObj.ymd);
      const defaultEnd = PERIODS.find((p) => p.num === Math.min(periodObj.num + 2, 10)) || periodObj;
      setEditingTaskId(null);
      setEditingSeriesId(null);
      setEditScope("single");
      setTitle("");
      setDate(dayObj.ymd);
      setStartTime(periodObj.start);
      setEndTime(defaultEnd.end);
      setCategory("Lịch học");
      setNotifyDaysBefore(3);
      setRepeatMode("none");
      setRepeatEndType("count");
      setRepeatCount(15);
      setRepeatUntil(addDaysYMD(dayObj.ymd, 14 * 7));
      setRepeatDays([getMondayIndex(dayObj.ymd)]);
      setFormError("");
      setModalSlot({
        heading: "➕ Thêm lịch học / công việc",
        subtitle: `${dayObj.label} (${dayObj.fullDate}) · Bắt đầu Tiết ${periodObj.num}`,
      });
    },
    [onSelectDate]
  );

  const openEditModal = useCallback((task, dayObj) => {
    setEditingTaskId(task.id);
    setEditingSeriesId(task.seriesId || null);
    setEditScope("single");
    setTitle(task.title);
    setDate(task.date);
    setStartTime(task.startTime);
    setEndTime(task.endTime);
    setCategory(task.isUrgentExam ? "Lịch thi" : task.category || "Lịch học");
    setNotifyDaysBefore(Number(task.notifyDaysBefore) || 3);
    setRepeatMode("none");
    setFormError("");
    const spanInfo = getTaskPeriodSpan(task);
    setModalSlot({
      heading: "✎ Chỉnh sửa lịch học / công việc",
      subtitle: `${dayObj.label} (${dayObj.fullDate})${
        spanInfo ? ` · Tiết ${spanInfo.startIdx + 1}–${spanInfo.endIdx + 1}` : ""
      }`,
    });
  }, []);

  const handleSaveModal = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError("Vui lòng nhập tên môn học hoặc công việc.");
      return;
    }
    if (toMinutes(endTime) <= toMinutes(startTime)) {
      setFormError("Giờ kết thúc phải sau giờ bắt đầu.");
      return;
    }
    if (editingTaskId === null && repeatMode !== "none" && recurrencePreview.dates.length === 0) {
      setFormError(
        "Tất cả các buổi đều rơi vào ngày nghỉ đã chọn. Hãy bỏ bớt ngày nghỉ hoặc đổi khoảng lặp."
      );
      return;
    }

    const isExam = category === "Lịch thi";
    const payload = {
      title: title.trim(),
      date,
      startTime,
      endTime,
      category,
      isUrgentExam: isExam,
      notifyDaysBefore: isExam ? Number(notifyDaysBefore) : 0,
    };

    if (editingTaskId !== null) {
      onUpdateTask(editingTaskId, payload, editScope);
    } else if (repeatMode !== "none" && recurrencePreview.dates.length > 1) {
      const items = expandRecurringTasks(payload, recurrencePreview.dates, {
        mode: repeatMode,
        endType: repeatEndType,
        count: Number(repeatCount) || 15,
        daysOfWeek: repeatDays,
      });
      if (onAddTasks) {
        onAddTasks(
          items,
          `🔁 Đã tạo ${items.length} buổi "${payload.title}" (${recurrencePreview.dates[0]} → ${
            recurrencePreview.dates[recurrencePreview.dates.length - 1]
          })`
        );
      } else {
        items.forEach((item) => onAddTask(item));
      }
    } else {
      onAddTask({ ...payload, completed: false });
    }
    setModalSlot(null);
  };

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

      <TimetableGrid
        weekDays={weekDays}
        dayGridMap={dayGridMap}
        todayStr={todayStr}
        selectedDate={selectedDate}
        activePeriodNum={activePeriodNum}
        onSelectDate={onSelectDate}
        onOpenAddModal={openAddModal}
        onOpenEditModal={openEditModal}
        onToggleTask={onToggleTask}
        onDeleteTask={onDeleteTask}
        onStartFocusTask={onStartFocusTask}
      />

      {modalSlot && (
        <div className="modal-backdrop" onClick={() => setModalSlot(null)}>
          <div
            className="modal-box modal-box-scroll"
            role="dialog"
            aria-modal="true"
            aria-label={modalSlot.heading}
            style={{ maxWidth: "520px" }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3>{modalSlot.heading}</h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.88rem", margin: "6px 0 14px" }}>
              {modalSlot.subtitle}
            </p>

            <form
              onSubmit={handleSaveModal}
              className="task-form"
              style={{ border: "none", padding: 0, margin: 0 }}
            >
              <input
                type="text"
                placeholder="Tên môn học, phòng thi hoặc công việc..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                autoFocus
                required
              />

              <div className="form-row">
                <label className="field-col">
                  Ngày:
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => handleDateChange(e.target.value)}
                    required
                  />
                </label>
                <label className="field-col">
                  Phân loại:
                  <select value={category} onChange={(e) => setCategory(e.target.value)}>
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="form-row">
                <label className="field-col">
                  Bắt đầu:
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                  />
                </label>
                <label className="field-col">
                  Kết thúc:
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                  />
                </label>
              </div>

              {category === "Lịch thi" && (
                <label className="field-col">
                  Nhắc trước kỳ thi (1–7 ngày):
                  <select
                    value={notifyDaysBefore}
                    onChange={(e) => setNotifyDaysBefore(Number(e.target.value))}
                  >
                    {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                      <option key={d} value={d}>
                        🔔 Báo trước {d} ngày
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {editingTaskId === null ? (
                <RecurrenceFields
                  startDate={date}
                  repeatMode={repeatMode}
                  onChangeMode={setRepeatMode}
                  repeatEndType={repeatEndType}
                  onChangeEndType={setRepeatEndType}
                  repeatCount={repeatCount}
                  onChangeCount={setRepeatCount}
                  repeatUntil={repeatUntil}
                  onChangeUntil={setRepeatUntil}
                  repeatDays={repeatDays}
                  onToggleDay={handleToggleDay}
                  previewDates={recurrencePreview.dates}
                  capped={recurrencePreview.capped}
                />
              ) : (
                editingSeriesCount > 1 && (
                  <div className="scope-selector-box">
                    <span className="recurrence-sub-label">
                      🔁 Buổi này thuộc chuỗi {editingSeriesCount} buổi — phạm vi cập nhật:
                    </span>
                    <div className="scope-pill-row" role="group" aria-label="Phạm vi cập nhật chuỗi">
                      <button
                        type="button"
                        className={`scope-pill-btn ${editScope === "single" ? "active" : ""}`}
                        onClick={() => setEditScope("single")}
                      >
                        Chỉ buổi này
                      </button>
                      <button
                        type="button"
                        className={`scope-pill-btn ${editScope === "future" ? "active" : ""}`}
                        onClick={() => setEditScope("future")}
                      >
                        Buổi này &amp; sau
                      </button>
                      <button
                        type="button"
                        className={`scope-pill-btn ${editScope === "all" ? "active" : ""}`}
                        onClick={() => setEditScope("all")}
                      >
                        Cả chuỗi ({editingSeriesCount})
                      </button>
                    </div>
                  </div>
                )
              )}

              {conflicts.length > 0 && (
                <div className="conflict-warning" role="alert">
                  ⚠️ Trùng giờ với:{" "}
                  <strong>
                    {conflicts.map((c) => `${c.title} (${c.startTime}–${c.endTime})`).join(", ")}
                  </strong>
                </div>
              )}

              {seriesConflictSummary.count > 0 && (
                <div className="conflict-warning" role="alert">
                  ⚠️ <strong>{seriesConflictSummary.count} buổi</strong> trong chuỗi bị trùng giờ
                  (vd: {seriesConflictSummary.sampleDates.join(", ")}
                  {seriesConflictSummary.sampleTitle
                    ? ` · ${seriesConflictSummary.sampleTitle}`
                    : ""}
                  ).
                </div>
              )}

              {formError && <p className="form-error-msg">{formError}</p>}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "6px" }}>
                <button type="button" onClick={() => setModalSlot(null)} style={{ cursor: "pointer" }}>
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={
                    editingTaskId === null &&
                    repeatMode !== "none" &&
                    recurrencePreview.dates.length === 0
                  }
                >
                  {editingTaskId !== null
                    ? "Cập nhật"
                    : repeatMode !== "none" && recurrencePreview.dates.length > 1
                    ? `🔁 Tạo ${recurrencePreview.dates.length} buổi`
                    : "Lưu vào lịch"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
