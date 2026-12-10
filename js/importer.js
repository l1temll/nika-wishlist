const basketCache = {};

function formatBasket(n) {
  return String(n).padStart(2, '0');
}

function getWbBaseUrl(nmId, basketNum) {
  const vol = Math.floor(nmId / 100000);
  const part = Math.floor(nmId / 1000);
  return `https://basket-${formatBasket(basketNum)}.wbbasket.ru/vol${vol}/part${part}/${nmId}`;
}

function guessInitialBaskets(vol) {
  // Approximate mapping to minimize probing requests
  let guess = 1;
  if (vol <= 143) guess = 1;
  else if (vol <= 287) guess = 2;
  else if (vol <= 431) guess = 3;
  else if (vol <= 719) guess = 4;
  else if (vol <= 1007) guess = 5;
  else if (vol <= 1061) guess = 6;
  else if (vol <= 1115) guess = 7;
  else if (vol <= 1169) guess = 8;
  else if (vol <= 1313) guess = 9;
  else if (vol <= 1601) guess = 10;
  else if (vol <= 1655) guess = 11;
  else if (vol <= 1919) guess = 12;
  else if (vol <= 2045) guess = 13;
  else if (vol <= 2189) guess = 14;
  else if (vol <= 2405) guess = 15;
  else if (vol <= 2621) guess = 16;
  else if (vol <= 2837) guess = 17;
  else if (vol <= 3053) guess = 18;
  else if (vol <= 3269) guess = 19;
  else if (vol <= 3485) guess = 20;
  else guess = Math.min(36, Math.floor(vol / 180) + 1);

  const ordered = [];
  if (basketCache[vol]) ordered.push(basketCache[vol]);
  for (let delta = 0; delta <= 36; delta++) {
    if (guess + delta <= 36 && !ordered.includes(guess + delta)) ordered.push(guess + delta);
    if (delta > 0 && guess - delta >= 1 && !ordered.includes(guess - delta)) ordered.push(guess - delta);
  }
  return ordered;
}

async function fetchWbCard(nmId) {
  const vol = Math.floor(nmId / 100000);
  const candidates = guessInitialBaskets(vol);

  // Probe in fast parallel batches of 6
  for (let i = 0; i < candidates.length; i += 6) {
    const batch = candidates.slice(i, i + 6);
    try {
      const result = await Promise.any(
        batch.map(async (basketNum) => {
          const base = getWbBaseUrl(nmId, basketNum);
          const res = await fetch(`${base}/info/ru/card.json`);
          if (!res.ok) throw new Error('Not found');
          const data = await res.json();
          return { basketNum, base, data };
        })
      );
      basketCache[vol] = result.basketNum;
      return result;
    } catch {
      // Continue to next batch
    }
  }
  throw new Error('Не удалось найти карточку Wildberries по этому артикулу.');
}

async function fetchWbPriceFromHistory(baseUrl) {
  try {
    const res = await fetch(`${baseUrl}/info/price-history.json`);
    if (!res.ok) return null;
    const history = await res.json();
    if (!Array.isArray(history) || !history.length) return null;
    const last = history[history.length - 1];
    const rub = last?.price?.RUB;
    if (typeof rub === 'number' && rub > 0) {
      return Math.round(rub / 100);
    }
  } catch {
    // Ignore optional price history errors
  }
  return null;
}

function mapWbCategory(subjRoot, subjName) {
  const hay = `${subjRoot || ''} ${subjName || ''}`.toLowerCase();
  if (/одежд|обув|бель|трикотаж|плать|свитер|куртк|шарф|шапк/.test(hay)) return 'Одежда и обувь';
  if (/красот|космет|парфюм|уход|макияж|крем/.test(hay)) return 'Красота и уход';
  if (/дом|текстил|посуд|кухн|свеч|интерьер|мебел|декор/.test(hay)) return 'Дом и уют';
  if (/электрон|техник|наушник|смарт|гаджет|фото|компьютер/.test(hay)) return 'Техника';
  if (/аксессуар|сумк|рюкзак|украшен|бижутер|ювелир|очк|час/.test(hay)) return 'Аксессуары';
  if (/книг|хобби|творч|канцеляр|игр/.test(hay)) return 'Хобби и книги';
  return subjName || 'Другое';
}

function transliterateSlug(slug) {
  const map = {
    shch: 'щ', sch: 'щ', yo: 'ё', zh: 'ж', kh: 'х', ts: 'ц', ch: 'ч', sh: 'ш',
    yu: 'ю', ya: 'я', ey: 'ей', ay: 'ай', oy: 'ой', iy: 'ий', yy: 'ый',
    a: 'а', b: 'б', v: 'в', g: 'г', d: 'д', e: 'е', z: 'з', i: 'и', y: 'й',
    k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', r: 'р', s: 'с', t: 'т',
    u: 'у', f: 'ф', h: 'х', c: 'ц', w: 'в', x: 'кс', q: 'к', j: 'дж'
  };
  let text = slug.toLowerCase().replace(/-\d+$/, '').replace(/-/g, ' ').trim();
  for (const [lat, cyr] of Object.entries(map)) {
    text = text.replaceAll(lat, cyr);
  }
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function extractWbNmId(input) {
  const clean = (input || '').trim();
  if (/^\d{5,12}$/.test(clean)) return Number(clean);
  const catalogMatch = clean.match(/wildberries\.[a-z.]+\/catalog\/(\d+)/i) || clean.match(/wb\.ru\/catalog\/(\d+)/i);
  if (catalogMatch) return Number(catalogMatch[1]);
  const paramMatch = clean.match(/[?&]nm=(\d+)/i);
  if (paramMatch) return Number(paramMatch[1]);
  return null;
}

export function isOzonInput(input) {
  return /ozon\.(ru|by|kz|com)/i.test(input || '');
}

export async function importMarketplaceCard(rawInput) {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) {
    throw new Error('Вставьте ссылку на товар Wildberries / Ozon или артикул WB.');
  }

  // 1. Wildberries
  const nmId = extractWbNmId(trimmed);
  if (nmId) {
    const { base, data } = await fetchWbCard(nmId);
    const photoCount = Math.min(6, Math.max(1, Number(data?.media?.photo_count) || 1));
    const images = [];
    for (let i = 1; i <= photoCount; i++) {
      images.push(`${base}/images/big/${i}.webp`);
    }

    const price = await fetchWbPriceFromHistory(base);
    const canonicalUrl = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://www.wildberries.ru/catalog/${nmId}/detail.aspx`;

    return {
      source: 'wb',
      title: data.imt_name || data.subj_name || `Товар WB #${nmId}`,
      brand: data.selling?.brand_name ? `${data.selling.brand_name} · WB` : 'Wildberries',
      category: mapWbCategory(data.subj_root_name, data.subj_name),
      price,
      url: canonicalUrl,
      note: data.nm_colors_names ? `Цвет: ${data.nm_colors_names}` : '',
      images,
      message:
        price !== null
          ? `Загружено с Wildberries: название, бренд, ${images.length} фото и ориентировочная цена.`
          : `Загружено с Wildberries: название, бренд и ${images.length} фото. Укажите актуальную цену в ₽.`
    };
  }

  // 2. Ozon
  if (isOzonInput(trimmed)) {
    let urlObj;
    try {
      urlObj = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : 'https://' + trimmed);
    } catch {
      throw new Error('Некорректная ссылка Ozon.');
    }

    const cleanUrl = `${urlObj.origin}${urlObj.pathname}`;
    const slugMatch = urlObj.pathname.match(/\/product\/([^/]+)/i);
    const guessedTitle = slugMatch ? transliterateSlug(slugMatch[1]) : '';

    return {
      source: 'ozon',
      title: guessedTitle,
      brand: 'Ozon',
      category: '',
      price: null,
      url: cleanUrl,
      note: '',
      images: [],
      message:
        'Ссылка Ozon распознана: адрес и черновик названия из URL подставлены. Ozon защищает карточки от прямого чтения с внешних сайтов — уточните название, цену и вставьте ссылку на фото или загрузите картинку ниже.'
    };
  }

  throw new Error('Не удалось распознать ссылку Wildberries или Ozon (или цифровой артикул WB).');
}
