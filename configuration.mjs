export const PRICE_BOOK_VERSION = '2026-12-v1';
export const SIZE_CONFIG = Object.freeze({
  cabin: Object.freeze({name: 'Cabin', price: 8999, scale: 1, dimensions: '55 × 35 × 23 cm'}),
  medium: Object.freeze({name: 'Medium', price: 11999, scale: 1.17, dimensions: '66 × 45 × 27 cm'}),
  large: Object.freeze({name: 'Large', price: 14999, scale: 1.32, dimensions: '76 × 51 × 30 cm'})
});
export const COLORS = Object.freeze({
  black: 'Midnight black', cream: 'Oat cream', sage: 'Sage green',
  navy: 'Deep ocean', terracotta: 'Burnt sienna'
});
const FINISHES = {matte: ['Soft matte', 0], gloss: ['High gloss', 500]};
const HARDWARE = {onyx: ['Onyx', 0], silver: ['Silver', 300], gold: ['Champagne', 700]};
export const TAG_PRICE = 499;
export const DEFAULT_DESIGN = Object.freeze({
  color:'black', finish:'matte', hardware:'onyx', size:'cabin', monogram:'MG', showMonogram:true, tag:false
});

function choice(options, value, fallback) {
  return typeof value === 'string' && Object.hasOwn(options, value) ? value : fallback;
}

export function normalizeDesign(raw = {}) {
  if (!raw || typeof raw !== 'object') raw = {};
  return {
    color: choice(COLORS, raw.color, DEFAULT_DESIGN.color),
    finish: choice(FINISHES, raw.finish, DEFAULT_DESIGN.finish),
    hardware: choice(HARDWARE, raw.hardware, DEFAULT_DESIGN.hardware),
    size: choice(SIZE_CONFIG, raw.size, DEFAULT_DESIGN.size),
    monogram: typeof raw.monogram === 'string'
      ? raw.monogram.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3)
      : DEFAULT_DESIGN.monogram,
    showMonogram: typeof raw.showMonogram === 'boolean' ? raw.showMonogram : DEFAULT_DESIGN.showMonogram,
    tag: raw.tag === true
  };
}

export function priceDesign(raw) {
  const design = normalizeDesign(raw);
  const size = SIZE_CONFIG[design.size];
  const [finish, finishPrice] = FINISHES[design.finish];
  const [hardware, hardwarePrice] = HARDWARE[design.hardware];
  const items = [[size.name, size.price]];
  if (finishPrice) items.push([finish, finishPrice]);
  if (hardwarePrice) items.push([hardware + ' hardware', hardwarePrice]);
  if (design.tag) items.push(['Personalized luggage tag', TAG_PRICE]);
  return {design, size, finish, hardware, items, total: items.reduce((sum, [, price]) => sum + price, 0), version: PRICE_BOOK_VERSION};
}

export function snapshotURL(href, raw) {
  const url = new URL(href);
  url.search = '';
  url.hash = 'design=' + encodeURIComponent(btoa(JSON.stringify(normalizeDesign(raw))));
  return url.href;
}

export function restoreSnapshot(hash) {
  const encoded = new URLSearchParams(hash.replace(/^#/, '')).get('design');
  if (!encoded || encoded.length > 4096) return null;
  try {
    const decoded = JSON.parse(decodeURIComponent(escape(atob(encoded))));
    if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) return null;
    return normalizeDesign(decoded);
  } catch {
    return null;
  }
}

export function clearLegacyContactData(storage) {
  for (const key of ['casecraft-inquiries', 'casecraft-newsletter']) {
    try { storage.removeItem(key); } catch { /* Storage can be unavailable. */ }
  }
}
