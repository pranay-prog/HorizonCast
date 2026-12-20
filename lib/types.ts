import type { Factor, ScoreLabel, ScoreLayers } from "./scoring/types";
import type { Region, SunEvent } from "./spots-data";

/**
 * One spot's forecast for one sunrise or sunset, as the UI consumes it.
 * For a sunset, `sunrise`/`sunrise_az` hold the sunset time/azimuth and `civil_dawn` holds civil dusk.
 */
export interface SpotScore {
  event: SunEvent;
  slug: string;
  name: string;
  region: Region;
  state: string;
  lat: number;
  lon: number;
  coast_order: number;
  facing_az: number;
  target_date: string;
  lead_days: number;
  sunrise: string;
  sunrise_az: number;
  civil_dawn: string;
  p_sun: number;
  colour: number;
  confidence: number;
  agreement: number;
  peak_start: string;
  peak_end: string;
  label: ScoreLabel;
  run_time: string;
}

export interface SpotScoreDetail extends SpotScore {
  factors: Factor[];
  layers: ScoreLayers;
}

export interface SpotRating {
  date: string;
  sun_visible: boolean;
  stars: number;
  photo_path: string | null;
  colourfulness: number | null;
  created_at: string;
  event: SunEvent;
}

export interface NearResult {
  slug: string;
  name: string;
  region: Region;
  state: string;
  lat: number;
  lon: number;
  distance_km: number;
  colour: number;
  p_sun: number;
  confidence: number;
  label: ScoreLabel;
  sunrise: string;
  peak_start: string;
  peak_end: string;
  event: SunEvent;
}

export interface AccuracySummary {
  ratings: number;
  matched: number;
  brier: number | null;
  hit_rate: number | null;
  colour_mae: number | null;
  by_region: Partial<Record<Region, number>>;
  by_event?: Partial<Record<SunEvent, number>>;
}
