import * as SunCalc from "suncalc";
import type { SunEvent } from "./spots-data";

export interface SunInfo {
  sunrise: Date;
  /** Civil twilight start (sun 6° below the horizon). */
  civilDawn: Date;
  /** End of morning golden hour (sun 6° above the horizon). */
  goldenEnd: Date;
  /** Sunrise azimuth, degrees clockwise from north. */
  azimuth: number;
}

/**
 * Sun times for the sunrise (default) or sunset of `date` (YYYY-MM-DD, IST) at a location.
 * For a sunset the fields mirror the sunrise ones: `sunrise` = sunset, `civilDawn` = civil dusk
 * (sun 6° below), `goldenEnd` = start of evening golden hour (sun 6° above), `azimuth` at sunset.
 */
export function sunInfo(date: string, lat: number, lon: number, event: SunEvent = "sunrise"): SunInfo {
  const noon = new Date(`${date}T12:00:00+05:30`);
  const t = SunCalc.getTimes(noon, lat, lon);
  if (event === "sunset") {
    const sunset = t.sunset!;
    return { sunrise: sunset, civilDawn: t.dusk!, goldenEnd: t.goldenHour!, azimuth: SunCalc.getPosition(sunset, lat, lon).azimuth };
  }
  // The sun always rises at these latitudes (8–22° N).
  const sunrise = t.sunrise!;
  // suncalc v2 reports azimuth in degrees, clockwise from north.
  const azimuth = SunCalc.getPosition(sunrise, lat, lon).azimuth;
  return { sunrise, civilDawn: t.dawn!, goldenEnd: t.goldenHourEnd!, azimuth };
}
