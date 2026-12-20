import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { MapClient } from "@/components/MapClient";
import { SkySkeleton } from "@/components/Skeletons";
import { EventSwitch } from "@/components/EventSwitch";
import { parseEvent } from "@/lib/copy";
import { getForecast } from "@/lib/data";
import { addDays, dayLabel, nextEvent, nextEventDate, shortDay } from "@/lib/time";

export const metadata: Metadata = {
  title: "Sunrise & sunset map of India's coast",
  description: "Map of tomorrow's sunrise scores on the east coast and sunset scores on the west coast, beach by beach.",
  alternates: { canonical: "/map" },
};

export default function MapPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  return (
    <>
      <h1 className="sr-only">Sunrise scores on the east coast and sunset scores on the west coast</h1>
      <Suspense fallback={<SkySkeleton className="fixed inset-0 !rounded-none" />}>
        <MapData searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function MapData({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  await connection();
  const now = new Date();
  const event = parseEvent((await searchParams).e) ?? nextEvent(now);
  const first = nextEventDate(now, event);
  const dates = [0, 1, 2].map((i) => addDays(first, i));
  const lists = await Promise.all(dates.map((d) => getForecast(d, event)));
  const forecasts = Object.fromEntries(dates.map((d, i) => [d, lists[i]]));
  const dayNames = dates.map((d) => {
    const l = dayLabel(d, now, event);
    return l === "This morning" || l === "This evening" ? "Today" : l === "Tomorrow" ? l : shortDay(d).split(",")[0];
  });
  return <MapClient dates={dates} dayNames={dayNames} forecasts={forecasts} event={event} switcher={<EventSwitch event={event} path="/map" />} />;
}
