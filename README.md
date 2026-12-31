# Gym tracker

Logs every set and shows green, amber or red against last time.

- `index.html`, `style.css`, `app.js`: the page, how it looks, Home and the workout screen
- `routine.js`: the sessions the app starts with
- `sessions.js`, `plan.js`: the screens for changing your sessions, and what each change does
- `exercises.js`: the exercises you can pick from
- `exercise.js`: the Exercises screen, and the page for one exercise
- `stats.js`, `progress.js`, `charts.js`: what past workouts add up to, the Progress screen, and its drawings
- `demo.js`: made-up workouts, to see Progress when it's full
- `ui.js`: small pieces every screen uses
- `updates.js`, `sw.js`, `stamp.js`: keeping a copy on the phone, so it works with no signal and updates itself
- `workout.js`: logging sets, completing a session, moving to the next one
- `rules.js`: how progress is scored
- `checks/examples.txt`: the examples it has to get right, one per line
- `npm run check`: stamps the version, then runs every example. Always run it before saving to GitHub
