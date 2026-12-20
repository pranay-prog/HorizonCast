import { Sunrise, Sunset } from "lucide-react";
import Link from "next/link";
import type { SunEvent } from "@/lib/spots-data";

const OPTIONS: { event: SunEvent; label: string; coast: string; Icon: typeof Sunrise }[] = [
  { event: "sunrise", label: "Sunrise", coast: "East", Icon: Sunrise },
  { event: "sunset", label: "Sunset", coast: "West", Icon: Sunset },
];

/** Segmented control: east coast sunrises or west coast sunsets. Navigates with `?e=`. */
export function EventSwitch({ event, path, className = "" }: { event: SunEvent; path: string; className?: string }) {
  return (
    <nav aria-label="Sunrise or sunset" className={`inline-flex rounded-full border border-white/10 bg-ink-900/70 p-1 text-sm ${className}`}>
      {OPTIONS.map(({ event: e, label, coast, Icon }) => {
        const active = e === event;
        return (
          <Link
            key={e}
            href={`${path}?e=${e}`}
            scroll={false}
            aria-current={active ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 transition focus-visible:outline-2 focus-visible:outline-sun ${
              active ? "bg-sun text-night font-medium shadow" : "text-mist-300 hover:text-mist-100"
            }`}
          >
            <Icon size={15} aria-hidden />
            {label}
            <span className={active ? "text-night/70" : "text-mist-400"}>· {coast}</span>
          </Link>
        );
      })}
    </nav>
  );
}
