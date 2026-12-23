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
  flight: { ridge: 0.062, focus: { wide: [0.6, 0.68], tall: [0.63, 0.66] }, alt: 'A flight over green forest and limestone hills to Meribung: red roofs along a winding road, rice fields, and mist on the mountains' },

  // Four cards that come up over the flight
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
  eats: [
    { file: 'woman-planting', alt: 'A woman in a straw hat plants a young tree below the hills of Meribung', focus: ['46% 60%', '49% 50%'] },
    { word: 'a bird', file: 'bird', tall: 'bird-tall', alt: 'A green bird, the fire-tufted barbet, holds an orange fruit in its bill', focus: ['50% 40%', '50% 50%'] },
    { word: 'a person', file: 'picking', tall: 'picking-tall', alt: 'Two hands pick red rambutan fruit from the tree', focus: ['50% 40%', '50% 50%'] },
    { word: 'an animal', file: 'animal', tall: 'animal-tall', alt: 'A black giant squirrel sits on a branch and eats', focus: ['50% 30%', '50% 50%'] },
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
    { file: 'bird', what: 'Fire-tufted barbet', by: 'lunarjade', href: 'https://www.inaturalist.org/observations/301786182', licence: 'CC BY 4.0' },
    { file: 'animal', what: 'Black giant squirrel', by: 'Jun MATSUI', href: 'https://www.inaturalist.org/observations/317923526', licence: 'CC0' },
    { file: 'siamang', what: 'Siamang', by: 'CaracalShan', href: 'https://www.inaturalist.org/observations/308185858', licence: 'CC BY 4.0' },
    { file: 'barbet', what: 'Black-browed barbet', by: 'Kalvin Chan', href: 'https://www.inaturalist.org/observations/338781697', licence: 'CC BY 4.0' },
    { file: 'simpai', what: 'Simpai', by: 'Jun MATSUI', href: 'https://www.inaturalist.org/observations/317923879', licence: 'CC0' },
    { file: 'butterfly', what: 'Yellow glassy tiger', by: 'CaracalShan', href: 'https://www.inaturalist.org/observations/308186984', licence: 'CC BY 4.0' },
  ],
};
