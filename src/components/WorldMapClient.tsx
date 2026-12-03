"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type MapCountry = { code: string; name: string; d: string; count: number };

export function WorldMapClient({
  countries,
  width,
  height,
  countsAvailable,
}: {
  countries: MapCountry[];
  width: number;
  height: number;
  countsAvailable: boolean;
}) {
  const router = useRouter();
  const [hover, setHover] = useState<MapCountry | null>(null);
  const go = (c: MapCountry) => router.push(`/search?country=${c.code}`);

  const label = (c: MapCountry) =>
    countsAvailable ? `${c.name}: ${c.count} published ${c.count === 1 ? "opportunity" : "opportunities"}` : c.name;

  return (
    <figure className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="group"
        aria-label="World map. Select a country to filter opportunities. A country list follows for keyboard and screen-reader use."
        className="w-full rounded-3xl bg-navy"
      >
        {countries.map((c) => {
          const active = c.count > 0;
          return (
            <path
              key={c.code}
              d={c.d}
              onClick={() => go(c)}
              onMouseEnter={() => setHover(c)}
              onMouseLeave={() => setHover(null)}
              // Only countries with records are keyboard stops; every country is still clickable
              // and the select below reaches all of them.
              tabIndex={active ? 0 : -1}
              role={active ? "link" : undefined}
              aria-label={active ? label(c) : undefined}
              onFocus={() => setHover(c)}
              onBlur={() => setHover(null)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), go(c))}
              className={`cursor-pointer stroke-navy transition-colors ${
                active ? "fill-teal hover:fill-gold" : "fill-warm/20 hover:fill-warm/40"
              }`}
              strokeWidth={0.5}
            />
          );
        })}
      </svg>
      <figcaption className="mt-2 min-h-6 text-sm text-navy/70" aria-live="polite">
        {hover ? label(hover) : "Highlighted countries have published opportunities. Select any country to filter — you can remove the filter at any time."}
      </figcaption>
    </figure>
  );
}
