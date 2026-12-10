import { DEFAULT_WISHLIST_STATE } from './default-data.js?v=11';

const LOCAL_STATE_KEY = 'nika_wishlist_state_v1';
const ADMIN_SECRET_KEY = 'nika_wishlist_admin_secret_v1';
const DB_URL_KEY = 'nika_wishlist_db_url_v1';
const GUEST_NAME_KEY = 'nika_wishlist_guest_name_v1';

function cloneDefault() {
  return JSON.parse(JSON.stringify(DEFAULT_WISHLIST_STATE));
}

export function normalizeFirebaseUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let url = raw.trim().replace(/\/+$/, '');
  if (!url) return '';
  if (!/^https?:\/\//i.test(url)) {
    url = 'https://' + url;
  }
  return url;
}

export async function hashSecret(secret) {
  if (window.crypto && window.crypto.subtle) {
    const data = new TextEncoder().encode(secret);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash for non-secure contexts (e.g. file://)
  let h = 2166136261;
  for (let i = 0; i < secret.length; i++) {
    h ^= secret.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'fnv-' + (h >>> 0).toString(16);
}

function generateAdminSecret() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = 'nika-';
  for (let i = 0; i < 8; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function getSavedGuestName() {
  return localStorage.getItem(GUEST_NAME_KEY) || '';
}

export function setSavedGuestName(name) {
  if (name) {
    localStorage.setItem(GUEST_NAME_KEY, name.trim());
  }
}

export class WishlistStore {
  constructor() {
    this.state = cloneDefault();
    this.dbUrl = '';
    this.isAdmin = false;
    this.justClaimedAdmin = false;
    this.adminSecret = '';
    this.previewAsGuest = false;
    this.pollTimer = null;
    this.onChange = null;
  }

  resolveDbUrl() {
    const params = new URLSearchParams(window.location.search);
    const fromParam = normalizeFirebaseUrl(params.get('db') || '');
    if (fromParam) {
      localStorage.setItem(DB_URL_KEY, fromParam);
      return fromParam;
    }
    const fromGlobal = normalizeFirebaseUrl(window.WISHLIST_CONFIG?.firebaseUrl || '');
    if (fromGlobal) return fromGlobal;
    return normalizeFirebaseUrl(localStorage.getItem(DB_URL_KEY) || '');
  }

  async init(onChange) {
    this.onChange = onChange;
    this.dbUrl = this.resolveDbUrl();

    const params = new URLSearchParams(window.location.search);
    const adminParam = (params.get('admin') || '').trim();
    if (adminParam) {
      localStorage.setItem(ADMIN_SECRET_KEY, adminParam);
    }

    if (this.dbUrl) {
      const remote = await this.fetchRemoteState();
      if (remote && Array.isArray(remote.items)) {
        this.state = this.normalizeState(remote);
        this.saveLocalState();
      } else {
        this.loadLocalOrDefault();
        await this.pushFullStateRemote();
      }
      this.startPolling();
    } else {
      this.loadLocalOrDefault();
    }

    await this.evaluateAdminRole();
    return this.state;
  }

  loadLocalOrDefault() {
    try {
      const raw = localStorage.getItem(LOCAL_STATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.items)) {
          this.state = this.normalizeState(parsed);
          return;
        }
      }
    } catch {
      // Fallback to defaults
    }
    this.state = cloneDefault();
  }

  normalizeState(raw) {
    const base = cloneDefault();
    const defaultCandle = base.items.find((x) => x.id === 'item-candle-06');
    const itemsRaw = Array.isArray(raw.items) ? raw.items : Object.values(raw.items || {});
    const mergedMeta = {
      ...base.meta,
      ...(raw.meta || {})
    };
    if (
      mergedMeta.title === 'Список желаний <em>к зиме</em>' ||
      mergedMeta.title === 'Список желаний <em>ко дню рождения</em>'
    ) {
      mergedMeta.title = base.meta.title;
    }
    if (
      mergedMeta.subtitle ===
      'Выбирайте подарок по душе, бронируйте в один клик — так точно ничего не повторится. Когда подарок уже куплен или заказан, отметьте его оплаченным.'
    ) {
      mergedMeta.subtitle = base.meta.subtitle;
    }
    return {
      meta: mergedMeta,
      items: itemsRaw
        .filter(Boolean)
        .map((item) => {
          let imgs = Array.isArray(item.images) && item.images.length ? item.images : [];
          if (
            item.id === 'item-candle-06' &&
            defaultCandle &&
            imgs.some((u) => typeof u === 'string' && u.includes('Cedar%20%26%20Snow'))
          ) {
            imgs = defaultCandle.images;
          }
          return {
            id: item.id || 'item-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
            title: item.title || 'Без названия',
            price: Number(item.price) || 0,
            brand: item.brand || '',
            category: item.category || 'Другое',
            size: item.size || '',
            priority: item.priority || 'normal',
            url: item.url || '',
            note: item.note || '',
            images: imgs,
            status: item.status || 'available',
            bookedBy: item.bookedBy || '',
            paidBy: item.paidBy || '',
            createdAt: Number(item.createdAt) || Date.now()
          };
        })
    };
  }

  async evaluateAdminRole() {
    if (!this.state.meta.adminClaimed) {
      const secret = generateAdminSecret();
      const secretHash = await hashSecret(secret);
      this.state.meta.adminClaimed = true;
      this.state.meta.adminSecretHash = secretHash;
      this.state.meta.updatedAt = Date.now();
      this.adminSecret = secret;
      localStorage.setItem(ADMIN_SECRET_KEY, secret);
      this.isAdmin = true;
      this.justClaimedAdmin = true;
      this.saveLocalState();
      if (this.dbUrl) {
        await this.patchMetaRemote();
      }
      return;
    }

    const storedSecret = (localStorage.getItem(ADMIN_SECRET_KEY) || '').trim();
    if (storedSecret) {
      const storedHash = await hashSecret(storedSecret);
      if (storedHash === this.state.meta.adminSecretHash) {
        this.adminSecret = storedSecret;
        this.isAdmin = true;
        return;
      }
    }
    this.isAdmin = false;
  }

  async verifyAdminKey(candidate) {
    const clean = (candidate || '').trim();
    if (!clean) return false;
    const h = await hashSecret(clean);
    if (h === this.state.meta.adminSecretHash) {
      this.adminSecret = clean;
      localStorage.setItem(ADMIN_SECRET_KEY, clean);
      this.isAdmin = true;
      this.previewAsGuest = false;
      return true;
    }
    return false;
  }

  get effectiveIsAdmin() {
    return this.isAdmin && !this.previewAsGuest;
  }

  saveLocalState() {
    try {
      localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(this.state));
    } catch (err) {
      console.warn('Не удалось сохранить в localStorage:', err);
    }
  }

  // Firebase REST helpers (stored under /wishlist.json)
  async fetchRemoteState() {
    if (!this.dbUrl) return null;
    try {
      const res = await fetch(`${this.dbUrl}/wishlist.json`);
      if (!res.ok) return null;
      const data = await res.json();
      if (!data) return null;
      return {
        meta: data.meta || {},
        items: data.items ? (Array.isArray(data.items) ? data.items : Object.values(data.items)) : []
      };
    } catch {
      return null;
    }
  }

  async pushFullStateRemote() {
    if (!this.dbUrl) return false;
    const itemsMap = {};
    for (const item of this.state.items) {
      itemsMap[item.id] = item;
    }
    try {
      const res = await fetch(`${this.dbUrl}/wishlist.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meta: this.state.meta, items: itemsMap })
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async patchMetaRemote() {
    if (!this.dbUrl) return;
    try {
      await fetch(`${this.dbUrl}/wishlist/meta.json`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this.state.meta)
      });
    } catch {
      // Ignore transient network errors
    }
  }

  async saveItemRemote(item) {
    if (!this.dbUrl) return;
    try {
      await fetch(`${this.dbUrl}/wishlist/items/${encodeURIComponent(item.id)}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item)
      });
    } catch {
      // Ignore transient network errors
    }
  }

  async deleteItemRemote(itemId) {
    if (!this.dbUrl) return;
    try {
      await fetch(`${this.dbUrl}/wishlist/items/${encodeURIComponent(itemId)}.json`, {
        method: 'DELETE'
      });
    } catch {
      // Ignore transient network errors
    }
  }

  startPolling() {
    if (this.pollTimer) clearInterval(this.pollTimer);
    if (!this.dbUrl) return;
    this.pollTimer = setInterval(async () => {
      const remote = await this.fetchRemoteState();
      if (remote) {
        const next = this.normalizeState(remote);
        if (JSON.stringify(next) !== JSON.stringify(this.state)) {
          this.state = next;
          this.saveLocalState();
          if (this.onChange) this.onChange();
        }
      }
    }, 12000);
  }

  async connectFirebase(url) {
    const clean = normalizeFirebaseUrl(url);
    if (!clean) {
      localStorage.removeItem(DB_URL_KEY);
      this.dbUrl = '';
      if (this.pollTimer) clearInterval(this.pollTimer);
      return { ok: true, connected: false };
    }

    this.dbUrl = clean;
    localStorage.setItem(DB_URL_KEY, clean);

    const existing = await this.fetchRemoteState();
    if (existing && existing.items && existing.items.length > 0 && !this.isAdmin) {
      this.state = this.normalizeState(existing);
      this.saveLocalState();
    } else {
      const ok = await this.pushFullStateRemote();
      if (!ok) {
        return { ok: false, error: 'Не удалось записать в Firebase. Проверьте URL и правила доступа (.read/.write).' };
      }
    }

    this.startPolling();
    return { ok: true, connected: true };
  }

  async upsertItem(itemData) {
    const idx = this.state.items.findIndex((x) => x.id === itemData.id);
    if (idx >= 0) {
      this.state.items[idx] = itemData;
    } else {
      this.state.items.unshift(itemData);
    }
    this.state.meta.updatedAt = Date.now();
    this.saveLocalState();
    await this.saveItemRemote(itemData);
    if (this.onChange) this.onChange();
  }

  async removeItem(itemId) {
    this.state.items = this.state.items.filter((x) => x.id !== itemId);
    this.state.meta.updatedAt = Date.now();
    this.saveLocalState();
    await this.deleteItemRemote(itemId);
    if (this.onChange) this.onChange();
  }

  async updateItemStatus(itemId, { status, bookedBy, paidBy }) {
    const item = this.state.items.find((x) => x.id === itemId);
    if (!item) return;
    item.status = status;
    item.bookedBy = bookedBy ?? item.bookedBy;
    item.paidBy = paidBy ?? item.paidBy;
    this.state.meta.updatedAt = Date.now();
    this.saveLocalState();
    await this.saveItemRemote(item);
    if (this.onChange) this.onChange();
  }

  async updateMeta({ title, subtitle, accentColor }) {
    if (typeof title === 'string' && title.trim()) {
      this.state.meta.title = title.trim();
    }
    if (typeof subtitle === 'string') {
      this.state.meta.subtitle = subtitle.trim();
    }
    if (typeof accentColor === 'string' && /^#[0-9a-f]{6}$/i.test(accentColor.trim())) {
      this.state.meta.accentColor = accentColor.trim().toLowerCase();
    }
    this.state.meta.updatedAt = Date.now();
    this.saveLocalState();
    await this.patchMetaRemote();
    if (this.onChange) this.onChange();
  }

  async replaceStateFromImport(imported) {
    const next = this.normalizeState(imported);
    next.meta.adminClaimed = true;
    next.meta.adminSecretHash = this.state.meta.adminSecretHash;
    this.state = next;
    this.saveLocalState();
    await this.pushFullStateRemote();
    if (this.onChange) this.onChange();
  }
}
