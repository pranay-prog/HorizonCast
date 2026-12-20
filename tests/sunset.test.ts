import { describe, expect, it } from "vitest";
import { RAY_KM, scoreSun, type ScoreInput } from "../lib/scoring";
import { SPOTS, spotsFor, SPOTS_BY_SLUG } from "../lib/spots-data";
import { sunInfo } from "../lib/sun";
import { nextUpdate } from "../lib/sync";
import { nextEvent, nextEventDate } from "../lib/time";

const ist = (s: string) => new Date(`${s}+05:30`);
const minutesIST = (d: Date) => {
  const m = (d.getUTCHours() * 60 + d.getUTCMinutes() + 330) % 1440;
  return m;
};

describe("sunset sun times", () => {
  // Reference values (IST) for 20 Dec, ±3 min / ±1.5°.
  const cases = [
    { name: "Mumbai", lat: 19.08, lon: 72.83, hhmm: [18, 5], az: 245.6 },
    { name: "Goa", lat: 15.5, lon: 73.83, hhmm: [18, 7], az: 245.9 },
    { name: "Kovalam", lat: 8.4, lon: 76.98, hhmm: [18, 7], az: 246.4 },
  ];
  for (const c of cases) {
    it(`${c.name}: sunset time and azimuth`, () => {
      const s = sunInfo("2026-12-20", c.lat, c.lon, "sunset");
      expect(Math.abs(minutesIST(s.sunrise) - (c.hhmm[0] * 60 + c.hhmm[1]))).toBeLessThanOrEqual(3);
      expect(Math.abs(s.azimuth - c.az)).toBeLessThan(1.5);
      // Civil dusk comes after sunset; evening golden hour starts before it.
      expect(s.civilDawn.getTime()).toBeGreaterThan(s.sunrise.getTime());
      expect(s.goldenEnd.getTime()).toBeLessThan(s.sunrise.getTime());
    });
  }
});

describe("which day and event", () => {
  it("plans today's sunset until 7 PM, then tomorrow's", () => {
    expect(nextEventDate(ist("2026-12-20T18:30:00"), "sunset")).toBe("2026-12-20");
    expect(nextEventDate(ist("2026-12-20T19:05:00"), "sunset")).toBe("2026-12-21");
    expect(nextEventDate(ist("2026-12-20T06:00:00"), "sunrise")).toBe("2026-12-20");
    expect(nextEventDate(ist("2026-12-20T08:00:00"), "sunrise")).toBe("2026-12-21");
  });

  it("defaults to whichever event comes next", () => {
    expect(nextEvent(ist("2026-12-20T05:00:00"))).toBe("sunrise");
    expect(nextEvent(ist("2026-12-20T10:00:00"))).toBe("sunset");
    expect(nextEvent(ist("2026-12-20T21:00:00"))).toBe("sunrise");
  });

  it("knows each coast's update schedule", () => {
    expect(nextUpdate(ist("2026-12-20T09:00:00"), "sunset").toISOString()).toBe(ist("2026-12-20T15:00:00").toISOString());
    expect(nextUpdate(ist("2026-12-20T21:00:00"), "sunset").toISOString()).toBe(ist("2026-12-21T08:00:00").toISOString());
    expect(nextUpdate(ist("2026-12-20T09:00:00"), "sunrise").toISOString()).toBe(ist("2026-12-20T12:00:00").toISOString());
  });
});

type Cover = { low?: number; mid?: number; high?: number };
function sunsetInput(cover: (km: number) => Cover, extra: Partial<ScoreInput> = {}): ScoreInput {
  const ray = RAY_KM.map((km) => ({ km, low: 0, mid: 0, high: 0, ...cover(km) }));
  return {
    event: "sunset",
    region: "goa",
    facingAz: 260,
    sunriseAz: 246,
    sunrise: new Date("2026-12-20T12:37:00Z"),
    leadDays: 0,
    month: 12,
    models: (["ecmwf_ifs025", "gfs_seamless", "icon_seamless"] as const).map((model) => ({ model, ray, rh: 75, precip: 0 })),
    aod: 0.25,
    dust: null,
    pm25: null,
    ...extra,
  };
}

describe("sunset scoring", () => {
  it("puts the colour window after sunset, mirroring sunrise", () => {
    const canvas = (km: number) => (km <= 100 ? { high: 50 } : {});
    const set = scoreSun(sunsetInput(canvas));
    const rise = scoreSun({ ...sunsetInput(canvas), event: "sunrise" });
    const t = new Date("2026-12-20T12:37:00Z").getTime();
    const mins = (d: Date) => (d.getTime() - t) / 60_000;
    expect(mins(set.peakStart)).toBe(-mins(rise.peakEnd));
    expect(mins(set.peakEnd)).toBe(-mins(rise.peakStart));
    expect(mins(set.peakEnd)).toBeGreaterThan(15); // afterglow
  });

  it("more low cloud out to the west lowers p_sun monotonically", () => {
    let prev = 2;
    for (const low of [0, 20, 40, 60, 80, 100]) {
      const r = scoreSun(sunsetInput((km) => (km >= 25 && km <= 150 ? { low } : {})));
      expect(r.pSun).toBeLessThan(prev);
      prev = r.pSun;
    }
  });

  it("explains itself in sunset terms", () => {
    const r = scoreSun(sunsetInput((km) => (km <= 100 ? { high: 50 } : km >= 200 ? { low: 90 } : {})));
    expect(r.factors.some((f) => f.text.includes("km west"))).toBe(true);
    expect(r.features.event).toBe("sunset");
    expect(r.factors.every((f) => !/sunrise|east\b/i.test(f.text))).toBe(true);
  });
});

describe("spot catalogue", () => {
  it("has 48 sunrise and 38 sunset beaches with unique slugs and stable IDs", () => {
    expect(spotsFor("sunrise")).toHaveLength(48);
    expect(spotsFor("sunset")).toHaveLength(38);
    expect(new Set(SPOTS.map((s) => s.slug)).size).toBe(SPOTS.length);
    expect(SPOTS_BY_SLUG.get("kanyakumari")?.id).toBe(48);
    expect(SPOTS_BY_SLUG.get("juhu")?.id).toBe(49);
  });

  it("west coast beaches face the sea to the west", () => {
    for (const s of spotsFor("sunset")) {
      expect(s.facingAz).toBeGreaterThanOrEqual(225);
      expect(s.facingAz).toBeLessThanOrEqual(285);
      expect(s.lon).toBeLessThan(78);
    }
  });
});

describe("New Year page dates", async () => {
  const { newYearDates, showNewYearBanner, forecastOpens } = await import("../lib/new-year");
  it("targets the coming New Year until 1 January", () => {
    expect(newYearDates(ist("2026-12-21T10:00:00"))).toEqual({ year: 2027, lastSunset: "2026-12-31", firstSunrise: "2027-01-01" });
    expect(newYearDates(ist("2027-01-01T08:00:00")).year).toBe(2027);
    expect(newYearDates(ist("2027-01-02T08:00:00")).year).toBe(2028);
  });
  it("shows the banner from 15 Dec to 1 Jan", () => {
    expect(showNewYearBanner(ist("2026-12-14T12:00:00"))).toBe(false);
    expect(showNewYearBanner(ist("2026-12-15T12:00:00"))).toBe(true);
    expect(showNewYearBanner(ist("2027-01-01T12:00:00"))).toBe(true);
    expect(showNewYearBanner(ist("2027-01-02T12:00:00"))).toBe(false);
    expect(forecastOpens("2027-01-01")).toBe("2026-12-30");
  });
});
