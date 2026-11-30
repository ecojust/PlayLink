// The one place that knows where UI images live: games/emberwake/assets/.
// Missing art is not an error during development; decorative images use an empty alt,
// so a 404 simply renders nothing.

const ASSETS = new URL('../../assets/', import.meta.url);

export const iconUrl = (id) => new URL(`icons/${id}.webp`, ASSETS).href;
export const portraitUrl = (id) => new URL(`portraits/${id}.webp`, ASSETS).href;
export const KEYART_URL = new URL('keyart.webp', ASSETS).href;

// Legendary items keep their base id in item.base, so they share the base's icon.
export const itemIconUrl = (item) => iconUrl(item.base);

export function artImg(url, className) {
  const img = document.createElement('img');
  img.className = className;
  img.alt = '';
  img.draggable = false;
  img.decoding = 'async';
  img.src = url;
  return img;
}
