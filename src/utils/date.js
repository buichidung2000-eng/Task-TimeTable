// Shared date helpers (all dates are local "YYYY-MM-DD" strings).

export const pad2 = (n) => String(n).padStart(2, "0");

export const toYMD = (dateObj) =>
  `${dateObj.getFullYear()}-${pad2(dateObj.getMonth() + 1)}-${pad2(dateObj.getDate())}`;

export const getTodayStr = () => toYMD(new Date());

export const parseYMD = (dateStr) => {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const getMondayOfWeek = (dateStr) => {
  const dateObj = parseYMD(dateStr);
  const day = dateObj.getDay();
  dateObj.setDate(dateObj.getDate() + (day === 0 ? -6 : 1 - day));
  return dateObj;
};

export const getDaysUntilDate = (dateStr) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((parseYMD(dateStr) - today) / (1000 * 60 * 60 * 24));
};

export const toMinutes = (timeStr) => {
  const [h, m] = timeStr.split(":").map(Number);
  return h * 60 + m;
};
