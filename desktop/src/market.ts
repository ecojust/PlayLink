import {t} from './i18n';
import type {MarketCatalog, MarketItem, MarketKind, MarketSeenEntry} from './types';

export type MarketCategory = 'media' | 'launcher';

/** Cover images must stay on the public application server and in a market category. */
export function marketCoverUrl(value: string | null | undefined): string | null {
  if (!value || /[\\\u0000-\u0020]/u.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.origin !== 'https://apps.b14f.com' || url.username || url.password || url.search || url.hash) return null;
    const segments = url.pathname.split('/').slice(1).map(decodeURIComponent);
    if (segments.length < 2 || !['media', 'launcher'].includes(segments[0]) || segments.some(part => !part || part === '.' || part === '..' || /[/\\\u0000-\u001f\u007f]/u.test(part))) return null;
    return url.href;
  } catch { return null; }
}

export interface MarketGroup {
  id: string;
  kind: MarketKind;
  category: MarketCategory;
  versions: MarketItem[];
}

// Legacy catalogs also listed the hosted-games collection alongside media apps.
export function isTvMarketItem(item: MarketItem): boolean {
  return !/^(?:game|apps\/game|(?:apps|media)\/hosted-games)(?:\/|$)/.test(item.id);
}

export function tvMarketCatalog(catalog:MarketCatalog): MarketCatalog {
  return {...catalog, items: catalog.items.filter(isTvMarketItem)};
}

export function marketDisplayName(item: MarketItem): string {
  const folder = item.id.slice(0, item.id.lastIndexOf('/'));
  if (folder === 'launcher/puretv' && item.name.toLowerCase() === 'puretv') return 'PlayLink Launcher';
  if (folder === 'media/putrtv-store' && item.name.toLowerCase() === 'putrtv-store') return t('PlayLink 商城');
  return item.name;
}

function groupId(item: MarketItem): string {
  const folder = item.id.slice(0, item.id.lastIndexOf('/'));
  const stem = item.fileName.replace(/\.apk$/i, '');
  const suffix = item.version ? `-${item.version}` : '';
  const name = suffix && stem.endsWith(suffix) ? stem.slice(0, -suffix.length) : stem;
  // Paths and file stems identify the resource independently of display names and URLs.
  return JSON.stringify([item.kind, folder, name]);
}

function numericVersion(version: MarketItem['version']): number[] | null {
  return version && /^\d+(?:\.\d+){1,3}$/.test(version) ? version.split('.').map(Number) : null;
}

function newestFirst(a: MarketItem, b: MarketItem): number {
  const av = numericVersion(a.version), bv = numericVersion(b.version);
  if (av && bv) {
    for (let i = 0; i < Math.max(av.length, bv.length); i++) {
      const difference = (bv[i] || 0) - (av[i] || 0);
      if (difference) return difference;
    }
  } else if (av || bv) return av ? -1 : 1;
  return a.id.localeCompare(b.id, 'en', {numeric: true});
}

export function groupMarketItems(items: MarketItem[]): MarketGroup[] {
  const groups = new Map<string, MarketGroup>();
  for (const item of items) {
    const id = groupId(item);
    const group: MarketGroup = groups.get(id) || {id, kind: item.kind, category: item.kind === 'launcher' ? 'launcher' : 'media', versions: []};
    group.versions.push(item);
    groups.set(id, group);
  }
  for (const group of groups.values()) group.versions = group.versions.sort(newestFirst).slice(0, 5);
  return [...groups.values()].sort((a, b) => a.id.localeCompare(b.id, 'en', {numeric: true}));
}

/** One latest version per stable application identity, independent of UI selection. */
export function marketSeenEntries(groups: MarketGroup[]): MarketSeenEntry[] {
  return groups.map(group => ({id: group.id, name: group.versions[0].name, version: group.versions[0].version || null}));
}

export function newMarketGroups(groups: MarketGroup[], baseline: MarketSeenEntry[]): Set<string> {
  const previous = new Map(baseline.map(entry => [entry.id, entry]));
  return new Set(groups.filter(group => {
    const old = previous.get(group.id), current = group.versions[0].version || null;
    if (!old) return true;
    if (!current || current === old.version) return false;
    const nowParts = numericVersion(current), oldParts = numericVersion(old.version);
    if (!nowParts || !oldParts) return true;
    for (let i = 0; i < Math.max(nowParts.length, oldParts.length); i++) {
      const difference = (nowParts[i] || 0) - (oldParts[i] || 0);
      if (difference) return difference > 0;
    }
    return false;
  }).map(group => group.id));
}
