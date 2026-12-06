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
  heading: "Two projects. Every tree on the map.",
  text: "Start from the whole Earth and go all the way down to a single tree and its record.",
  sampleNote: "Sample data for this preview",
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
  /** Per cent alive at the last field check. Always shown with `survivalAt`. */
  survival: number;
  survivalAt: string;
  /** When the figures were last updated. */
  updated: string;
  partner: string;
  since: string;
  photo: { src: string; alt: string; credit: string };
  /** A person the visitor can meet. SAMPLE. */
  person: { name: string; role: string; quote: string; photo: string; alt: string };
  /** A handful of individual trees inside the plot that can be traced. SAMPLE. */
  trees_sample: TpiTree[];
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
        by: "Al-Noor School",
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
      quote: "My father taught me that the best wealth is the kind that still feeds people when you are gone. This is his.",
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
        by: "Masjid As-Salam",
      },
      {
        id: "TPI-ID-005020",
        at: [106.6312, -6.4499],
        species: "Coffee",
        planted: "9 February 2026",
        hash: "0xc08e…2f51",
        block: "18,012,733",
        dedication: "One tree for every new hire",
        by: "Halcyon Studio",
      },
    ],
  },
];
