import { getSpotForecast, getSpotRatings } from "@/lib/data";
import { SPOTS_BY_SLUG } from "@/lib/spots-data";
import { nextEventDate } from "@/lib/time";

/** GET /api/spots/{slug} — 3-day detail with layer breakdown and recent ratings. */
export async function GET(_request: Request, ctx: RouteContext<"/api/spots/[slug]">) {
  const { slug } = await ctx.params;
  const spot = SPOTS_BY_SLUG.get(slug);
  if (!spot) return Response.json({ error: "unknown spot" }, { status: 404 });
  const event = SPOTS_BY_SLUG.get(slug)?.events[0] ?? "sunrise";
  const [days, ratings] = await Promise.all([getSpotForecast(slug, nextEventDate(new Date(), event), event), getSpotRatings(slug)]);
  return Response.json({ spot, days, ratings });
}
