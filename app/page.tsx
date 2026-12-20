import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { HomeHero } from "@/components/HomeHero";
import { HomeSkeleton } from "@/components/Skeletons";
import { RailCard, RegionSummary } from "@/components/SpotCards";
import { EventSwitch } from "@/components/EventSwitch";
import { EVENT_COPY, parseEvent } from "@/lib/copy";
import { getForecast } from "@/lib/data";
import { newYearDates, showNewYearBanner } from "@/lib/new-year";
import Link from "next/link";
import { REGIONS_FOR, type SunEvent } from "@/lib/spots-data";
import { isStale, nextUpdate, scheduleText } from "@/lib/sync";
import { dayLabel, formatTime, nextEvent, nextEventDate, shortDay } from "@/lib/time";

export const metadata: Metadata = {
  description:
    "Sunrise time and forecast for 48 east coast beaches and sunset time and forecast for 38 west coast beaches in India: will you see the sun, how colourful will it be, and when to arrive.",
  alternates: { canonical: "/" },
};

export default function Home({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 pt-5 sm:px-6 sm:pt-8">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span aria-hidden className="relative size-7 overflow-hidden rounded-full bg-gradient-to-b from-magenta to-ember">
            <span className="absolute inset-x-0 bottom-0 h-1/2 bg-ink-950/80" />
          </span>
          <span className="font-display text-lg tracking-tight">Golden Coast</span>
        </div>
        <p className="hidden text-sm text-mist-400 sm:block">Sunrises in the east · sunsets in the west</p>
      </header>
      <h1 className="sr-only">Sunrise and sunset forecasts for India&apos;s beaches</h1>
      <Suspense fallback={<HomeSkeleton />}>
        <HomeContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function HomeContent({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  await connection();
  const now = new Date();
  const event: SunEvent = parseEvent((await searchParams).e) ?? nextEvent(now);
  const copy = EVENT_COPY[event];
  const date = nextEventDate(now, event);
  const spots = await getForecast(date, event);
  const ny = showNewYearBanner(now) ? newYearDates(now) : null;
  const switcher = (
    <>
      {ny && (
        <Link
          href="/new-year"
          className="flex items-center justify-between gap-3 rounded-2xl border border-ember/30 bg-gradient-to-r from-magenta/20 to-ember/20 px-4 py-3 text-sm transition hover:from-magenta/30 hover:to-ember/30 focus-visible:outline-2 focus-visible:outline-sun"
        >
          <span>
            <b className="font-medium text-mist-100">New Year {ny.year}:</b> where to watch the last sunset and first sunrise
          </span>
          <span aria-hidden className="text-ember">→</span>
        </Link>
      )}
      <EventSwitch event={event} path="/" className="self-start" />
    </>
  );

  if (!spots.length) {
    return (
      <div className="flex flex-col gap-4">
        {switcher}
      <div className="rounded-3xl border border-white/10 bg-ink-900 p-8 text-center">
        <p className="font-display text-2xl">No {copy.lower} forecast yet for {shortDay(date)}</p>
        <p className="mt-2 text-mist-300">The {copy.lower} forecast updates by itself at {scheduleText(event)} IST. The next update is at {formatTime(nextUpdate(now, event))}.</p>
      </div>
      </div>
    );
  }

  const ranked = [...spots].sort((a, b) => b.colour - a.colour);
  const regions = REGIONS_FOR[event];
  const dayText = `${dayLabel(date, now, event)} · ${copy.name} · ${shortDay(date)}`;
  const lastRun = spots.reduce((a, s) => (s.run_time > a ? s.run_time : a), spots[0].run_time);
  const updated = formatTime(lastRun);
  const stale = isStale(lastRun, now, event);

  return (
    <>
      {switcher}
      <HomeHero spots={spots} dayText={dayText} event={event} />

      <section aria-labelledby="best-title" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 id="best-title" className="font-display text-2xl">
            Best {copy.lower}s on the {copy.side} coast
          </h2>
          <span className={`text-right text-xs ${stale ? "text-ember" : "text-mist-400"}`}>
            {stale ? `Forecast is late · last updated ${updated}` : `Updated ${updated} · next ${formatTime(nextUpdate(now, event))}`}
          </span>
        </div>
        <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6">
          {ranked.slice(0, 10).map((s, i) => (
            <RailCard key={s.slug} s={s} rank={i + 1} />
          ))}
        </div>
      </section>

      <section aria-labelledby="regions-title" className="flex flex-col gap-3">
        <h2 id="regions-title" className="font-display text-2xl">
          Every {copy.side} coast beach, north to south
        </h2>
        <div className="grid gap-4 lg:grid-cols-3">
          {regions.map((r) => (
            <RegionSummary key={r} region={r} spots={spots.filter((s) => s.region === r)} />
          ))}
        </div>
      </section>

      <footer className="pb-4 pt-2 text-center text-xs text-mist-400">
        Forecasts from ECMWF, GFS and ICON via Open-Meteo, haze from CAMS. Scores are a model, not a promise.
      </footer>
    </>
  );
}
