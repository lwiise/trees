/**
 * Then Plant It: words and sample figures of the page at /then-plant-it.
 * This file: the opening and "How it works" (sections 1 and 2).
 *
 * WHAT IS REAL AND WHAT IS NOT
 * - Brand lines (tagline, vision, calls to action, contact details) come from the
 *   brand guidelines, version 10/30/2024.
 * - The two project countries, Morocco and Indonesia, come from the client's brief.
 * - Everything marked SAMPLE (sites, counts, people, tree records, ledger entries,
 *   prices, growth figures) is invented for this preview and must be replaced with
 *   the client's data before launch. The page says so on screen.
 */

export const opening = {
  /** The section tag of the page's frame language. */
  tag: "01 · Then Plant It",
  eyebrow: "Morocco · Indonesia",
  primary: { label: "Plant your first tree today", href: "#plant" },
  secondary: { label: "Calculate carbon footprint", href: "#footprint" },
  cue: "Scroll to grow",
  whyTheName: "Why the name",
};

export const how = {
  /** The section tag of the page's frame language. */
  tag: "02 · How it works",
  eyebrow: "How it works",
  heading: "Local impact with global benefits",
};

export type Chapter = {
  id: "plant" | "trace" | "grow";
  n: string;
  /** The claim, set very large. Always starts with "Then". */
  claim: string;
  kicker: string;
  text: string;
};

export const chapters: Chapter[] = [
  {
    id: "plant",
    n: "01",
    claim: "Then plant it.",
    kicker: "You choose. Local hands plant.",
    text: "Pick a project in Morocco or Indonesia. Our local partners raise your sapling in the nursery and set it in the ground.",
  },
  {
    id: "trace",
    n: "02",
    claim: "Then trace it.",
    kicker: "Every tree has a record.",
    text: "Where it stands, when it was planted, a photo from the field, and a tamper-evident entry, recorded on chain.",
  },
  {
    id: "grow",
    n: "03",
    claim: "Then watch it grow.",
    kicker: "Your dashboard keeps counting.",
    text: "Follow each tree season after season, and see what your planting adds up to.",
  },
];

/** The steps that light up one by one in "Then trace it". SAMPLE: confirm the real steps. */
export const traceSteps = [
  { id: "geo", label: "Geotagged", detail: "A GPS position for the exact spot", anchor: "site", focus: 1 },
  { id: "photo", label: "Photographed", detail: "A picture taken on planting day", anchor: "leaf", focus: 2 },
  { id: "verify", label: "Verified", detail: "Checked by the local partner", anchor: "plot", focus: 3 },
  { id: "chain", label: "Recorded on chain", detail: "Added to a tamper-evident ledger", anchor: "ledger", focus: 4 },
] as const;

/** SAMPLE record shown while the sapling is traced. */
export const sampleRecord = {
  id: "TPI-MA-000128",
  species: "Olive",
  latin: "Olea europaea",
  coords: "31.1803° N, 8.0792° W",
  site: "Ouirgane valley, High Atlas",
  planted: "12 March 2026",
  plantedShort: "12 MAR 2026",
  partner: "Local nursery partner",
  photo: "IMG_0428.JPG",
  hash: "0x7c1f09be4d2aa6e15b83f0c7d94e2a61c5a92e",
  hashShort: "0x7c1f…a92e",
  block: "18,204,117",
  status: "Verified",
};

/** SAMPLE growth curve for "Then watch it grow": day and height in centimetres. */
export const sampleGrowth = {
  days: 240,
  /** The last point equals the height the sapling on stage reaches, so chart and readout agree. */
  heightCm: 25,
  points: [
    [0, 0],
    [20, 2],
    [45, 5],
    [75, 9],
    [110, 14],
    [150, 19],
    [195, 22.5],
    [240, 25],
  ] as [number, number][],
  cards: [
    { id: "height", label: "Height", unit: "cm" },
    { id: "days", label: "In the ground", unit: "days" },
    { id: "leaves", label: "Leaves", unit: "" },
  ],
};

/* ------------------------------------------------------------------------- */
/* Added with the scroll story: small labels of the stage and its instruments. */
/* ------------------------------------------------------------------------- */

/** The five beats of the story, as the chapter rail names them. */
export const storyBeats = [
  { id: "opening", label: "Opening" },
  { id: "name", label: "The name" },
  { id: "plant", label: "Plant" },
  { id: "trace", label: "Trace" },
  { id: "grow", label: "Grow" },
] as const;

export type StoryBeatId = (typeof storyBeats)[number]["id"];

/** What the floating chip offers in each beat (none during the opening: the hero has its own buttons). */
export const storyChips: Record<StoryBeatId, { label: string; href: string } | null> = {
  opening: null,
  name: { label: "Plant a tree", href: "#plant" },
  plant: { label: "Plant a tree", href: "#plant" },
  trace: { label: "See where it grows", href: "#where" },
  grow: { label: "Open the dashboard", href: "#track" },
};

export const storyUi = {
  skip: "Skip story",
  skipShort: "Skip",
  skipHref: "#where",
  scroll: "Scroll",
  rail: "Chapters of the story",
  loading: "Loading the sapling",
  drag: "Drag to turn",
  /** The live readout of the sapling on stage: its sample id, then figures measured from the 3D plant. */
  readout: { day: "Day", unit: "cm", leaf: "leaf", leaves: "leaves" },
  ruler: { unit: "cm", ground: "Ground" },
  sample: "Sample data",
  sampleLong: "Sample data for this preview",
};

/** The instrument of "Then plant it": choose one of the two projects. Rows come from tpi-map `projects`. */
export const plantCard = {
  title: "Choose a project",
  step: "Step 1 of 3",
  chosen: "Chosen",
  choose: "Choose",
  note: "Sample data",
};

/** The instrument of "Then trace it": the steps and the record that fills in. */
export const traceCard = {
  title: "Trace",
  record: "Record",
  note: "Sample record",
  toMap: "See it on the map",
  toMapHref: "#where",
  pending: "Pending",
  rows: {
    id: "Tree",
    species: "Species",
    coords: "Position",
    planted: "Planted",
    photo: "Photo",
    partner: "Checked by",
    hash: "Hash",
    block: "Block",
    status: "Status",
  },
  /** The step of the short strip on phones: "Step 2 of 4". */
  stepOf: (n: number, of: number) => `Step ${n} of ${of}`,
};

/** SAMPLE: what differs for the second project when the visitor chooses it in "Then plant it". */
export const sampleRecordExtra = {
  ma: { photo: "IMG_0428.JPG", coords: "31.1803° N, 8.0792° W" },
  id: { photo: "IMG_0311.JPG", coords: "6.4492° S, 106.6321° E" },
} as const;

/** The instrument of "Then watch it grow". Figures are read from the sapling on stage. */
export const growCard = {
  title: "Growth",
  chart: "Height over time",
  axisX: "Days",
  axisY: "cm",
  note: "Sample data",
};
