const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function cleanStr(value, max = 500) {
  if (value === undefined || value === null) return '';
  return String(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
}

export function cleanStrArray(value, maxItems = 30, maxLen = 200) {
  if (Array.isArray(value)) {
    return value.map(v => cleanStr(v, maxLen)).filter(Boolean).slice(0, maxItems);
  }
  if (typeof value === 'string') {
    return value.split(/\r?\n|,/).map(v => cleanStr(v, maxLen)).filter(Boolean).slice(0, maxItems);
  }
  return [];
}

export function isEmail(value) {
  return EMAIL_RE.test(cleanStr(value, 254));
}

export function isSafeUrl(value) {
  const s = cleanStr(value, 1000);
  if (!s) return true;
  if (s.startsWith('/') && !s.startsWith('//')) return true;
  try {
    const parsed = new URL(s);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function cleanUrl(value) {
  const s = cleanStr(value, 1000);
  if (!s) return '';
  if (!isSafeUrl(s)) throw new Error('URL must start with https://, http://, or /');
  return s;
}

export function toSlug(input) {
  const base = cleanStr(input, 140)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base || `item-${Date.now()}`;
}

export function isValidSlug(slug) {
  return SLUG_RE.test(String(slug || ''));
}

export function escapeRegex(text) {
  return String(text || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function cleanNumber(value, { min = 0, max = 1e9, fallback = 0 } = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function cleanBool(value, fallback = false) {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return fallback;
}
