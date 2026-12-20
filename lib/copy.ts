import type { ScoreLabel } from "./scoring/types";
import type { SunEvent } from "./spots-data";

/** Wording that changes between a sunrise (east coast) and a sunset (west coast). */
export const EVENT_COPY = {
  sunrise: {
    name: "Sunrise",
    lower: "sunrise",
    coast: "East coast",
    side: "east",
    twilight: "Civil dawn",
    golden: "Golden hour ends",
    peakNote: "Colour peaks before the sun appears",
    plan: "Arrive by",
    today: "This morning",
    when: "morning",
    sea: "Bay of Bengal",
    compass: "Where to look",
    rateQuestion: "Were you at {name} this morning?",
  },
  sunset: {
    name: "Sunset",
    lower: "sunset",
    coast: "West coast",
    side: "west",
    twilight: "Civil dusk",
    golden: "Golden hour starts",
    peakNote: "Colour peaks just after the sun sets",
    plan: "Stay until",
    today: "This evening",
    when: "evening",
    sea: "Arabian Sea",
    compass: "Where to look",
    rateQuestion: "Were you at {name} this evening?",
  },
} as const satisfies Record<SunEvent, Record<string, string>>;

/** One-line verdict for a score. */
export function verdict(label: ScoreLabel, pSun: number, event: SunEvent = "sunrise"): string {
  const ev = event === "sunset" ? "sunset" : "sunrise";
  switch (label) {
    case "Epic":
      return event === "sunset"
        ? "Don't miss it. Clouds overhead should glow pink and gold after the sun goes."
        : "Set the alarm. Clouds overhead should light up pink and gold.";
    case "Great":
      return event === "sunset" ? "Worth heading out for: strong colour is likely." : "Worth waking up for: strong colour is likely.";
    case "Good":
      return event === "sunset" ? "A good evening: some colour, and the sun should show." : "A good morning: some colour, and the sun should show.";
    case "Fair":
      return pSun >= 0.6 ? "The sun should show, but don't expect much colour." : "Patchy: you might catch a glimpse.";
    default:
      return pSun < 0.3 ? "Cloud on the horizon will probably hide the sun." : `A plain ${ev} with little to light up.`;
  }
}

/** When to be on the beach: 10 minutes before the colour window opens. */
export function arriveBy(peakStart: string): Date {
  return new Date(new Date(peakStart).getTime() - 10 * 60_000);
}

/** Read the `?e=` search param. */
export function parseEvent(v: string | string[] | undefined | null): SunEvent | null {
  const s = Array.isArray(v) ? v[0] : v;
  return s === "sunset" || s === "sunrise" ? s : null;
}
