/**
 * Then Plant It: words and sample figures of the page at /then-plant-it.
 * This file: the platform, the closing and the footer (section 4).
 *
 * WHAT IS REAL AND WHAT IS NOT
 * - Brand lines (tagline, vision, calls to action, contact details) come from the
 *   brand guidelines, version 10/30/2024.
 * - The two project countries, Morocco and Indonesia, come from the client's brief.
 * - Everything marked SAMPLE (sites, counts, people, tree records, ledger entries,
 *   prices, growth figures) is invented for this preview and must be replaced with
 *   the client's data before launch. The page says so on screen.
 */

import { brand } from "./tpi-brand";

export const platform = {
  eyebrow: "The platform",
  heading: "Connecting faith and nature, caring for our planet",
  text: "One place to plant, give, raise funds and follow every tree.",
  /** SAMPLE price, in US dollars. */
  pricePerTree: 5,
  currency: "$",
  priceNote: "Sample price",
  quantities: [1, 5, 10, 25, 50],
  /**
   * Range used by the calculator: kilograms of CO2 one established tree takes up in a year.
   * Published figures vary widely with species, age and site, so the page always shows a
   * range and the word "estimated". SAMPLE: replace with the client's own method.
   */
  kgPerTreePerYear: { low: 10, high: 25 },
  calculatorNote: "An estimate, not an offset or a certificate. Reduce first, then plant.",
};

export const audiences = [
  {
    id: "individuals",
    label: "Individuals",
    icon: "heart",
    line: "Plant for yourself, or as a gift in the name of someone you love.",
  },
  {
    id: "businesses",
    label: "Businesses",
    icon: "globe",
    line: "Plant with every order, every hire or every milestone, and show the proof.",
  },
  {
    id: "schools",
    label: "Schools and mosques",
    icon: "forest",
    line: "Grow a forest together and watch the whole community add to it.",
  },
] as const;

export const tiles = {
  plant: {
    label: "Plant",
    title: "Plant a tree",
    text: "Choose a project, choose how many, and say who it is for.",
    button: "Plant your first tree today",
    nameLabel: "In the name of",
    namePlaceholder: "A name, or leave it empty",
  },
  footprint: {
    label: "Calculate",
    title: "Calculate carbon footprint",
    text: "Slide to your yearly footprint and see how many established trees take up about as much in a year.",
    unit: "tonnes of CO2 a year",
    resultLabel: "Established trees, estimated",
    button: "Use this number",
  },
  gift: {
    label: "Gift",
    title: "Give a tree",
    text: "Send a certificate with the tree's own record to someone you love.",
    certificateTitle: "A tree has been planted",
    /** For a tree that is funded but not in the ground yet. */
    certificateTitlePending: "A tree will be planted",
    certificatePendingNote: "Planting scheduled with our local partner",
    certificateFor: "in the name of",
    fallbackName: "someone you love",
    occasions: ["A gift", "A newborn", "In memory", "Thank you"],
    received: "Received a gift?",
  },
  fundraise: {
    label: "Fundraise",
    title: "The Forest of Al-Noor School",
    text: "Open a forest for your school, mosque or team and let everyone add to it.",
    /** SAMPLE. */
    goal: 1000,
    raised: 640,
    supporters: 212,
    latest: [
      { name: "Class 5B", trees: 40, note: "For shade over the playground" },
      { name: "The Rahman family", trees: 10, note: "One for each of us" },
      { name: "Anonymous", trees: 5, note: "" },
    ],
    button: "Plant a tree in our forest today",
  },
  track: {
    label: "Track",
    title: "Your dashboard",
    text: "Every tree, its place on the map, and its entry on the ledger.",
    /** SAMPLE. */
    stats: [
      { label: "Trees funded", value: "36" },
      { label: "In the ground", value: "31" },
      { label: "Evidence items", value: "124" },
    ],
    statsNote: "Photos, GPS points and field checks",
    ledger: [
      { id: "TPI-MA-000128", event: "Photo added", hash: "0x7c1f…a92e", when: "2 h ago" },
      { id: "TPI-ID-004417", event: "Growth check", hash: "0x91d2…4c08", when: "Yesterday" },
      { id: "TPI-MA-000342", event: "Planted", hash: "0xa41c…0e9b", when: "2 Apr" },
      { id: "TPI-ID-005020", event: "Verified", hash: "0xc08e…2f51", when: "9 Feb" },
    ],
  },
};

export const closing = {
  line: "Then plant it.",
  sub: brand.tagline,
  primary: { label: "Plant your first tree today", href: "#plant" },
  secondary: { label: "Give a tree", href: "#gift" },
};

export const footer = {
  columns: [
    {
      title: "Plant",
      links: [
        { label: "Plant a tree", href: "#plant" },
        { label: "Give a tree", href: "#gift" },
        { label: "Start a forest", href: "#fundraise" },
      ],
    },
    {
      title: "Explore",
      links: [
        { label: "How it works", href: "#how" },
        { label: "Where it grows", href: "#where" },
        { label: "Calculate carbon footprint", href: "#footprint" },
      ],
    },
  ],
  note: "A design preview. Figures, people, tree records and prices are sample data.",
  /** Licences that ask for a credit are named with a link. */
  credits: [
    {
      label: "Ouirgane, High Atlas: Timothy A. Gonsalves, CC BY-SA 4.0 (cropped)",
      href: "https://commons.wikimedia.org/wiki/File:Anraz_Ouirgane_Atlas_Mountains_Oct25_A7CR_08751-5_HDR1.jpg",
    },
  ],
  thanks:
    "Other photographs: Pexels (Tom Fisk, Gizem Gökce, Tima Miroshnichenko). 3D textures: ambientCG and Poly Haven, CC0. Map: OpenFreeMap, OpenMapTiles, OpenStreetMap contributors.",
};
