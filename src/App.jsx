import { useState, useEffect, useMemo } from "react";
import Header from "./assets/Header";
import CalendarGrid from "./assets/CalendarGrid";
import TaskForm from "./assets/TaskForm";
import TaskList from "./assets/TaskList";
import WeeklyTimetable from "./assets/WeeklyTimetable";
import FocusMode from "./assets/FocusMode";
import { getTodayStr, getDaysUntilDate } from "./utils/date";
import { readString, readJSON, writeString, writeJSON } from "./utils/storage";
import "./App.css";

const STORAGE_KEY = "csbu103_tasks_react_only";

const DEFAULT_TASKS = () => [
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

export default function App() {
  const [theme, setTheme] = useState(() => readString("csbu103_theme", "light"));
  const [readableFont, setReadableFont] = useState(
    () => readString("csbu103_readable_font", "false") === "true"
  );
  const [fontSize, setFontSize] = useState(() =>
    readString("csbu103_font_size", "normal")
  );

  const [viewMode, setViewMode] = useState("weekly");
  const [selectedDate, setSelectedDate] = useState(getTodayStr);
  const [isFocusOpen, setIsFocusOpen] = useState(false);

  // Only accept a saved array; anything else (corrupted data) falls back to defaults.
  const [tasks, setTasks] = useState(() =>
    readJSON(STORAGE_KEY, DEFAULT_TASKS(), Array.isArray)
  );

  useEffect(() => {
    writeJSON(STORAGE_KEY, tasks);
  }, [tasks]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    writeString("csbu103_theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-readable-font", String(readableFont));
    writeString("csbu103_readable_font", readableFont);
  }, [readableFont]);

  useEffect(() => {
    document.documentElement.setAttribute("data-font-size", fontSize);
    writeString("csbu103_font_size", fontSize);
  }, [fontSize]);

  // Memoized so the notification effect below only re-runs when tasks change,
  // not on every render (a fresh array each render re-triggered the effect).
  const upcomingUrgentExams = useMemo(
    () =>
      tasks
        .filter((t) => {
          const isExam = t.category === "Lịch thi" || t.isUrgentExam;
          if (!isExam || t.completed) return false;
          const daysLeft = getDaysUntilDate(t.date);
          const windowDays = Number(t.notifyDaysBefore) || 3;
          return daysLeft >= 0 && daysLeft <= windowDays;
        })
        .map((t) => ({ ...t, daysLeft: getDaysUntilDate(t.date) }))
        .sort((a, b) => a.daysLeft - b.daysLeft),
    [tasks]
  );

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
      const whenText =
        first.daysLeft === 0 ? "HÔM NAY" : `còn ${first.daysLeft} ngày nữa`;
      const more =
        upcomingUrgentExams.length > 1
          ? ` · +${upcomingUrgentExams.length - 1} môn khác`
          : "";
      new Notification("🚨 Nhắc lịch thi khẩn cấp!", {
        body: `${first.title} (${whenText} · ${first.startTime})${more}`,
      });
      try {
        sessionStorage.setItem(sessionKey, "1");
      } catch {
        /* ignore */
      }
    };

    if (Notification.permission === "granted") {
      sendAlert();
    } else if (Notification.permission === "default") {
      // Mark first so a re-render cannot trigger a second permission prompt.
      try {
        sessionStorage.setItem(sessionKey, "1");
      } catch {
        /* ignore */
      }
      Notification.requestPermission().then((perm) => {
        if (perm === "granted") sendAlert();
      });
    }
  }, [upcomingUrgentExams]);

  const handleAddTask = (newTask) => {
    setTasks((prev) => [...prev, { ...newTask, id: Date.now() }]);
  };

  const handleToggleTask = (id) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const handleDeleteTask = (id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(tasks, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `timetable-backup-${getTodayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tasksForSelectedDate = tasks.filter((t) => t.date === selectedDate);

  return (
    <div className="app-container">
      <Header
        theme={theme}
        onSelectTheme={setTheme}
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        readableFont={readableFont}
        onToggleReadableFont={() => setReadableFont((prev) => !prev)}
        fontSize={fontSize}
        onChangeFontSize={setFontSize}
      />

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
          onToggleTask={handleToggleTask}
          onDeleteTask={handleDeleteTask}
        />
      ) : (
        <main className="main-layout">
          <CalendarGrid
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            tasks={tasks}
          />

          <aside className="card">
            <TaskForm selectedDate={selectedDate} onAddTask={handleAddTask} />
            <TaskList
              tasks={tasksForSelectedDate}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
            />
            <div style={{ marginTop: "16px", textAlign: "right" }}>
              <button
                type="button"
                onClick={handleExportJSON}
                style={{ fontSize: "0.82rem", cursor: "pointer" }}
              >
                💾 Sao lưu dữ liệu (.json)
              </button>
            </div>
          </aside>
        </main>
      )}

      <FocusMode
        isOpen={isFocusOpen}
        onToggle={() => setIsFocusOpen((prev) => !prev)}
        tasks={tasks}
      />
    </div>
  );
}