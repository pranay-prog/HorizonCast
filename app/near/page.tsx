import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { NearMe } from "@/components/NearMe";
import { SkySkeleton } from "@/components/Skeletons";
import { EventSwitch } from "@/components/EventSwitch";
import { parseEvent } from "@/lib/copy";
import { addDays, dayLabel, nextEvent, nextEventDate, shortDay } from "@/lib/time";

export const metadata: Metadata = {
  title: "Best sunrise or sunset near me",
  description: "Find the best sunrise or sunset beach within driving distance of Mumbai, Goa, Bengaluru, Kochi, Chennai, Kolkata and more, and when to leave.",
  alternates: { canonical: "/near" },
};

export default function NearPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 pt-5 sm:px-6 sm:pt-8">
      <header>
        <h1 className="font-display text-3xl sm:text-4xl">Where should I go?</h1>
        <p className="mt-1 text-mist-300">The best sunrise or sunset within driving distance, and when to leave.</p>
      </header>
      <Suspense fallback={<SkySkeleton className="h-40 !rounded-[1.75rem]" />}>
        <NearData searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function NearData({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  await connection();
  const now = new Date();
  const event = parseEvent((await searchParams).e) ?? nextEvent(now);
  const first = nextEventDate(now, event);
  const dates = [0, 1, 2].map((i) => addDays(first, i));
  const dayNames = dates.map((d) => {
    const l = dayLabel(d, now, event);
    return l === "This morning" || l === "This evening" ? "Today" : l === "Tomorrow" ? l : shortDay(d).split(",")[0];
  });
  return (
    <>
      <EventSwitch event={event} path="/near" className="self-start" />
      <NearMe key={event} dates={dates} dayNames={dayNames} event={event} />
    </>
  );
}
