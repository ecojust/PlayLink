// The player's DeepSeek key (§5.5), the one thing Emberwake keeps between visits: saved in this
// browser's localStorage under STORAGE_KEY and sent nowhere but DeepSeek (deepseek.js). Storage can
// be missing or refuse (private browsing, blocked site data): the key then lasts until the tab closes.
// Each storage failure is warned here, where the key carries on in memory, naming the operation and
// the error's name, never the key.
import { t } from '../i18n/index.js';

export const STORAGE_KEY = 'emberwake.deepseekKey';
const KEY_PATTERN = /^[\x21-\x7e]{1,200}$/; // printable ASCII without spaces, as DeepSeek's keys are

const warn = (op, err) => console.warn(`hero-chat key storage: ${op} failed`, err.name);

// This browser's localStorage, or null when there is none to use.
function localStore() {
  try {
    const storage = globalThis.localStorage;
    return typeof storage?.getItem === 'function' ? storage : null;
  } catch (err) {
    warn('open', err);
    return null;
  }
}

function read(storage) {
  if (storage === null) return '';
  try {
    return storage.getItem(STORAGE_KEY) ?? '';
  } catch (err) {
    warn('read', err);
    return '';
  }
}

// True once the key is stored.
function write(storage, key) {
  if (storage === null) return false;
  try {
    storage.setItem(STORAGE_KEY, key);
    return true;
  } catch (err) {
    warn('write', err);
    return false;
  }
}

function remove(storage) {
  if (storage === null) return;
  try {
    storage.removeItem(STORAGE_KEY);
  } catch (err) {
    warn('remove', err);
  }
}

// storage: a Storage-like { getItem, setItem, removeItem }, or null for none.
export function createKeyStore(storage = localStore()) {
  let key = read(storage);
  return {
    get: () => key, // '' when there is none
    // raw: what the player pasted. { ok: true, persisted } (persisted: false when the browser would
    // not keep it) or { ok: false, reason }.
    save(raw) {
      const trimmed = raw.trim();
      if (trimmed === '') return { ok: false, reason: t('请先粘贴 DeepSeek 密钥') };
      if (!KEY_PATTERN.test(trimmed)) return { ok: false, reason: t('密钥格式不对，请从 DeepSeek 平台完整复制') };
      key = trimmed;
      return { ok: true, persisted: write(storage, key) };
    },
    forget() {
      key = '';
      remove(storage);
    },
  };
}
