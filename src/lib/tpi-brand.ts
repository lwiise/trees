/**
 * Then Plant It: the brand's own words, shared by every section of /then-plant-it.
 *
 * Brand lines (tagline, vision, calls to action, contact details) come from the
 * brand guidelines, version 10/30/2024.
 *
 * RELIGIOUS TEXT
 * - `namesake.text` is the brand's own English wording of the hadith its name comes
 *   from. Do not edit, re-type or "correct" it.
 * - `ongoingCharity` reuses a wording and a source already approved for the page at "/".
 * - Nothing else on the page may be presented as a quotation.
 */

export const brand = {
  name: "Then Plant It",
  tagline: "Sowing Sustainability, Reaping Blessings",
  vision: "Empowering Muslims to combat climate change through tree planting.",
  /** The phrase of the vision line that the guidelines set in bold light green. */
  visionEmphasis: "tree planting.",
  domain: "thenplantit.com",
  handle: "@thenplantit",
  email: "help@thenplantit.com",
};

/** The hadith the name comes from, in the brand's own wording. */
export const namesake = {
  text: "If the Hour is about to commence and one of you is holding a sapling - if he is able to plant it before it commences, then let him plant it.",
  /** The same sentence, cut for the screen at its two natural pauses. The hyphen is the cut. */
  lines: [
    "If the Hour is about to commence",
    "and one of you is holding a sapling",
    "if he is able to plant it before it commences,",
    "then let him plant it.",
  ],
  /** The words of the last line that become the name. */
  nameWords: ["then", "plant", "it."],
  speaker: "The Prophet Muhammad (PBUH)",
  reference: "Musnad Ahmad 12902",
};

/** A description, not a quotation. Wording and source as approved for the page at "/". */
export const ongoingCharity = {
  label: "Ongoing charity",
  text: "Sadaqah jariyah is among the deeds that continue after death.",
  source: "Sahih Muslim 1631",
};

export const nav = {
  links: [
    { label: "How it works", href: "#how" },
    { label: "Where it grows", href: "#where" },
    { label: "Platform", href: "#platform" },
    { label: "Projects", href: "/projects/" },
  ],
  cta: { label: "Plant a tree", href: "#plant" },
};
