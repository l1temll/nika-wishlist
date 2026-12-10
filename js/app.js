import {
  WishlistStore,
  getSavedGuestName,
  setSavedGuestName
} from './storage.js?v=11';
import { importMarketplaceCard } from './importer.js?v=11';

const PRESET_CATEGORIES = [
  'Одежда и обувь',
  'Красота и уход',
  'Дом и уют',
  'Техника',
  'Аксессуары',
  'Хобби и книги',
  'Впечатления'
];

const PLACEHOLDER_IMG =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400">
      <rect width="300" height="400" fill="#EAE6DC"/>
      <rect x="20" y="20" width="260" height="360" fill="none" stroke="#B9B2A4" stroke-width="1"/>
      <text x="150" y="198" text-anchor="middle" font-family="Georgia, serif" font-size="18" fill="#5B6964">Без фото</text>
      <text x="150" y="220" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#7B8781">Добавьте изображение</text>
    </svg>`
  );

const store = new WishlistStore();

const filters = {
  priceMin: null,
  priceMax: null,
  category: 'all',
  marketplace: 'all',
  status: 'all',
  sort: 'default',
  query: ''
};

let prevPriceBounds = { min: 0, max: 0 };

let detailItemId = null;
let detailImgIndex = 0;
let actionContext = null; // { itemId, mode: 'book' | 'pay' }
let editorPhotos = [];
let snowEnabled = true;

// DOM refs
const curtainShell = document.getElementById('curtainShell');
const curtainToggle = document.getElementById('curtainToggle');
const curtainPanel = document.getElementById('curtainPanel');
const activeFilterSummary = document.getElementById('activeFilterSummary');
const priceMinLabel = document.getElementById('priceMinLabel');
const priceMaxLabel = document.getElementById('priceMaxLabel');
const priceMinRange = document.getElementById('priceMinRange');
const priceMaxRange = document.getElementById('priceMaxRange');
const priceTrackFill = document.getElementById('priceTrackFill');
const categoryChips = document.getElementById('categoryChips');
const marketplaceChips = document.getElementById('marketplaceChips');
const statusChips = document.getElementById('statusChips');
const sortSelect = document.getElementById('sortSelect');
const resetFiltersBtn = document.getElementById('resetFiltersBtn');
const searchInput = document.getElementById('searchInput');
const resultCount = document.getElementById('resultCount');
const wishlistGrid = document.getElementById('wishlistGrid');
const emptyState = document.getElementById('emptyState');
const emptyResetBtn = document.getElementById('emptyResetBtn');

const roleBadge = document.getElementById('roleBadge');
const toggleGuestPreviewBtn = document.getElementById('toggleGuestPreviewBtn');
const openAddModalBtn = document.getElementById('openAddModalBtn');
const openSettingsBtn = document.getElementById('openSettingsBtn');
const firstAdminNotice = document.getElementById('firstAdminNotice');
const adminKeyHint = document.getElementById('adminKeyHint');
const openSyncFromBannerBtn = document.getElementById('openSyncFromBannerBtn');
const dismissBannerBtn = document.getElementById('dismissBannerBtn');
const adminLoginBtn = document.getElementById('adminLoginBtn');

const wishlistTitle = document.getElementById('wishlistTitle');
const wishlistSubtitle = document.getElementById('wishlistSubtitle');
const statTotal = document.getElementById('statTotal');
const statAvailable = document.getElementById('statAvailable');
const statPaid = document.getElementById('statPaid');
const syncStatusLine = document.getElementById('syncStatusLine');

// Detail modal refs
const detailModal = document.getElementById('detailModal');
const detailMainImg = document.getElementById('detailMainImg');
const detailPrevImg = document.getElementById('detailPrevImg');
const detailNextImg = document.getElementById('detailNextImg');
const detailThumbs = document.getElementById('detailThumbs');
const detailCategory = document.getElementById('detailCategory');
const detailStatusTag = document.getElementById('detailStatusTag');
const detailTitle = document.getElementById('detailTitle');
const detailPrice = document.getElementById('detailPrice');
const detailBrand = document.getElementById('detailBrand');
const detailSize = document.getElementById('detailSize');
const detailNote = document.getElementById('detailNote');
const detailLink = document.getElementById('detailLink');
const detailBookingInfo = document.getElementById('detailBookingInfo');
const detailActions = document.getElementById('detailActions');

// Action modal refs
const actionModal = document.getElementById('actionModal');
const actionModalTitle = document.getElementById('actionModalTitle');
const actionModalDesc = document.getElementById('actionModalDesc');
const actionForm = document.getElementById('actionForm');
const guestNameInput = document.getElementById('guestNameInput');
const markPaidImmediateWrap = document.getElementById('markPaidImmediateWrap');
const markPaidImmediate = document.getElementById('markPaidImmediate');
const actionSubmitBtn = document.getElementById('actionSubmitBtn');

// Editor modal refs
const editorModal = document.getElementById('editorModal');
const editorTitle = document.getElementById('editorTitle');
const editorForm = document.getElementById('editorForm');
const importUrlInput = document.getElementById('importUrlInput');
const importCardBtn = document.getElementById('importCardBtn');
const importStatusHint = document.getElementById('importStatusHint');
const editItemId = document.getElementById('editItemId');
const editTitle = document.getElementById('editTitle');
const editPrice = document.getElementById('editPrice');
const editPriceHint = document.getElementById('editPriceHint');
const editBrand = document.getElementById('editBrand');
const editCategory = document.getElementById('editCategory');
const editPriority = document.getElementById('editPriority');
const editSizeWrap = document.getElementById('editSizeWrap');
const editSize = document.getElementById('editSize');
const editUrl = document.getElementById('editUrl');
const editNote = document.getElementById('editNote');
const imageFileInput = document.getElementById('imageFileInput');
const imageUrlInput = document.getElementById('imageUrlInput');
const addImageUrlBtn = document.getElementById('addImageUrlBtn');
const editorPhotosList = document.getElementById('editorPhotosList');
const editorStatusControls = document.getElementById('editorStatusControls');
const editorCurrentStatus = document.getElementById('editorCurrentStatus');
const resetItemStatusBtn = document.getElementById('resetItemStatusBtn');
const deleteItemBtn = document.getElementById('deleteItemBtn');

// Settings modal refs
const settingsModal = document.getElementById('settingsModal');
const adminAuthLoginBlock = document.getElementById('adminAuthLoginBlock');
const adminKeyInput = document.getElementById('adminKeyInput');
const adminAuthError = document.getElementById('adminAuthError');
const submitAdminKeyBtn = document.getElementById('submitAdminKeyBtn');
const adminSettingsBody = document.getElementById('adminSettingsBody');
const settingTitleInput = document.getElementById('settingTitleInput');
const settingSubtitleInput = document.getElementById('settingSubtitleInput');
const colorPresets = document.getElementById('colorPresets');
const accentColorPicker = document.getElementById('accentColorPicker');
const accentHexInput = document.getElementById('accentHexInput');
const resetColorBtn = document.getElementById('resetColorBtn');
const saveGeneralSettingsBtn = document.getElementById('saveGeneralSettingsBtn');
const modalSyncBadge = document.getElementById('modalSyncBadge');
const firebaseUrlInput = document.getElementById('firebaseUrlInput');
const saveFirebaseBtn = document.getElementById('saveFirebaseBtn');
const copyGuestLinkBtn = document.getElementById('copyGuestLinkBtn');
const copyAdminLinkBtn = document.getElementById('copyAdminLinkBtn');
const exportJsonBtn = document.getElementById('exportJsonBtn');
const importJsonInput = document.getElementById('importJsonInput');
const displayAdminSecret = document.getElementById('displayAdminSecret');

const toastEl = document.getElementById('toast');
let toastTimer = null;

const DEFAULT_ACCENT = '#dec8b4';
let snowRgb = '222, 200, 180';

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16)
  ];
}

function rgbToHex(r, g, b) {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixRgb(rgb1, rgb2, weight2) {
  const w1 = 1 - weight2;
  return [
    rgb1[0] * w1 + rgb2[0] * weight2,
    rgb1[1] * w1 + rgb2[1] * weight2,
    rgb1[2] * w1 + rgb2[2] * weight2
  ];
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb(h, s, l) {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p, q, t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255)
  ];
}

function applyAccentTheme(rawHex) {
  const valid = typeof rawHex === 'string' && /^#[0-9a-f]{6}$/i.test(rawHex.trim());
  const hex = valid ? rawHex.trim().toLowerCase() : DEFAULT_ACCENT;
  const rgb = hexToRgb(hex);
  const [h, s, l] = rgbToHsl(...rgb);
  const lum = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;

  const hoverRgb = lum > 0.45 ? mixRgb(rgb, [0, 0, 0], 0.12) : mixRgb(rgb, [255, 255, 255], 0.14);
  // Derive readable hues directly from the chosen color's HSL hue instead of mixing toward black
  const inkRgb = hslToRgb(h, Math.min(0.68, s * 1.15), Math.min(0.35, l));
  const deepRgb = hslToRgb(h, Math.min(0.72, s * 1.2), Math.min(0.45, Math.max(0.28, l)));
  const inkSoftRgb = hslToRgb(h, Math.min(0.55, s * 0.95), 0.43);
  const inkMutedRgb = hslToRgb(h, Math.min(0.45, s * 0.8), 0.55);
  const accentInkRgb = lum > 0.45 ? hslToRgb(h, Math.min(0.65, s * 1.15), 0.25) : [255, 255, 255];

  const softRgb = mixRgb(rgb, [255, 255, 255], 0.84);
  const lineRgb = mixRgb(rgb, [255, 255, 255], 0.72);
  const lineStrongRgb = mixRgb(rgb, [255, 255, 255], 0.48);
  const paperAltRgb = mixRgb(rgb, [255, 255, 255], 0.88);

  const root = document.documentElement.style;
  root.setProperty('--accent', hex);
  root.setProperty('--accent-hover', rgbToHex(...hoverRgb));
  root.setProperty('--accent-deep', rgbToHex(...deepRgb));
  root.setProperty('--accent-ink', rgbToHex(...accentInkRgb));
  root.setProperty('--accent-soft', rgbToHex(...softRgb));
  root.setProperty('--booked-bg', rgbToHex(...softRgb));
  root.setProperty('--paper-alt', rgbToHex(...paperAltRgb));
  root.setProperty('--line', rgbToHex(...lineRgb));
  root.setProperty('--line-strong', rgbToHex(...lineStrongRgb));
  root.setProperty('--ink', rgbToHex(...inkRgb));
  root.setProperty('--ink-soft', rgbToHex(...inkSoftRgb));
  root.setProperty('--ink-muted', rgbToHex(...inkMutedRgb));

  snowRgb = `${rgb[0]}, ${rgb[1]}, ${rgb[2]}`;

  if (accentColorPicker) accentColorPicker.value = hex;
  if (accentHexInput) accentHexInput.value = hex.toUpperCase();
  colorPresets?.querySelectorAll('.color-swatch').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.color?.toLowerCase() === hex);
  });
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderSafeTitle(rawTitle) {
  // Allow only <em>...</em> emphasis for editorial heading
  const escaped = escapeHtml(rawTitle);
  return escaped.replace(/&lt;em&gt;(.*?)&lt;\/em&gt;/gi, '<em>$1</em>');
}

function formatPrice(val) {
  return new Intl.NumberFormat('ru-RU').format(Math.round(Number(val) || 0)) + ' ₽';
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2800);
}

function openModal(modal) {
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal(modal) {
  modal.classList.add('hidden');
  if (!document.querySelector('.modal-backdrop:not(.hidden)')) {
    document.body.style.overflow = '';
  }
}

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.getAttribute('data-close'));
    if (target) closeModal(target);
  });
});

document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal(backdrop);
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach(closeModal);
  }
});

// Top Curtain ("Шторка") Toggle
curtainToggle.addEventListener('click', () => {
  const collapsed = curtainShell.classList.toggle('is-collapsed');
  curtainToggle.setAttribute('aria-expanded', String(!collapsed));
  curtainPanel.setAttribute('aria-hidden', String(collapsed));
});

function getAllCategories() {
  const set = new Set(PRESET_CATEGORIES);
  for (const item of store.state.items) {
    if (item.category) set.add(item.category);
  }
  return Array.from(set);
}

function renderCategoryChips() {
  const categories = getAllCategories();
  const chips = [
    `<button type="button" class="chip ${filters.category === 'all' ? 'is-active' : ''}" data-category="all">Все категории</button>`,
    ...categories.map(
      (cat) =>
        `<button type="button" class="chip ${filters.category === cat ? 'is-active' : ''}" data-category="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
    )
  ];
  categoryChips.innerHTML = chips.join('');

  // Keep datalist synced for admin editor
  const datalist = document.getElementById('categorySuggestions');
  datalist.innerHTML = categories.map((c) => `<option value="${escapeHtml(c)}"></option>`).join('');
}

function getPriceBounds() {
  const items = store.state.items;
  if (!items.length) return { min: 0, max: 0 };
  let min = Infinity;
  let max = -Infinity;
  for (const item of items) {
    const p = Number(item.price) || 0;
    if (p < min) min = p;
    if (p > max) max = p;
  }
  return { min, max };
}

function syncPriceBounds(forceReset = false) {
  const bounds = getPriceBounds();
  if (forceReset || filters.priceMin === null || filters.priceMin === prevPriceBounds.min) {
    filters.priceMin = bounds.min;
  } else {
    filters.priceMin = Math.max(bounds.min, Math.min(bounds.max, filters.priceMin));
  }

  if (forceReset || filters.priceMax === null || filters.priceMax === prevPriceBounds.max) {
    filters.priceMax = bounds.max;
  } else {
    filters.priceMax = Math.min(bounds.max, Math.max(filters.priceMin, filters.priceMax));
  }

  prevPriceBounds = bounds;
  renderPriceSlider(bounds);
}

function renderPriceSlider(bounds = getPriceBounds()) {
  const { min, max } = bounds;
  const minVal = filters.priceMin ?? min;
  const maxVal = filters.priceMax ?? max;

  priceMinRange.min = String(min);
  priceMinRange.max = String(max);
  priceMinRange.step = '1';
  priceMinRange.value = String(minVal);

  priceMaxRange.min = String(min);
  priceMaxRange.max = String(max);
  priceMaxRange.step = '1';
  priceMaxRange.value = String(maxVal);

  const disabled = min >= max;
  priceMinRange.disabled = disabled;
  priceMaxRange.disabled = disabled;

  priceMinLabel.textContent = formatPrice(minVal);
  priceMaxLabel.textContent = formatPrice(maxVal);

  const span = max - min;
  const leftPct = span > 0 ? ((minVal - min) / span) * 100 : 0;
  const rightPct = span > 0 ? ((maxVal - min) / span) * 100 : 100;
  priceTrackFill.style.left = `${leftPct}%`;
  priceTrackFill.style.width = `${Math.max(0, rightPct - leftPct)}%`;
}

function getItemMarketplaces(item) {
  const url = (item.url || '').toLowerCase();
  const brand = (item.brand || '').toLowerCase();
  const isWb =
    /wildberries\.|wb\.ru|wbbasket\.ru/i.test(url) ||
    /(^|[\s/·,;.(])(wb|wildberries|вб)($|[\s/·,;.)])/i.test(brand);
  const isOzon =
    /ozon\.|ozone\.ru/i.test(url) ||
    /(^|[\s/·,;.(])(ozon|озон)($|[\s/·,;.)])/i.test(brand);
  return { isWb, isOzon, isOther: !isWb && !isOzon };
}

function isClothingOrShoesCategory(category) {
  return /одежд|обув|верхн|плать|брюк|джинс|куртк|кофт|свитер|юбк|футболк|кроссов|ботин|сапог|туфл/i.test(
    category || ''
  );
}

function syncSizeFieldVisibility(hasSavedSize = false) {
  const show = isClothingOrShoesCategory(editCategory.value) || Boolean(hasSavedSize);
  editSizeWrap.classList.toggle('hidden', !show);
}

function getFilteredItems() {
  const q = filters.query.trim().toLowerCase();
  const minBound = filters.priceMin ?? 0;
  const maxBound = filters.priceMax ?? Infinity;
  const list = store.state.items.filter((item) => {
    const p = Number(item.price) || 0;
    if (p < minBound || p > maxBound) return false;
    if (filters.category !== 'all' && item.category !== filters.category) return false;
    if (filters.marketplace !== 'all') {
      const mp = getItemMarketplaces(item);
      if (filters.marketplace === 'wb' && !mp.isWb) return false;
      if (filters.marketplace === 'ozon' && !mp.isOzon) return false;
      if (filters.marketplace === 'other' && !mp.isOther) return false;
    }
    if (filters.status !== 'all' && item.status !== filters.status) return false;
    if (q) {
      const hay = `${item.title} ${item.brand} ${item.category} ${item.size || ''} ${item.note}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const priorityRank = { dream: 3, high: 2, normal: 1 };
  if (filters.sort === 'price-asc') {
    list.sort((a, b) => a.price - b.price);
  } else if (filters.sort === 'price-desc') {
    list.sort((a, b) => b.price - a.price);
  } else if (filters.sort === 'priority') {
    list.sort((a, b) => (priorityRank[b.priority] || 1) - (priorityRank[a.priority] || 1));
  } else {
    list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }
  return list;
}

function updateFilterSummary() {
  const parts = [];
  const bounds = getPriceBounds();
  if (
    bounds.max > bounds.min &&
    ((filters.priceMin !== null && filters.priceMin > bounds.min) ||
      (filters.priceMax !== null && filters.priceMax < bounds.max))
  ) {
    parts.push(`${formatPrice(filters.priceMin)} – ${formatPrice(filters.priceMax)}`);
  }
  if (filters.category !== 'all') parts.push(filters.category);
  if (filters.marketplace !== 'all') {
    const mpMap = { wb: 'WB', ozon: 'Ozon', other: 'Другие' };
    parts.push(mpMap[filters.marketplace] || filters.marketplace);
  }
  if (filters.status !== 'all') {
    const map = { available: 'Свободно', booked: 'Забронировано', paid: 'Оплачено' };
    parts.push(map[filters.status] || filters.status);
  }
  if (filters.query.trim()) parts.push(`«${filters.query.trim()}»`);

  const hasAny = parts.length > 0 || filters.sort !== 'default';
  activeFilterSummary.textContent = parts.length ? parts.join(' · ') : 'Все подарки';
  resetFiltersBtn.classList.toggle('hidden', !hasAny);
}

function renderRoleAndHeader() {
  applyAccentTheme(store.state.meta.accentColor || DEFAULT_ACCENT);
  const isAdminEffective = store.effectiveIsAdmin;
  const items = store.state.items;
  const total = items.length;
  const available = items.filter((i) => i.status === 'available').length;
  const paid = items.filter((i) => i.status === 'paid').length;

  wishlistTitle.innerHTML = renderSafeTitle(
    store.state.meta.title || 'Виш лист <em>ко дню рождения</em>'
  );
  wishlistSubtitle.textContent = store.state.meta.subtitle || '';
  statTotal.textContent = String(total);
  statAvailable.textContent = String(available);
  statPaid.textContent = String(paid);

  if (store.dbUrl) {
    syncStatusLine.textContent = 'Облачная синхронизация активна';
    syncStatusLine.classList.add('is-synced');
  } else {
    syncStatusLine.textContent = 'Локальный режим (браузер)';
    syncStatusLine.classList.remove('is-synced');
  }

  if (store.isAdmin) {
    toggleGuestPreviewBtn.classList.remove('hidden');
    toggleGuestPreviewBtn.textContent = store.previewAsGuest ? 'Вернуться в Админа' : 'Режим гостя';
    adminLoginBtn.classList.add('hidden');
  } else {
    toggleGuestPreviewBtn.classList.add('hidden');
    adminLoginBtn.classList.remove('hidden');
  }

  if (isAdminEffective) {
    roleBadge.textContent = 'Ника · Админ';
    roleBadge.classList.add('is-admin');
    openAddModalBtn.classList.remove('hidden');
    openSettingsBtn.classList.remove('hidden');
  } else {
    roleBadge.textContent = store.previewAsGuest ? 'Просмотр гостем' : 'Гость';
    roleBadge.classList.remove('is-admin');
    openAddModalBtn.classList.add('hidden');
    openSettingsBtn.classList.add('hidden');
  }

  if (store.justClaimedAdmin && isAdminEffective) {
    firstAdminNotice.classList.remove('hidden');
    adminKeyHint.textContent = ` Ключ для другого устройства: ${store.adminSecret}`;
  } else {
    firstAdminNotice.classList.add('hidden');
  }
}

function renderGrid() {
  const items = getFilteredItems();
  const isAdmin = store.effectiveIsAdmin;
  const currentGuest = getSavedGuestName();

  resultCount.textContent = `Показано: ${items.length}`;
  updateFilterSummary();

  if (!items.length) {
    wishlistGrid.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');

  wishlistGrid.innerHTML = items
    .map((item) => {
      const photos = item.images && item.images.length ? item.images : [PLACEHOLDER_IMG];
      const barsHtml =
        photos.length > 1
          ? `<div class="wb-bars">${photos
              .map((_, idx) => `<span class="wb-bar ${idx === 0 ? 'is-active' : ''}"></span>`)
              .join('')}</div>`
          : '';

      let badgeHtml = '';
      if (item.status === 'paid') {
        badgeHtml = `<span class="card-badge is-paid">Оплачено ✓</span>`;
      } else if (item.status === 'booked') {
        badgeHtml = `<span class="card-badge is-booked">Забронировано</span>`;
      } else if (item.priority === 'dream') {
        badgeHtml = `<span class="card-badge is-dream">Мечта</span>`;
      } else if (item.priority === 'high') {
        badgeHtml = `<span class="card-badge is-high">Очень хочется</span>`;
      }

      const adminEditBtn = isAdmin
        ? `<button type="button" class="card-admin-edit" data-action="edit" data-id="${escapeHtml(item.id)}" title="Редактировать карточку" aria-label="Редактировать">✎</button>`
        : '';

      let actionsHtml = '';
      if (item.status === 'available') {
        actionsHtml = `
          <button type="button" class="card-btn is-primary" data-action="book" data-id="${escapeHtml(item.id)}">Забронировать</button>
          <button type="button" class="card-btn" data-action="pay" data-id="${escapeHtml(item.id)}" title="Отметить как оплаченный">Оплачено</button>
        `;
      } else if (item.status === 'booked') {
        const who = item.bookedBy ? escapeHtml(item.bookedBy) : 'Гость';
        const canUnbook = isAdmin || (currentGuest && item.bookedBy.toLowerCase() === currentGuest.toLowerCase());
        actionsHtml = `
          <button type="button" class="card-btn is-paid-btn" data-action="pay" data-id="${escapeHtml(item.id)}">Отметить оплаченным</button>
          ${canUnbook ? `<button type="button" class="text-btn" data-action="unbook" data-id="${escapeHtml(item.id)}">Снять</button>` : ''}
        `;
        actionsHtml = `<div class="booked-caption">Занял(а): ${who}</div><div class="product-actions">${actionsHtml}</div>`;
      } else if (item.status === 'paid') {
        const who = item.paidBy || item.bookedBy || 'Гость';
        const canUndo = isAdmin || (currentGuest && who.toLowerCase() === currentGuest.toLowerCase());
        actionsHtml = `
          <div class="booked-caption">Подарил(а): ${escapeHtml(who)}</div>
          ${canUndo ? `<div class="product-actions"><button type="button" class="text-btn" data-action="unbook" data-id="${escapeHtml(item.id)}">Отменить отметку</button></div>` : ''}
        `;
      }

      const isAvailableLayout = item.status === 'available';

      return `
        <article class="product-card ${item.status === 'paid' ? 'is-paid' : ''}" data-id="${escapeHtml(item.id)}">
          <div class="product-media" data-action="open" data-id="${escapeHtml(item.id)}">
            <img src="${escapeHtml(photos[0])}" alt="${escapeHtml(item.title)}" loading="lazy" />
            ${badgeHtml}
            ${adminEditBtn}
            ${barsHtml}
          </div>
          <div class="product-body">
            <div class="product-price-line">
              <span class="product-price">${formatPrice(item.price)}</span>
              <span class="product-cat">${escapeHtml(item.category)}</span>
            </div>
            <h3 class="product-title" data-action="open" data-id="${escapeHtml(item.id)}">${escapeHtml(item.title)}</h3>
            ${item.brand ? `<div class="product-brand">${escapeHtml(item.brand)}</div>` : ''}
            ${item.size ? `<div class="product-size">Размер: ${escapeHtml(item.size)}</div>` : ''}
            ${isAvailableLayout ? `<div class="product-actions">${actionsHtml}</div>` : actionsHtml}
          </div>
        </article>
      `;
    })
    .join('');

  attachWbScrubbing();
}

function attachWbScrubbing() {
  const cards = wishlistGrid.querySelectorAll('.product-card');
  cards.forEach((card) => {
    const id = card.getAttribute('data-id');
    const item = store.state.items.find((x) => x.id === id);
    if (!item || !item.images || item.images.length <= 1) return;

    const media = card.querySelector('.product-media');
    const imgEl = media.querySelector('img');
    const bars = media.querySelectorAll('.wb-bar');
    const photos = item.images;
    let activeIdx = 0;

    const setPhotoIdx = (idx) => {
      const clamped = Math.max(0, Math.min(photos.length - 1, idx));
      if (clamped === activeIdx) return;
      activeIdx = clamped;
      imgEl.src = photos[activeIdx];
      bars.forEach((b, i) => b.classList.toggle('is-active', i === activeIdx));
    };

    media.addEventListener('mousemove', (e) => {
      const rect = media.getBoundingClientRect();
      const relX = Math.max(0, Math.min(0.999, (e.clientX - rect.left) / rect.width));
      const idx = Math.floor(relX * photos.length);
      setPhotoIdx(idx);
    });

    media.addEventListener('mouseleave', () => {
      setPhotoIdx(0);
    });

    let touchStartX = 0;
    media.addEventListener(
      'touchstart',
      (e) => {
        touchStartX = e.changedTouches[0].clientX;
      },
      { passive: true }
    );
    media.addEventListener(
      'touchend',
      (e) => {
        const dx = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 36) {
          e.stopPropagation();
          const next = dx < 0 ? (activeIdx + 1) % photos.length : (activeIdx - 1 + photos.length) % photos.length;
          setPhotoIdx(next);
        }
      },
      { passive: true }
    );
  });
}

function renderAll() {
  syncPriceBounds(false);
  renderCategoryChips();
  renderRoleAndHeader();
  renderGrid();
  if (detailItemId && !detailModal.classList.contains('hidden')) {
    openDetailModal(detailItemId, detailImgIndex);
  }
}

// Filter listeners
priceMinRange.addEventListener('input', () => {
  const val = Number(priceMinRange.value);
  const maxVal = filters.priceMax ?? getPriceBounds().max;
  filters.priceMin = Math.min(val, maxVal);
  renderPriceSlider();
  renderGrid();
});

priceMaxRange.addEventListener('input', () => {
  const val = Number(priceMaxRange.value);
  const minVal = filters.priceMin ?? getPriceBounds().min;
  filters.priceMax = Math.max(val, minVal);
  renderPriceSlider();
  renderGrid();
});

categoryChips.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-category]');
  if (!btn) return;
  filters.category = btn.getAttribute('data-category');
  categoryChips.querySelectorAll('.chip').forEach((c) => c.classList.toggle('is-active', c === btn));
  renderGrid();
});

marketplaceChips.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-marketplace]');
  if (!btn) return;
  filters.marketplace = btn.getAttribute('data-marketplace');
  marketplaceChips.querySelectorAll('.chip').forEach((c) => c.classList.toggle('is-active', c === btn));
  renderGrid();
});

statusChips.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-status]');
  if (!btn) return;
  filters.status = btn.getAttribute('data-status');
  statusChips.querySelectorAll('.chip').forEach((c) => c.classList.toggle('is-active', c === btn));
  renderGrid();
});

sortSelect.addEventListener('change', () => {
  filters.sort = sortSelect.value;
  renderGrid();
});

searchInput.addEventListener('input', () => {
  filters.query = searchInput.value;
  renderGrid();
});

function resetAllFilters() {
  syncPriceBounds(true);
  filters.category = 'all';
  filters.marketplace = 'all';
  filters.status = 'all';
  filters.sort = 'default';
  filters.query = '';
  searchInput.value = '';
  sortSelect.value = 'default';
  marketplaceChips
    .querySelectorAll('.chip')
    .forEach((c) => c.classList.toggle('is-active', c.dataset.marketplace === 'all'));
  statusChips.querySelectorAll('.chip').forEach((c) => c.classList.toggle('is-active', c.dataset.status === 'all'));
  renderCategoryChips();
  renderGrid();
}

resetFiltersBtn.addEventListener('click', resetAllFilters);
emptyResetBtn.addEventListener('click', resetAllFilters);

// Grid & Detail actions delegation
wishlistGrid.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.getAttribute('data-action');
  const id = btn.getAttribute('data-id');
  if (action === 'edit') {
    e.stopPropagation();
    openEditorModal(id);
  } else if (action === 'open') {
    openDetailModal(id, 0);
  } else if (action === 'book') {
    openActionModal(id, 'book');
  } else if (action === 'pay') {
    openActionModal(id, 'pay');
  } else if (action === 'unbook') {
    handleUnbook(id);
  }
});

// Product Detail Modal
function openDetailModal(id, startIdx = 0) {
  const item = store.state.items.find((x) => x.id === id);
  if (!item) return;

  detailItemId = id;
  const photos = item.images && item.images.length ? item.images : [PLACEHOLDER_IMG];
  detailImgIndex = Math.max(0, Math.min(photos.length - 1, startIdx));

  const updateGallery = () => {
    detailMainImg.src = photos[detailImgIndex];
    detailMainImg.alt = item.title;
    detailPrevImg.classList.toggle('hidden', photos.length <= 1);
    detailNextImg.classList.toggle('hidden', photos.length <= 1);
    detailThumbs.innerHTML =
      photos.length > 1
        ? photos
            .map(
              (src, idx) =>
                `<button type="button" class="detail-thumb ${idx === detailImgIndex ? 'is-active' : ''}" data-thumb="${idx}">
                  <img src="${escapeHtml(src)}" alt="" />
                </button>`
            )
            .join('')
        : '';
  };

  updateGallery();

  detailThumbs.onclick = (e) => {
    const t = e.target.closest('[data-thumb]');
    if (!t) return;
    detailImgIndex = Number(t.getAttribute('data-thumb'));
    updateGallery();
  };

  detailPrevImg.onclick = () => {
    detailImgIndex = (detailImgIndex - 1 + photos.length) % photos.length;
    updateGallery();
  };

  detailNextImg.onclick = () => {
    detailImgIndex = (detailImgIndex + 1) % photos.length;
    updateGallery();
  };

  detailCategory.textContent = item.category;
  const statusMap = {
    available: 'Свободно',
    booked: 'Забронировано',
    paid: 'Оплачено ✓'
  };
  detailStatusTag.textContent = statusMap[item.status] || 'Свободно';
  detailTitle.textContent = item.title;
  detailPrice.textContent = formatPrice(item.price);
  detailBrand.textContent = item.brand || '';
  if (item.size) {
    detailSize.textContent = `Размер: ${item.size}`;
    detailSize.classList.remove('hidden');
  } else {
    detailSize.classList.add('hidden');
  }
  detailNote.textContent = item.note || 'Без дополнительных комментариев.';

  if (item.url) {
    detailLink.href = item.url;
    detailLink.classList.remove('hidden');
  } else {
    detailLink.classList.add('hidden');
  }

  if (item.status === 'booked') {
    detailBookingInfo.classList.remove('hidden');
    detailBookingInfo.textContent = `Подарок забронировал(а): ${item.bookedBy || 'Гость'}`;
  } else if (item.status === 'paid') {
    detailBookingInfo.classList.remove('hidden');
    detailBookingInfo.textContent = `Подарок уже оплачен (${item.paidBy || item.bookedBy || 'Гость'}).`;
  } else {
    detailBookingInfo.classList.add('hidden');
  }

  const isAdmin = store.effectiveIsAdmin;
  const btns = [];
  if (item.status === 'available') {
    btns.push(`<button type="button" class="btn-ink" id="detailBookBtn">Забронировать</button>`);
    btns.push(`<button type="button" class="btn-outline" id="detailPayBtn">Отметить оплаченным</button>`);
  } else if (item.status === 'booked') {
    btns.push(`<button type="button" class="btn-ink" id="detailPayBtn">Отметить оплаченным</button>`);
    btns.push(`<button type="button" class="btn-outline" id="detailUnbookBtn">Снять бронь</button>`);
  } else if (item.status === 'paid') {
    btns.push(`<button type="button" class="btn-outline" id="detailUnbookBtn">Вернуть в свободные</button>`);
  }
  if (isAdmin) {
    btns.push(`<button type="button" class="btn-outline" id="detailAdminEditBtn">Редактировать</button>`);
  }

  detailActions.innerHTML = btns.join('');
  document.getElementById('detailBookBtn')?.addEventListener('click', () => openActionModal(item.id, 'book'));
  document.getElementById('detailPayBtn')?.addEventListener('click', () => openActionModal(item.id, 'pay'));
  document.getElementById('detailUnbookBtn')?.addEventListener('click', () => handleUnbook(item.id));
  document.getElementById('detailAdminEditBtn')?.addEventListener('click', () => {
    closeModal(detailModal);
    openEditorModal(item.id);
  });

  openModal(detailModal);
}

// Booking / Payment Modal
function openActionModal(itemId, mode) {
  const item = store.state.items.find((x) => x.id === itemId);
  if (!item) return;

  actionContext = { itemId, mode };
  guestNameInput.value = getSavedGuestName() || item.bookedBy || '';

  if (mode === 'pay') {
    actionModalTitle.textContent = 'Отметить как оплаченный';
    actionModalDesc.textContent = `«${item.title}» (${formatPrice(item.price)}) будет помечен как уже купленный подарок.`;
    markPaidImmediateWrap.classList.add('hidden');
    markPaidImmediate.checked = true;
    actionSubmitBtn.textContent = 'Подтвердить оплату';
  } else {
    actionModalTitle.textContent = 'Забронировать подарок';
    actionModalDesc.textContent = `Вы бронируете «${item.title}» (${formatPrice(item.price)}), чтобы другие гости не купили его повторно.`;
    markPaidImmediateWrap.classList.remove('hidden');
    markPaidImmediate.checked = false;
    actionSubmitBtn.textContent = 'Забронировать';
  }

  openModal(actionModal);
  setTimeout(() => guestNameInput.focus(), 40);
}

actionForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!actionContext) return;
  const name = guestNameInput.value.trim();
  if (!name) return;

  setSavedGuestName(name);
  const { itemId, mode } = actionContext;
  const isPaid = mode === 'pay' || markPaidImmediate.checked;

  await store.updateItemStatus(itemId, {
    status: isPaid ? 'paid' : 'booked',
    bookedBy: name,
    paidBy: isPaid ? name : ''
  });

  closeModal(actionModal);
  renderAll();
  showToast(isPaid ? 'Отмечено как оплаченное ✓' : 'Подарок забронирован за вами');
});

async function handleUnbook(itemId) {
  await store.updateItemStatus(itemId, {
    status: 'available',
    bookedBy: '',
    paidBy: ''
  });
  renderAll();
  showToast('Бронь снята');
}

// =======================================
// ADMIN EDITOR & WB MULTI-IMAGE UPLOADER
// =======================================
function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Ошибка чтения файла'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Неподдерживаемый формат изображения'));
      img.onload = () => {
        const maxW = 720;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/webp', 0.82);
        resolve(dataUrl.startsWith('data:image/webp') ? dataUrl : canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function renderEditorPhotos() {
  if (!editorPhotos.length) {
    editorPhotosList.innerHTML = `<p class="modal-desc-sm">Пока нет фото — загрузите с устройства или вставьте ссылку выше.</p>`;
    return;
  }

  editorPhotosList.innerHTML = editorPhotos
    .map(
      (src, idx) => `
      <div class="editor-photo-tile">
        <img src="${escapeHtml(src)}" alt="" />
        ${idx === 0 ? `<span class="editor-photo-cover">Обложка</span>` : ''}
        <div class="editor-photo-controls">
          ${idx > 0 ? `<button type="button" data-photo-act="left" data-idx="${idx}" title="Левее">←</button>` : ''}
          ${idx > 0 ? `<button type="button" data-photo-act="cover" data-idx="${idx}" title="Сделать обложкой">★</button>` : ''}
          ${idx < editorPhotos.length - 1 ? `<button type="button" data-photo-act="right" data-idx="${idx}" title="Правее">→</button>` : ''}
          <button type="button" data-photo-act="del" data-idx="${idx}" title="Удалить">✕</button>
        </div>
      </div>
    `
    )
    .join('');
}

editorPhotosList.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-photo-act]');
  if (!btn) return;
  const act = btn.getAttribute('data-photo-act');
  const idx = Number(btn.getAttribute('data-idx'));

  if (act === 'del') {
    editorPhotos.splice(idx, 1);
  } else if (act === 'cover' && idx > 0) {
    const [picked] = editorPhotos.splice(idx, 1);
    editorPhotos.unshift(picked);
  } else if (act === 'left' && idx > 0) {
    [editorPhotos[idx - 1], editorPhotos[idx]] = [editorPhotos[idx], editorPhotos[idx - 1]];
  } else if (act === 'right' && idx < editorPhotos.length - 1) {
    [editorPhotos[idx + 1], editorPhotos[idx]] = [editorPhotos[idx], editorPhotos[idx + 1]];
  }
  renderEditorPhotos();
});

imageFileInput.addEventListener('change', async () => {
  const files = Array.from(imageFileInput.files || []);
  for (const file of files) {
    try {
      const compressed = await compressImageFile(file);
      editorPhotos.push(compressed);
    } catch {
      showToast('Не удалось обработать один из файлов');
    }
  }
  imageFileInput.value = '';
  renderEditorPhotos();
});

addImageUrlBtn.addEventListener('click', () => {
  const url = imageUrlInput.value.trim();
  if (!url) return;
  editorPhotos.push(url);
  imageUrlInput.value = '';
  renderEditorPhotos();
});

function setImportStatus(message, type = 'info') {
  if (!message) {
    importStatusHint.classList.add('hidden');
    importStatusHint.textContent = '';
    importStatusHint.classList.remove('is-error', 'is-ok');
    return;
  }
  importStatusHint.textContent = message;
  importStatusHint.classList.remove('hidden', 'is-error', 'is-ok');
  if (type === 'error') importStatusHint.classList.add('is-error');
  if (type === 'ok') importStatusHint.classList.add('is-ok');
}

async function runMarketplaceImport() {
  const raw = importUrlInput.value.trim();
  if (!raw) {
    setImportStatus('Вставьте ссылку на Wildberries / Ozon или артикул WB.', 'error');
    return;
  }

  importCardBtn.disabled = true;
  importCardBtn.textContent = 'Загрузка...';
  setImportStatus('Получаем карточку товара...');

  try {
    const result = await importMarketplaceCard(raw);
    if (result.title) editTitle.value = result.title;
    if (result.brand) editBrand.value = result.brand;
    if (result.category) {
      editCategory.value = result.category;
      syncSizeFieldVisibility(Boolean(editSize.value.trim()));
    }
    if (result.price !== null && result.price !== undefined) {
      editPrice.value = String(result.price);
      editPriceHint.classList.add('hidden');
    } else if (!editPrice.value) {
      editPriceHint.classList.remove('hidden');
      editPrice.focus();
    }
    if (result.url) editUrl.value = result.url;
    if (result.note && !editNote.value.trim()) editNote.value = result.note;

    if (result.images && result.images.length) {
      // Prepend imported photos so cover/avatar matches the imported card
      const unique = result.images.filter((src) => !editorPhotos.includes(src));
      editorPhotos = [...unique, ...editorPhotos];
      renderEditorPhotos();
    }

    setImportStatus(result.message, 'ok');
    showToast(result.source === 'wb' ? 'Карточка с Wildberries загружена' : 'Ссылка Ozon обработана');
  } catch (err) {
    setImportStatus(err?.message || 'Не удалось импортировать карточку.', 'error');
  } finally {
    importCardBtn.disabled = false;
    importCardBtn.textContent = 'Импортировать';
  }
}

importCardBtn.addEventListener('click', runMarketplaceImport);
importUrlInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    runMarketplaceImport();
  }
});

editCategory.addEventListener('input', () => syncSizeFieldVisibility(Boolean(editSize.value.trim())));
editCategory.addEventListener('change', () => syncSizeFieldVisibility(Boolean(editSize.value.trim())));

function openEditorModal(itemId = null) {
  if (!store.effectiveIsAdmin) return;
  const existing = itemId ? store.state.items.find((x) => x.id === itemId) : null;
  importUrlInput.value = '';
  setImportStatus('');
  editPriceHint.classList.add('hidden');

  if (existing) {
    editorTitle.textContent = 'Редактировать карточку';
    editItemId.value = existing.id;
    editTitle.value = existing.title;
    editPrice.value = existing.price;
    editBrand.value = existing.brand || '';
    editCategory.value = existing.category || '';
    editSize.value = existing.size || '';
    editPriority.value = existing.priority || 'normal';
    editUrl.value = existing.url || '';
    editNote.value = existing.note || '';
    editorPhotos = [...(existing.images || [])];
    deleteItemBtn.classList.remove('hidden');
    syncSizeFieldVisibility(Boolean(existing.size));

    if (existing.status !== 'available') {
      editorStatusControls.classList.remove('hidden');
      editorCurrentStatus.textContent =
        existing.status === 'paid'
          ? `Оплачено (${existing.paidBy || existing.bookedBy || 'Гость'})`
          : `Забронировано (${existing.bookedBy || 'Гость'})`;
    } else {
      editorStatusControls.classList.add('hidden');
    }
  } else {
    editorTitle.textContent = 'Новый подарок';
    editItemId.value = '';
    editTitle.value = '';
    editPrice.value = '';
    editBrand.value = '';
    editCategory.value = PRESET_CATEGORIES[0];
    editSize.value = '';
    editPriority.value = 'normal';
    editUrl.value = '';
    editNote.value = '';
    editorPhotos = [];
    deleteItemBtn.classList.add('hidden');
    editorStatusControls.classList.add('hidden');
    syncSizeFieldVisibility(false);
  }

  renderEditorPhotos();
  openModal(editorModal);
}

openAddModalBtn.addEventListener('click', () => openEditorModal(null));

editorForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!store.effectiveIsAdmin) return;

  const id = editItemId.value || 'item-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
  const prev = store.state.items.find((x) => x.id === id);

  const itemData = {
    id,
    title: editTitle.value.trim(),
    price: Number(editPrice.value) || 0,
    brand: editBrand.value.trim(),
    category: editCategory.value.trim() || 'Другое',
    size: editSizeWrap.classList.contains('hidden') ? '' : editSize.value.trim(),
    priority: editPriority.value,
    url: editUrl.value.trim(),
    note: editNote.value.trim(),
    images: editorPhotos.length ? [...editorPhotos] : [PLACEHOLDER_IMG],
    status: prev ? prev.status : 'available',
    bookedBy: prev ? prev.bookedBy : '',
    paidBy: prev ? prev.paidBy : '',
    createdAt: prev ? prev.createdAt : Date.now()
  };

  await store.upsertItem(itemData);
  closeModal(editorModal);
  renderAll();
  showToast(prev ? 'Карточка обновлена' : 'Подарок добавлен в вишлист');
});

resetItemStatusBtn.addEventListener('click', async () => {
  const id = editItemId.value;
  if (!id) return;
  await store.updateItemStatus(id, { status: 'available', bookedBy: '', paidBy: '' });
  editorStatusControls.classList.add('hidden');
  renderAll();
  showToast('Статус сброшен на «Свободно»');
});

deleteItemBtn.addEventListener('click', async () => {
  const id = editItemId.value;
  if (!id) return;
  await store.removeItem(id);
  closeModal(editorModal);
  renderAll();
  showToast('Товар удалён');
});

// =======================================
// SETTINGS / ADMIN LOGIN / CLOUD SYNC
// =======================================
function openSettingsModal() {
  adminAuthError.classList.add('hidden');
  adminKeyInput.value = '';

  if (store.isAdmin) {
    adminAuthLoginBlock.classList.add('hidden');
    adminSettingsBody.classList.remove('hidden');
    settingTitleInput.value = store.state.meta.title || '';
    settingSubtitleInput.value = store.state.meta.subtitle || '';
    applyAccentTheme(store.state.meta.accentColor || DEFAULT_ACCENT);
    firebaseUrlInput.value = store.dbUrl || '';
    displayAdminSecret.textContent = store.adminSecret || '—';
    modalSyncBadge.textContent = store.dbUrl ? 'Подключена' : 'Не подключена';
    modalSyncBadge.classList.toggle('is-on', Boolean(store.dbUrl));
  } else {
    adminAuthLoginBlock.classList.remove('hidden');
    adminSettingsBody.classList.add('hidden');
  }
  openModal(settingsModal);
}

openSettingsBtn.addEventListener('click', openSettingsModal);
openSyncFromBannerBtn.addEventListener('click', openSettingsModal);
adminLoginBtn.addEventListener('click', openSettingsModal);

dismissBannerBtn.addEventListener('click', () => {
  store.justClaimedAdmin = false;
  firstAdminNotice.classList.add('hidden');
});

toggleGuestPreviewBtn.addEventListener('click', () => {
  store.previewAsGuest = !store.previewAsGuest;
  renderAll();
  showToast(store.previewAsGuest ? 'Включён предпросмотр глазами гостя' : 'Вы снова в режиме администратора (Ника)');
});

submitAdminKeyBtn.addEventListener('click', async () => {
  const ok = await store.verifyAdminKey(adminKeyInput.value);
  if (ok) {
    openSettingsModal();
    renderAll();
    showToast('Добро пожаловать, Ника!');
  } else {
    adminAuthError.classList.remove('hidden');
  }
});

saveGeneralSettingsBtn.addEventListener('click', async () => {
  await store.updateMeta({
    title: settingTitleInput.value,
    subtitle: settingSubtitleInput.value,
    accentColor: accentColorPicker.value
  });
  renderAll();
  showToast('Настройки оформления сохранены');
});

async function commitAccentColor(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
  applyAccentTheme(hex);
  await store.updateMeta({ accentColor: hex });
}

colorPresets.addEventListener('click', (e) => {
  const swatch = e.target.closest('[data-color]');
  if (!swatch) return;
  commitAccentColor(swatch.getAttribute('data-color'));
  showToast('Цвет обновлён');
});

accentColorPicker.addEventListener('input', () => {
  applyAccentTheme(accentColorPicker.value);
});

accentColorPicker.addEventListener('change', () => {
  commitAccentColor(accentColorPicker.value);
  showToast('Цвет сохранён');
});

accentHexInput.addEventListener('change', () => {
  let val = accentHexInput.value.trim();
  if (val && !val.startsWith('#')) val = '#' + val;
  if (/^#[0-9a-f]{6}$/i.test(val)) {
    commitAccentColor(val);
    showToast('Цвет сохранён');
  } else {
    accentHexInput.value = (store.state.meta.accentColor || DEFAULT_ACCENT).toUpperCase();
    showToast('Введите корректный HEX-код (например #DEC8B4)');
  }
});

resetColorBtn.addEventListener('click', () => {
  commitAccentColor(DEFAULT_ACCENT);
  showToast('Восстановлен цвет по умолчанию');
});

saveFirebaseBtn.addEventListener('click', async () => {
  const res = await store.connectFirebase(firebaseUrlInput.value);
  if (!res.ok) {
    showToast(res.error);
    return;
  }
  openSettingsModal();
  renderAll();
  showToast(res.connected ? 'Синхронизация Firebase подключена!' : 'Локальный режим восстановлен');
});

function buildShareUrl(includeAdmin) {
  const url = new URL(window.location.href);
  url.search = '';
  if (store.dbUrl) url.searchParams.set('db', store.dbUrl);
  if (includeAdmin && store.adminSecret) url.searchParams.set('admin', store.adminSecret);
  return url.toString();
}

copyGuestLinkBtn.addEventListener('click', async () => {
  await navigator.clipboard.writeText(buildShareUrl(false));
  showToast('Ссылка для гостей скопирована');
});

copyAdminLinkBtn.addEventListener('click', async () => {
  await navigator.clipboard.writeText(buildShareUrl(true));
  showToast('Секретная ссылка Ники скопирована');
});

exportJsonBtn.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(store.state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'nika-wishlist-backup.json';
  a.click();
  URL.revokeObjectURL(a.href);
});

importJsonInput.addEventListener('change', async () => {
  const file = importJsonInput.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    await store.replaceStateFromImport(parsed);
    renderAll();
    showToast('Вишлист восстановлен из JSON');
  } catch {
    showToast('Неверный формат JSON-файла');
  }
  importJsonInput.value = '';
});

// =======================================
// SUBTLE WINTER FROST MOTES (CANVAS)
// =======================================
function initSnowCanvas() {
  const canvas = document.getElementById('snowCanvas');
  const ctx = canvas.getContext('2d');
  const toggleBtn = document.getElementById('snowToggleBtn');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    snowEnabled = false;
    toggleBtn.textContent = 'Снег: выкл';
  }

  let w = (canvas.width = window.innerWidth);
  let h = (canvas.height = window.innerHeight);

  const flakes = Array.from({ length: 30 }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 0.9 + Math.random() * 1.8,
    vy: 0.25 + Math.random() * 0.45,
    vx: -0.15 + Math.random() * 0.3,
    alpha: 0.22 + Math.random() * 0.35
  }));

  window.addEventListener('resize', () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  });

  toggleBtn.addEventListener('click', () => {
    snowEnabled = !snowEnabled;
    toggleBtn.textContent = snowEnabled ? 'Снег: вкл' : 'Снег: выкл';
    if (!snowEnabled) ctx.clearRect(0, 0, w, h);
  });

  function tick() {
    if (snowEnabled) {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy;
        f.x += f.vx;
        if (f.y > h + 4) {
          f.y = -4;
          f.x = Math.random() * w;
        }
        if (f.x > w + 4) f.x = -4;
        if (f.x < -4) f.x = w + 4;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${snowRgb}, ${Math.min(0.92, f.alpha * 1.5)})`;
        ctx.fill();
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

// Boot
(async function boot() {
  if (window.innerWidth <= 820) {
    curtainShell.classList.add('is-collapsed');
    curtainToggle.setAttribute('aria-expanded', 'false');
    curtainPanel.setAttribute('aria-hidden', 'true');
  }
  initSnowCanvas();
  await store.init(() => renderAll());
  renderAll();
})();
