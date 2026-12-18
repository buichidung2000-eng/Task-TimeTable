# Cleanup and optimization notes

Drop the folders in this zip over your project (same paths), then delete the files listed under "Delete".

## Replaced files
- index.html
- src/App.jsx, src/App.css
- src/assets/Header.jsx, FocusMode.jsx, WeeklyTimetable.jsx, CalendarGrid.jsx, TaskList.jsx, WeatherWidget.jsx

## New files
- src/assets/TimetableGrid.jsx    memoized 10x7 table (split out of WeeklyTimetable)
- src/utils/preferences.js         themes, fonts, sizes + lazy font loader (single source of truth)
- src/hooks/useHtmlPreference.js   sets <html data-*> and saves it (replaces four copy-pasted effects)

## Delete (not imported anywhere in the files you sent)
- src/index.css (main.jsx never imports it; it is leftover Vite template CSS)
- src/assets/react.svg, vite.svg, hero.png (check nothing else of yours references them first)

## Unchanged
main.jsx, ErrorBoundary.jsx, RecurrenceFields.jsx, TaskForm.jsx, utils/dateUtils.js (not attached).

## Bugs fixed
1. Editing a recurring series showed "Đã cập nhật 0 buổi": the count was changed inside a state updater, which runs after the toast is built. It is now counted from the current list.
2. Notification permission could be requested again on every task change if the student ignored the prompt. The once-per-day mark is now set first.
3. Focus Mode timer drifted when the tab was in the background (it subtracted 1 per tick). It now counts against the clock.
4. Focus Mode created a new AudioContext on every chime and never closed it.
5. Pixel theme: the category badge (e.g. "Lịch học") was dark text on a near-black fill and unreadable.
6. The closed Focus Mode panel was still reachable with the Tab key. It is now inert and hidden.

## Performance
- No web fonts on first load (was ~11 families + 2 pixel fonts, render-blocking). Only the font you pick is requested.
- The 5 Focus Mode background photos (1920px) used to download on page load; they now load the first time Focus Mode opens, at 1600px / q75.
- Typing in the add/edit modal no longer re-renders the whole timetable (TimetableGrid is memoized).
- Tasks are grouped by date once per change instead of filtered 7 times.
- CalendarGrid / WeeklyTimetable jump to the right month/week during render instead of an extra render pass.
- Weather: previous request is cancelled (AbortController); derived values are memoized.
- CalendarGrid, TaskList and Header are memoized.

## Cleanup
- Pixel theme: ~70 lines of per-class border-radius lists replaced by one rule.
- Duplicate CSS rule merged, section numbers fixed, color-scheme set per theme (native scrollbars and inputs match the theme), prefers-reduced-motion support added.
- Saved theme / font / size values from localStorage are validated.
- Settings popover uses role="dialog" instead of role="menu".

## Visual changes to be aware of
- Theme color dots turn square while the Pixel theme is active.
