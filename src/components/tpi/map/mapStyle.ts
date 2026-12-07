import type {
  ExpressionSpecification,
  LayerSpecification,
  SourceSpecification,
  StyleSpecification,
} from "maplibre-gl";

/**
 * "Night survey": the map style of the Then Plant It page.
 *
 * Every colour is one of the brand's own (primary palette, dark greens, teal,
 * sage, grey); in-between tones come from laying them over each other with
 * opacity. Ocean and space share the night green, so the globe reads as a
 * drawing: dark land, hairline coasts, relief as soft light.
 *
 * Data: OpenFreeMap vector tiles (OpenMapTiles schema), a bundled Natural Earth
 * land outline underneath (there before any tile, or if none ever arrives), and
 * optionally the public Terrain Tiles on AWS for relief.
 */

export const MAP_PALETTE = {
  night: "#182219",
  land: "#2d3f2e",
  landHigh: "#415c43",
  landTop: "#567958",
  deep: "#074d43",
  mid: "#6b996d",
  light: "#b8e5ba",
  cream: "#f2efe8",
  teal: "#11c1a7",
  tealDark: "#0a6a5b",
  tealMid: "#0c8774",
  sage: "#586e59",
  sageLight: "#9ec6a0",
} as const;

export const TILEJSON_URL = "https://tiles.openfreemap.org/planet";
export const GLYPHS_URL = "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";
/** The bundled land outline of the site (Natural Earth), shared with the page at "/". */
export const LAND_URL = "/geo/land.json";
export const DEM_TILES = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";

export const MAP_ATTRIBUTION =
  '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> ' +
  '<a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">&copy; OpenMapTiles</a> ' +
  'Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors';
export const DEM_ATTRIBUTION = "Terrain: Mapzen / Tilezen, public sources";
/** The same credits as plain parts, for the section's own credit line. */
export const MAP_CREDITS = [
  { label: "OpenFreeMap", href: "https://openfreemap.org" },
  { label: "© OpenMapTiles", href: "https://www.openmaptiles.org/" },
  { label: "© OpenStreetMap contributors", href: "https://www.openstreetmap.org/copyright" },
];

/**
 * Below this zoom the bundled land draws the continents; above it the vector
 * tiles do (water is painted over a land-coloured ground). The handover is only
 * switched on once a real tile has arrived, see `handoverPaint`.
 */
export const LAND_HANDOVER_ZOOM = 4.9;

export const SRC = {
  vector: "tpm-omt",
  land: "tpm-land",
  dem: "tpm-dem",
  graticule: "tpm-graticule",
  link: "tpm-link",
  plots: "tpm-plots",
  outline: "tpm-outline",
  trees: "tpm-trees",
  clear: "tpm-clear",
} as const;

export const LAYER = {
  ground: "tpm-ground",
  land: "tpm-land",
  landPad: "tpm-land-pad",
  landCoast: "tpm-land-coast",
  link: "tpm-link",
  plotLine: "tpm-plot-line",
  plotGlow: "tpm-plot-glow",
  trees: "tpm-trees",
  treeHalo: "tpm-tree-halo",
  treeRing: "tpm-tree-ring",
  treeCore: "tpm-tree-core",
} as const;

/** The faint fill of one plot. One layer per plot, so each can fade in on its own. */
export const plotFillLayer = (project: string) => `tpm-plot-fill-${project}`;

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
const notTunnel: ExpressionSpecification = ["!=", ["get", "brunnel"], "tunnel"];
/** Switched on by the map: a piece of an outline, a dot of the line between the projects. */
const ON: ExpressionSpecification = ["boolean", ["feature-state", "on"], false];
/** A tree drawn hollow: funded and still to be planted, or not yet planted at the date on the time axis. */
const HOLLOW: ExpressionSpecification = ["any", ["==", ["get", "due"], 1], ["boolean", ["feature-state", "out"], false]];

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

const EMPTY: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };

export type WhereStyleOptions = {
  /** A known tile URL template (resolved or remembered). Without it MapLibre fetches the TileJSON itself. */
  tiles?: string | null;
  /** Hillshade and elevation tint from the public terrain tiles. */
  relief?: boolean;
  /** The two plots as polygons. */
  plots: GeoJSON.FeatureCollection;
  /** One point per tree, with `id`, `n`, `day`, `due`. */
  trees: GeoJSON.FeatureCollection;
  /** The outlines of the plots, in pieces (see `outlineGeoJson`). */
  outline: GeoJSON.FeatureCollection;
  /** The great-circle line that joins the two projects, as dots (see `linkGeoJson`). */
  link: GeoJSON.FeatureCollection;
};

/** What the ground layers look like before and after the first vector tile has arrived. */
export function handoverPaint(tilesLive: boolean): { ground: ExpressionSpecification | string; landMaxZoom: number } {
  const P = MAP_PALETTE;
  return tilesLive
    ? { ground: ["step", ["zoom"], P.night, LAND_HANDOVER_ZOOM, P.land], landMaxZoom: LAND_HANDOVER_ZOOM + 0.6 }
    : { ground: P.night, landMaxZoom: 24 };
}

export function buildWhereStyle(opts: WhereStyleOptions): StyleSpecification {
  const P = MAP_PALETTE;
  const { tiles, relief = true, plots, trees, outline, link } = opts;

  // Nothing is drawn by these layers. Invisible blocks, placed by the section where its own
  // words lie over the map (the pin labels, the big figure), take part in label placement,
  // so no place name ends up half hidden behind them. `far` blocks act at the Earth, the
  // others at a site.
  const clearance = (id: string, far: boolean): LayerSpecification => ({
    id,
    type: "symbol",
    source: SRC.clear,
    ...(far ? { maxzoom: 7 } : { minzoom: 12 }),
    filter: ["==", ["get", "far"], far ? 1 : 0],
    layout: {
      "text-field": ["get", "t"],
      "text-font": FONT_BOLD,
      "text-size": ["get", "s"],
      "text-line-height": 1.1,
      "text-allow-overlap": true,
      "text-padding": 6,
    },
    paint: { "text-opacity": 0 },
  });

  const vectorSource: SourceSpecification = tiles
    ? { type: "vector", tiles: [tiles], minzoom: 0, maxzoom: 14, attribution: MAP_ATTRIBUTION }
    : { type: "vector", url: TILEJSON_URL, attribution: MAP_ATTRIBUTION };

  const countryLabels = (id: string, which: ExpressionSpecification, mayShift: boolean): LayerSpecification => ({
    id,
    type: "symbol",
    source: SRC.vector,
    "source-layer": "place",
    maxzoom: 8,
    filter: [
      "all",
      isPoint,
      ["==", ["get", "class"], "country"],
      which,
      ["<=", ["coalesce", ["get", "rank"], 6], ["step", ["zoom"], 1, 2.4, 2, 3.4, 3, 4.4, 6]],
    ],
    layout: {
      "text-field": NAME_EN,
      "text-font": FONT_REGULAR,
      "text-transform": "uppercase",
      "text-letter-spacing": 0.22,
      "text-size": ["interpolate", ["linear"], ["zoom"], 1, 8.5, 3, 9.5, 5, 11, 7, 13],
      "text-max-width": 7,
      "text-line-height": 1.3,
      "text-padding": ["interpolate", ["linear"], ["zoom"], 1, 26, 2.6, 18, 4, 8, 6, 4],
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
      "text-color": P.cream,
      "text-opacity": ["interpolate", ["linear"], ["zoom"], 0.6, 0, 1.2, 0.46, 7, 0.5, 8, 0],
      "text-halo-color": P.night,
      "text-halo-width": 1.1,
      "text-halo-blur": 0.4,
    },
  });

  const road = (
    id: string,
    classes: string[],
    minzoom: number,
    opacity: ExpressionSpecification | number,
    width: ExpressionSpecification | number,
    dash?: number[],
  ): LayerSpecification => ({
    id,
    type: "line",
    source: SRC.vector,
    "source-layer": "transportation",
    minzoom,
    filter: ["all", isLine, ["match", ["get", "class"], classes, true, false], notTunnel],
    layout: { "line-join": "round", "line-cap": dash ? "butt" : "round" },
    paint: {
      "line-color": P.cream,
      "line-opacity": opacity,
      "line-width": width,
      ...(dash ? { "line-dasharray": dash } : {}),
    },
  });

  const cover = (id: string, cls: string | string[], color: string, opacity: ExpressionSpecification | number, minzoom = 6): LayerSpecification => ({
    id,
    type: "fill",
    source: SRC.vector,
    "source-layer": "landcover",
    minzoom,
    filter: ["all", isPolygon, ["match", ["get", "class"], Array.isArray(cls) ? cls : [cls], true, false]],
    paint: { "fill-color": color, "fill-opacity": opacity, "fill-antialias": false },
  });

  const reliefLayers: LayerSpecification[] = relief
    ? [
        {
          // Height as tone: low ground stays dark, the high Atlas and the volcanoes of Java lift towards sage.
          id: "tpm-relief-tint",
          type: "color-relief",
          source: SRC.dem,
          paint: {
            "color-relief-opacity": ["interpolate", ["linear"], ["zoom"], 0, 0.9, 6, 0.9, 11, 0.75, 15, 0.55],
            "color-relief-color": [
              "interpolate",
              ["linear"],
              ["elevation"],
              -12000,
              "rgba(45, 63, 46, 0)",
              0,
              "rgba(45, 63, 46, 0)",
              60,
              "rgba(45, 63, 46, 0.2)",
              700,
              "rgba(65, 92, 67, 0.55)",
              1800,
              "rgba(86, 121, 88, 0.72)",
              3200,
              "rgba(112, 140, 113, 0.82)",
              5200,
              "rgba(158, 198, 160, 0.86)",
            ],
          },
        },
        {
          id: "tpm-hillshade",
          type: "hillshade",
          source: SRC.dem,
          paint: {
            "hillshade-method": "standard",
            "hillshade-illumination-anchor": "map",
            "hillshade-illumination-direction": 315,
            "hillshade-exaggeration": ["interpolate", ["linear"], ["zoom"], 0, 0.28, 5, 0.42, 10, 0.55, 14, 0.5, 17, 0.36],
            "hillshade-shadow-color": "rgba(12, 20, 13, 0.92)",
            "hillshade-highlight-color": "rgba(184, 229, 186, 0.34)",
            "hillshade-accent-color": "rgba(7, 77, 67, 0.5)",
          },
        },
      ]
    : [];

  const layers: LayerSpecification[] = [
    /* ---------- The sphere ---------- */
    { id: LAYER.ground, type: "background", paint: { "background-color": P.night } },

    /* ---------- Bundled land (works with no network) ---------- */
    {
      // A hairline of cream that peeks out around the land drawn above it: the coast as a drawn line.
      id: LAYER.landCoast,
      type: "line",
      source: SRC.land,
      maxzoom: LAND_HANDOVER_ZOOM,
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": P.cream,
        "line-width": ["interpolate", ["linear"], ["zoom"], 0, 2.2, 2, 2.8, 4.9, 3.4],
        "line-opacity": ["interpolate", ["linear"], ["zoom"], 0, 0.3, 2, 0.36],
      },
    },
    { id: LAYER.land, type: "fill", source: SRC.land, paint: { "fill-color": P.land, "fill-antialias": true } },
    {
      // The same land colour drawn a touch fat, so the sharper tile coastline always has land under it.
      id: LAYER.landPad,
      type: "line",
      source: SRC.land,
      maxzoom: LAND_HANDOVER_ZOOM + 0.6,
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": P.land,
        "line-width": ["interpolate", ["linear"], ["zoom"], 0, 1, 2, 1.6, 4.9, 2.2],
      },
    },

    /* ---------- Land cover from the tiles ---------- */
    cover("tpm-cover-sand", "sand", P.sage, ["interpolate", ["linear"], ["zoom"], 6, 0.3, 12, 0.22]),
    cover("tpm-cover-rock", ["rock", "bare_rock"], P.sage, 0.2),
    cover("tpm-cover-grass", "grass", P.landHigh, ["interpolate", ["linear"], ["zoom"], 6, 0.4, 12, 0.32, 16, 0.22]),
    cover("tpm-cover-farm", "farmland", P.landHigh, ["interpolate", ["linear"], ["zoom"], 8, 0.22, 13, 0.3, 16, 0.2], 8),
    cover("tpm-cover-wetland", "wetland", P.tealDark, 0.3),
    cover("tpm-cover-wood", "wood", P.deep, ["interpolate", ["linear"], ["zoom"], 6, 0.5, 12, 0.5, 16, 0.36]),
    {
      id: "tpm-cover-ice",
      type: "fill",
      source: SRC.vector,
      "source-layer": "landcover",
      filter: ["all", isPolygon, ["==", ["get", "class"], "ice"]],
      paint: {
        "fill-color": P.cream,
        "fill-opacity": ["interpolate", ["linear"], ["zoom"], 0, 0.34, 3, 0.34, 4.2, 0.2, 8, 0.3],
      },
    },
    {
      id: "tpm-park",
      type: "fill",
      source: SRC.vector,
      "source-layer": "park",
      minzoom: 5,
      filter: isPolygon,
      paint: {
        "fill-color": P.deep,
        "fill-opacity": ["interpolate", ["linear"], ["zoom"], 5, 0.14, 8, 0.24, 12, 0.2],
      },
    },

    ...reliefLayers,

    {
      id: "tpm-residential",
      type: "fill",
      source: SRC.vector,
      "source-layer": "landuse",
      minzoom: 8,
      filter: ["all", isPolygon, ["match", ["get", "class"], ["residential", "suburb", "neighbourhood"], true, false]],
      paint: { "fill-color": P.cream, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 8, 0.05, 13, 0.06, 16, 0.035] },
    },

    /* ---------- Water ---------- */
    {
      id: "tpm-waterway",
      type: "line",
      source: SRC.vector,
      "source-layer": "waterway",
      minzoom: 4,
      filter: ["all", isLine, notTunnel],
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": P.tealMid,
        "line-opacity": ["interpolate", ["linear"], ["zoom"], 4, 0.3, 8, 0.5, 13, 0.62],
        "line-width": [
          "interpolate",
          ["exponential", 1.3],
          ["zoom"],
          4,
          0.4,
          8,
          ["match", ["get", "class"], ["river", "canal"], 1, 0.5],
          13,
          ["match", ["get", "class"], ["river", "canal"], 2.2, 1],
          17,
          ["match", ["get", "class"], ["river", "canal"], 5, 2],
        ],
      },
    },
    {
      id: "tpm-water",
      type: "fill",
      source: SRC.vector,
      "source-layer": "water",
      // The first two tile levels carry a very coarse ocean; the bundled land is finer there. Lakes stay.
      filter: ["all", isPolygon, notTunnel, ["any", ["!=", ["get", "class"], "ocean"], [">=", ["zoom"], 2]]],
      paint: { "fill-color": P.night, "fill-antialias": true },
    },
    {
      // Inland water carries a breath of teal, so a reservoir never reads as a hole in the map.
      id: "tpm-water-tint",
      type: "fill",
      source: SRC.vector,
      "source-layer": "water",
      minzoom: 5,
      filter: ["all", isPolygon, notTunnel, ["!=", ["get", "class"], "ocean"]],
      paint: { "fill-color": P.tealDark, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 5, 0.12, 10, 0.26, 15, 0.3] },
    },
    {
      id: "tpm-water-coast",
      type: "line",
      source: SRC.vector,
      "source-layer": "water",
      filter: ["all", isPolygon, notTunnel, ["any", ["!=", ["get", "class"], "ocean"], [">=", ["zoom"], 2]]],
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": P.cream,
        "line-width": ["interpolate", ["linear"], ["zoom"], 0, 0.5, 2, 0.6, 6, 0.8, 12, 1],
        "line-opacity": ["interpolate", ["linear"], ["zoom"], 0, 0.3, 2, 0.36, 8, 0.3, 13, 0.24],
      },
    },

    /* ---------- The survey grid ---------- */
    {
      id: "tpm-graticule",
      type: "line",
      source: SRC.graticule,
      maxzoom: 5,
      paint: {
        "line-color": P.cream,
        "line-width": 0.6,
        "line-opacity": ["interpolate", ["linear"], ["zoom"], 0, 0.07, 3, 0.055, 5, 0],
      },
    },

    /* ---------- Buildings and roads: hairlines ---------- */
    {
      id: "tpm-building",
      type: "fill",
      source: SRC.vector,
      "source-layer": "building",
      minzoom: 13,
      paint: {
        "fill-color": P.cream,
        "fill-opacity": ["interpolate", ["linear"], ["zoom"], 13, 0.05, 15, 0.12, 17, 0.14],
        "fill-outline-color": "rgba(242, 239, 232, 0.28)",
      },
    },
    road("tpm-road-path", ["path", "track"], 12.5, ["interpolate", ["linear"], ["zoom"], 12.5, 0.1, 15, 0.26], ["interpolate", ["exponential", 1.4], ["zoom"], 12.5, 0.5, 17, 1.2], [3, 2.5]),
    road("tpm-road-minor", ["minor", "service", "tertiary"], 10.5, ["interpolate", ["linear"], ["zoom"], 10.5, 0.06, 13, 0.18, 16, 0.26], ["interpolate", ["exponential", 1.4], ["zoom"], 10.5, 0.4, 14, 0.9, 17, 2.2]),
    road("tpm-road-primary", ["primary", "secondary"], 7, ["interpolate", ["linear"], ["zoom"], 7, 0.07, 10, 0.16, 14, 0.3], ["interpolate", ["exponential", 1.4], ["zoom"], 7, 0.4, 12, 1, 17, 3.2]),
    road("tpm-road-major", ["motorway", "trunk"], 5, ["interpolate", ["linear"], ["zoom"], 5, 0.08, 9, 0.2, 14, 0.34], ["interpolate", ["exponential", 1.4], ["zoom"], 5, 0.5, 10, 1.2, 17, 4]),

    /* ---------- Borders ---------- */
    {
      id: "tpm-border-region",
      type: "line",
      source: SRC.vector,
      "source-layer": "boundary",
      minzoom: 4.5,
      maxzoom: 11,
      filter: ["all", ["==", ["get", "admin_level"], 4], ["!=", ["get", "maritime"], 1]],
      layout: { "line-join": "round" },
      paint: {
        "line-color": P.cream,
        "line-opacity": ["interpolate", ["linear"], ["zoom"], 4.5, 0.05, 7, 0.1],
        "line-width": 0.6,
        "line-dasharray": [3, 3],
      },
    },
    {
      id: "tpm-border-country",
      type: "line",
      source: SRC.vector,
      "source-layer": "boundary",
      filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1], ["!=", ["get", "disputed"], 1]],
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": P.cream,
        "line-opacity": ["interpolate", ["linear"], ["zoom"], 0, 0.14, 2, 0.18, 5, 0.26, 10, 0.3],
        "line-width": ["interpolate", ["linear"], ["zoom"], 0, 0.4, 2, 0.5, 5, 0.8, 9, 1.1],
      },
    },
    {
      id: "tpm-border-disputed",
      type: "line",
      source: SRC.vector,
      "source-layer": "boundary",
      filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1], ["==", ["get", "disputed"], 1]],
      layout: { "line-join": "round" },
      paint: {
        "line-color": P.cream,
        "line-opacity": 0.2,
        "line-width": ["interpolate", ["linear"], ["zoom"], 0, 0.4, 5, 0.7, 9, 1],
        "line-dasharray": [2, 2.5],
      },
    },

    /* ---------- Our own drawing: the link, the plots, the trees ---------- */
    {
      // A dotted line made of dots: each one can be switched on by itself, so the line draws
      // with no new geometry. On a small globe every second dot is enough.
      id: LAYER.link,
      type: "circle",
      source: SRC.link,
      maxzoom: 6,
      paint: {
        "circle-radius": 0.9,
        "circle-color": P.light,
        "circle-opacity": [
          "interpolate",
          ["linear"],
          ["zoom"],
          1.1,
          ["case", ["all", ON, ["==", ["get", "odd"], 0]], 0.85, 0],
          1.3,
          ["case", ON, 0.85, 0],
          3.4,
          ["case", ON, 0.8, 0],
          5.5,
          0,
        ],
        "circle-opacity-transition": { duration: 0, delay: 0 },
      },
    },
    ...plots.features.map(
      (f): LayerSpecification => ({
        id: plotFillLayer(String(f.properties?.p)),
        type: "fill",
        source: SRC.plots,
        minzoom: 9,
        filter: ["==", ["get", "p"], String(f.properties?.p)],
        paint: {
          "fill-color": P.light,
          "fill-opacity": 0,
          "fill-opacity-transition": { duration: 700, delay: 0 },
          "fill-antialias": true,
        },
      }),
    ),
    {
      id: LAYER.plotGlow,
      type: "line",
      source: SRC.outline,
      minzoom: 9,
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": P.light,
        "line-width": ["interpolate", ["linear"], ["zoom"], 9, 3, 13, 6, 17, 10],
        "line-opacity": ["case", ON, 0.12, 0],
        "line-blur": ["interpolate", ["linear"], ["zoom"], 9, 2, 13, 4, 17, 8],
      },
    },
    {
      id: LAYER.plotLine,
      type: "line",
      source: SRC.outline,
      minzoom: 9,
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": P.light,
        "line-width": ["interpolate", ["linear"], ["zoom"], 9, 1, 13, 1.3, 17, 1.6],
        "line-opacity": ["case", ON, 0.95, 0],
      },
    },
    {
      id: LAYER.trees,
      type: "circle",
      source: SRC.trees,
      minzoom: 11.5,
      paint: {
        "circle-pitch-alignment": "map",
        "circle-pitch-scale": "viewport",
        "circle-radius": [
          "interpolate",
          ["exponential", 1.7],
          ["zoom"],
          11.5,
          0.5,
          14,
          ["case", ["boolean", ["feature-state", "hover"], false], 2.4, 1.15],
          16.5,
          ["case", ["boolean", ["feature-state", "hover"], false], 6.2, 3.7],
          19,
          ["case", ["boolean", ["feature-state", "hover"], false], 15, 11],
        ],
        "circle-color": ["case", ["boolean", ["feature-state", "hover"], false], P.cream, P.light],
        // Solid: in the ground at the chosen date. Hollow: funded, still to be planted.
        "circle-opacity": [
          "interpolate",
          ["linear"],
          ["zoom"],
          11.5,
          ["case", HOLLOW, 0, 0.5],
          13.5,
          ["case", HOLLOW, 0, 0.9],
          15,
          ["case", HOLLOW, 0, 1],
        ],
        "circle-stroke-color": P.light,
        "circle-stroke-width": [
          "interpolate",
          ["linear"],
          ["zoom"],
          13,
          0,
          15,
          ["case", HOLLOW, 0.7, 0],
          17,
          ["case", HOLLOW, 1, 0],
        ],
        "circle-stroke-opacity": 0.5,
      },
    },
    {
      id: LAYER.treeHalo,
      type: "circle",
      source: SRC.trees,
      minzoom: 12,
      filter: ["==", ["get", "id"], ""],
      paint: {
        "circle-pitch-alignment": "map",
        "circle-radius": ["interpolate", ["exponential", 1.6], ["zoom"], 12, 5, 16.5, 16, 19, 34],
        "circle-color": P.teal,
        "circle-opacity": 0.16,
        "circle-stroke-color": P.teal,
        "circle-stroke-width": 1,
        "circle-stroke-opacity": 0.9,
      },
    },
    {
      id: LAYER.treeCore,
      type: "circle",
      source: SRC.trees,
      minzoom: 12,
      filter: ["==", ["get", "id"], ""],
      paint: {
        "circle-pitch-alignment": "map",
        "circle-radius": ["interpolate", ["exponential", 1.7], ["zoom"], 12, 1.6, 14, 2.2, 16.5, 4.6, 19, 12],
        "circle-color": P.teal,
        "circle-stroke-color": P.night,
        "circle-stroke-width": 1,
      },
    },

    /* ---------- Labels ---------- */
    {
      id: "tpm-label-water",
      type: "symbol",
      source: SRC.vector,
      "source-layer": "water_name",
      filter: ["all", isPoint, ["match", ["get", "class"], ["ocean", "sea"], true, false]],
      layout: {
        "text-field": NAME_EN,
        "text-font": FONT_ITALIC,
        "text-size": ["interpolate", ["linear"], ["zoom"], 1, 9.5, 4, 11, 8, 13],
        "text-letter-spacing": 0.18,
        "text-max-width": 6,
        "text-line-height": 1.25,
        "text-padding": 18,
      },
      paint: {
        "text-color": P.sageLight,
        "text-halo-color": P.night,
        "text-halo-width": 1,
        "text-opacity": ["interpolate", ["linear"], ["zoom"], 0.6, 0, 1.2, 0.34, 6, 0.4],
      },
    },
    {
      id: "tpm-label-lake",
      type: "symbol",
      source: SRC.vector,
      "source-layer": "water_name",
      minzoom: 9,
      filter: ["all", isPoint, ["match", ["get", "class"], ["lake", "reservoir", "bay"], true, false]],
      layout: {
        "text-field": NAME_EN,
        "text-font": FONT_ITALIC,
        "text-size": 11,
        "text-letter-spacing": 0.08,
        "text-max-width": 7,
        "text-padding": 10,
      },
      paint: {
        "text-color": P.sageLight,
        "text-halo-color": P.night,
        "text-halo-width": 1,
        "text-opacity": 0.7,
      },
    },
    {
      id: "tpm-label-peak",
      type: "symbol",
      source: SRC.vector,
      "source-layer": "mountain_peak",
      minzoom: 7,
      filter: ["all", isPoint, ["<=", ["coalesce", ["get", "rank"], 9], ["step", ["zoom"], 1, 10, 2, 12, 4]]],
      layout: {
        "text-field": ["format", NAME_EN, {}, "\n", {}, ["concat", ["to-string", ["get", "ele"]], " m"], { "font-scale": 0.86 }],
        "text-font": FONT_ITALIC,
        "text-size": 10.5,
        "text-max-width": 8,
        "text-line-height": 1.25,
        "text-padding": 12,
      },
      paint: {
        "text-color": P.cream,
        "text-opacity": 0.5,
        "text-halo-color": P.night,
        "text-halo-width": 1,
      },
    },
    {
      id: "tpm-label-village",
      type: "symbol",
      source: SRC.vector,
      "source-layer": "place",
      minzoom: 10.5,
      filter: ["all", isPoint, ["match", ["get", "class"], ["village", "hamlet", "suburb", "neighbourhood", "isolated_dwelling"], true, false]],
      layout: {
        "text-field": NAME_EN,
        "text-font": FONT_REGULAR,
        "text-size": ["interpolate", ["linear"], ["zoom"], 10.5, 10, 14, 11.5, 17, 13],
        "text-letter-spacing": 0.04,
        "text-max-width": 8,
        "text-padding": 12,
        "symbol-sort-key": ["coalesce", ["get", "rank"], 30],
      },
      paint: {
        "text-color": P.cream,
        "text-opacity": ["interpolate", ["linear"], ["zoom"], 10.5, 0, 11.2, 0.6],
        "text-halo-color": P.night,
        "text-halo-width": 1.1,
      },
    },
    {
      id: "tpm-label-town",
      type: "symbol",
      source: SRC.vector,
      "source-layer": "place",
      minzoom: 7,
      filter: ["all", isPoint, ["==", ["get", "class"], "town"]],
      layout: {
        "text-field": NAME_EN,
        "text-font": FONT_REGULAR,
        "text-size": ["interpolate", ["linear"], ["zoom"], 7, 10, 10, 11.5, 14, 13],
        "text-max-width": 8,
        "text-padding": 10,
        "symbol-sort-key": ["coalesce", ["get", "rank"], 20],
      },
      paint: {
        "text-color": P.cream,
        "text-opacity": 0.62,
        "text-halo-color": P.night,
        "text-halo-width": 1.1,
      },
    },
    {
      id: "tpm-label-city",
      type: "symbol",
      source: SRC.vector,
      "source-layer": "place",
      minzoom: 3.8,
      filter: [
        "all",
        isPoint,
        ["==", ["get", "class"], "city"],
        ["<=", ["coalesce", ["get", "rank"], 20], ["step", ["zoom"], 2, 5, 4, 6, 8, 7, 20]],
      ],
      layout: {
        "text-field": NAME_EN,
        "text-font": FONT_REGULAR,
        "text-size": ["interpolate", ["linear"], ["zoom"], 4, 10.5, 7, 12, 10, 14],
        "text-max-width": 8,
        "text-padding": 8,
        "symbol-sort-key": ["coalesce", ["get", "rank"], 20],
      },
      paint: {
        "text-color": P.cream,
        "text-opacity": ["interpolate", ["linear"], ["zoom"], 3.8, 0, 4.3, 0.72],
        "text-halo-color": P.night,
        "text-halo-width": 1.2,
      },
    },
    countryLabels("tpm-label-country", [">", ["coalesce", ["get", "rank"], 6], 1], false),
    countryLabels("tpm-label-country-major", ["<=", ["coalesce", ["get", "rank"], 6], 1], true),

    /* ---------- Room for the section's own words ---------- */
    clearance("tpm-clear-far", true),
    clearance("tpm-clear-near", false),
  ];

  const sources: StyleSpecification["sources"] = {
    [SRC.land]: { type: "geojson", data: LAND_URL, tolerance: 0.25, buffer: 64 },
    [SRC.graticule]: { type: "geojson", data: graticule(15), tolerance: 0.2 },
    [SRC.clear]: { type: "geojson", data: EMPTY },
    [SRC.link]: { type: "geojson", data: link },
    [SRC.plots]: { type: "geojson", data: plots, tolerance: 0 },
    [SRC.outline]: { type: "geojson", data: outline, tolerance: 0 },
    [SRC.trees]: { type: "geojson", data: trees, promoteId: "id", tolerance: 0, buffer: 8, maxzoom: 16 },
    [SRC.vector]: vectorSource,
  };
  if (relief) {
    sources[SRC.dem] = {
      type: "raster-dem",
      tiles: [DEM_TILES],
      encoding: "terrarium",
      // The tiles are 256 px. Declared as 512, the map asks for one level less detail: a quarter
      // of the downloads for relief that looks the same at these sizes.
      tileSize: 512,
      maxzoom: 13,
      attribution: DEM_ATTRIBUTION,
    };
  }

  return {
    version: 8,
    name: "Then Plant It night survey",
    glyphs: GLYPHS_URL,
    projection: { type: "globe" },
    // MapLibre's globe atmosphere is physically blue and cannot be tinted, so it is
    // switched off. The light around the globe is drawn in CSS instead.
    sky: { "atmosphere-blend": 0 },
    sources,
    layers,
  };
}
