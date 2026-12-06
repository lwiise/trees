import type {
  ExpressionSpecification,
  LayerSpecification,
  SourceSpecification,
  StyleSpecification,
} from "maplibre-gl";

/**
 * "Emerald night atlas": the map style for the case study section.
 *
 * Everything green lives in MAP_PALETTE. Land is kept clearly lighter than
 * water so the continents still read on a washed-out projector.
 *
 * Data: OpenFreeMap vector tiles (OpenMapTiles schema), with a bundled
 * Natural Earth land layer underneath so the continents are there before the
 * tiles arrive, or if they never do.
 */

export const MAP_PALETTE = {
  /** Ocean, lakes, rivers. The darkest tone on the map. */
  water: "#0c1d16",
  /** Bare land. */
  land: "#2a4b38",
  /** Thin lighter line where land meets sea. */
  coast: "#5d8068",
  /** Woods and forest (visible when zoomed in). */
  wood: "#2f5a3f",
  /** Grass, scrub, meadow. */
  grass: "#2e5239",
  /** Sand and desert, a muted olive. */
  sand: "#414f33",
  /** Bare rock. */
  rock: "#35493b",
  /** Wetland and mangrove. */
  wetland: "#27503f",
  /** Ice sheets and glaciers. */
  ice: "#7d998a",
  /** National parks and reserves, a slightly deeper living green. */
  park: "#33613f",
  /** Country borders (sage). Opacity is set on the layer. */
  border: "#a9bd98",
  /** Latitude and longitude lines. */
  graticule: "#a9bd98",
  /** Roads, barely there. */
  road: "#a9bd98",
  /** Country names. */
  labelCountry: "#a9bd98",
  /** City and town names (mist). */
  labelCity: "#dbe5d0",
  /** Ocean and sea names, dim. */
  labelWater: "#56796a",
  /** Halo behind every label. */
  halo: "#0e2018",
} as const;

export const TILEJSON_URL = "https://tiles.openfreemap.org/planet";
export const GLYPHS_URL = "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";
export const LAND_URL = "/geo/land.json";

export const MAP_ATTRIBUTION =
  '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> ' +
  '<a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">&copy; OpenMapTiles</a> ' +
  'Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors';

/**
 * Below this zoom the bundled land layer draws the continents, above it the
 * vector tiles do. While no tile has ever loaded, the map is not allowed to
 * zoom past it (see MapSection), so there is always land on screen.
 */
export const LAND_HANDOVER_ZOOM = 4.9;

export const VECTOR_SOURCE = "omt";
export const LAND_SOURCE = "fm-land";
const GRATICULE_SOURCE = "fm-graticule";
const PIN_SOURCE = "fm-pins";

const FONT_REGULAR = ["Noto Sans Regular"];
const FONT_BOLD = ["Noto Sans Bold"];
const FONT_ITALIC = ["Noto Sans Italic"];

/** English first, then whatever Latin-script name the tile has. */
const NAME_EN: ExpressionSpecification = [
  "coalesce",
  ["get", "name_en"],
  ["get", "name:en"],
  ["get", "name:latin"],
  ["get", "name"],
];

const isPolygon: ExpressionSpecification = ["match", ["geometry-type"], ["Polygon", "MultiPolygon"], true, false];
const isLine: ExpressionSpecification = ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false];
const isPoint: ExpressionSpecification = ["match", ["geometry-type"], ["Point", "MultiPoint"], true, false];

/** Lines of latitude and longitude every `step` degrees, as one small GeoJSON object. */
function graticule(step: number): GeoJSON.FeatureCollection {
  const lines: number[][][] = [];
  for (let lng = -180; lng < 180; lng += step) {
    const line: number[][] = [];
    for (let lat = -80; lat <= 80; lat += 5) line.push([lng, lat]);
    lines.push(line);
  }
  for (let lat = -90 + step; lat < 90; lat += step) {
    if (Math.abs(lat) > 80) continue;
    const line: number[][] = [];
    for (let lng = -180; lng <= 180; lng += 5) line.push([lng, lat]);
    lines.push(line);
  }
  return {
    type: "FeatureCollection",
    features: [{ type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: lines } }],
  };
}

export type MapStyleOptions = {
  /**
   * A known tile URL template, when the page already resolved the TileJSON (or
   * remembered it from an earlier visit). Without it MapLibre fetches the
   * TileJSON itself.
   */
  tiles?: string | null;
  /** Where the pins sit, as [longitude, latitude]. Map labels keep clear of these spots. */
  pins?: [number, number][];
};

export function buildMapStyle({ tiles, pins = [] }: MapStyleOptions = {}): StyleSpecification {
  const P = MAP_PALETTE;

  const pinPoints: GeoJSON.FeatureCollection = {
    type: "FeatureCollection",
    features: pins.map((coordinates) => ({
      type: "Feature",
      properties: {},
      geometry: { type: "Point", coordinates },
    })),
  };

  const vectorSource: SourceSpecification = tiles
    ? { type: "vector", tiles: [tiles], minzoom: 0, maxzoom: 14, attribution: MAP_ATTRIBUTION }
    : { type: "vector", url: TILEJSON_URL, attribution: MAP_ATTRIBUTION };

  const countryLabels = (id: string, which: ExpressionSpecification, mayShift: boolean): LayerSpecification => ({
    id,
    type: "symbol",
    source: VECTOR_SOURCE,
    "source-layer": "place",
    maxzoom: 8,
    filter: [
      "all",
      isPoint,
      ["==", ["get", "class"], "country"],
      which,
      // The biggest names first; smaller countries join as you zoom in.
      ["<=", ["coalesce", ["get", "rank"], 6], ["step", ["zoom"], 2, 3, 3, 4, 6]],
    ],
    layout: {
      "text-field": NAME_EN,
      "text-font": FONT_BOLD,
      "text-transform": "uppercase",
      "text-letter-spacing": 0.18,
      "text-size": ["interpolate", ["linear"], ["zoom"], 1, 9, 3, 10, 5, 12, 7, 14],
      "text-max-width": 7,
      "text-line-height": 1.3,
      // Generous air between names when the whole globe is in view.
      "text-padding": ["interpolate", ["linear"], ["zoom"], 1, 22, 2.6, 17, 4, 8, 6, 4],
      "symbol-sort-key": ["coalesce", ["get", "rank"], 6],
      ...(mayShift
        ? {
            "text-variable-anchor": ["center", "top", "bottom", "left", "right"],
            "text-radial-offset": 0.35,
            "text-justify": "auto",
          }
        : {}),
    },
    paint: {
      "text-color": P.labelCountry,
      "text-opacity": ["interpolate", ["linear"], ["zoom"], 0.6, 0, 1.2, 0.92, 7, 0.92, 8, 0],
      "text-halo-color": P.halo,
      "text-halo-width": 1.3,
      "text-halo-blur": 0.4,
    },
  });

  const layers: LayerSpecification[] = [
    /* ---------- The sphere ---------- */
    {
      id: "ocean",
      type: "background",
      paint: {
        // Sea colour while the bundled land draws the continents; land colour
        // once the tiles take over and water is painted on top instead.
        "background-color": ["step", ["zoom"], P.water, LAND_HANDOVER_ZOOM, P.land],
      },
    },

    /* ---------- Bundled land (works with no network) ---------- */
    {
      // A hairline of coast colour that peeks out around the land drawn above it.
      id: "land-coast",
      type: "line",
      source: LAND_SOURCE,
      maxzoom: LAND_HANDOVER_ZOOM,
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": P.coast,
        "line-width": ["interpolate", ["linear"], ["zoom"], 0, 2.6, 2, 3.4, 4.9, 4],
        "line-opacity": ["interpolate", ["linear"], ["zoom"], 0, 0.55, 2, 0.75],
      },
    },
    {
      id: "land",
      type: "fill",
      source: LAND_SOURCE,
      maxzoom: LAND_HANDOVER_ZOOM + 0.6,
      paint: { "fill-color": P.land, "fill-antialias": true },
    },
    {
      // The same land colour drawn a touch fat, so the sharper tile coastline
      // always has land underneath it.
      id: "land-pad",
      type: "line",
      source: LAND_SOURCE,
      maxzoom: LAND_HANDOVER_ZOOM + 0.6,
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": P.land,
        "line-width": ["interpolate", ["linear"], ["zoom"], 0, 1, 2, 1.6, 4.9, 2.2],
      },
    },

    /* ---------- Land cover from the tiles ---------- */
    {
      id: "park",
      type: "fill",
      source: VECTOR_SOURCE,
      "source-layer": "park",
      minzoom: 4,
      filter: isPolygon,
      paint: {
        "fill-color": P.park,
        "fill-opacity": ["interpolate", ["linear"], ["zoom"], 4, 0.2, 7, 0.36, 9, 0.46],
      },
    },
    {
      id: "landcover-grass",
      type: "fill",
      source: VECTOR_SOURCE,
      "source-layer": "landcover",
      minzoom: 6,
      filter: ["all", isPolygon, ["==", ["get", "class"], "grass"]],
      paint: { "fill-color": P.grass, "fill-opacity": 0.7 },
    },
    {
      id: "landcover-wood",
      type: "fill",
      source: VECTOR_SOURCE,
      "source-layer": "landcover",
      minzoom: 6,
      filter: ["all", isPolygon, ["==", ["get", "class"], "wood"]],
      paint: { "fill-color": P.wood, "fill-opacity": 0.8 },
    },
    {
      id: "landcover-wetland",
      type: "fill",
      source: VECTOR_SOURCE,
      "source-layer": "landcover",
      minzoom: 6,
      filter: ["all", isPolygon, ["==", ["get", "class"], "wetland"]],
      paint: { "fill-color": P.wetland, "fill-opacity": 0.7 },
    },
    {
      id: "landcover-sand",
      type: "fill",
      source: VECTOR_SOURCE,
      "source-layer": "landcover",
      minzoom: 6,
      filter: ["all", isPolygon, ["==", ["get", "class"], "sand"]],
      paint: { "fill-color": P.sand, "fill-opacity": 0.8 },
    },
    {
      id: "landcover-rock",
      type: "fill",
      source: VECTOR_SOURCE,
      "source-layer": "landcover",
      minzoom: 6,
      filter: ["all", isPolygon, ["==", ["get", "class"], "rock"]],
      paint: { "fill-color": P.rock, "fill-opacity": 0.7 },
    },
    {
      id: "landcover-ice",
      type: "fill",
      source: VECTOR_SOURCE,
      "source-layer": "landcover",
      filter: ["all", isPolygon, ["==", ["get", "class"], "ice"]],
      paint: {
        "fill-color": P.ice,
        // Ice caps read clearly on the globe; mountain glaciers stay quiet when closer.
        "fill-opacity": ["interpolate", ["linear"], ["zoom"], 0, 0.5, 3, 0.5, 4.2, 0.3, 8, 0.5],
      },
    },
    {
      id: "residential",
      type: "fill",
      source: VECTOR_SOURCE,
      "source-layer": "landuse",
      minzoom: 6,
      filter: ["all", isPolygon, ["==", ["get", "class"], "residential"]],
      paint: { "fill-color": "#dbe5d0", "fill-opacity": 0.045 },
    },

    /* ---------- Water ---------- */
    {
      id: "waterway",
      type: "line",
      source: VECTOR_SOURCE,
      "source-layer": "waterway",
      minzoom: 3,
      filter: isLine,
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": P.water,
        "line-opacity": ["interpolate", ["linear"], ["zoom"], 3, 0.5, 6, 0.85],
        "line-width": ["interpolate", ["exponential", 1.3], ["zoom"], 3, 0.5, 6, 1, 9, 1.8],
      },
    },
    {
      id: "water",
      type: "fill",
      source: VECTOR_SOURCE,
      "source-layer": "water",
      // The first two tile levels carry a very coarse ocean; the bundled land
      // is finer, so the sea from those levels is left out. Lakes stay.
      filter: [
        "all",
        isPolygon,
        ["!=", ["get", "brunnel"], "tunnel"],
        ["any", ["!=", ["get", "class"], "ocean"], [">=", ["zoom"], 2]],
      ],
      paint: { "fill-color": P.water, "fill-antialias": true },
    },
    {
      id: "water-coast",
      type: "line",
      source: VECTOR_SOURCE,
      "source-layer": "water",
      filter: [
        "all",
        isPolygon,
        ["!=", ["get", "brunnel"], "tunnel"],
        ["any", ["!=", ["get", "class"], "ocean"], [">=", ["zoom"], 2]],
      ],
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": P.coast,
        "line-width": ["interpolate", ["linear"], ["zoom"], 0, 0.5, 2, 0.7, 6, 0.9, 9, 1.1],
        "line-opacity": ["interpolate", ["linear"], ["zoom"], 0, 0.55, 2, 0.75, 7, 0.6],
      },
    },

    /* ---------- The atlas grid ---------- */
    {
      id: "graticule",
      type: "line",
      source: GRATICULE_SOURCE,
      maxzoom: 4.5,
      paint: {
        "line-color": P.graticule,
        "line-width": 0.6,
        "line-opacity": ["interpolate", ["linear"], ["zoom"], 0, 0.09, 2.6, 0.075, 4.5, 0],
      },
    },

    /* ---------- Roads, from zoom 5, very faint ---------- */
    {
      id: "road-major",
      type: "line",
      source: VECTOR_SOURCE,
      "source-layer": "transportation",
      minzoom: 5,
      filter: [
        "all",
        isLine,
        ["match", ["get", "class"], ["motorway", "trunk"], true, false],
        ["!=", ["get", "brunnel"], "tunnel"],
      ],
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": P.road,
        "line-opacity": ["interpolate", ["linear"], ["zoom"], 5, 0.1, 8, 0.2],
        "line-width": ["interpolate", ["exponential", 1.4], ["zoom"], 5, 0.5, 9, 1.4],
      },
    },
    {
      id: "road-primary",
      type: "line",
      source: VECTOR_SOURCE,
      "source-layer": "transportation",
      minzoom: 7,
      filter: [
        "all",
        isLine,
        ["match", ["get", "class"], ["primary", "secondary"], true, false],
        ["!=", ["get", "brunnel"], "tunnel"],
      ],
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": P.road,
        "line-opacity": ["interpolate", ["linear"], ["zoom"], 7, 0.07, 9, 0.13],
        "line-width": ["interpolate", ["exponential", 1.4], ["zoom"], 7, 0.4, 9, 0.9],
      },
    },

    /* ---------- Borders ---------- */
    {
      id: "border-region",
      type: "line",
      source: VECTOR_SOURCE,
      "source-layer": "boundary",
      minzoom: 4.5,
      filter: [
        "all",
        ["==", ["get", "admin_level"], 4],
        ["!=", ["get", "maritime"], 1],
      ],
      layout: { "line-join": "round" },
      paint: {
        "line-color": P.border,
        "line-opacity": ["interpolate", ["linear"], ["zoom"], 4.5, 0.08, 7, 0.16],
        "line-width": 0.6,
        "line-dasharray": [3, 3],
      },
    },
    {
      id: "border-country",
      type: "line",
      source: VECTOR_SOURCE,
      "source-layer": "boundary",
      filter: [
        "all",
        ["==", ["get", "admin_level"], 2],
        ["!=", ["get", "maritime"], 1],
        ["!=", ["get", "disputed"], 1],
      ],
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": P.border,
        "line-opacity": ["interpolate", ["linear"], ["zoom"], 0, 0.26, 2, 0.34, 5, 0.42],
        "line-width": ["interpolate", ["linear"], ["zoom"], 0, 0.4, 2, 0.6, 5, 0.9, 9, 1.3],
      },
    },
    {
      id: "border-disputed",
      type: "line",
      source: VECTOR_SOURCE,
      "source-layer": "boundary",
      filter: [
        "all",
        ["==", ["get", "admin_level"], 2],
        ["!=", ["get", "maritime"], 1],
        ["==", ["get", "disputed"], 1],
      ],
      layout: { "line-join": "round" },
      paint: {
        "line-color": P.border,
        "line-opacity": 0.3,
        "line-width": ["interpolate", ["linear"], ["zoom"], 0, 0.4, 5, 0.8, 9, 1.2],
        "line-dasharray": [2, 2.5],
      },
    },

    /* ---------- Labels ---------- */
    {
      id: "label-water",
      type: "symbol",
      source: VECTOR_SOURCE,
      "source-layer": "water_name",
      filter: ["all", isPoint, ["match", ["get", "class"], ["ocean", "sea"], true, false]],
      layout: {
        "text-field": NAME_EN,
        "text-font": FONT_ITALIC,
        "text-size": ["interpolate", ["linear"], ["zoom"], 1, 10, 4, 12, 8, 14],
        "text-letter-spacing": 0.16,
        "text-max-width": 6,
        "text-line-height": 1.25,
        "text-padding": 14,
      },
      paint: {
        "text-color": P.labelWater,
        "text-halo-color": P.water,
        "text-halo-width": 1,
        "text-opacity": ["interpolate", ["linear"], ["zoom"], 0.6, 0, 1.2, 0.95],
      },
    },
    {
      id: "label-peak",
      type: "symbol",
      source: VECTOR_SOURCE,
      "source-layer": "mountain_peak",
      minzoom: 7,
      filter: ["all", isPoint, ["<=", ["coalesce", ["get", "rank"], 9], 2]],
      layout: {
        "text-field": NAME_EN,
        "text-font": FONT_ITALIC,
        "text-size": 11,
        "text-max-width": 7,
        "text-padding": 10,
      },
      paint: {
        "text-color": P.labelCountry,
        "text-opacity": 0.75,
        "text-halo-color": P.halo,
        "text-halo-width": 1.1,
      },
    },
    {
      id: "label-town",
      type: "symbol",
      source: VECTOR_SOURCE,
      "source-layer": "place",
      minzoom: 7,
      filter: ["all", isPoint, ["==", ["get", "class"], "town"]],
      layout: {
        "text-field": NAME_EN,
        "text-font": FONT_REGULAR,
        "text-size": ["interpolate", ["linear"], ["zoom"], 7, 10.5, 9, 12],
        "text-max-width": 8,
        "text-padding": 8,
        "symbol-sort-key": ["coalesce", ["get", "rank"], 20],
      },
      paint: {
        "text-color": P.labelCity,
        "text-opacity": 0.72,
        "text-halo-color": P.halo,
        "text-halo-width": 1.1,
      },
    },
    {
      id: "label-city",
      type: "symbol",
      source: VECTOR_SOURCE,
      "source-layer": "place",
      minzoom: 3.8,
      filter: [
        "all",
        isPoint,
        ["==", ["get", "class"], "city"],
        // Fewer cities when far out, more as you come closer.
        ["<=", ["coalesce", ["get", "rank"], 20], ["step", ["zoom"], 3, 5, 6, 6, 10, 7, 20]],
      ],
      layout: {
        "text-field": NAME_EN,
        "text-font": FONT_REGULAR,
        "text-size": ["interpolate", ["linear"], ["zoom"], 4, 11, 7, 13, 9, 15],
        "text-max-width": 8,
        "text-padding": 6,
        "symbol-sort-key": ["coalesce", ["get", "rank"], 20],
      },
      paint: {
        "text-color": P.labelCity,
        "text-opacity": ["interpolate", ["linear"], ["zoom"], 3.8, 0, 4.3, 0.9],
        "text-halo-color": P.halo,
        "text-halo-width": 1.2,
      },
    },
    // Country names in two passes. The best known countries are placed first and
    // may sit a little off their usual spot rather than vanish next to a pin.
    countryLabels("label-country", [">", ["coalesce", ["get", "rank"], 6], 1], false),
    countryLabels("label-country-major", ["<=", ["coalesce", ["get", "rank"], 6], 1], true),

    /* ---------- Room for the pins ---------- */
    // Nothing is drawn by these two layers. Invisible blocks the size of a pin's
    // pill and of its dot take part in label placement, so no country or city
    // name ends up half hidden behind a pin.
    {
      id: "pin-clearance-pill",
      type: "symbol",
      source: PIN_SOURCE,
      layout: {
        "text-field": "00000000",
        "text-font": FONT_BOLD,
        "text-size": 20,
        "text-anchor": "center",
        "text-offset": [0, -1.4],
        "text-allow-overlap": true,
        "text-padding": 5,
      },
      paint: { "text-opacity": 0 },
    },
    {
      id: "pin-clearance-dot",
      type: "symbol",
      source: PIN_SOURCE,
      layout: {
        "text-field": "0",
        "text-font": FONT_BOLD,
        "text-size": 12,
        "text-anchor": "center",
        "text-allow-overlap": true,
        "text-padding": 3,
      },
      paint: { "text-opacity": 0 },
    },
  ];

  return {
    version: 8,
    name: "Fasila emerald night atlas",
    glyphs: GLYPHS_URL,
    projection: { type: "globe" },
    // MapLibre's globe atmosphere is physically blue and cannot be tinted, so it
    // is switched off. The green halo around the globe is drawn in CSS instead.
    sky: { "atmosphere-blend": 0 },
    sources: {
      [LAND_SOURCE]: { type: "geojson", data: LAND_URL, tolerance: 0.25, buffer: 64 },
      [GRATICULE_SOURCE]: { type: "geojson", data: graticule(15), tolerance: 0.2 },
      [PIN_SOURCE]: { type: "geojson", data: pinPoints },
      [VECTOR_SOURCE]: vectorSource,
    },
    layers,
  };
}
