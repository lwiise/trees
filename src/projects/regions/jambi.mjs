// Every word and picture on the page of one region.
//
// To make the page of another region:
//   1. copy this file and change the words,
//   2. put its films and photos into public/projects/assets/<slug>/ (same names, see "Films and photos" in the README),
//   3. add it to "pages" in content.mjs. Its card on the projects page then becomes a link.
//
// A text that is still to come is written as { todo: '...' }. It shows in a softer colour (see showMarks in content.mjs).

export default {
  slug: 'jambi',
  country: 'Indonesia',
  name: 'Jambi',
  title: 'Jambi, Indonesia | Then Plant It',
  description: 'We plant trees in Meribung Village, located in Sarolangun District within Jambi Province on the island of Sumatra.',

  // The opening: the flight over the village fills the window, with the name of the country on it. The map, a title and a short text stand on one card of glass
  opening: { title: 'Restoring life in Jambi’s forest communities', text: 'Through tree planting, we help rebuild productive landscapes while preserving traditional ways of life.', alt: 'A flight over green forest and limestone hills to Meribung: red roofs along a winding road, rice fields, and mist on the mountains' },

  // The map. "data" is the file with the outlines of the country's regions (data/<data>.json), "from" its upper left corner in degrees. "province" is filled in (a name from that file). "island" are the regions the small map shows. "also" are the other regions of the country where trees are planted, in a lighter green. "areas" are the planting areas: longitude, latitude.
  // "views" are the two closer looks (left, top, width, height; 10 units are one degree, counted from "from"). "steps" are the words beside them.
  map: {
    data: 'indonesia-provinces', from: [94, 7],
    island: ['Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Kepulauan Riau', 'Sumatera Selatan', 'Bangka-Belitung', 'Lampung'],
    province: 'Jambi', also: ['Bengkulu'], areas: [{ name: 'Meribung', at: [102.46, -2.66] }],
    views: { country: [2, 6, 474, 178], near: [2, -14, 212, 212], island: [4, 8, 160, 126], region: [59, 66, 62, 47] },
    steps: [
      { title: 'Indonesia', text: 'Thousands of islands along the equator, home to some of the largest rainforests on earth.' },
      { title: 'Jambi', tag: 'Indonesia', text: 'Located on the island of Sumatra, Jambi Province is characterized by tropical rainforests, river systems, and rural communities whose livelihoods are closely tied to forest resources and agroforestry practices.' },
      { title: 'Meribung', tag: 'Sarolangun District, Jambi Province', text: 'We provide saplings to farming families in Meribung Village, who plant and care for them on their land while benefiting from the resources they produce.' },
    ],
  },

  // The snapshot: glass cards that rise over the photo, the one with the map in the middle
  snapshot: {
    title: 'Planting trees in Meribung', text: 'This project focuses on restoring degraded forest land, strengthening agroforestry systems, and supporting communities whose livelihoods are deeply connected to native forest species.',
    photo: { file: 'snap', alt: 'A woman in a wide straw hat plants a young tree, with a basket full of seedlings beside her and a green hill behind' },
    facts: [
      { icon: 'where', label: 'Where', text: 'Meribung Village, Sarolangun District, Jambi Province', map: true },
      { icon: 'threats', label: 'Main threats', text: ['Deforestation', 'Land conversion', 'Forest degradation', 'Biodiversity loss', 'Soil depletion'] },
      { icon: 'trees', label: 'Trees planted', text: ['Dogfruit (Jengkol)', 'Stink Bean (Petai)', 'Chempedak', '+ more'] },
      { icon: 'people', label: 'Beneficiaries', text: '1,500–2,500 families across Meribung Village and surrounding communities in Sarolangun District' },
      { icon: 'map', label: 'GPS map', text: 'Every tree gets a photo and its exact location.', record: true, photo: { file: 'record', alt: 'A newly planted young tree with bright green leaves in an open field, with the edge of the forest behind it', w: 1200, h: 1014 } },
    ],
  },

  story: {
    label: 'Context', title: 'Forests and native trees sustain life in Jambi',
    text: [
      'Meribung Village lies within a region of Sumatra where forests have long provided food, income, and cultural identity.',
      'Communities depend on native tree species such as jengkol (dogfruit), petai (stink bean), and chempedak—trees that are not only sources of nutrition but also important commodities in local markets.',
      'However, deforestation and land conversion are reducing forest cover and threatening these traditional systems. As forests decline, communities face reduced access to food sources and income, while biodiversity and ecosystem stability are weakened.',
      'Reforestation in Sarolangun helps restore native tree cover, rebuild agroforestry systems, and strengthen economic resilience by reintroducing species that are already part of local culture and daily life.',
    ],
    photo: { file: 'path', alt: 'Two men walk up a path, seen from behind. One carries a basket of seedlings on his back' },
  },

  // Films without sound. Files: <file>.mp4 and <file>.webp, its first picture
  films: {
    title: 'The people of Meribung',
    main: { file: 'people', alt: 'A woman in a wide straw hat and a flowered dress makes holes for young trees with a long stick' },
  },

  chapters: [
    { title: 'Our approach', text: 'We actively engage local communities in building agroforestry systems, in partnership with KKI WARSI, providing tools to restore degraded land while preserving native tree species.', film: 'pots', alt: 'Two hands set a young tree in its pot of earth down among the others in the nursery' },
    { title: 'Social impact', text: 'We provide trees to families to strengthen their land, planted within agroforestry systems that support both nutrition and income.', film: 'basket', alt: 'A woman in a wide straw hat plants a seedling beside a basket full of young trees' },
    { title: 'Environmental impact', text: 'Trees help restore forest cover, improve soil health, and rebuild habitats for wildlife.', film: 'leaves', alt: 'Rain drops on bright green leaves' },
  ],

  // standIn: false adds the quotation marks. The brief asks for a quote of the local partner here: until it is there, the founder speaks.
  quote: {
    standIn: false,
    text: 'In serving the land, we serve the people — every tree planted is a responsibility and a continuous reward.',
    by: 'Mouna Dunston, founder of Then Plant It',
  },

  numbers: {
    title: 'The project in numbers',
    photo: { file: 'hold', alt: 'Two hands hold a young tree with bright green leaves and its roots in earth' }, // cut out, without a background
    cards: [
      { label: 'Trees to be planted', value: '1,000,000' },
      { label: 'Families supported', value: '1,500–2,500' },
      { label: 'Active projects', value: '1' },
      { label: 'Geographical coverage', value: 'Meribung, Sarolangun' },
    ],
  },

  // Behind the hadith, which stands in content.mjs. Files: <file> and <file>-tall
  wildlife: { file: 'eats-bird', alt: 'A small blue and orange bird, the orange-bellied flowerpecker, hangs between ripe orange fruits' },

  gallery: {
    // Two short sentences. They come and go on the film, letter by letter, while the page scrolls
    title: 'Life around the trees', then: 'Birds, fields and families',
    film: 'village', filmAlt: 'Meribung from above: a winding road between houses, gardens and trees',
    // Left and right of the film. On phones their first pictures stand still
    sides: [
      { file: 'side-hands', alt: 'Two hands press the earth around a young tree' },
      { file: 'side-dig', alt: 'A man digs beside a basket full of young trees' },
    ],
    // Four photos, one for each corner. A click makes them large
    photos: [
      { file: 'simpai', alt: 'An orange monkey with a dark band over its eyes sits in a treetop', caption: 'Simpai, a monkey that lives only in Sumatra', focus: '52% 40%' },
      { file: 'barbet', alt: 'A green bird with a blue and yellow throat between bright leaves', caption: 'Black-browed barbet', focus: '52% 40%' },
      { file: 'corn', alt: 'Orange ears of corn', caption: 'Corn, just harvested' },
      { file: 'butterfly', alt: 'A black, white and yellow butterfly hangs from a purple flower', caption: 'Yellow glassy tiger', focus: '50% 60%' },
    ],
  },

  plant: {
    heading: 'Plant a tree in Jambi', line: 'What you plant today continues to give. Choose a sapling to plant or gift to loved ones.',
    currency: 'USD',
    // true: the prices and months below are made up. The card says so. Take it out as soon as the real ones are in
    sample: true,
    // price: a number for one tree. photo: fills the section while this tree is chosen (<name>.webp and <name>-tall.webp)
    species: [
      { name: 'Dogfruit', photo: 'choose-1', alt: 'Two hands care for the first leaves of a young tree in the nursery', price: 10, season: 'November to January' },
      { name: 'Stink Bean', photo: 'choose-2', alt: 'A hand holds the stem of a young tree with large leaves', price: 12, season: 'November to January' },
      { name: 'Chempedak', photo: 'choose-3', alt: 'A twig with small green fruit', price: 15, season: 'October to December' },
    ],
  },

  note: 'Sample page. Prices and planting times are examples.',
  sources: [],
  // Photos by others, free to use as long as their names stay here. All were cropped and made a little brighter
  credits: [
    { file: 'eats-bird', what: 'Orange-bellied flowerpecker', by: 'Erik Karits', href: 'https://www.pexels.com/photo/19946887/', licence: 'Pexels' },
    { file: 'barbet', what: 'Black-browed barbet', by: 'Kalvin Chan', href: 'https://www.inaturalist.org/observations/338781697', licence: 'CC BY 4.0' },
    { file: 'simpai', what: 'Simpai', by: 'Jun MATSUI', href: 'https://www.inaturalist.org/observations/317923879', licence: 'CC0' },
    { file: 'butterfly', what: 'Yellow glassy tiger', by: 'CaracalShan', href: 'https://www.inaturalist.org/observations/308186984', licence: 'CC BY 4.0' },
  ],
};
