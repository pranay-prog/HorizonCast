import { getForecast } from "@/lib/data";
import { parseEvent } from "@/lib/copy";
import { nextEventDate } from "@/lib/time";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** GET /api/forecast?date=YYYY-MM-DD&event=sunrise|sunset — every spot's score for one sunrise or sunset. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const param = q.get("date");
  const event = parseEvent(q.get("event")) ?? "sunrise";
  if (param && !DATE_RE.test(param)) return Response.json({ error: "date must be YYYY-MM-DD" }, { status: 400 });
  const date = param ?? nextEventDate(new Date(), event);
  const spots = await getForecast(date, event);
  return Response.json({ date, event, spots });
}
