/**
 * All copy lives here so it can be edited in one place.
 *
 * RELIGIOUS TEXT: the hadith below is verified and must not be edited,
 * re-typed or "corrected". Only the references listed in this file may be
 * shown on the site. Nothing here is presented as a quotation unless it was
 * supplied as one.
 */

export const site = {
  /** Placeholder brand. "Fasila" is the sapling named in the hadith of planting. */
  name: "Fasila",
  tagline: "Trees planted as sadaqah jariyah",
  description:
    "We plant trees on your behalf, in your name or in the name of someone you love. An ongoing charity that keeps growing.",
  email: "salaam@fasila.example",
};

export const hadith = {
  /** Do not alter. Full harakat, exactly as verified. */
  arabic:
    "مَنْ أَحْيَا أَرْضًا مَيْتَةً فَلَهُ فِيهَا أَجْرٌ، وَمَا أَكَلَتِ الْعَوَافِي مِنْهَا فَهُوَ لَهُ صَدَقَةٌ",
  narrators: "رواه أحمد وابن حبان",
  references: ["Musnad Ahmad 14271", "Sahih Ibn Hibban 5202"],
  meaning:
    "Whoever brings dead land to life has a reward in it, and whatever hungry creatures eat from it is charity for him.",
};

export type StoryStep = {
  id: string;
  eyebrow: string;
  /** Lines are revealed one after another. */
  lines: string[];
  sub?: string;
  image: string;
  alt: string;
  card: {
    label: string;
    text: string;
    source?: string;
    icon: "infinity" | "bird" | "heart" | "sprout" | "hands";
  };
};

export const story: StoryStep[] = [
  {
    id: "jariyah",
    eyebrow: "Sadaqah jariyah",
    lines: ["Some deeds end when we do.", "This one keeps growing."],
    image: "/images/story/story-1.jpg",
    alt: "Hands setting a young sapling into the soil",
    card: {
      label: "Ongoing charity",
      text: "Sadaqah jariyah is among the deeds that continue after death.",
      source: "Sahih Muslim 1631",
      icon: "infinity",
    },
  },
  {
    id: "creatures",
    eyebrow: "Written for you",
    lines: [
      "Every bird that rests in its branches.",
      "Every soul that eats from its fruit.",
      "All of it written as charity for you.",
    ],
    image: "/images/story/story-2.jpg",
    alt: "A bird resting in the branches of a fruiting tree",
    card: {
      label: "Counted as charity",
      text: "Planting is charity whenever any creature eats from it.",
      source: "Sahih al-Bukhari 2320 · Sahih Muslim 1553",
      icon: "bird",
    },
  },
  {
    id: "beloved",
    eyebrow: "In their name",
    lines: ["Plant in the name", "of someone you love."],
    sub: "A mother. A father. A child. Someone beside you, or someone you miss.",
    image: "/images/story/story-3.jpg",
    alt: "A mother and child tending a young tree together",
    card: {
      label: "On behalf of a loved one",
      text: "Sa'd ibn Ubadah gave a garden as charity on behalf of his late mother.",
      source: "Sahih al-Bukhari 2756",
      icon: "heart",
    },
  },
  {
    id: "revive",
    eyebrow: "Dead land, revived",
    lines: ["Bring dead land", "back to life."],
    sub: "Barren ground becomes shade, fruit and shelter.",
    image: "/images/story/story-4.jpg",
    alt: "A green seedling rising from dry, cracked earth",
    card: {
      label: "A reward in the land itself",
      text: "Whoever brings dead land to life has a reward in it.",
      source: "Musnad Ahmad 14271 · Sahih Ibn Hibban 5202",
      icon: "sprout",
    },
  },
  {
    id: "promise",
    eyebrow: "Our promise",
    lines: ["We plant it.", "We care for it.", "You carry its reward."],
    image: "/images/story/story-5.jpg",
    alt: "A woman tending young trees in an orchard at golden hour",
    card: {
      label: "What you receive",
      text: "A photo of your tree, its location, and news as it grows.",
      icon: "hands",
    },
  },
];

export const steps = [
  {
    n: "01",
    title: "Choose your tree",
    text: "Olive, date palm, fig, mango or shade trees, chosen for the land they will grow in.",
    image: "/images/how/how-1.jpg",
    alt: "Rows of young saplings in a tree nursery",
  },
  {
    n: "02",
    title: "Dedicate it",
    text: "Plant it in your own name, or as a gift for someone you love, living or returned to their Lord.",
    image: "/images/how/how-2.jpg",
    alt: "A handwritten tag tied to a young tree",
  },
  {
    n: "03",
    title: "We plant and care for it",
    text: "Our team plants it, waters it and watches over it. You receive a photo and its exact location.",
    image: "/images/how/how-3.jpg",
    alt: "A freshly planted young tree with a support stake",
  },
];

/** Shown in the closing section. English wording as verified by the client brief. */
export const ayah = {
  text: "We record what they sent ahead, and the traces they leave behind.",
  reference: "Quran 36:12",
};

/** The only sources the site may cite. */
export const sources = [
  { label: "Reviving dead land", refs: "Musnad Ahmad 14271 · Sahih Ibn Hibban 5202" },
  { label: "Planting is charity when any creature eats from it", refs: "Sahih al-Bukhari 2320 · Sahih Muslim 1553" },
  { label: "Sadaqah jariyah continues after death", refs: "Sahih Muslim 1631" },
  { label: "A garden given on behalf of a late mother", refs: "Sahih al-Bukhari 2756" },
  { label: "The traces we leave behind", refs: "Quran 36:12" },
];
