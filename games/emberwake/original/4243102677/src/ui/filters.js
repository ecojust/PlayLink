// SVG filters referenced from style.css as url(#ew-…). They roughen the ink borders and
// parchment edges. They are applied to static ::before layers, which the browser rasterizes once.
import { fromMarkup } from './dom.js';

const MARKUP = `
<svg class="ew-defs" width="0" height="0" aria-hidden="true" focusable="false">
  <defs>
    <filter id="ew-torn" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="2" seed="11" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="9" xChannelSelector="R" yChannelSelector="G" result="wavy"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="1" seed="4" result="fiber"/>
      <feDisplacementMap in="wavy" in2="fiber" scale="3.2" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="ew-rough" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="5" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="4" xChannelSelector="R" yChannelSelector="G" result="wavy"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="8" result="fiber"/>
      <feDisplacementMap in="wavy" in2="fiber" scale="1.6" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
  </defs>
</svg>`;

export function mountFilters(parent) {
  parent.append(fromMarkup(MARKUP));
}
