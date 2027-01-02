# Gym tracker

A free web app for the iPhone home screen. Log each set, see what beats last time, complete the session, and the next one comes up.

## How to work here
- Run `npm run check` after every change and show the result. Never change an example to make a check pass.
- Explain a change in plain words before making it.
- After two failed fixes for the same problem, stop and restart with a clearer instruction.
- When something is corrected, add the rule as one line below.

## Fixed decisions
- No AI, no server, no logins. Workout data stays on the phone and never goes in this repository.
- `rules.js` holds all the scoring. Screens ask it for colours and never work them out themselves.
- `checks/examples.txt` is the agreed behaviour, written so a non-coder can read it and add to it.
- Sessions follow their order in the routine, not the weekday.

## Rules from corrections
- Adding a rep at the same weight, or adding a hard set, always counts as progress, however small it is in the total.
- An easy extra set never rescues a drop: an extra set only counts if it was within 4 reps of failure, or a back-off set (at least 85% of the top set's weight for the same reps).
- "Stalled" means the main sets haven't improved three times in a row. Extra sets don't stop it, or adding one a week would hide being stuck.
- Amber means matched last time, or good but not something to do every week.
- Plain and working first, stylish last.
- The look stays simple: black, type the numbers in, two suggestions, and a line for each set against last time. No sliders, no photos.
- Every screen has a way back to Home.
- Allow for tiredness with the back-off set and nothing finer. It depends on rest times, which the app doesn't ask for.
- Walkthroughs type with real key presses. Filling a box in directly hid a bug that blocked typing.
