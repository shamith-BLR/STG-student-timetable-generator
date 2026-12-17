# STG – Student Timetable Generator

A minimalist, cream-and-brown timetable planner for students. No build step, no dependencies.

## Run it

Open `index.html` in any modern browser. (Or serve the folder: `python3 -m http.server` and visit http://localhost:8000.)

## What it does

1. **Student profile.** Name, class, school or college, daily study window, study-session length and break length (slider bars) and study days.
2. **Subjects.** Add a subject with an optional teacher and exam date. Each subject is a flash card; tap or click to flip it for details.
3. **Timetable.** Generate a weekly timetable. Subjects with nearer exams get more sessions, and the same subject is never placed back to back when avoidable.
4. **Edit timetable.** Drag a session onto another slot to swap, drag a subject from the tray onto any slot, or tap × to empty a slot. Works with mouse, touch and pen.

Your data is saved in the browser (`localStorage`). Use **Profile → Erase all data** to reset.

## Project structure

```
index.html        page markup
css/styles.css    palette, type and layout
js/app.js         state, generation algorithm, flash cards, drag and drop
fonts/            drop The Seasons here (see fonts/README.md)
```

## Open in GitHub Desktop

File → Add Local Repository… → choose this folder.
