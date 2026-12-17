import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Header from "./assets/Header";
import CalendarGrid from "./assets/CalendarGrid";
import TaskForm from "./assets/TaskForm";
import TaskList from "./assets/TaskList";
import WeeklyTimetable from "./assets/WeeklyTimetable";
import FocusMode from "./assets/FocusMode";
import {
  STORAGE_KEYS,
  readStorage,
  writeStorage,
  readStorageJSON,
  writeStorageJSON,
  getTodayStr,
  getDaysUntilDate,
  isUrgentExamTask,
  getNextOrOngoingTask,
  normalizeHolidays,
  formatHolidayRange,
} from "./utils/dateUtils";
import "./App.css";

const DEFAULT_TASKS = [
  {
    id: 1,
    title: "CSBU103 - Phát triển và thiết kế web (E42)",
    date: getTodayStr(),
    startTime: "13:00",
    endTime: "16:15",
    category: "Lịch học",
    completed: false,
  },
];

function readDismissedNotice() {
  try {
    return sessionStorage.getItem(STORAGE_KEYS.dismissedNotice) || "";
  } catch {
    return "";
  }
}

export default function App() {
  const [theme, setTheme] = useState(() => readStorage(STORAGE_KEYS.theme, "light"));
  const [fontFamily, setFontFamily] = useState(() =>
    readStorage(STORAGE_KEYS.fontFamily, "system")
  );
  const [readableFont, setReadableFont] = useState(
    () => readStorage(STORAGE_KEYS.readableFont, "false") === "true"
  );
  const [fontSize, setFontSize] = useState(() => readStorage(STORAGE_KEYS.fontSize, "normal"));

  const [viewMode, setViewMode] = useState("weekly");
  const [selectedDate, setSelectedDate] = useState(getTodayStr);
  const [editingTask, setEditingTask] = useState(null);
  const [deletePrompt, setDeletePrompt] = useState(null);
  const [dismissedNoticeKey, setDismissedNoticeKey] = useState(readDismissedNotice);
  const [isFocusOpen, setIsFocusOpen] = useState(false);
  const [focusedTask, setFocusedTask] = useState(null);
  const [toast, setToast] = useState(null);
  const [nowDate, setNowDate] = useState(() => new Date());
  const toastTimerRef = useRef(null);

  const [tasks, setTasks] = useState(() => readStorageJSON(STORAGE_KEYS.tasks, DEFAULT_TASKS));
  const [holidays, setHolidays] = useState(() =>
    normalizeHolidays(readStorageJSON(STORAGE_KEYS.holidays, []))
  );

  // Refresh live clock every 30s so active period & Next Class countdown stay accurate
  useEffect(() => {
    const timer = setInterval(() => setNowDate(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  // Persist user data & UI preferences
  useEffect(() => {
    writeStorageJSON(STORAGE_KEYS.tasks, tasks);
  }, [tasks]);

  useEffect(() => {
    writeStorageJSON(STORAGE_KEYS.holidays, holidays);
  }, [holidays]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    writeStorage(STORAGE_KEYS.theme, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-font", fontFamily);
    writeStorage(STORAGE_KEYS.fontFamily, fontFamily);
  }, [fontFamily]);

  useEffect(() => {
    document.documentElement.setAttribute("data-readable-font", String(readableFont));
    writeStorage(STORAGE_KEYS.readableFont, String(readableFont));
  }, [readableFont]);

  useEffect(() => {
    document.documentElement.setAttribute("data-font-size", fontSize);
    writeStorage(STORAGE_KEYS.fontSize, fontSize);
  }, [fontSize]);

  // Close delete-series modal with Escape key
  useEffect(() => {
    if (!deletePrompt) return;
    const handleEsc = (e) => {
      if (e.key === "Escape") setDeletePrompt(null);
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [deletePrompt]);

  // Global keyboard shortcuts (ignored when typing inside inputs/selects/textareas)
  useEffect(() => {
    const handleShortcuts = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === "t") {
        setSelectedDate(getTodayStr());
      } else if (key === "w") {
        setViewMode("weekly");
      } else if (key === "m") {
        setViewMode("monthly");
      } else if (key === "f") {
        setIsFocusOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleShortcuts);
    return () => window.removeEventListener("keydown", handleShortcuts);
  }, []);

  const showToast = useCallback((message, options = {}) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, ...options });
    toastTimerRef.current = setTimeout(() => setToast(null), options.duration || 4500);
  }, []);

  // Memoized derived lists
  const upcomingUrgentExams = useMemo(() => {
    return tasks
      .filter((t) => {
        if (!isUrgentExamTask(t) || t.completed) return false;
        const daysLeft = getDaysUntilDate(t.date);
        const windowDays = Number(t.notifyDaysBefore) || 3;
        return daysLeft >= 0 && daysLeft <= windowDays;
      })
      .map((t) => ({ ...t, daysLeft: getDaysUntilDate(t.date) }))
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [tasks]);

  const nextClassInfo = useMemo(() => getNextOrOngoingTask(tasks, nowDate), [tasks, nowDate]);

  const noticeKey = nextClassInfo
    ? `${nextClassInfo.task.id}|${nextClassInfo.status}|${nextClassInfo.task.date}|${nextClassInfo.task.startTime}`
    : "";
  const isNoticeDismissed = Boolean(noticeKey && dismissedNoticeKey === noticeKey);

  const tasksForSelectedDate = useMemo(
    () => tasks.filter((t) => t.date === selectedDate),
    [tasks, selectedDate]
  );

  const completedTotal = useMemo(() => tasks.filter((t) => t.completed).length, [tasks]);

  // Browser desktop alert once per session for urgent exams
  useEffect(() => {
    if (upcomingUrgentExams.length === 0 || !("Notification" in window)) return;
    const sessionKey = `exam_notified_${getTodayStr()}`;
    try {
      if (sessionStorage.getItem(sessionKey)) return;
    } catch {
      return;
    }

    const sendAlert = () => {
      const first = upcomingUrgentExams[0];
      const whenText = first.daysLeft === 0 ? "HÔM NAY" : `còn ${first.daysLeft} ngày nữa`;
      new Notification("🚨 Nhắc lịch thi khẩn cấp!", {
        body: `${first.title} (${whenText} · ${first.startTime})`,
      });
      try {
        sessionStorage.setItem(sessionKey, "1");
      } catch {
        // Ignore sessionStorage restriction
      }
    };

    if (Notification.permission === "granted") {
      sendAlert();
    } else if (Notification.permission === "default") {
      Notification.requestPermission().then((perm) => {
        if (perm === "granted") sendAlert();
      });
    }
  }, [upcomingUrgentExams]);

  const handleDismissNotice = useCallback(() => {
    if (!noticeKey) return;
    setDismissedNoticeKey(noticeKey);
    try {
      sessionStorage.setItem(STORAGE_KEYS.dismissedNotice, noticeKey);
    } catch {
      // Ignore sessionStorage restrictions
    }
  }, [noticeKey]);

  const handleRestoreNotice = useCallback(() => {
    setDismissedNoticeKey("");
    try {
      sessionStorage.removeItem(STORAGE_KEYS.dismissedNotice);
    } catch {
      // Ignore sessionStorage restrictions
    }
  }, []);

  const handleAddHoliday = useCallback(
    ({ label, startDate, endDate }) => {
      const cleanStart = String(startDate || "").trim();
      const cleanEnd = endDate && endDate >= cleanStart ? String(endDate).trim() : cleanStart;
      if (!cleanStart) return;
      const cleanLabel = String(label || "Ngày nghỉ").trim() || "Ngày nghỉ";

      const duplicate = holidays.some(
        (h) => h.startDate === cleanStart && h.endDate === cleanEnd
      );
      if (duplicate) {
        showToast(`ℹ️ Khoảng nghỉ ${formatHolidayRange({ startDate: cleanStart, endDate: cleanEnd })} đã có sẵn.`);
        return;
      }

      const created = {
        id: `hol_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        label: cleanLabel,
        startDate: cleanStart,
        endDate: cleanEnd,
        enabled: true,
      };
      setHolidays((prev) =>
        [...prev, created].sort((a, b) => a.startDate.localeCompare(b.startDate))
      );
      showToast(`🏖️ Đã thêm ngày nghỉ: ${created.label} (${formatHolidayRange(created)})`);
    },
    [holidays, showToast]
  );

  const handleToggleHoliday = useCallback((id) => {
    setHolidays((prev) =>
      prev.map((h) => (h.id === id ? { ...h, enabled: h.enabled === false } : h))
    );
  }, []);

  const handleRemoveHoliday = useCallback(
    (id) => {
      const target = holidays.find((h) => h.id === id);
      if (!target) return;
      setHolidays((prev) => prev.filter((h) => h.id !== id));
      showToast(`Đã xóa ngày nghỉ "${target.label}"`, {
        actionLabel: "Hoàn tác",
        onAction: () => {
          setHolidays((prev) =>
            prev.some((h) => h.id === target.id)
              ? prev
              : [...prev, target].sort((a, b) => a.startDate.localeCompare(b.startDate))
          );
          setToast(null);
        },
        duration: 5000,
      });
    },
    [holidays, showToast]
  );

  const handleAddTask = useCallback(
    (newTask) => {
      const created = {
        ...newTask,
        id: newTask.id || Date.now() + Math.floor(Math.random() * 1000),
      };
      setTasks((prev) => [...prev, created]);
      showToast(`Đã thêm: "${created.title}"`);
    },
    [showToast]
  );

  const handleAddTasks = useCallback(
    (newTasks, customMessage) => {
      if (!Array.isArray(newTasks) || newTasks.length === 0) return;
      setTasks((prev) => [...prev, ...newTasks]);
      showToast(customMessage || `🔁 Đã thêm ${newTasks.length} buổi học lặp lại.`);
    },
    [showToast]
  );

  const handleUpdateTask = useCallback(
    (id, updatedFields, scope = "single") => {
      const target = tasks.find((t) => t.id === id);
      if (!target) return;

      const isSeriesScope = target.seriesId && (scope === "future" || scope === "all");
      const { date: editedDate, ...sharedFields } = updatedFields;

      let updatedCount = 0;
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id === id) {
            updatedCount += 1;
            return { ...t, ...sharedFields, date: editedDate || t.date };
          }
          if (isSeriesScope && t.seriesId === target.seriesId) {
            if (scope === "all" || t.date >= target.date) {
              updatedCount += 1;
              return { ...t, ...sharedFields };
            }
          }
          return t;
        })
      );

      setFocusedTask((prev) =>
        prev?.id === id ? { ...prev, ...sharedFields, date: editedDate || prev.date } : prev
      );

      showToast(
        isSeriesScope
          ? `🔁 Đã cập nhật ${updatedCount} buổi trong chuỗi.`
          : "Đã cập nhật lịch trình."
      );
    },
    [tasks, showToast]
  );

  const handleToggleTask = useCallback((id) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  }, []);

  const executeDeleteTasks = useCallback(
    (removedItems, message) => {
      if (removedItems.length === 0) return;
      const removedIds = new Set(removedItems.map((item) => item.id));
      setTasks((prev) => prev.filter((t) => !removedIds.has(t.id)));
      if (editingTask && removedIds.has(editingTask.id)) setEditingTask(null);
      if (focusedTask && removedIds.has(focusedTask.id)) setFocusedTask(null);

      showToast(message, {
        actionLabel: "Hoàn tác",
        onAction: () => {
          setTasks((prev) => {
            const existingIds = new Set(prev.map((t) => t.id));
            const restored = removedItems.filter((item) => !existingIds.has(item.id));
            return [...prev, ...restored];
          });
          setToast(null);
        },
        duration: 5500,
      });
    },
    [editingTask, focusedTask, showToast]
  );

  const handleDeleteTask = useCallback(
    (id) => {
      const target = tasks.find((t) => t.id === id);
      if (!target) return;

      if (target.seriesId) {
        const seriesTasks = tasks.filter((t) => t.seriesId === target.seriesId);
        if (seriesTasks.length > 1) {
          const futureCount = seriesTasks.filter((t) => t.date >= target.date).length;
          setDeletePrompt({
            task: target,
            totalCount: seriesTasks.length,
            futureCount,
          });
          return;
        }
      }

      executeDeleteTasks([target], `Đã xóa "${target.title}"`);
    },
    [tasks, executeDeleteTasks]
  );

  const handleConfirmSeriesDelete = useCallback(
    (scope) => {
      if (!deletePrompt) return;
      const { task } = deletePrompt;
      let toRemove = [task];
      let msg = `Đã xóa buổi "${task.title}" (${task.date})`;

      if (scope === "future") {
        toRemove = tasks.filter((t) => t.seriesId === task.seriesId && t.date >= task.date);
        msg = `🔁 Đã xóa ${toRemove.length} buổi từ ${task.date} trở đi.`;
      } else if (scope === "all") {
        toRemove = tasks.filter((t) => t.seriesId === task.seriesId);
        msg = `🔁 Đã xóa cả chuỗi (${toRemove.length} buổi) "${task.title}".`;
      }

      setDeletePrompt(null);
      executeDeleteTasks(toRemove, msg);
    },
    [deletePrompt, tasks, executeDeleteTasks]
  );

  const handleClearCompleted = useCallback(() => {
    const removed = tasks.filter((t) => t.completed);
    if (removed.length === 0) return;
    executeDeleteTasks(removed, `Đã dọn ${removed.length} việc đã hoàn thành.`);
  }, [tasks, executeDeleteTasks]);

  const handleStartFocusTask = useCallback((task) => {
    setFocusedTask(task);
    setIsFocusOpen(true);
  }, []);

  const handleExportJSON = useCallback(() => {
    const blob = new Blob([JSON.stringify(tasks, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `timetable-backup-${getTodayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("💾 Đã tải xuống file sao lưu .json!");
  }, [tasks, showToast]);

  const handleImportJSON = useCallback(
    (file) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (!Array.isArray(parsed)) throw new Error("Not an array");

          const validItems = parsed.filter(
            (item) =>
              item &&
              typeof item.title === "string" &&
              typeof item.date === "string" &&
              typeof item.startTime === "string" &&
              typeof item.endTime === "string"
          );

          if (validItems.length === 0) {
            showToast("⚠️ File JSON không chứa dữ liệu lịch hợp lệ.");
            return;
          }

          const existingKeys = new Set(
            tasks.map((t) => `${t.title}|${t.date}|${t.startTime}|${t.endTime}`)
          );
          const fresh = [];
          let skipped = 0;

          validItems.forEach((item, idx) => {
            const cleanTitle = item.title.trim();
            const key = `${cleanTitle}|${item.date}|${item.startTime}|${item.endTime}`;
            if (existingKeys.has(key)) {
              skipped += 1;
              return;
            }
            existingKeys.add(key);
            fresh.push({
              id: Date.now() + idx * 10 + Math.floor(Math.random() * 10),
              title: cleanTitle,
              date: item.date,
              startTime: item.startTime,
              endTime: item.endTime,
              category: item.category || "Lịch học",
              isUrgentExam: Boolean(item.isUrgentExam || item.category === "Lịch thi"),
              notifyDaysBefore: Number(item.notifyDaysBefore) || 0,
              completed: Boolean(item.completed),
              ...(typeof item.seriesId === "string" && item.seriesId
                ? { seriesId: item.seriesId }
                : {}),
              ...(item.recurrenceMeta ? { recurrenceMeta: item.recurrenceMeta } : {}),
            });
          });

          if (fresh.length > 0) {
            setTasks((prev) => [...prev, ...fresh]);
          }
          showToast(
            `📂 Đã nhập ${fresh.length} mục${skipped > 0 ? ` (bỏ qua ${skipped} trùng)` : ""}.`
          );
        } catch {
          showToast("❌ Không đọc được file JSON. Hãy kiểm tra lại định dạng.");
        }
      };
      reader.readAsText(file);
    },
    [tasks, showToast]
  );

  return (
    <div className="app-container">
      <Header
        theme={theme}
        onSelectTheme={setTheme}
        fontFamily={fontFamily}
        onSelectFontFamily={setFontFamily}
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        readableFont={readableFont}
        onToggleReadableFont={() => setReadableFont((prev) => !prev)}
        fontSize={fontSize}
        onChangeFontSize={setFontSize}
        onExportJSON={handleExportJSON}
        onImportJSON={handleImportJSON}
        onClearCompleted={handleClearCompleted}
        completedCount={completedTotal}
        isNoticeDismissed={isNoticeDismissed}
        onRestoreNotice={handleRestoreNotice}
      />

      {/* Live Ongoing / Next Class Status Strip (with × dismiss button) */}
      {nextClassInfo && !isNoticeDismissed && (
        <div className={`next-class-strip ${nextClassInfo.status}`}>
          <div className="next-class-text">
            <span className="next-class-pill">
              {nextClassInfo.status === "ongoing"
                ? `🔴 ĐANG DIỄN RA (còn ${nextClassInfo.minsRemaining}p)`
                : nextClassInfo.status === "upcoming"
                ? `⏳ SẮP TỚI (sau ${nextClassInfo.minsRemaining}p)`
                : `📅 LỊCH TIẾP THEO (${
                    nextClassInfo.daysAhead === 1
                      ? "Ngày mai"
                      : `Còn ${nextClassInfo.daysAhead} ngày`
                  })`}
            </span>
            <strong>{nextClassInfo.task.title}</strong>
            <small>
              ({nextClassInfo.task.date} · {nextClassInfo.task.startTime}–
              {nextClassInfo.task.endTime})
            </small>
          </div>
          <div className="next-class-actions">
            <button
              type="button"
              className="next-class-btn"
              onClick={() => setSelectedDate(nextClassInfo.task.date)}
            >
              Xem lịch
            </button>
            <button
              type="button"
              className="next-class-btn primary"
              onClick={() => handleStartFocusTask(nextClassInfo.task)}
            >
              ▶ Focus
            </button>
            <button
              type="button"
              className="next-class-close-btn"
              onClick={handleDismissNotice}
              aria-label="Đóng thông báo lịch tiếp theo"
              title="Đóng thông báo này"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Urgent Exam Alert Banner */}
      {upcomingUrgentExams.length > 0 && (
        <div className="urgent-exam-banner" role="alert">
          <div className="urgent-banner-header">
            <strong>
              🚨 CẢNH BÁO LỊCH THI KHẨN CẤP ({upcomingUrgentExams.length} môn sắp thi)
            </strong>
          </div>
          <div className="urgent-banner-list">
            {upcomingUrgentExams.map((exam) => (
              <button
                key={exam.id}
                type="button"
                className="urgent-exam-chip"
                onClick={() => setSelectedDate(exam.date)}
                title="Nhấn để nhảy tới ngày thi"
              >
                <span className="exam-chip-time">
                  {exam.daysLeft === 0
                    ? "HÔM NAY"
                    : exam.daysLeft === 1
                    ? "NGÀY MAI"
                    : `Còn ${exam.daysLeft} ngày`}
                </span>
                <span>
                  <strong>{exam.title}</strong> ({exam.date} · {exam.startTime})
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {viewMode === "weekly" ? (
        <WeeklyTimetable
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          tasks={tasks}
          onAddTask={handleAddTask}
          onAddTasks={handleAddTasks}
          onUpdateTask={handleUpdateTask}
          onToggleTask={handleToggleTask}
          onDeleteTask={handleDeleteTask}
          onStartFocusTask={handleStartFocusTask}
          nowDate={nowDate}
          holidays={holidays}
          onAddHoliday={handleAddHoliday}
          onToggleHoliday={handleToggleHoliday}
          onRemoveHoliday={handleRemoveHoliday}
        />
      ) : (
        <main className="main-layout">
          <CalendarGrid
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            tasks={tasks}
            holidays={holidays}
          />

          <aside className="card">
            <TaskForm
              selectedDate={selectedDate}
              tasks={tasks}
              onAddTask={handleAddTask}
              onAddTasks={handleAddTasks}
              editingTask={editingTask}
              onUpdateTask={handleUpdateTask}
              onCancelEdit={() => setEditingTask(null)}
              holidays={holidays}
              onAddHoliday={handleAddHoliday}
              onToggleHoliday={handleToggleHoliday}
              onRemoveHoliday={handleRemoveHoliday}
            />
            <TaskList
              tasks={tasksForSelectedDate}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
              onEditTask={(task) => setEditingTask(task)}
              onStartFocusTask={handleStartFocusTask}
            />
          </aside>
        </main>
      )}

      {/* Delete Recurring Series Confirmation Modal */}
      {deletePrompt && (
        <div className="modal-backdrop" onClick={() => setDeletePrompt(null)}>
          <div
            className="modal-box"
            role="dialog"
            aria-modal="true"
            aria-label="Xóa lịch lặp lại"
            style={{ maxWidth: "420px" }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3>🔁 Xóa buổi học lặp lại</h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.88rem", margin: "8px 0 16px" }}>
              <strong>{deletePrompt.task.title}</strong> ({deletePrompt.task.date}) thuộc chuỗi{" "}
              <strong>{deletePrompt.totalCount} buổi</strong>. Bạn muốn xóa phạm vi nào?
            </p>
            <div className="delete-scope-actions">
              <button
                type="button"
                className="delete-scope-btn"
                onClick={() => handleConfirmSeriesDelete("single")}
              >
                Chỉ xóa buổi ngày {deletePrompt.task.date}
              </button>
              <button
                type="button"
                className="delete-scope-btn"
                onClick={() => handleConfirmSeriesDelete("future")}
              >
                Xóa buổi này &amp; các buổi sau ({deletePrompt.futureCount} buổi)
              </button>
              <button
                type="button"
                className="delete-scope-btn danger"
                onClick={() => handleConfirmSeriesDelete("all")}
              >
                Xóa cả chuỗi ({deletePrompt.totalCount} buổi)
              </button>
              <button
                type="button"
                onClick={() => setDeletePrompt(null)}
                style={{ cursor: "pointer" }}
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}

      <FocusMode
        isOpen={isFocusOpen}
        onToggle={() => setIsFocusOpen((prev) => !prev)}
        tasks={tasks}
        focusedTask={focusedTask}
        onClearFocusedTask={() => setFocusedTask(null)}
        theme={theme}
      />

      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          <span>{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button type="button" className="toast-action-btn" onClick={toast.onAction}>
              {toast.actionLabel}
            </button>
          )}
          <button
            type="button"
            className="toast-close-btn"
            onClick={() => setToast(null)}
            aria-label="Đóng thông báo"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
