import { Sparkles, Sunrise, Sunset } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { LabelPill, SkySwatch } from "@/components/Score";
import { SkySkeleton } from "@/components/Skeletons";
import { getForecast } from "@/lib/data";
import { forecastOpens, newYearDates } from "@/lib/new-year";
import { SITE_URL } from "@/lib/site";
import { REGION_LABEL, spotsFor, type Spot, type SunEvent } from "@/lib/spots-data";
import { sunInfo } from "@/lib/sun";
import { formatTime, shortDay } from "@/lib/time";
import type { SpotScore } from "@/lib/types";

// The year in the title is fixed at build time; the page body always works out the coming New Year.
const { year: BUILD_YEAR } = newYearDates(new Date("2026-12-21T00:00:00+05:30"));

export const metadata: Metadata = {
  title: `First sunrise of ${BUILD_YEAR} in India: best beaches & exact times`,
  description: `Where to watch the first sunrise of ${BUILD_YEAR} and the last sunset of ${BUILD_YEAR - 1} on India's coast: exact times for Puri, Konark, Chennai, Kanyakumari, Goa, Varkala and 80 more beaches, with a live cloud forecast in the final days.`,
  alternates: { canonical: "/new-year" },
  openGraph: { images: [{ url: "/api/og?spot=kanyakumari", width: 1200, height: 630 }] },
};

export default function NewYearPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 pt-5 sm:px-6 sm:pt-8">
      <Suspense fallback={<SkySkeleton className="h-96 !rounded-[1.75rem]" />}>
        <NewYear />
      </Suspense>
    </div>
  );
}

interface Row {
  spot: Spot;
  time: Date;
  score: SpotScore | undefined;
}

async function rowsFor(event: SunEvent, date: string): Promise<Row[]> {
  const scores = await getForecast(date, event);
  const bySlug = new Map(scores.map((s) => [s.slug, s]));
  const rows = spotsFor(event).map((spot) => ({ spot, time: sunInfo(date, spot.lat, spot.lon, event).sunrise, score: bySlug.get(spot.slug) }));
  // Best forecast first when we have one; otherwise by time (earliest sunrise / latest sunset first).
  return rows.sort((a, b) =>
    a.score && b.score ? b.score.colour - a.score.colour : event === "sunrise" ? a.time.getTime() - b.time.getTime() : b.time.getTime() - a.time.getTime(),
  );
}

async function NewYear() {
  await connection();
  const now = new Date();
  const { year, lastSunset, firstSunrise } = newYearDates(now);
  const [sunsets, sunrises] = await Promise.all([rowsFor("sunset", lastSunset), rowsFor("sunrise", firstSunrise)]);

  const earliest = [...sunrises].sort((a, b) => a.time.getTime() - b.time.getTime())[0];
  const latest = [...sunsets].sort((a, b) => b.time.getTime() - a.time.getTime())[0];
  const daysLeft = Math.max(0, Math.ceil((new Date(`${firstSunrise}T00:00:00+05:30`).getTime() - now.getTime()) / 86_400_000));
  const kkRise = sunrises.find((r) => r.spot.slug === "kanyakumari");
  const kkSet = sunsets.find((r) => r.spot.slug === "kanyakumari-sunset");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: `First sunrise of ${year} in India: best beaches & exact times`,
    url: `${SITE_URL}/new-year`,
    about: [`New Year ${year}`, "sunrise", "sunset", "India beaches"],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className="on-sky relative isolate overflow-hidden rounded-[2rem] border border-white/10 p-6 sm:p-8" style={{ background: "linear-gradient(180deg,#1b1240 0%,#5b2a6e 45%,#d4577f 75%,#ffb067 100%)" }}>
        <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-snow/75">
          <Sparkles size={14} aria-hidden /> New Year {year} · {daysLeft > 0 ? `${daysLeft} day${daysLeft === 1 ? "" : "s"} to go` : "Happy New Year"}
        </p>
        <h1 className="mt-2 font-display text-3xl leading-tight text-snow sm:text-5xl">
          Watch the last sunset of {year - 1} and the first sunrise of {year}
        </h1>
        <p className="mt-3 max-w-xl text-snow/85">
          Exact times for every beach on India&apos;s coast: sunsets over the Arabian Sea on {shortDay(lastSunset)}, sunrises over the Bay of
          Bengal on {shortDay(firstSunrise)}. Cloud forecasts appear here from {shortDay(forecastOpens(lastSunset))}.
        </p>
        <dl className="mt-6 grid gap-3 sm:grid-cols-3">
          <Fact term="Earliest first sunrise" value={`${formatTime(earliest.time)} · ${earliest.spot.name}`} />
          <Fact term={`Latest sunset of ${year - 1}`} value={`${formatTime(latest.time)} · ${latest.spot.name}`} />
          {kkRise && kkSet && <Fact term="Kanyakumari, both" value={`${formatTime(kkSet.time)} sunset · ${formatTime(kkRise.time)} sunrise`} />}
        </dl>
      </header>

      <Section event="sunrise" date={firstSunrise} rows={sunrises} title={`First sunrise of ${year}`} sub={`${shortDay(firstSunrise)} · east coast, ${sunrises.length} beaches`} />
      <Section event="sunset" date={lastSunset} rows={sunsets} title={`Last sunset of ${year - 1}`} sub={`${shortDay(lastSunset)} · west coast, ${sunsets.length} beaches`} />

      <section className="rounded-[1.75rem] border border-white/8 bg-ink-900/70 p-5 text-sm leading-relaxed text-mist-300">
        <h2 className="mb-2 font-display text-xl text-mist-100">Tips for New Year at the beach</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Kanyakumari, Puri, Konark (Chandrabhaga), Marina in Chennai, Juhu and the North Goa beaches get very crowded. Arrive 45–60 minutes
            early for a spot at the water&apos;s edge.
          </li>
          <li>The sky is often most colourful 10–20 minutes before sunrise and just after sunset, so don&apos;t leave the moment the sun moves.</li>
          <li>
            Kanyakumari is the one place where you can watch the year&apos;s last sunset from the Sunset Point and its first sunrise from the
            Sunrise Point.
          </li>
          <li>Check back on {shortDay(forecastOpens(firstSunrise))}: that&apos;s when the cloud forecast for New Year&apos;s morning arrives, and it updates three times a day.</li>
          <li>Winter haze is heavy in West Bengal and Odisha. If those scores are low, the Andhra and Tamil Nadu coast is often clearer.</li>
        </ul>
      </section>
    </>
  );
}

function Fact({ term, value }: { term: string; value: string }) {
  return (
    <div className="rounded-2xl bg-black/25 p-3 text-snow backdrop-blur">
      <dt className="text-[11px] uppercase tracking-wider text-snow/65">{term}</dt>
      <dd className="mt-0.5 text-sm">{value}</dd>
    </div>
  );
}

function Section({ event, date, rows, title, sub }: { event: SunEvent; date: string; rows: Row[]; title: string; sub: string }) {
  const scored = rows.some((r) => r.score);
  const Icon = event === "sunrise" ? Sunrise : Sunset;
  return (
    <section aria-labelledby={`${event}-title`} className="rounded-[1.75rem] border border-white/8 bg-ink-900/60 p-4 sm:p-5">
      <header className="mb-3 flex items-start justify-between gap-3 px-1">
        <div>
          <h2 id={`${event}-title`} className="flex items-center gap-2 font-display text-2xl">
            <Icon size={20} aria-hidden className="text-ember" /> {title}
          </h2>
          <p className="text-xs text-mist-400">{sub}</p>
        </div>
        <Link href={`/?e=${event}`} className="shrink-0 text-sm text-ember underline-offset-4 hover:underline">
          Today&apos;s {event}s →
        </Link>
      </header>
      <p className="mb-2 px-1 text-xs text-mist-400">
        {scored
          ? "Sorted by forecast colour score."
          : `Sorted by time. Cloud forecasts for ${shortDay(date)} appear from ${shortDay(forecastOpens(date))}.`}
      </p>
      <ol className="flex flex-col divide-y divide-white/5">
        {rows.map(({ spot, time, score }) => (
          <li key={spot.slug}>
            <Link href={`/spot/${spot.slug}`} className="flex items-center gap-3 rounded-xl px-1 py-2.5 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-sun">
              {score ? <SkySwatch score={score.colour} className="size-9 shrink-0 rounded-xl" /> : <span aria-hidden className="size-9 shrink-0 rounded-xl bg-white/5" />}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{spot.name}</p>
                <p className="text-xs text-mist-400">{REGION_LABEL[spot.region].includes(spot.state) ? REGION_LABEL[spot.region] : spot.state}</p>
              </div>
              {score && (
                <span className="flex items-center gap-2">
                  <span className="tabular text-sm">{score.colour}</span>
                  <LabelPill label={score.label} />
                </span>
              )}
              <span className="tabular w-[4.5rem] shrink-0 text-right font-mono text-sm text-mist-100">{formatTime(time)}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
