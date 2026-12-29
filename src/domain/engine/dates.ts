/** Local calendar day as YYYY-MM-DD. */
export function localDay(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Whole-day number, so consecutive days differ by exactly 1 regardless of DST. */
export function dayNumber(day: string): number {
  return Date.parse(`${day}T00:00:00Z`) / 86_400_000;
}

export function longestStreak(days: string[]): number {
  const sorted = [...new Set(days.map(dayNumber))].sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  sorted.forEach((n, i) => {
    run = i > 0 && n === sorted[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

/** Days in a row up to today; still alive if today isn't logged yet. */
export function currentStreak(days: string[], today: string): number {
  const set = new Set(days.map(dayNumber));
  let n = dayNumber(today);
  if (!set.has(n)) n -= 1;
  let run = 0;
  while (set.has(n - run)) run += 1;
  return run;
}
