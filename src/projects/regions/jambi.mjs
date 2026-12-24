// Every word and picture on the page of one region.
//
// To make the page of another region:
//   1. copy this file and change the words,
//   2. put its films and photos into public/projects/assets/<slug>/ (same names, see "Films and photos" in the README),
//   3. add it to "pages" in content.mjs. Its card on the projects page then becomes a link.
//
// todo('...')  a text that is still to come. It shows with a dotted underline (see showMarks in content.mjs).
const todo = (text) => ({ todo: text });

export default {
  slug: 'jambi',
  country: 'Indonesia',
  name: 'Jambi',
  title: 'Jambi, Indonesia | Then Plant It',
  description: 'Plant a tree in Meribung, a village among the limestone hills of Jambi, on the island of Sumatra.',

  // The opening: the flight over the village. "ridge" is where the hills begin in the film, in parts of its height.
  // "focus" is the part of the film that stays in the round window on the map (across, down), wide and tall.
  line: 'Meribung, on the island of Sumatra',
  // What the land shows while the four facts are read: the forest shrinks as far as "share" says, grows back from "grow", and in the evening a lamp is lit at every home.
  // "times" are moments of the film in seconds. "village" and "homes" say where they are at each of those moments, "tall" is the part of the wide film that phones show (from, how wide).
  flight: {
    ridge: 0.062, focus: { wide: [0.6, 0.68], tall: [0.63, 0.66] },
    tells: {
      times: [0, 5, 9, 12, 15, 18.35], tall: [0.40625, 0.31667], grow: [0.55, 0.63],
      village: [[0.52, 0.359], [0.52, 0.396], [0.52, 0.426], [0.52, 0.447], [0.52, 0.467], [0.52, 0.476]],
      homes: [
        [[0.529, 0.423], [0.544, 0.583], [0.544, 0.683], [0.544, 0.771], [0.548, 0.847], [0.552, 0.879]],
        [[0.531, 0.418], [0.546, 0.568], [0.547, 0.648], [0.554, 0.727], [0.562, 0.795], [0.565, 0.826]],
        [[0.609, 0.436], [0.639, 0.546], [0.656, 0.617], [0.676, 0.686], [0.692, 0.745], [0.699, 0.771]],
        [[0.539, 0.411], [0.552, 0.535], [0.552, 0.603], [0.554, 0.668], [0.561, 0.722], [0.564, 0.746]],
        [[0.599, 0.393], [0.629, 0.493], [0.646, 0.553], [0.659, 0.605], [0.673, 0.649], [0.68, 0.669]],
        [[0.582, 0.392], [0.598, 0.462], [0.615, 0.519], [0.627, 0.562], [0.635, 0.596], [0.639, 0.611]],
        [[0.58, 0.392], [0.584, 0.436], [0.593, 0.482], [0.605, 0.525], [0.613, 0.555], [0.616, 0.567]],
        [[0.564, 0.391], [0.564, 0.427], [0.566, 0.459], [0.569, 0.486], [0.575, 0.516], [0.579, 0.527]],
        [[0.555, 0.369], [0.555, 0.405], [0.555, 0.435], [0.556, 0.458], [0.557, 0.478], [0.557, 0.487]],
        [[0.54, 0.359], [0.54, 0.396], [0.541, 0.426], [0.54, 0.447], [0.541, 0.465], [0.541, 0.474]],
        [[0.506, 0.367], [0.506, 0.404], [0.506, 0.433], [0.506, 0.456], [0.506, 0.478], [0.506, 0.487]],
        [[0.488, 0.356], [0.488, 0.393], [0.488, 0.422], [0.487, 0.445], [0.487, 0.465], [0.487, 0.474]],
        [[0.502, 0.312], [0.502, 0.348], [0.502, 0.378], [0.502, 0.399], [0.502, 0.414], [0.502, 0.42]],
        [[0.492, 0.295], [0.492, 0.328], [0.492, 0.358], [0.492, 0.379], [0.492, 0.394], [0.492, 0.4]],
      ],
    },
    alt: 'A flight over green forest and limestone hills to Meribung: red roofs along a winding road, rice fields, and mist on the mountains',
  },

  // Four facts, one after the other, in large words over the flight. "share": how much was left, first and later
  facts: [
    { label: 'Where', text: 'Meribung, a village among limestone hills', note: 'Sarolangun, Jambi, Sumatra' },
    { label: 'Main threats', text: 'Oil palm, mining and fires', note: 'of Jambi was natural forest', share: [[2006, 40], [2017, 22]] },
    { label: 'Trees', text: 'Raised in a nursery, planted by hand', note: todo('The species planted here') },
    { label: 'Who benefits', text: 'The families who live and farm here', note: todo('How many families') },
  ],

  // The map. "province" is lit up (a name from data/indonesia-provinces.json), "at" is the village: longitude, latitude.
  map: { province: 'Jambi', place: 'Meribung', at: [102.46, -2.66] },
  figures: [
    { value: '0', label: 'trees planted', note: 'The first can be yours' },
    { value: '1', label: 'active project' },
    { value: 'Meribung', label: 'area covered' },
    { value: todo('To come'), label: 'families supported' },
  ],

  chapters: [
    { title: 'Our approach', text: 'Each tree starts small, in a nursery. Then it goes into the ground by hand, one at a time.', film: 'hands', alt: 'Hands press the earth around a young tree' },
    { title: 'Social impact', text: 'The people who plant are the people who live here. A fruit tree feeds a family, year after year.', film: 'basket', alt: 'A woman in a wide straw hat plants a seedling beside a basket full of young trees' },
    { title: 'Environmental impact', text: 'Roots hold the soil on the slopes. Under trees, the ground takes in more of the rain.', film: 'leaves', alt: 'Rain drops on bright green leaves' },
  ],

  // With the real words set standIn to false: quotation marks are added.
  quote: {
    standIn: true,
    text: 'Here the local partner will tell, in their own words, what these trees mean to the people of Meribung.',
    by: todo('Name, title, organization'),
    photo: { file: 'young-leaf', alt: 'Two hands hold a fresh green leaf in the nursery' },
  },

  // The hadith stands in content.mjs. The picture behind it changes with the words "a bird", "a person", "an animal".
  // Files: eats-<file> and eats-<file>-tall, each as .avif and .webp. The text covers the lower left, on phones the lower part, so what matters stands to the right or above.
  eats: [
    { file: 'planting', alt: 'Two hands set a young tree with its roots in earth into the ground', focus: ['50% 50%', '50% 50%'] },
    { word: 'a bird', file: 'bird', alt: 'A small blue and orange bird, the orange-bellied flowerpecker, hangs between ripe orange fruits', focus: ['50% 40%', '50% 50%'] },
    { word: 'a person', file: 'person', alt: 'An open hand holds a red rambutan', focus: ['50% 60%', '50% 50%'] },
    { word: 'an animal', file: 'animal', alt: 'A young long-tailed macaque picks ripe wild figs in a fig tree', focus: ['50% 30%', '50% 50%'] },
  ],

  gallery: {
    title: 'Life around the trees',
    film: 'seedlings', filmAlt: 'Seedlings in the nursery from above, and a hand between the leaves',
    // Up to ten photos, in the order of the wall. The first eight also show on phones, all ten when a photo is opened
    photos: [
      { file: 'woman-planting', alt: 'A woman in a straw hat plants a young tree', caption: 'Planting in Meribung', focus: '46% 60%' },
      { file: 'siamang', alt: 'A siamang, a black gibbon, holds on to a branch with one long arm', caption: 'Siamang, a black gibbon', focus: '52% 50%' },
      { file: 'barbet', alt: 'A green bird with a blue and yellow throat between bright leaves', caption: 'Black-browed barbet', focus: '52% 40%' },
      { file: 'planting', alt: 'A man sets a young tree with its roots in earth into the ground', caption: 'Into the ground, by hand', focus: '55% 50%' },
      { file: 'flight-last', alt: 'Meribung from above: red roofs along a winding road', caption: 'Meribung from above', focus: '55% 60%' },
      { file: 'simpai', alt: 'An orange monkey with a dark band over its eyes sits in a treetop', caption: 'Simpai, a monkey that lives only in Sumatra', focus: '52% 40%' },
      { file: 'corn', alt: 'Orange ears of corn', caption: 'Corn, just harvested' },
      { file: 'butterfly', alt: 'A black, white and yellow butterfly hangs from a purple flower', caption: 'Yellow glassy tiger', focus: '50% 60%' },
      { file: 'nursery', alt: 'Shining green leaves of young trees in the nursery', caption: 'Young trees in the nursery' },
      { file: 'eggplant', alt: 'A purple eggplant between large green leaves', caption: 'Eggplant in a field', focus: '55% 50%' },
    ],
  },

  plant: {
    heading: 'Plant trees here',
    currency: null, // for example 'USD'. Needed as soon as a species has a price
    // price: a number for one tree. season: for example 'November to January'
    species: [
      { name: todo('Broad leaves'), photo: 'young-leaf', focus: '62% 50%', price: null, season: null },
      { name: todo('Feathery leaves'), photo: 'feathery', focus: '34% 40%', price: null, season: null },
      { name: todo('Pointed leaves'), photo: 'nursery', focus: '52% 55%', price: null, season: null },
    ],
  },

  walk: { file: 'path', alt: 'Two men walk up a path, seen from behind. One carries a basket of seedlings on his back' },
  note: 'Sample page. Words with dots under them are still to come.',
  sources: [{ text: 'Forest in Jambi: World Bank, 2021', href: 'https://documents1.worldbank.org/curated/en/118101636014904768/pdf/Concept-Project-Information-Document-PID-ID-Jambi-Emission-Reduction-Results-Project-P175144.pdf' }],
  // Photos by others, free to use as long as their names stay here. All were cropped and made a little brighter
  credits: [
    { file: 'eats-bird', what: 'Orange-bellied flowerpecker', by: 'Erik Karits', href: 'https://www.pexels.com/photo/19946887/', licence: 'Pexels' },
    { file: 'eats-person', what: 'Rambutan', href: 'https://www.pexels.com/photo/8766191/', licence: 'Pexels' },
    { file: 'eats-animal', what: 'Long-tailed macaque', by: 'Erik Karits', href: 'https://www.pexels.com/photo/23849295/', licence: 'Pexels' },
    { file: 'siamang', what: 'Siamang', by: 'CaracalShan', href: 'https://www.inaturalist.org/observations/308185858', licence: 'CC BY 4.0' },
    { file: 'barbet', what: 'Black-browed barbet', by: 'Kalvin Chan', href: 'https://www.inaturalist.org/observations/338781697', licence: 'CC BY 4.0' },
    { file: 'simpai', what: 'Simpai', by: 'Jun MATSUI', href: 'https://www.inaturalist.org/observations/317923879', licence: 'CC0' },
    { file: 'butterfly', what: 'Yellow glassy tiger', by: 'CaracalShan', href: 'https://www.inaturalist.org/observations/308186984', licence: 'CC BY 4.0' },
  ],
};
