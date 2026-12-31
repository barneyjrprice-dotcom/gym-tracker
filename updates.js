// Keeps the app up to date. New versions arrive in the background, and are only
// switched to on Home, never in the middle of a workout or while you're typing.
let waiting = false;
export const updateWaiting = () => waiting;

export async function keepUpdated(onReady) {
  if (!navigator.serviceWorker) return;
  navigator.storage?.persist?.(); // asks the phone not to clear saved workouts
  const isFirstVisit = !navigator.serviceWorker.controller;
  let skip = isFirstVisit; // the first copy arriving isn't an update
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (skip) return void (skip = false);
    waiting = true;
    onReady();
  });
  try {
    const registration = await navigator.serviceWorker.register('sw.js');
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) registration.update().catch(() => {}); // no signal: try next time
    });
  } catch { /* no signal on a first visit: the app still works, just not offline yet */ }
}
