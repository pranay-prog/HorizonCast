import { addDays, istDate } from "./time";

/**
 * The New Year the page is about: the coming one until 1 January (inclusive),
 * then the next. Returns the year plus the two dates that matter.
 */
export function newYearDates(now: Date): { year: number; lastSunset: string; firstSunrise: string } {
  const today = istDate(now);
  const y = Number(today.slice(0, 4));
  const year = today.slice(5) === "01-01" ? y : y + 1;
  return { year, lastSunset: `${year - 1}-12-31`, firstSunrise: `${year}-01-01` };
}

/** Show the home-page banner from 15 December to 1 January. */
export function showNewYearBanner(now: Date): boolean {
  const md = istDate(now).slice(5);
  return md >= "12-15" || md === "01-01";
}

/** The first day the 3-day forecast covers `date` (scores appear on the page from then). */
export function forecastOpens(date: string): string {
  return addDays(date, -2);
}
