/**
 * Then Plant It: words and sample figures of the page at /then-plant-it.
 * This file: "Where it grows", the map (section 3).
 *
 * WHAT IS REAL AND WHAT IS NOT
 * - Brand lines (tagline, vision, calls to action, contact details) come from the
 *   brand guidelines, version 10/30/2024.
 * - The two project countries, Morocco and Indonesia, come from the client's brief.
 * - Everything marked SAMPLE (sites, counts, people, tree records, ledger entries,
 *   prices, growth figures) is invented for this preview and must be replaced with
 *   the client's data before launch. The page says so on screen.
 */

export const where = {
  eyebrow: "Where it grows",
  heading: "Two projects. Down to a single tree.",
  text: "Start from the whole Earth and go all the way down to a single tree and its record.",
  sampleNote: "Sample data for this preview",
  /** The section tag of the page's frame language. */
  tag: "03 · Where it grows",
  /** The phrase of the heading that is set in bold light green. */
  headingEmphasis: "a single tree",
  /** The two ways in at the Earth level. */
  tour: "Take the tour",
  find: "Find a tree",
};

export type TpiTree = {
  id: string;
  /** [longitude, latitude] */
  at: [number, number];
  species: string;
  planted: string;
  hash: string;
  block: string;
  /** Who it was planted for. SAMPLE. */
  dedication: string;
  by: string;
};

/** A camera pose over a site: how close, how tilted, which way it looks. */
export type TpiCamera = { zoom: number; pitch: number; bearing: number };

/** A place near the plot that the map marks with an icon. SAMPLE. */
export type TpiPlace = {
  kind: "nursery" | "photo";
  /** [longitude, latitude] */
  at: [number, number];
  title: string;
  note: string;
};

export type TpiProject = {
  id: "ma" | "id";
  country: string;
  region: string;
  place: string;
  /** [longitude, latitude] of the planting site. */
  center: [number, number];
  /** Camera for the country view. */
  view: { center: [number, number]; zoom: number };
  blurb: string;
  land: string;
  species: string[];
  /** Short site code used on the map and in records. SAMPLE. */
  code: string;
  /** SAMPLE figures. `trees` is the number funded; `inGround` is how many are planted so far. */
  trees: number;
  inGround: number;
  hectares: number;
  /** Per cent alive at the last field check. Always shown with `survivalAt` and its date, `survivalOn`. */
  survival: number;
  survivalAt: string;
  /** The date of that field check, as shown: the same day as `fieldCheck.date`. */
  survivalOn: string;
  /** When the figures were last updated. */
  updated: string;
  partner: string;
  since: string;
  photo: { src: string; alt: string; credit: string };
  /** A person the visitor can meet. SAMPLE. */
  person: { name: string; role: string; quote: string; photo: string; alt: string };
  /** A handful of individual trees inside the plot that can be traced. SAMPLE. */
  trees_sample: TpiTree[];

  /* ---- Added for the map (section 3). Everything below is SAMPLE as well. ---- */

  /** The site's number on the map: "01", "02". */
  no: string;
  /** Latin names, in the order of `species`. */
  latin: string[];
  /** How the map looks at the site and at one tree. */
  camera: { site: TpiCamera; tree: TpiCamera };
  /**
   * The plot whose trees are mapped one by one. `outline` is hand-drawn, in metres
   * east and north of `center`. Rows run along `rowBearing` (degrees, anticlockwise
   * from east) and follow the slope loosely. Tree numbers start at `firstNo`.
   */
  plot: {
    name: string;
    outline: [number, number][];
    rowBearing: number;
    rowGap: number;
    treeGap: number;
    seed: number;
    firstNo: number;
    /** Share of each species among the generated trees, in the order of `species`. */
    mix: number[];
  };
  /** Planting days of the plot: on `date` (ISO), every tree number up to `upTo` was in the ground. */
  planting: { date: string; upTo: number }[];
  /** The field check behind `survival`, and the next one that is due. ISO dates. */
  fieldCheck: { date: string; label: string };
  nextCheck: { date: string; label: string };
  /** One known ledger entry, used to place the others. */
  ledger: { date: string; block: number; perDay: number };
  places: TpiPlace[];
};

export const projects: TpiProject[] = [
  {
    id: "ma",
    country: "Morocco",
    region: "High Atlas",
    place: "Ouirgane valley",
    center: [-8.0792, 31.1803],
    view: { center: [-7.6, 31.6], zoom: 5.4 },
    blurb:
      "Terraced foothills south of Marrakech, where olive, carob and almond hold the soil and feed the families who tend them.",
    land: "Terraced foothill land",
    species: ["Olive", "Carob", "Almond"],
    code: "MA-OUI-01",
    trees: 12480,
    inGround: 9850,
    hectares: 31,
    survival: 84,
    survivalAt: "6-month field check",
    survivalOn: "17 Sep 2026",
    updated: "2 Dec 2026",
    partner: "Local nursery partner",
    since: "2026",
    photo: {
      src: "/images/map/site-1.jpg",
      alt: "Olive groves around a village and its mosque in the foothills of the High Atlas",
      credit: "Timothy A. Gonsalves, CC BY-SA 4.0",
    },
    person: {
      name: "Amina K.",
      role: "Teacher, Casablanca",
      quote: "My mother loved the one olive tree in our courtyard more than anything she owned. I wanted her to have a whole hillside.",
      photo: "/images/map/person-1.jpg",
      alt: "A woman in a blue floral headscarf, seen from behind, in a field of yellow flowers",
    },
    trees_sample: [
      {
        id: "TPI-MA-000128",
        at: [-8.0792, 31.1803],
        species: "Olive",
        planted: "12 March 2026",
        hash: "0x7c1f…a92e",
        block: "18,204,117",
        dedication: "In the name of her late mother, Fatima",
        by: "Amina K.",
      },
      {
        id: "TPI-MA-000129",
        at: [-8.0786, 31.1807],
        species: "Carob",
        planted: "12 March 2026",
        hash: "0x3be0…77d4",
        block: "18,204,117",
        dedication: "For the class of 2026",
        by: "A primary school",
      },
      {
        id: "TPI-MA-000342",
        at: [-8.0801, 31.1798],
        species: "Almond",
        planted: "2 April 2026",
        hash: "0xa41c…0e9b",
        block: "18,351,902",
        dedication: "A wedding gift",
        by: "Yusuf and Maryam",
      },
    ],

    no: "01",
    latin: ["Olea europaea", "Ceratonia siliqua", "Prunus dulcis"],
    camera: {
      site: { zoom: 15.1, pitch: 46, bearing: -22 },
      tree: { zoom: 16.5, pitch: 36, bearing: -22 },
    },
    plot: {
      name: "Plot A",
      outline: [
        [-176, -30],
        [-174, 30],
        [-146, 84],
        [-96, 122],
        [-28, 144],
        [50, 150],
        [116, 138],
        [164, 100],
        [186, 44],
        [180, -16],
        [142, -54],
        [62, -68],
        [-40, -66],
        [-124, -68],
      ],
      rowBearing: 14,
      rowGap: 9.4,
      treeGap: 8.8,
      seed: 128,
      firstNo: 1,
      mix: [0.5, 0.3, 0.2],
    },
    planting: [
      { date: "2026-02-26", upTo: 62 },
      { date: "2026-03-05", upTo: 126 },
      { date: "2026-03-12", upTo: 190 },
      { date: "2026-03-19", upTo: 250 },
      { date: "2026-03-26", upTo: 316 },
      { date: "2026-04-02", upTo: 378 },
      { date: "2026-04-09", upTo: 432 },
      { date: "2026-04-16", upTo: 476 },
      { date: "2026-11-05", upTo: 500 },
      { date: "2026-11-12", upTo: 523 },
      { date: "2026-11-19", upTo: 543 },
      { date: "2026-11-26", upTo: 560 },
    ],
    fieldCheck: { date: "2026-09-17", label: "6-month field check" },
    nextCheck: { date: "2027-03-18", label: "12-month field check" },
    ledger: { date: "2026-03-12", block: 18204117, perDay: 147785 / 21 },
    places: [
      { kind: "nursery", at: [-8.07985, 31.17766], title: "Partner nursery", note: "Seedlings raised here" },
      { kind: "photo", at: [-8.07679, 31.18175], title: "Latest field photo", note: "3 weeks ago, 11 Nov 2026" },
    ],
  },
  {
    id: "id",
    country: "Indonesia",
    region: "West Java",
    place: "Rumpin",
    center: [106.6321, -6.4492],
    view: { center: [107.4, -6.9], zoom: 5.6 },
    blurb:
      "Worn-out slopes above the Cisadane river, replanted with fruit and shade trees that bring the terraces back to life.",
    land: "Degraded hillside terraces",
    species: ["Durian", "Clove", "Coffee"],
    code: "ID-RUM-01",
    trees: 23725,
    inGround: 18400,
    hectares: 58,
    survival: 79,
    survivalAt: "6-month field check",
    survivalOn: "12 Aug 2026",
    updated: "2 Dec 2026",
    partner: "Local farmers' cooperative",
    since: "2026",
    photo: {
      src: "/images/map/site-5.jpg",
      alt: "A green terraced hillside with trees and a small village",
      credit: "Tom Fisk, Pexels",
    },
    person: {
      name: "Ibrahim T.",
      role: "Engineer, Doha",
      quote: "My father planted fruit trees he knew he would never eat from. This one is for him.",
      photo: "/images/map/person-5.jpg",
      alt: "A man in a white thobe walking across sandy ground",
    },
    trees_sample: [
      {
        id: "TPI-ID-004417",
        at: [106.6321, -6.4492],
        species: "Durian",
        planted: "21 January 2026",
        hash: "0x91d2…4c08",
        block: "17,880,264",
        dedication: "In the name of his father",
        by: "Ibrahim T.",
      },
      {
        id: "TPI-ID-004418",
        at: [106.6327, -6.4488],
        species: "Clove",
        planted: "21 January 2026",
        hash: "0x5f7a…b316",
        block: "17,880,264",
        dedication: "Ramadan giving, 2026",
        by: "A local mosque",
      },
      {
        id: "TPI-ID-005020",
        at: [106.6312, -6.4499],
        species: "Coffee",
        planted: "9 February 2026",
        hash: "0xc08e…2f51",
        block: "18,012,733",
        dedication: "One tree for every new hire",
        by: "A design studio",
      },
    ],

    no: "02",
    latin: ["Durio zibethinus", "Syzygium aromaticum", "Coffea canephora"],
    camera: {
      site: { zoom: 15.1, pitch: 46, bearing: 26 },
      tree: { zoom: 16.5, pitch: 36, bearing: 26 },
    },
    plot: {
      name: "Plot C",
      outline: [
        [-176, -96],
        [-190, -18],
        [-158, 52],
        [-98, 78],
        [-52, 132],
        [28, 144],
        [104, 112],
        [142, 58],
        [192, 30],
        [204, -44],
        [150, -104],
        [66, -92],
        [10, -140],
        [-84, -150],
      ],
      rowBearing: -24,
      rowGap: 9.6,
      treeGap: 9,
      seed: 4417,
      firstNo: 4401,
      mix: [0.3, 0.35, 0.35],
    },
    planting: [
      { date: "2026-01-21", upTo: 4540 },
      { date: "2026-01-28", upTo: 4700 },
      { date: "2026-02-04", upTo: 4870 },
      { date: "2026-02-09", upTo: 5024 },
      { date: "2026-11-04", upTo: 5042 },
      { date: "2026-11-18", upTo: 5056 },
    ],
    fieldCheck: { date: "2026-08-12", label: "6-month field check" },
    nextCheck: { date: "2027-01-20", label: "12-month field check" },
    ledger: { date: "2026-01-21", block: 17880264, perDay: 132469 / 19 },
    places: [
      { kind: "nursery", at: [106.62909, -6.45106], title: "Cooperative nursery", note: "Seedlings raised here" },
      { kind: "photo", at: [106.63468, -6.45014], title: "Latest field photo", note: "2 weeks ago, 18 Nov 2026" },
    ],
  },
];

/* -------------------------------------------------------------------------- */
/* The map section's own words                                                 */
/* -------------------------------------------------------------------------- */

/** The four levels of the map, in scroll order. */
export const whereLevels = [
  { key: "earth", label: "Earth", chip: "Plant a tree" },
  { key: "ma", label: "Morocco", chip: "Plant in Morocco" },
  { key: "tree", label: "One tree", chip: "Plant a tree like this" },
  { key: "id", label: "Indonesia", chip: "Plant in Indonesia" },
] as const;

/** Where the floating chip leads from every level. */
export const whereChipHref = "#plant";

/** The tree the tour stops at. */
export const whereTourTree = "TPI-MA-000128";

/** The time axis: the first planting year, up to the date of the figures, then what is due. ISO dates. */
export const whereAxis = {
  from: "2026-01-01",
  today: "2026-12-02",
  to: "2027-04-01",
};

export const whereUi = {
  levelsLabel: "Map levels",
  viewfinder: {
    earth: "All projects",
    projects: "projects",
    funded: "trees funded",
    inGround: "in the ground",
    site: "Site",
    tree: "Tree",
    free: "Free look",
  },
  totals: {
    title: "All projects",
    funded: "Funded",
    inGround: "In the ground",
    area: "Area",
    countries: "Countries",
  },
  panel: {
    title: "Projects",
    open: "Go to",
    funded: "Funded",
    inGround: "In the ground",
    trees: "trees",
    share: "of funded trees are planted",
    survival: "Survival",
    area: "Area",
    hectares: "ha",
    species: "Species",
    partner: "Partner",
    since: "Since",
    updated: "Updated",
    code: "Site code",
    method: "Field count by partner",
    showArea: "Show project area",
    photoCredit: "Photo",
    sites: "sites",
    fundedShort: "funded",
    sampleImage: "Sample image",
    at: "at the",
    mapped: "Mapped",
    mappedIn: "trees, one by one, in",
  },
  record: {
    title: "Tree record",
    seal: "Verified record",
    pending: "Funded, to be planted",
    site: "Site",
    position: "Position",
    planned: "Planned position",
    planted: "Planted",
    plantedBy: "Planted by",
    fundedBy: "Funded by",
    dedication: "Dedication",
    privateBy: "Private supporter",
    privateDedication: "Kept private",
    positionNote: "Sample record. Position shown to the nearest metre.",
    lifeLine: "Life line",
    steps: {
      funded: "Funded",
      nursery: "Sapling assigned",
      planted: "Planted",
      geotagged: "Geotagged and photographed",
      verified: "Verified",
      recorded: "Recorded on chain",
      planting: "Planting",
    },
    due: "due",
    evidence: "Evidence",
    evidenceDone: "1 photo, 1 GPS point, 1 field check",
    evidenceNone: "None yet. It starts on planting day.",
    ledger: "Ledger entry",
    block: "block",
    ledgerNote: "A tamper-evident record of the steps above.",
    prev: "Previous record",
    next: "Next record",
    prevShort: "Previous",
    nextShort: "Next",
    close: "Back to the site",
    behind: "The person behind it",
    sampleStory: "Sample story",
    partRecord: "Record",
    partPerson: "Person",
    of: "of",
    stepsDone: "steps done",
    hover: "Open the record of",
  },
  time: {
    title: "Planting season",
    slider: "Date on the map",
    play: "Play the planting season",
    pause: "Pause",
    inGround: "in the ground",
    of: "of",
    mapped: "mapped trees",
    legendPlanted: "in the ground",
    legendDue: "funded, to be planted",
    today: "Today",
  },
  controls: {
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    earth: "Back to Earth",
    recentre: "Back to the tree",
    group: "Map controls",
  },
  pin: {
    go: "Go to",
    funded: "funded",
  },
  gesture: {
    windows: "Drag to move · Ctrl and scroll to zoom",
    mac: "Drag to move · ⌘ and scroll to zoom",
    mobile: "Two fingers move the map",
  },
  credits: "Map credits",
  status: {
    earth: "The Earth, with both projects",
    site: "Planting site",
    tree: "Tree record",
  },
  fallback: "The map needs WebGL, which this browser has switched off. The projects and the sample record are all here.",
};
