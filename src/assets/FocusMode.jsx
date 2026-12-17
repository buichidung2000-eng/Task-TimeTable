import { useState, useEffect, useCallback, useRef } from "react";
import { getTodayStr } from "../utils/date";

// Replace these URLs with your own images (e.g. "/bg1.jpg", "/bg2.jpg" in public/)
const FOCUS_BACKGROUNDS = [
  "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1920&q=80",
  "https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1920&q=80",
  "https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=1920&q=80",
  "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1920&q=80",
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1920&q=80",
];

// Placeholder Cat-with-Glasses SVG (replace with "/cat-glasses.png" when ready)
const CAT_PLACEHOLDER_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <!-- Ears -->
    <polygon points="22,48 34,14 54,38" fill="#fb923c" stroke="#1e293b" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="98,48 86,14 66,38" fill="#fb923c" stroke="#1e293b" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="28,44 36,22 48,38" fill="#fed7aa"/>
    <polygon points="92,44 84,22 72,38" fill="#fed7aa"/>
    <!-- Head -->
    <ellipse cx="60" cy="68" rx="42" ry="36" fill="#fdba74" stroke="#1e293b" stroke-width="4"/>
    <!-- Glasses -->
    <rect x="26" y="54" width="28" height="20" rx="5" fill="#e0f2fe" stroke="#0f172a" stroke-width="4"/>
    <rect x="66" y="54" width="28" height="20" rx="5" fill="#e0f2fe" stroke="#0f172a" stroke-width="4"/>
    <line x1="54" y1="63" x2="66" y2="63" stroke="#0f172a" stroke-width="4"/>
    <line x1="18" y1="61" x2="26" y2="61" stroke="#0f172a" stroke-width="4"/>
    <line x1="94" y1="61" x2="102" y2="61" stroke="#0f172a" stroke-width="4"/>
    <!-- Eyes -->
    <circle cx="40" cy="64" r="4" fill="#0f172a"/>
    <circle cx="80" cy="64" r="4" fill="#0f172a"/>
    <!-- Nose & Mouth -->
    <polygon points="56,77 64,77 60,82" fill="#f43f5e"/>
    <path d="M52,85 Q60,91 60,82 Q60,91 68,85" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
  </svg>
`);

export default function FocusMode({ isOpen, onToggle, tasks }) {
  const [bgIndex, setBgIndex] = useState(0);
  const [durationMins, setDurationMins] = useState(25);
  const [customMinsInput, setCustomMinsInput] = useState("25");
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  // Wall-clock time at which the countdown ends. Using the clock (not "subtract 1 per
  // tick") keeps the timer correct even when the browser throttles background tabs.
  const endAtRef = useRef(0);
  // Only mount background images that have been shown, so closed Focus Mode loads nothing.
  const [visited, setVisited] = useState(() => new Set());
  if (isOpen && !visited.has(bgIndex)) {
    setVisited(new Set(visited).add(bgIndex));
  }

  // Pick a random background index different from the current one
  const pickRandomBackground = useCallback(() => {
    if (FOCUS_BACKGROUNDS.length <= 1) return;
    setBgIndex((prev) => {
      let next = prev;
      while (next === prev) {
        next = Math.floor(Math.random() * FOCUS_BACKGROUNDS.length);
      }
      return next;
    });
  }, []);

  // Randomly change background every 8 seconds while Focus Mode is open
  useEffect(() => {
    if (!isOpen) return;
    const bgTimer = setInterval(pickRandomBackground, 8000);
    return () => clearInterval(bgTimer);
  }, [isOpen, pickRandomBackground]);

  // Countdown timer
  useEffect(() => {
    if (!isRunning) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0) {
        setIsRunning(false);
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("⏰ Hết giờ tập trung!", { body: "Nghỉ ngơi một chút nhé." });
        }
      }
    };
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [isRunning]);

  // Escape key pauses if running, or closes Focus Mode if paused
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === "Escape") {
        if (isRunning) {
          setIsRunning(false);
        } else {
          onToggle();
        }
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, isRunning, onToggle]);

  const applyMinutes = (mins) => {
    const clamped = Math.max(1, Math.min(180, Math.round(mins)));
    setIsRunning(false);
    setDurationMins(clamped);
    setCustomMinsInput(String(clamped));
    setSecondsLeft(clamped * 60);
  };

  const handleAdjustMinutes = (delta) => {
    const currentBase = Math.max(1, Math.ceil(secondsLeft / 60));
    applyMinutes(currentBase + delta);
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    const parsed = parseInt(customMinsInput, 10);
    if (!Number.isNaN(parsed)) {
      applyMinutes(parsed);
    }
  };

  const handleStartFocus = () => {
    const startSeconds = secondsLeft === 0 ? durationMins * 60 : secondsLeft;
    endAtRef.current = Date.now() + startSeconds * 1000;
    setSecondsLeft(startSeconds);
    pickRandomBackground();
    setIsRunning(true);
  };

  const formatClock = (totalSecs) => {
    const mins = String(Math.floor(totalSecs / 60)).padStart(2, "0");
    const secs = String(totalSecs % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  };

  // Next unfinished task from today onwards (earliest first), not just the first in the array.
  const today = getTodayStr();
  const nextTask = tasks
    .filter((t) => !t.completed && t.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))[0];

  return (
    <>
      {/* Hidden while timer is actively running so ONLY the timer is on screen */}
      {!isRunning && (
        <div className={`focus-launcher ${isOpen ? "open" : ""}`}>
          <img
            src={CAT_PLACEHOLDER_IMG}
            alt="Study cat wearing glasses"
            className="focus-cat-mascot"
          />
          <button
            type="button"
            className="focus-fab-btn"
            onClick={onToggle}
            aria-pressed={isOpen}
            title="Bật/Tắt chế độ tập trung học tập (Focus Mode)"
          >
            <span>{isOpen ? "✕ Thoát Focus" : "🎧 Focus Mode"}</span>
          </button>
        </div>
      )}

      {/* Smooth Slide-In Fullscreen Focus Overlay */}
      <div
        className={`focus-overlay ${isOpen ? "active" : ""} ${
          isRunning ? "zen-running" : ""
        }`}
        inert={!isOpen}
        role="dialog"
        aria-modal="true"
        aria-label="Chế độ tập trung"
        onClick={() => {
          if (isRunning) setIsRunning(false);
        }}
        title={isRunning ? "Nhấn vào màn hình hoặc phím Esc để tạm dừng" : undefined}
      >
        {/* Cross-fading Randomly Cycling Background Layers */}
        {FOCUS_BACKGROUNDS.map((url, idx) =>
          visited.has(idx) ? (
            <div
              key={url}
              className={`focus-bg-slide ${idx === bgIndex ? "visible" : ""}`}
              style={{ backgroundImage: `url(${url})` }}
            />
          ) : null
        )}
        <div className="focus-backdrop-tint" />

        {isRunning ? (
          /* Zen Mode: ONLY the timer is present on screen */
          <div className="focus-zen-timer-only">
            <div className="focus-timer-display zen">{formatClock(secondsLeft)}</div>
          </div>
        ) : (
          /* Setup / Paused Card */
          <div
            className="focus-center-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="focus-badge">✨ STUDENT FOCUS SPACE</div>

            <div className="focus-timer-adjust-row">
              <button
                type="button"
                className="focus-step-btn"
                onClick={() => handleAdjustMinutes(-5)}
                title="Giảm 5 phút"
              >
                -5p
              </button>

              <div className="focus-timer-display">{formatClock(secondsLeft)}</div>

              <button
                type="button"
                className="focus-step-btn"
                onClick={() => handleAdjustMinutes(5)}
                title="Tăng 5 phút"
              >
                +5p
              </button>
            </div>

            <form className="focus-preset-row" onSubmit={handleCustomSubmit}>
              {[15, 25, 45, 60].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`focus-preset-chip ${
                    durationMins === preset ? "active" : ""
                  }`}
                  onClick={() => applyMinutes(preset)}
                >
                  {preset}p
                </button>
              ))}

              <div className="focus-custom-input-group">
                <input
                  type="number"
                  min="1"
                  max="180"
                  value={customMinsInput}
                  onChange={(e) => setCustomMinsInput(e.target.value)}
                  aria-label="Số phút tùy chỉnh"
                  className="focus-minute-input"
                />
                <button type="submit" className="focus-preset-chip">
                  Đặt
                </button>
              </div>
            </form>

            <div className="focus-timer-controls">
              <button
                type="button"
                className="focus-ctrl-btn primary"
                onClick={handleStartFocus}
              >
                ▶ Bắt đầu học
              </button>
              <button
                type="button"
                className="focus-ctrl-btn"
                onClick={() => applyMinutes(durationMins)}
                title="Đặt lại về mốc đã chọn"
              >
                ↺ Đặt lại ({durationMins}p)
              </button>
              <button
                type="button"
                className="focus-ctrl-btn"
                onClick={pickRandomBackground}
                title="Đổi ngẫu nhiên hình nền"
              >
                🎲 Đổi nền ngẫu nhiên
              </button>
            </div>

            {nextTask && (
              <div className="focus-current-task">
                <small>Mục tiêu tiếp theo:</small>
                <strong>{nextTask.title}</strong>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}