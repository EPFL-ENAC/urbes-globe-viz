import type { CogColorScaleControlConfig, CogColorScaleRegion, ProjectLegend } from "@/config/projects/types";

export type ColorScaleRange = [number, number];
export type ColorScaleMode = "global" | "local" | "custom";
export interface CogMapView {
  center: [number, number];
  zoom: number;
}

export function validColorScaleRange(range: ColorScaleRange): boolean {
  return Number.isFinite(range[0]) && Number.isFinite(range[1]) && range[0] < range[1];
}

// Handle wrapped longitudes and extents crossing the antimeridian.
function containsLongitude(lon: number, west: number, east: number) {
  if (east - west >= 360) return true;
  const wrap = (x: number) => ((x % 360) + 360) % 360;
  return wrap(lon - west) <= wrap(east - west);
}

export function findColorScaleRegion(
  config: CogColorScaleControlConfig | undefined,
  view: CogMapView | null,
): CogColorScaleRegion | undefined {
  if (!config || !view || view.zoom < (config.localMinZoom ?? 8)) return undefined;
  const [lon, lat] = view.center;
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return undefined;
  // First matching region wins; order is part of the project configuration.
  return config.regions.find((region) => {
    const [west, south, east, north] = region.bounds;
    return region.bounds.every(Number.isFinite) && south <= lat && lat <= north &&
      containsLongitude(lon, west, east) && validColorScaleRange(region.range);
  });
}

export function resolveColorScaleRange(
  global: ColorScaleRange,
  mode: ColorScaleMode,
  local: CogColorScaleRegion | undefined,
  custom: ColorScaleRange | null,
): ColorScaleRange {
  if (mode === "local" && local && validColorScaleRange(local.range)) return local.range;
  if (mode === "custom" && custom && validColorScaleRange(custom)) return custom;
  return global;
}

export function makeColorScaleLegend(
  base: ProjectLegend | undefined,
  colors: string[],
  range: ColorScaleRange,
  unit?: string,
): ProjectLegend | undefined {
  if (!colors.length || !validColorScaleRange(range)) return base;
  const [min, max] = range;
  // Use the same dense ramp as the renderer, high to low. Five labels are
  // independent of the palette length, including nonlinear sampled palettes.
  const format = (v: number) => Number(v.toPrecision(4)).toString();
  const stops = Array.from({ length: 5 }, (_, i) => {
    const f = 1 - i / 4;
    return {
      value: (i === 0 ? "≥" : i === 4 ? "≤" : "") + format(min + f * (max - min)),
      color: colors[Math.round(f * (colors.length - 1))]!,
    };
  });
  return {
    ...base,
    gradient: { stops, colors: [...colors].reverse(), unit },
  };
}
