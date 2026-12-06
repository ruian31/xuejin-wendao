const prefix = 'XJWD1';
const stores = {
  journey: 'xuejin-journey',
  cultivation: 'xuejin-cultivation',
  realms: 'xuejin-realms',
  daily: 'xuejin-daily',
  sect: 'xuejin-sect',
  quests: 'xuejin-quests',
  cave: 'xuejin-cave',
  mistSea: 'xuejin-mist-sea',
  treasures: 'xuejin-treasures',
  ownSect: 'xuejin-own-sect',
  cultivationV2: 'xuejin-cultivation-v2',
  equipment: 'xuejin-equipment',
  lifeSkills: 'xuejin-life-skills',
};

function fnv1aHex(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded) {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (encoded.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

export function encodeJadeSlip(getStorage = () => globalThis.localStorage) {
  const snapshot = {};
  let storage;
  try { storage = getStorage(); } catch { storage = null; }
  if (storage) {
    for (const [alias, key] of Object.entries(stores)) {
      let raw = null;
      try { raw = storage.getItem(key); } catch { raw = null; }
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) snapshot[alias] = parsed;
      } catch {
        // Skip corrupt local entries.
      }
    }
  }
  const payload = toBase64Url(JSON.stringify({ v: 1, s: snapshot }));
  const checksum = fnv1aHex(payload);
  return `${prefix}-${checksum}-${payload}`;
}

export function decodeJadeSlip(code) {
  if (typeof code !== 'string') return { ok: false, error: '玉简码格式有误。' };
  const cleaned = code.replace(/\s+/g, '');
  const parts = cleaned.split('-');
  if (parts.length !== 3 || parts[0] !== prefix || !/^[0-9a-f]{8}$/i.test(parts[1]) || !parts[2]) {
    return { ok: false, error: '无法识别该玉简码，请检查是否复制完整。' };
  }
  const [, checksum, payload] = parts;
  if (fnv1aHex(payload) !== checksum.toLowerCase()) {
    return { ok: false, error: '玉简校验未通过，字符可能有缺失或改动。' };
  }
  let parsed;
  try {
    parsed = JSON.parse(fromBase64Url(payload));
  } catch {
    return { ok: false, error: '玉简内容已损坏，无法解封。' };
  }
  if (!parsed || parsed.v !== 1 || !parsed.s || typeof parsed.s !== 'object' || Array.isArray(parsed.s)) {
    return { ok: false, error: '不支持的玉简版本。' };
  }
  const data = {};
  for (const alias of Object.keys(stores)) {
    if (!Object.hasOwn(parsed.s, alias)) continue;
    const value = parsed.s[alias];
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return { ok: false, error: '玉简中的存档字段无效。' };
    }
    data[alias] = value;
  }
  return { ok: true, data };
}

export function importJadeSlip(code, getStorage = () => globalThis.localStorage) {
  const decoded = decodeJadeSlip(code);
  if (!decoded.ok) return decoded;
  let storage;
  try {
    storage = getStorage();
    if (!storage) throw new Error('Storage unavailable');
    for (const [alias, key] of Object.entries(stores)) {
      if (Object.hasOwn(decoded.data, alias)) storage.setItem(key, JSON.stringify(decoded.data[alias]));
      else storage.removeItem?.(key);
    }
  } catch {
    return { ok: false, error: '当前浏览器禁止写入存储，无法导入玉简。' };
  }
  const count = Object.keys(decoded.data).length;
  return { ok: true, count, data: decoded.data };
}
