// Every word and picture on the page of one region.
//
// To make the page of another region:
//   1. copy this file and change the words,
//   2. put its films and photos into public/projects/assets/<slug>/ (same names, see "Films and photos" in the README),
//   3. add it to "pages" in content.mjs. Its card on the projects page then becomes a link.
//
// todo('...')  a text that is still to come. It shows in a softer colour (see showMarks in content.mjs).
const todo = (text) => ({ todo: text });

export default {
  slug: 'jambi',
  country: 'Indonesia',
  name: 'Jambi',
  title: 'Jambi, Indonesia | Then Plant It',
  description: 'Plant a tree in Meribung, a village among the limestone hills of Jambi, on the island of Sumatra.',

  // The opening: the flight over the village fills the screen. A title and a short text stand above the name of the country, the map beside them
  opening: { title: 'Planting new beginnings in Sumatra’s forests', text: 'This project helps revive ecosystems, protect watersheds and strengthen the community.', alt: 'A flight over green forest and limestone hills to Meribung: red roofs along a winding road, rice fields, and mist on the mountains' },

  // The map. "data" is the file with the outlines of the country's regions (data/<data>.json), "from" its upper left corner in degrees. "province" is filled in (a name from that file). "island" are the regions the small map shows. "also" are the other regions of the country where trees are planted, in a lighter green. "areas" are the planting areas: longitude, latitude.
  // "views" are the two closer looks (left, top, width, height; 10 units are one degree, counted from "from"). "steps" are the words beside them.
  map: {
    data: 'indonesia-provinces', from: [94, 7],
    island: ['Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Kepulauan Riau', 'Sumatera Selatan', 'Bangka-Belitung', 'Lampung'],
    province: 'Jambi', also: ['Bengkulu'], areas: [{ name: 'Meribung', at: [102.46, -2.66] }],
    views: { country: [2, 6, 474, 178], island: [4, 8, 160, 126], region: [59, 66, 62, 47] },
    steps: [
      { title: 'Indonesia', text: 'Thousands of islands along the equator, home to some of the largest rainforests on earth.' },
      { title: 'Jambi', tag: 'Indonesia', text: 'A province on the island of Sumatra. It reaches from the mountains in the west to the sea in the east.' },
      { title: 'Meribung', tag: 'Jambi, Indonesia', text: 'A village among limestone hills. This is where the trees are planted.', more: todo('More planting areas to come') },
    ],
  },

  // The snapshot: glass cards that rise over the photo, the one with the map in the middle
  snapshot: {
    title: 'Planting trees in Meribung', text: 'We plant with the families who live and farm here.',
    photo: { file: 'snap', alt: 'A woman in a wide straw hat plants a young tree, with a basket full of seedlings beside her and a green hill behind' },
    facts: [
      { icon: 'where', label: 'Where', text: 'Meribung, in Jambi, on the island of Sumatra', map: true },
      { icon: 'threats', label: 'Main threats', text: ['Oil palm expansion', 'Logging'] },
      { icon: 'trees', label: 'Trees planted', text: todo('Tree names to come') },
      { icon: 'people', label: 'Beneficiaries', text: 'The families of Meribung' },
      { icon: 'map', label: 'GPS map', text: 'Every tree gets a photo and its exact location.', photo: { file: 'record', alt: 'A newly planted young tree with bright green leaves in an open field, with the edge of the forest behind it', w: 1200, h: 1014 } },
    ],
  },

  story: {
    label: 'The place', title: 'Restoring native forests on the island of Sumatra',
    text: [
      'Over the past 20 years, Indonesia has lost 30.8 million hectares of forest, mainly to oil palm expansion and logging.',
      'Here in Meribung, young trees grow up in a nursery first. Then they are planted by hand.',
    ],
    photo: { file: 'path', alt: 'Two men walk up a path, seen from behind. One carries a basket of seedlings on his back' },
  },

  // Films without sound. Files: <file>.mp4 and <file>.webp, its first picture
  films: {
    title: 'The people of Meribung',
    main: { file: 'people', alt: 'A woman in a wide straw hat and a flowered dress makes holes for young trees with a long stick' },
    shorts: [
      { file: 'dig', alt: 'A man digs beside a basket full of young trees', caption: 'Digging' },
      { file: 'rows', alt: 'Rows of young trees in the nursery', caption: 'Raising young trees' },
      { file: 'hands-tall', alt: 'Hands press the earth around a young tree', caption: 'Planting by hand' },
    ],
  },

  chapters: [
    { title: 'Our approach', text: 'Each tree starts small, in a nursery. Then it goes into the ground by hand, one at a time.', film: 'seedlings', alt: 'Hands reach between bright green young trees in the nursery' },
    { title: 'Social impact', text: 'When a tree bears fruit, families can use it for their livelihoods. That makes the whole community stronger.', film: 'basket', alt: 'A woman in a wide straw hat plants a seedling beside a basket full of young trees' },
    { title: 'Environmental impact', text: 'Roots hold the soil on the slopes. Under trees, the ground takes in more of the rain.', film: 'leaves', alt: 'Rain drops on bright green leaves' },
  ],

  // With the real words set standIn to false: quotation marks are added.
  quote: {
    standIn: true,
    text: 'Here the local partner will tell, in their own words, what these trees mean to the people of Meribung.',
    by: todo('Name, title and organization to come'),
  },

  numbers: {
    title: 'The project in numbers',
    photo: { file: 'hold', alt: 'Two hands hold a young tree with bright green leaves and its roots in earth' }, // cut out, without a background
    cards: [
      { label: 'Trees planted', value: '0' },
      { label: 'Families supported', value: todo('To come') },
      { label: 'Active projects', value: '1' },
      { label: 'Geographical coverage', value: 'Meribung, Jambi' },
    ],
  },

  // Behind the hadith, which stands in content.mjs. Files: <file> and <file>-tall
  wildlife: { file: 'eats-bird', alt: 'A small blue and orange bird, the orange-bellied flowerpecker, hangs between ripe orange fruits' },

  gallery: {
    title: 'Life around the trees',
    film: 'village', filmAlt: 'Meribung from the air: a winding road between red roofs and green fields',
    // Up to ten photos, in the order of the wall. The first eight also show on phones, all ten when a photo is opened
    photos: [
      { file: 'woman-planting', alt: 'A woman in a straw hat plants a young tree', caption: 'Planting in Meribung', focus: '46% 60%' },
      { file: 'siamang', alt: 'A siamang, a black gibbon, holds on to a branch with one long arm', caption: 'Siamang, a black gibbon', focus: '52% 50%' },
      { file: 'barbet', alt: 'A green bird with a blue and yellow throat between bright leaves', caption: 'Black-browed barbet', focus: '52% 40%' },
      { file: 'planting', alt: 'A man sets a young tree with its roots in earth into the ground', caption: 'Into the ground, by hand', focus: '55% 50%' },
      { file: 'feathery', alt: 'Two hands beside a young tree with feathery leaves, just set into the ground', caption: 'A young tree, just planted', focus: '66% 50%' },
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
      { name: todo('Tree 1'), photo: 'young-leaf', focus: '62% 50%', price: null, season: null },
      { name: todo('Tree 2'), photo: 'kind-hand', focus: '55% 50%', price: null, season: null },
      { name: todo('Tree 3'), photo: 'kind-leaves', focus: '50% 50%', price: null, season: null },
    ],
  },

  note: 'Sample page. Facts marked “to come” are still to come.',
  sources: [],
  // Photos by others, free to use as long as their names stay here. All were cropped and made a little brighter
  credits: [
    { file: 'eats-bird', what: 'Orange-bellied flowerpecker', by: 'Erik Karits', href: 'https://www.pexels.com/photo/19946887/', licence: 'Pexels' },
    { file: 'siamang', what: 'Siamang', by: 'CaracalShan', href: 'https://www.inaturalist.org/observations/308185858', licence: 'CC BY 4.0' },
    { file: 'barbet', what: 'Black-browed barbet', by: 'Kalvin Chan', href: 'https://www.inaturalist.org/observations/338781697', licence: 'CC BY 4.0' },
    { file: 'simpai', what: 'Simpai', by: 'Jun MATSUI', href: 'https://www.inaturalist.org/observations/317923879', licence: 'CC0' },
    { file: 'butterfly', what: 'Yellow glassy tiger', by: 'CaracalShan', href: 'https://www.inaturalist.org/observations/308186984', licence: 'CC BY 4.0' },
  ],
};
