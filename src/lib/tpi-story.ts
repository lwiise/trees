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
  eyebrow: "Morocco · Indonesia",
  primary: { label: "Plant your first tree today", href: "#plant" },
  secondary: { label: "Calculate carbon footprint", href: "#footprint" },
  cue: "Scroll to grow",
  whyTheName: "Why the name",
};

export const how = {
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
    text: "Where it stands, when it was planted, a photo from the field, and an entry on the blockchain that nobody can quietly rewrite.",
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
  { id: "chain", label: "Recorded on chain", detail: "Written to the ledger for good", anchor: "ledger", focus: 4 },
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
  heightCm: 26,
  points: [
    [0, 0],
    [20, 2],
    [45, 5],
    [75, 9],
    [110, 14],
    [150, 19],
    [195, 23],
    [240, 26],
  ] as [number, number][],
  cards: [
    { id: "height", label: "Height", unit: "cm" },
    { id: "days", label: "In the ground", unit: "days" },
    { id: "leaves", label: "Leaves", unit: "" },
  ],
};
