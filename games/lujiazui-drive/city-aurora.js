// The long, bowed west wall and the wedge-shaped crown share the river arc.
// Photographic reference: https://commons.wikimedia.org/wiki/File:Aurora_Plaza.jpg
import {cap, join} from './city-mesh.js';

export const auroraId = 164970992;

// The left three quarters of this elevation texture cover the curved river
// frontage. The last quarter wraps the stepped back of each mapped section.
const frontageU = .75;
export function auroraMaterial(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 1024;
  const g = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  const row = metres => h - Math.round(metres * h / 185);
  const course = (bottom, top, color) => {
    g.fillStyle = color;
    g.fillRect(0, row(top), w, row(bottom) - row(top));
  };
  g.fillStyle = '#c5a35f';
  g.fillRect(0, 0, w, h);
  // Amber glazing alternates with continuous bands reflecting the sky.
  for (let y = 8; y < 149; y += 3.85) {
    course(y, y + 1.16, '#a8a48e');
    course(y + 1.16, y + 1.35, '#dfc990');
    course(y + 3.50, y + 3.77, '#857858');
  }
  course(0, 7.5, '#918369');
  course(7.5, 8, '#bea787');
  course(149, 159.8, '#9a916b');
  course(150, 152.2, '#464e50');
  course(155.1, 157.8, '#51575a');
  course(159.8, 185, '#c6ab70');
  // Regular vertical window bays and finer gold panel joints around the sign.
  for (let i = 0; i < 65; i++) {
    const x = i * w / 65;
    g.fillStyle = i % 4 === 0 ? 'rgba(68,56,36,.43)' : 'rgba(69,63,48,.24)';
    g.fillRect(x, 0, i % 4 === 0 ? 1.3 : .8, h);
    g.fillStyle = 'rgba(255,240,184,.29)';
    g.fillRect(x + 1.25, 0, .8, h);
  }
  for (let y = 161.5; y < 185; y += 2.2) course(y, y+.11, 'rgba(88,75,49,.52)');
  // The painted name follows the same U direction as a viewer on the Bund.
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 88px sans-serif';
  g.fillStyle = '#903336'; g.fillText('震旦', w * frontageU * .5, row(172), w * .46);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({map:texture, roughness:.22, metalness:.42,
    emissive:0xffffff, emissiveMap:texture, emissiveIntensity:0});
}

function closest(points, target) {
  let best = Infinity, index = 0;
  points.forEach(([x,z], i) => {
    const distance = (x-target[0])**2 + (z-target[1])**2;
    if (distance < best) { best = distance; index = i; }
  });
  return index;
}

// Densify only the surveyed bow. Interpolation runs through each OSM node;
// its two hard corners remain sharp where the crown turns back inland.
function smoothArc(points) {
  const arc = [];
  for (let i = 0; i < points.length-1; i++) {
    const a=points[Math.max(0,i-1)], b=points[i], c=points[i+1], d=points[Math.min(i+2,points.length-1)];
    for (let k=0; k<4; k++) {
      const t=k/4;
      arc.push(b.map((p,j)=>.5*(2*p + (c[j]-a[j])*t +
        (2*a[j]-5*p+4*c[j]-d[j])*t*t + (-a[j]+3*p-3*c[j]+d[j])*t*t*t)));
    }
  }
  return [...arc, points.at(-1)];
}

export function buildAurora(batch, shaft, crown, shoulder, height, roof) {
  // The eastern apex separates the two straight backs of the crown. The
  // ordered vertices from its southern corner to its northern one are the arc.
  const apex = crown.reduce((east,p,i) => p[0] > crown[east][0] ? i : east, 0);
  const arc = smoothArc([...crown.slice(apex+1), ...crown.slice(0,apex)]);
  const north = closest(shaft, arc.at(-1)), south = closest(shaft, arc[0]);
  const back = [];
  for (let i=(north+1)%shaft.length; i!==south; i=(i+1)%shaft.length) back.push(shaft[i]);
  const body = [...arc, ...back], top = [...arc, crown[apex]];
  const center = crown[apex];
  const ring = (poly, y, inset) => poly.map(([x,z]) => [
    x+(center[0]-x)*inset, y, z+(center[1]-z)*inset
  ]);
  function walls(poly, lo, hi, inset = 0) {
    const lower=ring(poly,lo,inset), upper=ring(poly,hi,inset), distance=[0];
    for (let i=0; i<poly.length; i++) {
      const a=poly[i], b=poly[(i+1)%poly.length];
      distance.push(distance[i]+Math.hypot(a[0]-b[0],a[1]-b[1]));
    }
    const frontage = distance[arc.length-1], perimeter = distance.at(-1);
    for(let i=0; i<poly.length; i++) {
      const j=(i+1)%poly.length, bow=i<arc.length-1;
      const u=s=>bow ? frontageU*(1-s/frontage) : 1-(1-frontageU)*(s-frontage)/(perimeter-frontage);
      const a=u(distance[i]), b=u(distance[i+1]);
      batch.face('aurora',[lower[i],upper[i],upper[j],lower[j]],0xffffff,
        [[a,lo/height],[a,hi/height],[b,hi/height],[b,lo/height]]);
    }
  }
  walls(body, .02, shoulder-11);
  // Recess the observation/mechanical belt. Its gold fascia and slim posts
  // throw a real shadow under the higher curved sign drum.
  walls(body, shoulder-11, shoulder, .024);
  for (const y of [shoulder-11, shoulder-5.4, shoulder-.6]) {
    walls(body, y, y+.6);
    join(batch,ring(body,y+.6,0),ring(body,y+.6,.024),'solid',0xa69067);
  }
  for (let i=2; i<arc.length-1; i+=3) {
    const p=arc[i], q=arc[i+1], width=.42/Math.hypot(q[0]-p[0],q[1]-p[1]);
    const x=p[0]+(q[0]-p[0])*width, z=p[1]+(q[1]-p[1])*width;
    batch.face('solid',[[p[0],shoulder-11,p[1]],[p[0],shoulder,p[1]],
      [x,shoulder,z],[x,shoulder-11,z]],0xc6ae7e);
  }
  roof(batch, body, shoulder, 0x8e826d);
  walls(top, shoulder, height-.45);
  join(batch,ring(top,height-.45,0),ring(top,height,0),'solid',0xcdba8b);
  cap(batch,ring(top,height,0),'solid',0x938876);
}
