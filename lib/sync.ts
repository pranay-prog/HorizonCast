/**
 * When the forecast updates. Mirrors the pg_cron schedules in
 * supabase/migrations/0003_auto_sync.sql (sunrise) and 0004_sunset.sql (sunset), times in IST.
 */
import type { SunEvent } from "./spots-data";

export const SCHEDULE_IST: Record<SunEvent, { h: number; m: number }[]> = {
  sunrise: [
    { h: 4, m: 0 },
    { h: 12, m: 0 },
    { h: 20, m: 30 },
  ],
  sunset: [
    { h: 8, m: 0 },
    { h: 15, m: 0 },
    { h: 20, m: 35 },
  ],
};
const IST_OFFSET_MIN = 330;
/** Longest gap between scheduled runs (8.5 h sunrise, 11.4 h sunset) plus slack; past this something went wrong. */
export const STALE_AFTER_MS: Record<SunEvent, number> = { sunrise: 10 * 3600_000, sunset: 13 * 3600_000 };

/** Next scheduled update after `now` (the run itself takes ~1 minute to land). */
export function nextUpdate(now: Date, event: SunEvent = "sunrise"): Date {
  const schedule = SCHEDULE_IST[event];
  const istMin = (now.getUTCHours() * 60 + now.getUTCMinutes() + IST_OFFSET_MIN) % 1440;
  const dayStartUtc = now.getTime() - (istMin * 60_000 + now.getUTCSeconds() * 1000 + now.getUTCMilliseconds());
  for (const s of schedule) {
    const at = s.h * 60 + s.m;
    if (at > istMin) return new Date(dayStartUtc + at * 60_000);
  }
  const first = schedule[0];
  return new Date(dayStartUtc + (1440 + first.h * 60 + first.m) * 60_000);
}

export function isStale(lastRun: string | Date, now: Date, event: SunEvent = "sunrise"): boolean {
  return now.getTime() - new Date(lastRun).getTime() > STALE_AFTER_MS[event];
}

/** "4 AM, 12 PM and 8:30 PM" */
export function scheduleText(event: SunEvent): string {
  const f = ({ h, m }: { h: number; m: number }) => `${((h + 11) % 12) + 1}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
  const parts = SCHEDULE_IST[event].map(f);
  return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}
