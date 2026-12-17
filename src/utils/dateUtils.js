// Shared date, period, conflict-detection & localStorage utilities

export const STORAGE_KEYS = {
  tasks: "csbu103_tasks_react_only",
  theme: "csbu103_theme",
  fontFamily: "csbu103_font_family",
  readableFont: "csbu103_readable_font",
  fontSize: "csbu103_font_size",
  weatherCity: "csbu103_weather_city",
  weatherUnit: "csbu103_weather_unit",
  focusSessions: "csbu103_focus_sessions",
  focusMuted: "csbu103_focus_muted",
  dismissedNotice: "csbu103_dismissed_notice",
  holidays: "csbu103_holiday_ranges",
  taskFormOpen: "csbu103_task_form_open",
};

export const WEEKDAY_SHORT = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
export const MAX_RECURRENCE_OCCURRENCES = 180;

export const PERIODS = [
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

export const WEEKDAY_NAMES = [
  "Thứ 2",
  "Thứ 3",
  "Thứ 4",
  "Thứ 5",
  "Thứ 6",
  "Thứ 7",
  "Chủ nhật",
];

export const CATEGORIES = [
  { id: "Lịch học", label: "📚 Lịch học", className: "cat-study" },
  { id: "Lịch thi", label: "🚨 Thi khẩn cấp", className: "cat-exam" },
  { id: "Đồ án", label: "💻 Đồ án", className: "cat-project" },
  { id: "Cá nhân", label: "📌 Cá nhân", className: "cat-personal" },
];

export function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw !== null ? raw : fallback;
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode restriction errors
  }
}

export function readStorageJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeStorageJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode restriction errors
  }
}

// Pure local YYYY-MM-DD formatter (prevents UTC+7 to UTC day rollback bugs)
export function toLocalYMD(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTodayStr() {
  return toLocalYMD(new Date());
}

export function parseLocalDate(dateStr) {
  const [y, m, d] = String(dateStr).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getMondayOfWeek(dateStr) {
  const dateObj = parseLocalDate(dateStr);
  const day = dateObj.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  dateObj.setDate(dateObj.getDate() + diff);
  return dateObj;
}

export function toShortDM(dateObj) {
  const d = String(dateObj.getDate()).padStart(2, "0");
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  return `${d}/${m}`;
}

export function toFullDMY(dateObj) {
  return `${toShortDM(dateObj)}/${dateObj.getFullYear()}`;
}

export function toMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== "string" || !timeStr.includes(":")) return 0;
  const [h, m] = timeStr.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function formatClock(totalSecs) {
  const safe = Math.max(0, Math.floor(totalSecs));
  const mins = String(Math.floor(safe / 60)).padStart(2, "0");
  const secs = String(safe % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export function getDaysUntilDate(dateStr) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = parseLocalDate(dateStr);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

export function isUrgentExamTask(task) {
  return Boolean(task && (task.category === "Lịch thi" || task.isUrgentExam));
}

export function getCategoryClass(task) {
  if (isUrgentExamTask(task)) return "cat-exam";
  if (task.category === "Đồ án") return "cat-project";
  if (task.category === "Cá nhân") return "cat-personal";
  return "cat-study";
}

export function getTaskPeriodSpan(task) {
  const tStart = toMinutes(task.startTime);
  const tEnd = toMinutes(task.endTime);

  const overlapping = [];
  PERIODS.forEach((p, idx) => {
    const pStart = toMinutes(p.start);
    const pEnd = toMinutes(p.end);
    if (tStart < pEnd && tEnd > pStart) {
      overlapping.push(idx);
    }
  });

  if (overlapping.length === 0) return null;
  return {
    startIdx: overlapping[0],
    endIdx: overlapping[overlapping.length - 1],
    span: overlapping.length,
  };
}

// Connected-interval rowSpan builder: ensures overlapping tasks are NEVER hidden
export function buildDayGridCells(dayTasks) {
  const cells = Array.from({ length: PERIODS.length }, () => ({
    skip: false,
    rowSpan: 1,
    tasks: [],
  }));

  const mapped = dayTasks
    .map((task) => ({ task, span: getTaskPeriodSpan(task) }))
    .filter((entry) => entry.span !== null)
    .sort((a, b) =>
      a.span.startIdx !== b.span.startIdx
        ? a.span.startIdx - b.span.startIdx
        : b.span.endIdx - a.span.endIdx
    );

  let groupStart = -1;
  let groupEnd = -1;
  let groupTasks = [];

  const flushGroup = () => {
    if (groupStart < 0 || groupTasks.length === 0) return;
    cells[groupStart].rowSpan = groupEnd - groupStart + 1;
    cells[groupStart].tasks = [...groupTasks].sort(
      (a, b) => toMinutes(a.startTime) - toMinutes(b.startTime)
    );
    for (let i = groupStart + 1; i <= groupEnd; i++) {
      cells[i].skip = true;
    }
  };

  mapped.forEach(({ task, span }) => {
    if (groupStart === -1) {
      groupStart = span.startIdx;
      groupEnd = span.endIdx;
      groupTasks = [task];
    } else if (span.startIdx <= groupEnd) {
      groupEnd = Math.max(groupEnd, span.endIdx);
      groupTasks.push(task);
    } else {
      flushGroup();
      groupStart = span.startIdx;
      groupEnd = span.endIdx;
      groupTasks = [task];
    }
  });
  flushGroup();

  return cells;
}

export function findConflictingTasks(tasks, candidate, excludeId = null) {
  if (!candidate.date || !candidate.startTime || !candidate.endTime) return [];
  const cStart = toMinutes(candidate.startTime);
  const cEnd = toMinutes(candidate.endTime);
  if (cEnd <= cStart) return [];

  return tasks.filter((t) => {
    if (t.id === excludeId || t.completed) return false;
    if (t.date !== candidate.date) return false;
    const tStart = toMinutes(t.startTime);
    const tEnd = toMinutes(t.endTime);
    return cStart < tEnd && cEnd > tStart;
  });
}

export function getCurrentPeriodNum(nowDate = new Date()) {
  const nowMins = nowDate.getHours() * 60 + nowDate.getMinutes();
  const match = PERIODS.find(
    (p) => nowMins >= toMinutes(p.start) && nowMins < toMinutes(p.end)
  );
  return match ? match.num : null;
}

export function getNextOrOngoingTask(tasks, nowDate = new Date()) {
  const todayStr = toLocalYMD(nowDate);
  const nowMins = nowDate.getHours() * 60 + nowDate.getMinutes();

  const todayPending = tasks
    .filter((t) => t.date === todayStr && !t.completed)
    .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));

  const ongoing = todayPending.find(
    (t) => nowMins >= toMinutes(t.startTime) && nowMins < toMinutes(t.endTime)
  );
  if (ongoing) {
    return {
      task: ongoing,
      status: "ongoing",
      minsRemaining: Math.max(0, toMinutes(ongoing.endTime) - nowMins),
    };
  }

  const upcomingToday = todayPending.find((t) => toMinutes(t.startTime) > nowMins);
  if (upcomingToday) {
    return {
      task: upcomingToday,
      status: "upcoming",
      minsRemaining: toMinutes(upcomingToday.startTime) - nowMins,
    };
  }

  const nextFuture = tasks
    .filter((t) => t.date > todayStr && !t.completed)
    .sort((a, b) =>
      a.date !== b.date
        ? a.date.localeCompare(b.date)
        : toMinutes(a.startTime) - toMinutes(b.startTime)
    )[0];

  if (nextFuture) {
    return {
      task: nextFuture,
      status: "future",
      daysAhead: getDaysUntilDate(nextFuture.date),
    };
  }

  return null;
}

// Monday-based weekday index (0 = T2, ..., 6 = CN)
export function getMondayIndex(dateStr) {
  return (parseLocalDate(dateStr).getDay() + 6) % 7;
}

export function addDaysYMD(dateStr, days) {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return toLocalYMD(d);
}

// Normalize & inspect saved holiday / break ranges ({ id, label, startDate, endDate, enabled })
export function normalizeHolidays(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter(
      (item) =>
        item &&
        typeof item.startDate === "string" &&
        item.startDate.length === 10
    )
    .map((item, idx) => {
      const start = item.startDate;
      const end =
        typeof item.endDate === "string" &&
        item.endDate.length === 10 &&
        item.endDate >= start
          ? item.endDate
          : start;
      return {
        id: item.id || `hol_${start}_${end}_${idx}`,
        label: String(item.label || "Ngày nghỉ").trim() || "Ngày nghỉ",
        startDate: start,
        endDate: end,
        enabled: item.enabled !== false,
      };
    });
}

// Return label(s) of enabled holiday ranges covering dateStr, or "" if none
export function findHolidayLabelForDate(dateStr, holidays = []) {
  if (!dateStr || !Array.isArray(holidays) || holidays.length === 0) return "";
  const labels = [];
  for (const h of holidays) {
    if (!h || h.enabled === false) continue;
    const end = h.endDate && h.endDate >= h.startDate ? h.endDate : h.startDate;
    if (dateStr >= h.startDate && dateStr <= end) {
      const lbl = h.label || "Ngày nghỉ";
      if (!labels.includes(lbl)) labels.push(lbl);
    }
  }
  return labels.join(", ");
}

export function formatHolidayRange(h) {
  if (!h) return "";
  return !h.endDate || h.endDate === h.startDate
    ? h.startDate
    : `${h.startDate} → ${h.endDate}`;
}

// Fixed solar Vietnamese public holidays (computed for the next upcoming year relative to referenceDateStr)
export function getSolarHolidayPresets(referenceDateStr) {
  const ref = referenceDateStr || getTodayStr();
  const baseYear = parseLocalDate(ref).getFullYear();
  const specs = [
    { key: "new-year", shortLabel: "01/01", label: "Tết Dương lịch", sMD: "01-01", eMD: "01-01" },
    { key: "april-may", shortLabel: "30/04–01/05", label: "Lễ 30/04 – 01/05", sMD: "04-30", eMD: "05-01" },
    { key: "national-day", shortLabel: "02/09", label: "Quốc khánh 02/09", sMD: "09-02", eMD: "09-02" },
  ];

  return specs.map((spec) => {
    const startThis = `${baseYear}-${spec.sMD}`;
    const endThis = `${baseYear}-${spec.eMD}`;
    const yr = endThis >= ref ? baseYear : baseYear + 1;
    return {
      key: `${spec.key}-${yr}`,
      buttonLabel: `${spec.shortLabel} (${yr})`,
      label: spec.label,
      startDate: `${yr}-${spec.sMD}`,
      endDate: `${yr}-${spec.eMD}`,
      // keep reference handy
      _unused: startThis,
    };
  }).map(({ _unused, ...rest }) => rest);
}

// Generate all concrete YYYY-MM-DD lesson dates for a recurring schedule (with optional holiday skipping)
export function generateRecurringDates(startDateStr, options = {}) {
  const {
    mode = "none",
    endType = "count",
    count = 15,
    untilDate = "",
    daysOfWeek = [],
    skipHolidays = false,
    holidays = [],
    extendOnSkip = true,
  } = options;

  if (!startDateStr || mode === "none") {
    return { dates: startDateStr ? [startDateStr] : [], skipped: [], capped: false };
  }

  const activeHolidays = skipHolidays
    ? normalizeHolidays(holidays).filter((h) => h.enabled)
    : [];
  const checkHoliday = (ymd) =>
    activeHolidays.length > 0 ? findHolidayLabelForDate(ymd, activeHolidays) : "";

  const startObj = parseLocalDate(startDateStr);
  const startTimeMs = new Date(
    startObj.getFullYear(),
    startObj.getMonth(),
    startObj.getDate()
  ).getTime();

  let endTimeMs = null;
  if (endType === "until") {
    if (!untilDate) return { dates: [startDateStr], skipped: [], capped: false };
    const endObj = parseLocalDate(untilDate);
    endTimeMs = new Date(
      endObj.getFullYear(),
      endObj.getMonth(),
      endObj.getDate()
    ).getTime();
    if (endTimeMs < startTimeMs) return { dates: [startDateStr], skipped: [], capped: false };
  }

  const dates = [];
  const skipped = [];
  let capped = false;

  if (mode === "daily") {
    const maxCount =
      endType === "count"
        ? Math.min(Math.max(1, Number(count) || 1), MAX_RECURRENCE_OCCURRENCES)
        : MAX_RECURRENCE_OCCURRENCES;

    const maxScanDays = endType === "count" && !extendOnSkip ? maxCount : 730;
    for (let i = 0; i < maxScanDays; i++) {
      const d = new Date(startObj.getFullYear(), startObj.getMonth(), startObj.getDate() + i);
      if (endType === "until" && d.getTime() > endTimeMs) break;
      if (endType === "count" && extendOnSkip && dates.length >= maxCount) break;
      if (dates.length >= MAX_RECURRENCE_OCCURRENCES) {
        capped = true;
        break;
      }

      const ymd = toLocalYMD(d);
      const holidayLabel = checkHoliday(ymd);
      if (holidayLabel) {
        skipped.push({ date: ymd, label: holidayLabel });
        continue;
      }
      dates.push(ymd);
    }

    if (endType === "count" && Number(count) > MAX_RECURRENCE_OCCURRENCES) {
      capped = true;
    }
    return { dates, skipped, capped };
  }

  // Weekly / Biweekly (supports selecting multiple weekdays, e.g. T2 & T4)
  const stepWeeks = mode === "biweekly" ? 2 : 1;
  const fallbackIdx = getMondayIndex(startDateStr);
  const sortedDays =
    Array.isArray(daysOfWeek) && daysOfWeek.length > 0
      ? [...new Set(daysOfWeek.map(Number).filter((n) => n >= 0 && n <= 6))].sort(
          (a, b) => a - b
        )
      : [fallbackIdx];

  const monday0 = getMondayOfWeek(startDateStr);
  const targetWeeks =
    endType === "count"
      ? Math.min(Math.max(1, Number(count) || 1), 60)
      : 200;

  let matchedCycles = 0;
  let scannedCycles = 0;

  for (let w = 0; w < 200; w++) {
    let addedInCycle = false;
    let sawAnyInRange = false;
    let passedEnd = false;

    for (const dayIdx of sortedDays) {
      const d = new Date(
        monday0.getFullYear(),
        monday0.getMonth(),
        monday0.getDate() + w * stepWeeks * 7 + dayIdx
      );
      const tMs = d.getTime();
      if (tMs < startTimeMs) continue;
      if (endType === "until" && tMs > endTimeMs) {
        passedEnd = true;
        break;
      }
      if (dates.length >= MAX_RECURRENCE_OCCURRENCES) {
        capped = true;
        passedEnd = true;
        break;
      }

      sawAnyInRange = true;
      const ymd = toLocalYMD(d);
      const holidayLabel = checkHoliday(ymd);
      if (holidayLabel) {
        skipped.push({ date: ymd, label: holidayLabel });
        continue;
      }

      dates.push(ymd);
      addedInCycle = true;
    }

    if (sawAnyInRange) scannedCycles += 1;
    if (addedInCycle) matchedCycles += 1;
    if (passedEnd) break;
    if (endType === "count") {
      if (extendOnSkip ? matchedCycles >= targetWeeks : scannedCycles >= targetWeeks) {
        break;
      }
    }
  }

  return { dates, skipped, capped };
}

// Create unique concrete task instances sharing a seriesId when dates.length > 1
export function expandRecurringTasks(basePayload, dates, recurrenceMeta = null) {
  const baseTime = Date.now();
  const isSeries = dates.length > 1;
  const seriesId = isSeries
    ? `series_${baseTime}_${Math.floor(Math.random() * 10000)}`
    : null;

  return dates.map((ymd, idx) => ({
    ...basePayload,
    id: baseTime + idx * 10 + Math.floor(Math.random() * 10),
    date: ymd,
    completed: false,
    ...(seriesId ? { seriesId } : {}),
    ...(seriesId && recurrenceMeta ? { recurrenceMeta } : {}),
  }));
}

// Detect time overlaps across multiple generated recurring dates
export function findSeriesConflicts(tasks, dates, startTime, endTime, excludeId = null) {
  if (!startTime || !endTime || toMinutes(endTime) <= toMinutes(startTime)) {
    return { count: 0, sampleDates: [], sampleTitle: "" };
  }
  const dateSet = new Set(dates);
  const cStart = toMinutes(startTime);
  const cEnd = toMinutes(endTime);
  const conflictedDateSet = new Set();
  let sampleTitle = "";

  tasks.forEach((t) => {
    if (t.id === excludeId || t.completed) return;
    if (!dateSet.has(t.date)) return;
    if (cStart < toMinutes(t.endTime) && cEnd > toMinutes(t.startTime)) {
      conflictedDateSet.add(t.date);
      if (!sampleTitle) sampleTitle = t.title;
    }
  });

  const sorted = [...conflictedDateSet].sort();
  return {
    count: sorted.length,
    sampleDates: sorted.slice(0, 3),
    sampleTitle,
  };
}
