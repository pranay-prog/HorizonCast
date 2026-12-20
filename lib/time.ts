export const TZ = "Asia/Kolkata";
const IST_OFFSET_MIN = 330;

const dateFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const timeFmt = new Intl.DateTimeFormat("en-IN", {
  timeZone: TZ,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
const weekdayFmt = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", weekday: "long" });
const shortDayFmt = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });

/** YYYY-MM-DD of an instant, in IST. */
export function istDate(d: Date): string {
  return dateFmt.format(d);
}

export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Fractional hour of the day in IST (0–24). */
export function istHour(d: Date): number {
  const min = (d.getUTCHours() * 60 + d.getUTCMinutes() + IST_OFFSET_MIN) % 1440;
  return min / 60;
}

/**
 * The next sunrise worth planning for. Before 7:30 AM IST that's this
 * morning's; after that it's tomorrow's.
 */
export function nextSunriseDate(now: Date): string {
  const today = istDate(now);
  return istHour(now) < 7.5 ? today : addDays(today, 1);
}

/**
 * The next sunset worth planning for: today's until 7 PM IST (it can still be
 * caught), then tomorrow's.
 */
export function nextSunsetDate(now: Date): string {
  const today = istDate(now);
  return istHour(now) < 19 ? today : addDays(today, 1);
}

export function nextEventDate(now: Date, event: "sunrise" | "sunset"): string {
  return event === "sunset" ? nextSunsetDate(now) : nextSunriseDate(now);
}

/** Which event comes next: sunset from 7:30 AM to 7 PM IST, sunrise otherwise. */
export function nextEvent(now: Date): "sunrise" | "sunset" {
  const h = istHour(now);
  return h >= 7.5 && h < 19 ? "sunset" : "sunrise";
}

/** "6:05 am" in IST. */
export function formatTime(t: string | Date): string {
  return timeFmt.format(typeof t === "string" ? new Date(t) : t).replace(/\s?(am|pm)$/i, (m) => m.toUpperCase());
}

export function dayLabel(date: string, now: Date, event: "sunrise" | "sunset" = "sunrise"): string {
  const today = istDate(now);
  if (date === today) return event === "sunset" ? "This evening" : "This morning";
  if (date === addDays(today, 1)) return "Tomorrow";
  return weekdayFmt.format(new Date(`${date}T00:00:00Z`));
}

export function shortDay(date: string): string {
  return shortDayFmt.format(new Date(`${date}T00:00:00Z`));
}

/** Month 1–12 of a YYYY-MM-DD date. */
export function monthOf(date: string): number {
  return Number(date.slice(5, 7));
}
