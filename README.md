# STG – Student Timetable Generator

A minimalist, cream-and-brown timetable planner for students. No build step, no dependencies.

## Run it

Open `index.html` in any modern browser. (Or serve the folder: `python3 -m http.server` and visit http://localhost:8000.)

## What it does

1. **Student profile.** Name, branch (CSE, AIML, IoT, ISE, CSD, EEE, ECE), year (1st to 4th), college name, daily study window in 12-hour time, study-session and break length (slider bars) and study days.
2. **Built-in curriculum.** Six major subjects for every branch and year load automatically. Edit, remove or add your own; "Restore suggested subjects" brings back deleted ones.
3. **Subjects.** Each subject is a flash card. Tap to flip, then edit the teacher and exam date.
4. **Timetable.** Generate a weekly timetable. Subjects with nearer exams get more sessions, and each subject has its own colour.
5. **Edit timetable.** Drag a session onto another slot to swap, drag a subject from the tray onto any slot, or tap × to empty a slot. Works with mouse, touch and pen.

Your data is saved in the browser (`localStorage`). Use **Profile → Erase all data** to reset.

## Changing the curriculum

Subject lists live in `js/curriculum.js`. They are typical subjects, not any one university's syllabus, so edit the arrays to match yours.

## Project structure

```
index.html          page markup
css/styles.css      palette, type and layout
js/curriculum.js    built-in branch and year subject database
js/app.js           state, generation algorithm, flash cards, drag and drop
fonts/            drop The Seasons here (see fonts/README.md)
```

## Open in GitHub Desktop

File → Add Local Repository… → choose this folder.
