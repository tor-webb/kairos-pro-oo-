import { feature } from "topojson-client";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import type { Topology, GeometryCollection } from "topojson-specification";
import worldData from "world-atlas/countries-110m.json";
import { numericToAlpha2, countryName } from "@/lib/geo";
import { WorldMapClient, type MapCountry } from "./WorldMapClient";

const W = 960;
const H = 500;

// Geometry is projected on the server once per request; the client only handles interaction.
function buildCountries(counts: Record<string, number>): MapCountry[] {
  const topo = worldData as unknown as Topology;
  const fc = feature(topo, topo.objects.countries as GeometryCollection);
  const projection = geoNaturalEarth1().fitSize([W, H], { type: "Sphere" });
  const path = geoPath(projection);
  const out: MapCountry[] = [];
  for (const f of fc.features) {
    const code = f.id != null ? numericToAlpha2(String(f.id).padStart(3, "0")) : undefined;
    const d = path(f);
    if (!code || !d) continue;
    out.push({ code, name: countryName(code), d, count: counts[code] ?? 0 });
  }
  return out;
}

export function WorldMap({ counts, available }: { counts: Record<string, number>; available: boolean }) {
  const countries = buildCountries(counts);
  return <WorldMapClient countries={countries} width={W} height={H} countsAvailable={available} />;
}
