# Timetable & Task Manager

CSBU103 final project: a period-based timetable (Tiết 1–10), task manager, urgent-exam alerts,
Focus Mode (Pomodoro) and accessibility themes. React + Vite, data stored in `localStorage`.

## Run

```bash
npm install
npm run dev      # development
npm run build    # production build
npm run lint     # oxlint
```

## Structure

- `src/App.jsx` – global state, persistence, exam alerts
- `src/assets/` – components (Header, WeeklyTimetable, CalendarGrid, TaskForm, TaskList, FocusMode, WeatherWidget)
- `src/utils/` – shared date and storage helpers

Weather comes from the free [Open-Meteo](https://open-meteo.com) API. Deployed on Vercel.
