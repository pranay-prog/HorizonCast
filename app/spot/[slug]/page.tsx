import { ChevronLeft, Info, MapPin, TriangleExclamationPoint } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { RateButton } from "@/components/RateSheet";
import { SaveButton } from "@/components/SaveButton";
import { SkySkeleton } from "@/components/Skeletons";
import { Card, SpotView } from "@/components/SpotView";
import { getSpotForecast, getSpotRatings } from "@/lib/data";
import { compass } from "@/lib/palette";
import { REGION_LABEL, SPOTS, SPOTS_BY_SLUG, type Spot } from "@/lib/spots-data";
import { photoUrl } from "@/lib/supabase";
import { EVENT_COPY } from "@/lib/copy";
import { SITE_URL } from "@/lib/site";
import { sunInfo } from "@/lib/sun";
import { addDays, dayLabel, formatTime, istDate, istHour, nextEventDate, shortDay } from "@/lib/time";

/** Kanyakumari has a sunrise point and a sunset point: link them to each other. */
const TWIN: Record<string, { slug: string; text: string }> = {
  kanyakumari: { slug: "kanyakumari-sunset", text: "Also see the sunset from Kanyakumari" },
  "kanyakumari-sunset": { slug: "kanyakumari", text: "Also see the sunrise from Kanyakumari" },
};

export function generateStaticParams() {
  return SPOTS.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/spot/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const spot = SPOTS_BY_SLUG.get(slug);
  if (!spot) return {};
  const ev = spot.events[0];
  const place = spot.name.replace(/ (Sunrise|Sunset) Point$/, "");
  return {
    title: `${place} ${ev} time today & forecast`,
    description:
      ev === "sunset"
        ? `Sunset time at ${spot.name}, ${spot.state} today and tomorrow, and how good it will be: chance of seeing the sun, colour score and when to arrive. Updated 3 times a day.`
        : `Sunrise time at ${spot.name}, ${spot.state} today and tomorrow, and whether it's worth waking up for: chance of seeing the sun, colour score and when to arrive. Updated 3 times a day.`,
    alternates: { canonical: `/spot/${slug}` },
    openGraph: { images: [{ url: `/api/og?spot=${slug}`, width: 1200, height: 630 }] },
  };
}

export default function SpotPage({ params }: PageProps<"/spot/[slug]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 pt-5 sm:px-6 sm:pt-8">
          <div className="h-14" />
          <SkySkeleton className="h-96" />
        </div>
      }
    >
      <SpotBody params={params} />
    </Suspense>
  );
}

async function SpotBody({ params }: { params: PageProps<"/spot/[slug]">["params"] }) {
  const { slug } = await params;
  const spot = SPOTS_BY_SLUG.get(slug);
  if (!spot) notFound();

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 pt-5 sm:px-6 sm:pt-8">
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2">
          <Link href={spot.events[0] === "sunset" ? "/?e=sunset" : "/?e=sunrise"} aria-label="Back" className="mt-1 rounded-full p-1.5 text-mist-300 hover:bg-white/5">
            <ChevronLeft size={20} />
          </Link>
          <div>
            <h1 className="font-display text-3xl leading-tight sm:text-4xl">{spot.name}</h1>
            <p className="text-sm text-mist-400">
              {EVENT_COPY[spot.events[0]].name} ·{" "}
              {REGION_LABEL[spot.region].includes(spot.state) ? REGION_LABEL[spot.region] : `${spot.state} · ${REGION_LABEL[spot.region]}`}
            </p>
            {TWIN[spot.slug] && (
              <Link href={`/spot/${TWIN[spot.slug].slug}`} className="mt-1 inline-block text-sm text-ember underline-offset-4 hover:underline">
                {TWIN[spot.slug].text} →
              </Link>
            )}
          </div>
        </div>
        <SaveButton slug={spot.slug} name={spot.name} />
      </header>

      <script
        type="application/ld+json"
        // Structured data so search engines know this is a beach with a location.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(beachJsonLd(spot)).replace(/</g, "\\u003c") }}
      />

      <Suspense fallback={<SkySkeleton className="h-96" />}>
        <Forecast spot={spot} />
      </Suspense>

      <Suspense fallback={null}>
        <SunTimes spot={spot} />
      </Suspense>

      <div className="grid gap-5 lg:grid-cols-2">
        <AboutCard spot={spot} />
        <Suspense fallback={<SkySkeleton className="h-48 !rounded-[1.75rem]" />}>
          <Community spot={spot} />
        </Suspense>
      </div>
    </div>
  );
}

async function Forecast({ spot }: { spot: Spot }) {
  await connection();
  const now = new Date();
  const event = spot.events[0];
  const days = await getSpotForecast(spot.slug, nextEventDate(now, event), event);
  if (!days.length) {
    return <p className="rounded-3xl border border-white/10 bg-ink-900 p-6 text-mist-300">No forecast for this spot yet. It appears after the next forecast run.</p>;
  }
  const dayNames = days.map((d) => {
    const l = dayLabel(d.target_date, now, event);
    return l === "This morning" || l === "This evening" ? "Today" : l === "Tomorrow" ? l : shortDay(d.target_date);
  });
  return <SpotView days={days} dayNames={dayNames} />;
}

function beachJsonLd(spot: Spot) {
  const ev = spot.events[0];
  return {
    "@context": "https://schema.org",
    "@type": ["Beach", "TouristAttraction"],
    name: spot.name,
    description: `${EVENT_COPY[ev].name} viewpoint on India's ${EVENT_COPY[ev].side} coast, facing ${spot.facingAz}° ${compass(spot.facingAz)} over the ${EVENT_COPY[ev].sea}.`,
    url: `${SITE_URL}/spot/${spot.slug}`,
    geo: { "@type": "GeoCoordinates", latitude: spot.lat, longitude: spot.lon },
    address: { "@type": "PostalAddress", addressRegion: spot.state, addressCountry: "IN" },
    isAccessibleForFree: true,
  };
}

/** Plain-text answers to "what time is sunrise/sunset at X today?" for the next three days. */
async function SunTimes({ spot }: { spot: Spot }) {
  await connection();
  const now = new Date();
  const ev = spot.events[0];
  const copy = EVENT_COPY[ev];
  const first = nextEventDate(now, ev);
  const days = [0, 1, 2].map((i) => {
    const date = addDays(first, i);
    return { date, sun: sunInfo(date, spot.lat, spot.lon, ev) };
  });
  const [d0] = days;
  const label = (date: string) => {
    const l = dayLabel(date, now, ev);
    return l === "This morning" || l === "This evening" ? "Today" : l;
  };
  return (
    <Card title={`${copy.name} times at ${spot.name}`}>
      <p className="text-sm leading-relaxed text-mist-300">
        {label(d0.date)}&apos;s {copy.lower} at {spot.name} is at <b className="text-mist-100">{formatTime(d0.sun.sunrise)}</b>{" "}
        ({shortDay(d0.date)}), in the direction {Math.round(d0.sun.azimuth)}° {compass(d0.sun.azimuth)}.{" "}
        {ev === "sunset"
          ? `Golden hour starts around ${formatTime(d0.sun.goldenEnd)}, and the sky keeps its colour until civil dusk at ${formatTime(d0.sun.civilDawn)}.`
          : `The sky starts to colour from civil dawn at ${formatTime(d0.sun.civilDawn)}, and golden light lasts until about ${formatTime(d0.sun.goldenEnd)}.`}
      </p>
      <table className="mt-4 w-full text-sm">
        <thead>
          <tr className="text-left text-xs uppercase tracking-wider text-mist-400">
            <th className="pb-2 font-normal">Day</th>
            <th className="pb-2 font-normal">{copy.twilight}</th>
            <th className="pb-2 font-normal">{copy.name}</th>
            <th className="pb-2 font-normal">{ev === "sunset" ? "Golden hour from" : "Golden hour until"}</th>
          </tr>
        </thead>
        <tbody className="tabular font-mono">
          {days.map(({ date, sun }) => (
            <tr key={date} className="border-t border-white/5">
              <td className="py-2 font-sans">{label(date) === "Tomorrow" || label(date) === "Today" ? label(date) : shortDay(date)}</td>
              <td className="py-2">{formatTime(sun.civilDawn)}</td>
              <td className="py-2 text-mist-100">{formatTime(sun.sunrise)}</td>
              <td className="py-2">{formatTime(sun.goldenEnd)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function AboutCard({ spot }: { spot: Spot }) {
  return (
    <Card title="About this spot">
      <dl className="flex flex-col gap-3 text-sm">
        <div className="flex gap-3">
          <dt className="w-24 shrink-0 text-mist-400">Faces</dt>
          <dd>
            {spot.facingAz}° {compass(spot.facingAz)} (open sea horizon)
          </dd>
        </div>
        {spot.notes && (
          <div className="flex gap-3">
            <dt className="w-24 shrink-0 text-mist-400">Notes</dt>
            <dd>{spot.notes}</dd>
          </div>
        )}
        {spot.horizonNote && (
          <div className="flex gap-3">
            <dt className="w-24 shrink-0 text-mist-400">Horizon</dt>
            <dd className="flex items-start gap-1.5">
              <Info size={15} className="mt-0.5 shrink-0 text-lavender" aria-hidden />
              {spot.horizonNote}
            </dd>
          </div>
        )}
        {spot.safetyNote && (
          <div className="flex gap-3">
            <dt className="w-24 shrink-0 text-mist-400">Safety</dt>
            <dd className="flex items-start gap-1.5">
              <TriangleExclamationPoint size={15} className="mt-0.5 shrink-0 text-warn" aria-hidden />
              {spot.safetyNote}
            </dd>
          </div>
        )}
      </dl>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${spot.lat},${spot.lon}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm hover:bg-white/10"
        >
          <MapPin size={16} aria-hidden /> Directions
        </a>
        {!spot.verified && <span className="text-xs text-mist-400">Location not yet verified on the ground</span>}
      </div>
    </Card>
  );
}

async function Community({ spot }: { spot: Spot }) {
  await connection();
  const now = new Date();
  const today = istDate(now);
  const event = spot.events[0];
  // You can rate once the event has happened: from 5 AM for a sunrise, 6 PM for a sunset.
  const rateDate = istHour(now) >= (event === "sunset" ? 18 : 5) ? today : addDays(today, -1);
  const ratings = await getSpotRatings(spot.slug);
  const photos = ratings.filter((r) => r.photo_path);

  return (
    <Card title="From people who were there">
      <div className="flex flex-col gap-4">
        {ratings.length === 0 ? (
          <p className="text-sm text-mist-300">No reports yet. Be the first: every rating trains the forecast.</p>
        ) : (
          <>
            {photos.length > 0 && (
              <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
                {photos.map((r) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={r.photo_path}
                    src={photoUrl(r.photo_path!)}
                    alt={`${EVENT_COPY[event].name} at ${spot.name} on ${shortDay(r.date)}, rated ${r.stars} of 5`}
                    className="h-28 w-36 shrink-0 rounded-2xl object-cover"
                    loading="lazy"
                  />
                ))}
              </div>
            )}
            <ul className="flex flex-col divide-y divide-white/5 text-sm">
              {ratings.slice(0, 6).map((r) => (
                <li key={r.created_at} className="flex items-center justify-between py-2">
                  <span className="text-mist-300">{shortDay(r.date)}</span>
                  <span>{r.sun_visible ? "Sun seen" : "Sun hidden"}</span>
                  <span aria-label={`${r.stars} of 5`} className="tracking-widest text-ember">
                    {"●".repeat(r.stars)}
                    <span className="text-white/15">{"●".repeat(5 - r.stars)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="flex flex-col gap-2 rounded-2xl bg-white/[0.03] p-4">
          <p className="text-sm text-mist-300">{EVENT_COPY[event].rateQuestion.replace("{name}", spot.name)}</p>
          <RateButton slug={spot.slug} name={spot.name} date={rateDate} event={event} />
        </div>
      </div>
    </Card>
  );
}
