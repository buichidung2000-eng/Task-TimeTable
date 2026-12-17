import { useState, useEffect, useMemo, useRef } from "react";
import RecurrenceFields from "./RecurrenceFields";
import {
  CATEGORIES,
  STORAGE_KEYS,
  readStorageJSON,
  writeStorageJSON,
  toMinutes,
  findConflictingTasks,
  findSeriesConflicts,
  getMondayIndex,
  addDaysYMD,
  generateRecurringDates,
  expandRecurringTasks,
} from "../utils/dateUtils";

export default function TaskForm({
  selectedDate,
  tasks,
  onAddTask,
  onAddTasks,
  editingTask,
  onUpdateTask,
  onCancelEdit,
  holidays = [],
  onAddHoliday,
  onToggleHoliday,
  onRemoveHoliday,
}) {
  // Collapse by default for a cleaner Monthly View; remember user preference across reloads
  const [isExpanded, setIsExpanded] = useState(() =>
    Boolean(readStorageJSON(STORAGE_KEYS.taskFormOpen, false))
  );
  const titleInputRef = useRef(null);
  const focusOnExpandRef = useRef(false);

  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("07:30");
  const [endTime, setEndTime] = useState("09:45");
  const [category, setCategory] = useState("Lịch học");
  const [notifyDaysBefore, setNotifyDaysBefore] = useState(3);
  const [editScope, setEditScope] = useState("single");
  const [formError, setFormError] = useState("");

  // Recurrence & holiday-skip state (for creating new lessons across a semester)
  const [repeatMode, setRepeatMode] = useState("none");
  const [repeatEndType, setRepeatEndType] = useState("count");
  const [repeatCount, setRepeatCount] = useState(15);
  const [repeatUntil, setRepeatUntil] = useState(() => addDaysYMD(selectedDate, 14 * 7));
  const [repeatDays, setRepeatDays] = useState(() => [getMondayIndex(selectedDate)]);
  const [skipHolidays, setSkipHolidays] = useState(true);
  const [extendOnSkip, setExtendOnSkip] = useState(true);

  const isOpen = Boolean(editingTask) || isExpanded;
  const hasDraft = !editingTask && (title.trim().length > 0 || repeatMode !== "none");

  useEffect(() => {
    writeStorageJSON(STORAGE_KEYS.taskFormOpen, isExpanded);
  }, [isExpanded]);

  // Focus title input when manually expanding or entering edit mode
  useEffect(() => {
    if (editingTask || (isOpen && focusOnExpandRef.current)) {
      focusOnExpandRef.current = false;
      requestAnimationFrame(() => {
        titleInputRef.current?.focus();
      });
    }
  }, [editingTask, isOpen]);

  // Keep default weekday and end-date aligned when user picks a new day on the calendar
  useEffect(() => {
    if (editingTask) return;
    setRepeatDays([getMondayIndex(selectedDate)]);
    setRepeatUntil(addDaysYMD(selectedDate, 14 * 7));
  }, [selectedDate, editingTask]);

  useEffect(() => {
    if (editingTask) {
      setTitle(editingTask.title);
      setStartTime(editingTask.startTime);
      setEndTime(editingTask.endTime);
      setCategory(editingTask.isUrgentExam ? "Lịch thi" : editingTask.category || "Lịch học");
      setNotifyDaysBefore(Number(editingTask.notifyDaysBefore) || 3);
      setEditScope("single");
      setFormError("");
    } else {
      setTitle("");
      setEditScope("single");
      setFormError("");
    }
  }, [editingTask]);

  const editingSeriesCount = useMemo(() => {
    if (!editingTask?.seriesId) return 0;
    return tasks.filter((t) => t.seriesId === editingTask.seriesId).length;
  }, [editingTask, tasks]);

  const recurrencePreview = useMemo(() => {
    if (editingTask || repeatMode === "none") {
      return { dates: [selectedDate], skipped: [], capped: false };
    }
    return generateRecurringDates(selectedDate, {
      mode: repeatMode,
      endType: repeatEndType,
      count: repeatCount,
      untilDate: repeatUntil,
      daysOfWeek: repeatDays,
      skipHolidays,
      holidays,
      extendOnSkip,
    });
  }, [
    editingTask,
    selectedDate,
    repeatMode,
    repeatEndType,
    repeatCount,
    repeatUntil,
    repeatDays,
    skipHolidays,
    holidays,
    extendOnSkip,
  ]);

  const singleConflicts = useMemo(() => {
    if (!isOpen || (!editingTask && repeatMode !== "none")) return [];
    return findConflictingTasks(
      tasks,
      { date: editingTask ? editingTask.date : selectedDate, startTime, endTime },
      editingTask?.id ?? null
    );
  }, [isOpen, tasks, selectedDate, editingTask, repeatMode, startTime, endTime]);

  const seriesConflictSummary = useMemo(() => {
    if (!isOpen || editingTask || repeatMode === "none" || recurrencePreview.dates.length === 0) {
      return { count: 0, sampleDates: [], sampleTitle: "" };
    }
    return findSeriesConflicts(tasks, recurrencePreview.dates, startTime, endTime);
  }, [isOpen, tasks, editingTask, repeatMode, recurrencePreview.dates, startTime, endTime]);

  const handleToggleOpen = () => {
    setIsExpanded((prev) => {
      const next = !prev;
      if (next) focusOnExpandRef.current = true;
      else setFormError("");
      return next;
    });
  };

  const handleToggleDay = (dayIdx) => {
    setRepeatDays((prev) => {
      if (prev.includes(dayIdx)) {
        return prev.length > 1 ? prev.filter((d) => d !== dayIdx) : prev;
      }
      return [...prev, dayIdx].sort((a, b) => a - b);
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError("Vui lòng nhập tên môn học hoặc công việc.");
      return;
    }
    if (toMinutes(endTime) <= toMinutes(startTime)) {
      setFormError("Giờ kết thúc phải sau giờ bắt đầu.");
      return;
    }
    if (!editingTask && repeatMode !== "none" && recurrencePreview.dates.length === 0) {
      setFormError(
        "Tất cả các buổi đều rơi vào ngày nghỉ đã chọn. Hãy bỏ bớt ngày nghỉ hoặc đổi khoảng lặp."
      );
      return;
    }

    const isExam = category === "Lịch thi";
    const payload = {
      title: title.trim(),
      date: editingTask ? editingTask.date : selectedDate,
      startTime,
      endTime,
      category,
      isUrgentExam: isExam,
      notifyDaysBefore: isExam ? Number(notifyDaysBefore) : 0,
    };

    if (editingTask) {
      onUpdateTask(editingTask.id, payload, editScope);
      onCancelEdit();
    } else if (
      repeatMode !== "none" &&
      (recurrencePreview.dates.length > 1 || recurrencePreview.skipped.length > 0)
    ) {
      const items = expandRecurringTasks(payload, recurrencePreview.dates, {
        mode: repeatMode,
        endType: repeatEndType,
        count: Number(repeatCount) || 15,
        daysOfWeek: repeatDays,
        skippedCount: recurrencePreview.skipped.length,
      });
      const skipSuffix =
        recurrencePreview.skipped.length > 0
          ? ` · bỏ qua ${recurrencePreview.skipped.length} buổi nghỉ`
          : "";
      if (onAddTasks) {
        onAddTasks(
          items,
          `🔁 Đã tạo ${items.length} buổi "${payload.title}" (${recurrencePreview.dates[0]} → ${
            recurrencePreview.dates[recurrencePreview.dates.length - 1]
          }${skipSuffix})`
        );
      } else {
        items.forEach((item) => onAddTask(item));
      }
      setTitle("");
      setRepeatMode("none");
    } else {
      onAddTask({ ...payload, completed: false });
      setTitle("");
    }
    setFormError("");
  };

  return (
    <div className={`task-form-section ${isOpen ? "open" : "collapsed"}`}>
      {editingTask ? (
        <div className="task-form-header is-editing">
          <span className="task-form-heading">
            <span>✎ Chỉnh sửa công việc</span>
            <small className="task-form-date-pill">{editingTask.date}</small>
          </span>
          <button
            type="button"
            className="task-form-cancel-chip"
            onClick={onCancelEdit}
            aria-label="Hủy chỉnh sửa"
          >
            Hủy ✕
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="task-form-header task-form-toggle"
          aria-expanded={isOpen}
          aria-controls="task-form-panel"
          onClick={handleToggleOpen}
        >
          <span className="task-form-heading">
            <span>{isOpen ? "Thêm lịch / công việc" : "+ Thêm lịch / công việc"}</span>
            <small className="task-form-date-pill">{selectedDate}</small>
            {!isOpen && hasDraft && (
              <span className="task-form-draft-badge">Đang soạn</span>
            )}
          </span>
          <span className="task-form-toggle-meta">
            <span>{isOpen ? "Thu gọn" : "Mở"}</span>
            <span
              className={`task-form-chevron ${isOpen ? "open" : ""}`}
              aria-hidden="true"
            >
              ▾
            </span>
          </span>
        </button>
      )}

      {isOpen && (
        <form
          id="task-form-panel"
          className="task-form task-form-body"
          onSubmit={handleSubmit}
        >
          <div className="form-row">
            <input
              ref={titleInputRef}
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
              aria-label="Giờ bắt đầu"
              onChange={(e) => setStartTime(e.target.value)}
            />
            <input
              type="time"
              value={endTime}
              aria-label="Giờ kết thúc"
              onChange={(e) => setEndTime(e.target.value)}
            />
            <select
              value={category}
              aria-label="Phân loại"
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>

            {category === "Lịch thi" && (
              <select
                value={notifyDaysBefore}
                onChange={(e) => setNotifyDaysBefore(Number(e.target.value))}
                title="Số ngày báo trước kỳ thi"
                aria-label="Số ngày báo trước kỳ thi"
              >
                {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                  <option key={day} value={day}>
                    🔔 Báo trước {day} ngày
                  </option>
                ))}
              </select>
            )}
          </div>

          {!editingTask ? (
            <RecurrenceFields
              startDate={selectedDate}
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
              skipHolidays={skipHolidays}
              onToggleSkipHolidays={setSkipHolidays}
              extendOnSkip={extendOnSkip}
              onToggleExtendOnSkip={setExtendOnSkip}
              holidays={holidays}
              onAddHoliday={onAddHoliday}
              onToggleHoliday={onToggleHoliday}
              onRemoveHoliday={onRemoveHoliday}
              previewDates={recurrencePreview.dates}
              skippedDates={recurrencePreview.skipped}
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

          {singleConflicts.length > 0 && (
            <div className="conflict-warning" role="alert">
              ⚠️ Trùng giờ với:{" "}
              <strong>
                {singleConflicts.map((c) => `${c.title} (${c.startTime}–${c.endTime})`).join(", ")}
              </strong>
            </div>
          )}

          {seriesConflictSummary.count > 0 && (
            <div className="conflict-warning" role="alert">
              ⚠️ <strong>{seriesConflictSummary.count} buổi</strong> trong chuỗi bị trùng giờ (vd:{" "}
              {seriesConflictSummary.sampleDates.join(", ")}
              {seriesConflictSummary.sampleTitle ? ` · ${seriesConflictSummary.sampleTitle}` : ""}).
            </div>
          )}

          {formError && <p className="form-error-msg">{formError}</p>}

          <div className="form-row" style={{ justifyContent: "flex-end", gap: "8px" }}>
            {editingTask && (
              <button type="button" onClick={onCancelEdit} style={{ cursor: "pointer" }}>
                Hủy
              </button>
            )}
            <button
              type="submit"
              className="btn-primary"
              disabled={!editingTask && repeatMode !== "none" && recurrencePreview.dates.length === 0}
            >
              {editingTask
                ? "Lưu sửa"
                : repeatMode !== "none" && recurrencePreview.dates.length > 1
                ? `🔁 Tạo ${recurrencePreview.dates.length} buổi`
                : "+ Thêm"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
