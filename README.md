# Gym tracker

Logs every set and shows green, amber or red against last time.

- `index.html`, `style.css`, `app.js`: the page, how it looks, Home and the workout screen
- `routine.js`: the sessions the app starts with
- `sessions.js`, `plan.js`: the screens for changing your sessions, and what each change does
- `exercises.js`, `library.js`: the 800 or so exercises you can pick from, mostly adapted from [free-exercise-db](https://github.com/yuhonas/free-exercise-db), which is public domain
- `search.js`: finds them by name, meaning and through typing mistakes
- `exercise.js`: the Exercises screen, and the page for one exercise
- `past.js`: the list of past workouts, the page for one, going back in to edit, and deleting
- `keep.js`, `backup.js`: the Backup screen, and what a backup file holds
- `stats.js`, `progress.js`, `charts.js`: what past workouts add up to, the Progress screen, and its drawings
- `demo.js`: the demo at `?demo`, with made-up workouts and one half done to tap through
- `style.css`: the look. Black, one line of light, and colour only ever means a result
- `figtree.woff2`: the lettering, [Figtree](https://github.com/erikdkennedy/figtree), free to use under `figtree-licence.txt`
- `beam.js`: each set drawn as a line against last time's
- `ui.js`: small pieces every screen uses
- `updates.js`, `sw.js`, `stamp.js`: keeping a copy on the phone, so it works with no signal and updates itself
- `workout.js`: logging sets, completing a session, moving to the next one
- `rules.js`: how progress is scored
- `checks/examples.txt`, `checks/search.txt`: the examples it has to get right, one per line
- `npm run check`: stamps the version, then runs every example. Always run it before saving to GitHub
