const API_URL = 'https://commons.wikimedia.org/w/api.php';

const PER_PAGE = 30;

export async function searchPhotos(query, page = 1, signal) {

  if (!query || !query.trim()) {
    return {
      photos: [],
      total_results: 0,
      next_page: null
    };
  }

  // 1. Recherche des fichiers

  const searchParams = new URLSearchParams({

    action: 'query',
    list: 'search',
    srsearch: query.trim(),
    srnamespace: '6',
    srlimit: String(PER_PAGE),
    sroffset: String((page - 1) * PER_PAGE),
    srinfo: 'totalhits',
    format: 'json',
    origin: '*'

  });

  const searchResponse = await fetch(
    `${API_URL}?${searchParams}`,
    { signal }
  );

  if (!searchResponse.ok) {
    throw new Error('Erreur lors de la recherche Wikimedia.');
  }

  const searchData = await searchResponse.json();

  if (searchData.error) {
    throw new Error(searchData.error.info);
  }

  const results = searchData.query?.search || [];

  const totalResults =
    searchData.query?.searchinfo?.totalhits || 0;

  if (results.length === 0) {

    return {
      photos: [],
      total_results: totalResults,
      next_page: null
    };

  }

  // 2. Récupération des informations des images

  const titles = results
    .map(item => item.title)
    .join('|');

  const imageParams = new URLSearchParams({

    action: 'query',
    prop: 'imageinfo',
    titles: titles,
    iiprop: 'url|user|mime|extmetadata',
    iiurlwidth: '900',
    format: 'json',
    origin: '*'

  });

  const imageResponse = await fetch(
    `${API_URL}?${imageParams}`,
    { signal }
  );

  if (!imageResponse.ok) {
    throw new Error('Impossible de récupérer les images.');
  }

  const imageData = await imageResponse.json();

  if (imageData.error) {
    throw new Error(imageData.error.info);
  }

  // 3. Organiser les informations

  const imagePages = Object.values(
    imageData.query?.pages || {}
  );

  const pagesById = new Map();

  imagePages.forEach((item) => {
    pagesById.set(item.pageid, item);
  });

  // 4. Transformer les données pour React

  const photos = results.map((result) => {

    const imagePage = pagesById.get(result.pageid);

    const info = imagePage?.imageinfo?.[0];

    if (!info || !info.mime?.startsWith('image/')) {
      return null;
    }

    const license = info.extmetadata
      ?.LicenseShortName
      ?.value
      ?.replace(/<[^>]*>/g, '') || 'See original page';

    return {

      id: imagePage.pageid,

      src: {
        large: info.thumburl || info.url,
        medium: info.thumburl || info.url,
        original: info.url
      },

      url: info.descriptionurl,

      photographer: info.user || 'Wikimedia Commons',

      license: license,

      alt: imagePage.title
        .replace('File:', '')
        .replace(/_/g, ' ')

    };

  }).filter(Boolean);

  // 5. Pagination

  return {

    photos,

    total_results: totalResults,

    next_page:
      results.length === PER_PAGE
        ? page + 1
        : null

  };

}