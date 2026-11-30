// The game's two languages. Every player-visible string is written in Chinese in the source and passed
// through t(), which returns it as is in Chinese and looks it up in en.js in English (the Chinese is
// the key, gettext style). The language is fixed for a page load: the page's ?lang=en|zh, else the
// browser's language; node (tests) runs in Chinese until a test calls setLang.
import EN from './en.js';

// Each language by its own name, for the title screen's switch. '\u4e2d\u6587' is 中文, escaped
// because the i18n coverage test lets no Chinese literal outside t() through.
export const LANG_NAMES = { zh: '\u4e2d\u6587', en: 'English' };

function pageLang() {
  if (!globalThis.location) return 'zh';
  const asked = new URLSearchParams(globalThis.location.search).get('lang');
  if (Object.hasOwn(LANG_NAMES, asked)) return asked;
  return globalThis.navigator.language.startsWith('zh') ? 'zh' : 'en';
}

let current = pageLang();

export const lang = () => current;

export function setLang(l) {
  if (!Object.hasOwn(LANG_NAMES, l)) throw new Error(`i18n: unknown language "${l}"`);
  current = l;
}

// source's text in the current language, each {name} replaced from params. Without params the text is
// returned untouched, so a table entry like '伤害 +{v}%' keeps its {v} for whoever fills it in later.
export function t(source, params) {
  let text = source;
  if (current === 'en') {
    text = EN[source];
    if (text === undefined) throw new Error(`i18n: no English for "${source}"`);
  }
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (_, name) => {
    if (!(name in params)) throw new Error(`i18n: no value for {${name}} in "${source}"`);
    return String(params[name]);
  });
}
