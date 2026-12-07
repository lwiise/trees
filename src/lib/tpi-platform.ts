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
    quantities: [1, 5, 10, 25, 50],
    emphasis: "gift",
    forLabel: "Suggested for individuals",
  },
  {
    id: "businesses",
    label: "Businesses",
    icon: "globe",
    line: "Plant with every order, every hire or every milestone, and show the proof.",
    quantities: [50, 100, 250, 500, 1000],
    emphasis: "track",
    forLabel: "Suggested for businesses",
  },
  {
    id: "schools",
    label: "Schools and mosques",
    icon: "forest",
    line: "Grow a forest together and watch the whole community add to it.",
    quantities: [10, 25, 50, 100, 250],
    emphasis: "fundraise",
    forLabel: "Suggested for schools and mosques",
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
      {
        id: "TPI-MA-000128",
        event: "Photo added",
        hash: "0x7c1f…a92e",
        when: "2 h ago",
        block: "18,351,902",
        fullHash: "0x7c1f04b96ad3e2585f0c1d7743b9e6a01c52d88f3b6e94a7d015c2f8e6b3a92e",
        evidence: "1 photo by the local nursery partner, with its GPS point",
      },
      {
        id: "TPI-ID-004417",
        event: "Growth check",
        hash: "0x91d2…4c08",
        when: "Yesterday",
        block: "18,344,260",
        fullHash: "0x91d2c7e05b8a416f93d27c0be8f1a6d4520e7b93c6a8f14d0e2b75a9c3614c08",
        evidence: "Field check by the farmers' cooperative: height and condition noted",
      },
      {
        id: "TPI-MA-000342",
        event: "Planted",
        hash: "0xa41c…0e9b",
        when: "2 Apr",
        block: "18,351,640",
        fullHash: "0xa41c9d3706f2e8b15c40a7d96e3b28f1075ca4e9d21b6f830c5e97a4d8b20e9b",
        evidence: "1 GPS point and 1 planting photo",
      },
      {
        id: "TPI-ID-005020",
        event: "Verified",
        hash: "0xc08e…2f51",
        when: "9 Feb",
        block: "18,012,377",
        fullHash: "0xc08e5a71d94b03f6e2c8715ad0b96f34e1a7c52d8063fb9a47e1d05c6b8a2f51",
        evidence: "Field count by partner, 1 GPS point",
      },
    ],
  },
};

/** Small labels of the platform section. Everything with a figure in it is SAMPLE. */
export const platformUi = {
  tag: "04 · The platform",
  /** The phrase of the heading that is set in bold mid green. */
  headingEmphasis: "caring for our planet",
  sampleNote: "Sample data for this preview",
  previewsNote: "Five previews. Try them.",
  audienceLabel: "Who is planting?",
  plant: {
    no: "P/01",
    projectLabel: "Project",
    quantityLabel: "How many trees",
    quantityInput: "Number of trees",
    fewer: "One tree fewer",
    more: "One tree more",
    tree: "tree",
    trees: "trees",
    summaryLabel: "Your order",
    previewNote: "Preview only. Nothing is charged. Checkout is connected at launch.",
    doneOne: "funded. Its record is in your dashboard.",
    doneMany: "funded. Their record is in your dashboard.",
    seeRecord: "See the record",
    again: "Fund more trees",
    sampleImage: "Sample image",
    funded: "Funded",
  },
  footprint: {
    no: "P/02",
    sliderLabel: "Your yearly footprint",
    to: "to",
    perTree: "at an estimated 10 to 25 kg of CO2 per tree per year",
    scaleUnit: "t CO2 / year",
    used: "Added to Plant a tree",
  },
  gift: {
    no: "P/03",
    occasionLabel: "Occasion",
    nameLabel: "In the name of",
    treeLabel: "Tree",
    projectLabel: "Project",
    dateLabel: "Date",
    plantedLabel: "Planted",
    fundedLabel: "Funded",
    sample: "Sample certificate",
  },
  fundraise: {
    no: "P/04",
    kicker: "Start a forest",
    of: "of",
    treesFunded: "trees funded",
    supporters: "supporters",
    you: "You",
    youNote: "Added in this preview",
    full: "This forest has reached its goal",
    legendFunded: "Funded",
    legendOpen: "Still open",
    legendYou: "Yours",
    fieldLabel: "One mark for each tree of the goal",
    latestLabel: "Latest",
  },
  track: {
    no: "P/05",
    state: "Sample data · updated 2 Dec 2026",
    ledgerLabel: "Ledger · sample entries",
    ledgerNote: "A tamper-evident record of each step. Field evidence shows the tree itself.",
    recorded: "Recorded",
    block: "Block",
    hash: "Record hash",
    evidence: "Evidence",
    onMap: "See it on the map",
    justNow: "Just now",
    fundedEvent: "Funded",
    fundedEvidence: "None yet. A photo and a GPS point are added on planting day.",
    pendingBlock: "Next block",
    lifeLabel: "Life line",
    lifeDone: "steps done",
    lifeOf: "of",
    due: "due",
    toCome: "to come",
    chartLabel: "Your trees in the ground",
    chartUnit: "trees",
    chartFunded: "funded",
    more: "more",
  },
  closeEmphasis: "it.",
  footer: {
    contact: "Contact",
    top: "Back to top",
    rights: "Then Plant It",
  },
};

/**
 * SAMPLE. The newest tree of the sample account before the visitor does anything:
 * the same tree the map's tour opens (TPI-MA-000128), with the same dates.
 */
export const sampleTree = {
  id: "TPI-MA-000128",
  project: "ma" as const,
  species: "Olive",
  date: "12 March 2026",
  life: [
    { label: "Funded", date: "24 Feb 2026", done: true },
    { label: "Nursery", date: "28 Feb 2026", done: true },
    { label: "Planted", date: "12 Mar 2026", done: true },
    { label: "Verified", date: "13 Mar 2026", done: true },
    { label: "6-month check", date: "17 Sep 2026", done: true },
    { label: "12-month check", date: "due March 2027", done: false },
  ],
};

/** The steps of a tree that has only just been funded: the first is done, the rest are promised. */
export const pendingLife = ["Funded", "Nursery", "Planted", "Verified", "6-month check", "12-month check"];

/** SAMPLE. The sample account's trees in the ground at the end of each month of 2026. */
export const growth = {
  months: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"],
  year: "2026",
  inGround: [0, 0, 6, 9, 9, 14, 14, 22, 22, 27, 31, 31],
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
