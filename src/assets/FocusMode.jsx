import { useState, useEffect, useCallback, useRef } from "react";
import { STORAGE_KEYS, readStorage, writeStorage, formatClock } from "../utils/dateUtils";

// Replace with local images in public/ (e.g., ["/bg1.jpg", "/bg2.jpg"]) anytime
const FOCUS_BACKGROUNDS = [
  "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1600&q=75",
  "https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1600&q=75",
  "https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=1600&q=75",
  "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1600&q=75",
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1600&q=75",
];

// Smooth vector cat wearing glasses (default themes)
const CAT_PLACEHOLDER_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <polygon points="22,48 34,14 54,38" fill="#fb923c" stroke="#1e293b" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="98,48 86,14 66,38" fill="#fb923c" stroke="#1e293b" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="28,44 36,22 48,38" fill="#fed7aa"/>
    <polygon points="92,44 84,22 72,38" fill="#fed7aa"/>
    <ellipse cx="60" cy="68" rx="42" ry="36" fill="#fdba74" stroke="#1e293b" stroke-width="4"/>
    <rect x="26" y="54" width="28" height="20" rx="5" fill="#e0f2fe" stroke="#0f172a" stroke-width="4"/>
    <rect x="66" y="54" width="28" height="20" rx="5" fill="#e0f2fe" stroke="#0f172a" stroke-width="4"/>
    <line x1="54" y1="63" x2="66" y2="63" stroke="#0f172a" stroke-width="4"/>
    <line x1="18" y1="61" x2="26" y2="61" stroke="#0f172a" stroke-width="4"/>
    <line x1="94" y1="61" x2="102" y2="61" stroke="#0f172a" stroke-width="4"/>
    <circle cx="40" cy="64" r="4" fill="#0f172a"/>
    <circle cx="80" cy="64" r="4" fill="#0f172a"/>
    <polygon points="56,77 64,77 60,82" fill="#f43f5e"/>
    <path d="M52,85 Q60,91 60,82 Q60,91 68,85" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
  </svg>
`);

// Crisp 8-bit Pixel-Art cat wearing glasses (auto-shown when Pixel theme is active)
const PIXEL_CAT_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="2" y="2" width="2" height="3" fill="#1f1b38"/>
    <rect x="12" y="2" width="2" height="3" fill="#1f1b38"/>
    <rect x="3" y="3" width="1" height="2" fill="#fb923c"/>
    <rect x="12" y="3" width="1" height="2" fill="#fb923c"/>
    <rect x="4" y="4" width="1" height="1" fill="#1f1b38"/>
    <rect x="11" y="4" width="1" height="1" fill="#1f1b38"/>
    <rect x="2" y="5" width="12" height="8" fill="#1f1b38"/>
    <rect x="3" y="5" width="10" height="7" fill="#fdba74"/>
    <rect x="4" y="4" width="8" height="1" fill="#fdba74"/>
    <!-- Glasses frame -->
    <rect x="2" y="7" width="12" height="1" fill="#1f1b38"/>
    <rect x="3" y="7" width="4" height="3" fill="#1f1b38"/>
    <rect x="9" y="7" width="4" height="3" fill="#1f1b38"/>
    <rect x="4" y="8" width="2" height="1" fill="#bae6fd"/>
    <rect x="10" y="8" width="2" height="1" fill="#bae6fd"/>
    <rect x="5" y="8" width="1" height="1" fill="#0f172a"/>
    <rect x="11" y="8" width="1" height="1" fill="#0f172a"/>
    <!-- Nose & mouth -->
    <rect x="7" y="10" width="2" height="1" fill="#e11d48"/>
    <rect x="6" y="11" width="1" height="1" fill="#1f1b38"/>
    <rect x="9" y="11" width="1" height="1" fill="#1f1b38"/>
    <rect x="3" y="13" width="10" height="1" fill="#1f1b38"/>
  </svg>
`);

// Gentle Web Audio chime (no external MP3 file required)
const playCompletionChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    // Release the audio context once the last note has finished (browsers cap open contexts).
    setTimeout(() => ctx.close().catch(() => {}), 1200);
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.16 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.16);
      osc.stop(ctx.currentTime + idx * 0.16 + 0.6);
    });
  } catch {
    // Ignore audio context autoplay errors
  }
};

export default function FocusMode({
  isOpen,
  onToggle,
  tasks,
  focusedTask,
  onClearFocusedTask,
  theme,
}) {
  const [bgIndex, setBgIndex] = useState(0);
  // Background photos are only requested after Focus Mode is opened for the first time.
  const [hasOpened, setHasOpened] = useState(isOpen);
  if (isOpen && !hasOpened) setHasOpened(true);
  // Wall-clock end time of the running countdown (see the timer effect below).
  const endAtRef = useRef(0);
  const [durationMins, setDurationMins] = useState(25);
  const [customMinsInput, setCustomMinsInput] = useState("25");
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [sessionsCompleted, setSessionsCompleted] = useState(() =>
    parseInt(readStorage(STORAGE_KEYS.focusSessions, "0"), 10) || 0
  );
  const [isMuted, setIsMuted] = useState(
    () => readStorage(STORAGE_KEYS.focusMuted, "false") === "true"
  );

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

  useEffect(() => {
    if (!isOpen) return;
    const bgTimer = setInterval(pickRandomBackground, 8000);
    return () => clearInterval(bgTimer);
  }, [isOpen, pickRandomBackground]);

  // Count against the clock instead of "minus one per tick": browsers throttle timers in
  // background tabs, which made a tick-counting timer run late. Polling every 250 ms keeps
  // the display within a fraction of a second, and setState bails out when the value is unchanged.
  useEffect(() => {
    if (!isRunning) return;
    const tick = setInterval(() => {
      setSecondsLeft(Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000)));
    }, 250);
    return () => clearInterval(tick);
  }, [isRunning]);

  // Handle session completion cleanly outside state updaters (StrictMode-safe)
  useEffect(() => {
    if (!isRunning || secondsLeft > 0) return;
    setIsRunning(false);
    if (!isMuted) playCompletionChime();
    setSessionsCompleted((count) => {
      const nextCount = count + 1;
      writeStorage(STORAGE_KEYS.focusSessions, String(nextCount));
      return nextCount;
    });
  }, [secondsLeft, isRunning, isMuted]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === "Escape") {
        if (isRunning) setIsRunning(false);
        else onToggle();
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
    if (!Number.isNaN(parsed)) applyMinutes(parsed);
  };

  const handleStartFocus = () => {
    const startSeconds = secondsLeft === 0 ? durationMins * 60 : secondsLeft;
    if (secondsLeft === 0) setSecondsLeft(startSeconds);
    endAtRef.current = Date.now() + startSeconds * 1000;
    pickRandomBackground();
    setIsRunning(true);
  };

  const toggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      writeStorage(STORAGE_KEYS.focusMuted, String(next));
      return next;
    });
  };

  const activeGoal = focusedTask || tasks.find((t) => !t.completed);
  const mascotSrc = theme === "pixel" ? PIXEL_CAT_IMG : CAT_PLACEHOLDER_IMG;

  return (
    <>
      {!isRunning && (
        <div className={`focus-launcher ${isOpen ? "open" : ""}`}>
          <img
            src={mascotSrc}
            alt="Study cat wearing glasses"
            className={`focus-cat-mascot ${theme === "pixel" ? "pixel-art" : ""}`}
          />
          <button
            type="button"
            className="focus-fab-btn"
            onClick={onToggle}
            aria-pressed={isOpen}
            title="Bật/Tắt chế độ tập trung học tập (Phím F)"
          >
            <span>{isOpen ? "✕ Thoát Focus" : "🎧 Focus Mode"}</span>
          </button>
        </div>
      )}

      <div
        className={`focus-overlay ${isOpen ? "active" : ""} ${
          isRunning ? "zen-running" : ""
        }`}
        aria-hidden={!isOpen}
        inert={!isOpen}
        onClick={() => {
          if (isRunning) setIsRunning(false);
        }}
        title={isRunning ? "Nhấn vào màn hình hoặc phím Esc để tạm dừng" : undefined}
      >
        {hasOpened &&
          FOCUS_BACKGROUNDS.map((url, idx) => (
            <div
              key={url}
              className={`focus-bg-slide ${idx === bgIndex ? "visible" : ""}`}
              style={{ backgroundImage: `url(${url})` }}
            />
          ))}
        <div className="focus-backdrop-tint" />

        {isRunning ? (
          <div className="focus-zen-timer-only">
            <div className="focus-timer-display zen">{formatClock(secondsLeft)}</div>
          </div>
        ) : (
          <div className="focus-center-card" onClick={(e) => e.stopPropagation()}>
            <div className="focus-top-meta">
              <div className="focus-badge">✨ STUDENT FOCUS SPACE</div>
              <div className="focus-session-chip" title="Tổng số phiên đã hoàn thành">
                🏆 {sessionsCompleted} phiên
              </div>
            </div>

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
                  className={`focus-preset-chip ${durationMins === preset ? "active" : ""}`}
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
                ↺ {durationMins}p
              </button>
              <button
                type="button"
                className="focus-ctrl-btn"
                onClick={pickRandomBackground}
                title="Đổi ngẫu nhiên hình nền"
              >
                🎲 Đổi nền
              </button>
              <button
                type="button"
                className="focus-ctrl-btn"
                onClick={toggleMute}
                title={isMuted ? "Bật âm báo hết giờ" : "Tắt âm báo hết giờ"}
              >
                {isMuted ? "🔇 Tắt âm" : "🔔 Chuông"}
              </button>
            </div>

            {activeGoal && (
              <div className="focus-current-task">
                <small>
                  {focusedTask ? "Đang tập trung mục tiêu:" : "Mục tiêu tiếp theo:"}
                </small>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
                  <strong>{activeGoal.title}</strong>
                  {focusedTask && (
                    <button
                      type="button"
                      className="focus-clear-task-btn"
                      onClick={onClearFocusedTask}
                      title="Bỏ ghim môn này"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
