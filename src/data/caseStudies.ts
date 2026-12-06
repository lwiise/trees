/**
 * SAMPLE DATA for the pitch preview. These are not real people, plantings or
 * numbers. Replace with real case studies before this goes anywhere public.
 *
 * Coordinates are [longitude, latitude], the order MapLibre and GeoJSON use.
 */

export type CaseStudyPerson = {
  name: string;
  role: string;
  photo: string;
  photoAlt: string;
  /** CSS object-position for the portrait crop inside the arch frame. */
  photoFocus?: string;
  /** Who the planting is for. */
  dedication: string;
  /** Why they did it, in their own words. */
  intention: string;
};

export type CaseStudy = {
  id: string;
  place: string;
  country: string;
  /** [lng, lat] */
  coords: [number, number];
  trees: number;
  species: string;
  planted: string;
  survival: string;
  caretaker: string;
  image: string;
  imageAlt: string;
  /** CSS object-position for the landscape crop in the popup card. */
  imageFocus?: string;
  title: string;
  summary: string;
  person: CaseStudyPerson;
};

export const caseStudies: CaseStudy[] = [
  {
    id: "atlas-olives",
    place: "Ouirgane, High Atlas",
    country: "Morocco",
    coords: [-8.08, 31.18],
    trees: 1200,
    species: "Olive",
    planted: "March 2026",
    survival: "94% thriving",
    caretaker: "Anraz village growers",
    image: "/images/map/site-1.jpg",
    imageAlt: "Olive groves around a village and its mosque in the foothills of the High Atlas",
    imageFocus: "42% 62%",
    title: "An olive grove for a mother",
    summary:
      "1,200 olive trees on terraced foothill land that had gone unfarmed for years. The first harvest is due in the fourth year and will be shared among forty families in the village.",
    person: {
      name: "Amina K.",
      role: "Teacher, Casablanca",
      photo: "/images/map/person-1.jpg",
      photoAlt: "A woman in a blue floral headscarf, seen from behind, in a field of yellow flowers",
      photoFocus: "50% 38%",
      dedication: "Planted in the name of her late mother, Fatima",
      intention:
        "My mother loved the one olive tree in our courtyard more than anything she owned. I wanted her to have a whole hillside.",
    },
  },
  {
    id: "sahel-acacia",
    place: "Louga region",
    country: "Senegal",
    coords: [-16.22, 15.61],
    trees: 5000,
    species: "Acacia and baobab",
    planted: "July 2025",
    survival: "81% thriving",
    caretaker: "Village women's cooperative",
    image: "/images/map/site-2.jpg",
    imageAlt: "Dry savanna with thorn trees and low hills in warm evening light",
    imageFocus: "50% 58%",
    title: "Shade at the edge of the desert",
    summary:
      "5,000 drought-hardy seedlings planted with the village women's cooperative as a living barrier against the advancing sand. Gum from the acacias becomes income within five years.",
    person: {
      name: "Hajj Yusuf A.",
      role: "Retired merchant",
      photo: "/images/map/person-2.jpg",
      photoAlt: "An older man's hands holding amber prayer beads",
      photoFocus: "52% 58%",
      dedication: "Planted on his own behalf and his late wife's",
      intention:
        "I am old, and I wanted to leave something that keeps giving after me. A tree does not need me to be there.",
    },
  },
  {
    id: "meru-orchard",
    place: "Arusha, below Mount Meru",
    country: "Tanzania",
    coords: [36.75, -3.33],
    trees: 800,
    species: "Mango, avocado and banana",
    planted: "November 2025",
    survival: "92% thriving",
    caretaker: "School garden committee",
    image: "/images/map/site-3.jpg",
    imageAlt: "Banana trees with Mount Meru behind them",
    imageFocus: "60% 40%",
    title: "An orchard around a school",
    summary:
      "800 fruit trees planted around a girls' primary school. The fruit goes to school lunches first, and what is left over is sold to pay for books.",
    person: {
      name: "Maryam S.",
      role: "Pharmacist, London",
      photo: "/images/map/person-3.jpg",
      photoAlt: "A young woman in a beige hijab, in soft profile, looking away",
      photoFocus: "58% 40%",
      dedication: "Planted for her newborn daughter, Safiya",
      intention:
        "We planted these the week our daughter was born. One day I want her to stand there and eat from her own trees.",
    },
  },
  {
    id: "indus-mangroves",
    place: "Indus Delta, Sindh",
    country: "Pakistan",
    coords: [67.45, 24.15],
    trees: 10000,
    species: "Mangrove",
    planted: "August 2025",
    survival: "86% thriving",
    caretaker: "Creek fishing families",
    image: "/images/map/site-4.jpg",
    imageAlt: "A single mangrove seedling rooted on a coastal mudflat",
    imageFocus: "32% 45%",
    title: "Mangroves against the tide",
    summary:
      "10,000 mangrove seedlings set along a tidal creek where the shore was washing away. They shelter young fish and the fishing villages behind them.",
    person: {
      name: "Khadija R.",
      role: "Mother of three, Karachi",
      photo: "/images/map/person-4.jpg",
      photoAlt: "A mother holding her small child's hand beside a river, seen from behind",
      photoFocus: "62% 60%",
      dedication: "A family gift, in the name of the children's grandfather",
      intention:
        "My son asked me where charity goes. Now he can point to a place on the map and say, that one is ours.",
    },
  },
  {
    id: "java-terraces",
    place: "Rumpin, West Java",
    country: "Indonesia",
    coords: [106.63, -6.45],
    trees: 2500,
    species: "Durian, clove and coffee",
    planted: "January 2026",
    survival: "95% thriving",
    caretaker: "Hillside farming families",
    image: "/images/map/site-5.jpg",
    imageAlt: "A green terraced hillside with trees and a small village",
    imageFocus: "55% 55%",
    title: "Fruit trees on the terraces",
    summary:
      "2,500 trees planted between the rice terraces to hold the slopes through the rains. The farming families keep every harvest.",
    person: {
      name: "Ibrahim T.",
      role: "Engineer, Doha",
      photo: "/images/map/person-5.jpg",
      photoAlt: "A man in a white thobe walking across sandy ground",
      photoFocus: "48% 62%",
      dedication: "Planted in the name of his father",
      intention:
        "My father taught me that the best wealth is the kind that still feeds people when you are gone. This is his.",
    },
  },
  {
    id: "ajloun-olives",
    place: "Ajloun highlands",
    country: "Jordan",
    coords: [35.75, 32.33],
    trees: 600,
    species: "Olive and carob",
    planted: "February 2026",
    survival: "97% thriving",
    caretaker: "Local women's association",
    image: "/images/map/site-6.jpg",
    imageAlt: "Olive trees on dry, stone-terraced hills under big clouds",
    imageFocus: "50% 72%",
    title: "A hillside for a grandmother",
    summary:
      "600 olive and carob trees on stone terraces rebuilt by hand. The grove is looked after by a local women's association.",
    person: {
      name: "Layla H. and her cousins",
      role: "Grandchildren, Amman",
      photo: "/images/map/person-6.jpg",
      photoAlt: "An elderly woman's hands resting on a walking stick",
      photoFocus: "56% 48%",
      dedication: "Planted for their grandmother Salma, who is with us",
      intention:
        "She has given to everyone her whole life. We wanted a gift that keeps giving in her name while she is here to see it.",
    },
  },
];

const numberFormat = new Intl.NumberFormat("en-US");

/** 1200 becomes "1,200". */
export function formatTrees(n: number): string {
  return numberFormat.format(n);
}

/** "94% thriving" becomes 94. Falls back to 0 if the text carries no number. */
export function thrivingPercent(study: CaseStudy): number {
  const n = Number.parseInt(study.survival, 10);
  return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
}

/** Headline figures for the section, always computed from the list above. */
export const caseStudyTotals = {
  trees: caseStudies.reduce((sum, c) => sum + c.trees, 0),
  plantings: caseStudies.length,
  countries: new Set(caseStudies.map((c) => c.country)).size,
};
