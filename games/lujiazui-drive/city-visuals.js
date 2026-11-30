import {Surfaces, oval, frame, ring, join, cap, prism, tube} from './city-mesh.js';
import {buildDistrict, polygon, roof} from './city-streets.js';
import {buildSkywalk, skywalkFootprints} from './city-skywalk.js';

// Static surfaces share buffers. Window UVs count real bays and storeys so the
// three supertall towers retain the same architectural scale at street level.
const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;

function glassMaterial(THREE, darkness) {
  const material = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .37, metalness: .22});
  // The driving engine installs the atmospheric lookup on every standard material.
  const applyAtmosphere = material.onBeforeCompile.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    applyAtmosphere(shader, renderer);
    shader.uniforms.cityNight = darkness;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 cityPanel;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ncityPanel = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float cityNight;
        varying vec2 cityPanel;
        float cityHash(vec2 p) {
          vec3 q = fract(vec3(p.xyx) * .1031);
          q += dot(q, q.yzx + 33.33);
          return fract((q.x + q.y) * q.z);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 panel = abs(cityPanel), cell = floor(panel), pane = fract(panel);
        vec2 aa = max(fwidth(panel), vec2(.001));
        vec2 distToFrame = min(pane, 1.0-pane);
        // Negative horizontal bays are punched openings in masonry, negative
        // vertical storeys are ribbon glazing with deep stone spandrels.
        bool masonry = cityPanel.x < 0., ribbon = cityPanel.y < 0.;
        vec2 inset = masonry ? vec2(.18,.19) : ribbon ? vec2(.028,.28) : vec2(.032,.055);
        vec2 lines = smoothstep(inset-aa*.5, inset+aa*.5, distToFrame);
        float detail = 1.0-smoothstep(.42,1.6,max(aa.x,aa.y));
        float area = (1.-2.*inset.x)*(1.-2.*inset.y);
        float glazing = mix(area,lines.x*lines.y,detail);
        float shade = cityHash(cell);
        if (masonry || ribbon) {
          vec3 plaster = diffuseColor.rgb;
          vec3 glass = mix(vec3(.085,.16,.19),vec3(.21,.34,.39),shade);
          float reveal = 1.-smoothstep(inset.y,inset.y+.07,1.-pane.y);
          glass *= 1.-.32*detail*reveal;
          diffuseColor.rgb = mix(plaster,glass,glazing);
        } else {
          // Adjacent panes share the floor behind them. Filter individual
          // rooms out at a distance so the skyline does not shimmer.
          float blinds = cityHash(vec2(floor(cell.x/4.),cell.y));
          float roomTint = mix(.88, .77 + .16*blinds + .06*shade, detail);
          diffuseColor.rgb *= mix(1.08,roomTint,glazing);
        }`)
      // Use the driving engine's time- and weather-dependent environment map.
      // Polished panes reflect its sky while stone and mullions stay diffuse.
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(.72, .17+.05*shade*detail, glazing);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = mix(masonry || ribbon ? .035 : .28, .22, glazing);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float room = smoothstep(.59,.65,shade+.14*cityHash(floor(cell*vec2(.18,.55))));
        vec3 lamp = mix(vec3(.40,.57,.69), vec3(.95,.66,.30), cityHash(cell+19.4));
        totalEmissiveRadiance += cityNight * lamp * mix(.11, room*glazing, detail) * .79;`);
  };
  return material;
}

function orb(batch,at,u,v,y,radius,tint,trim,sides=36,rows=18) {
  const planAt=(x,h,z)=>at(u+x,h,v+z);
  let previous;
  for(let i=0;i<=rows;i++) {
    const a=Math.PI*(i/rows-.5),rad=Math.max(.05,radius*Math.cos(a));
    const r=ring(planAt,oval(rad,rad,sides),y+Math.sin(a)*radius*.92);
    if (previous) join(batch,previous,r,'glass',i===Math.round(rows/2)||i===Math.round(rows*.72)?trim:tint,2,2.8);
    previous=r;
  }
}

// The two observation spheres have different glazing belts. Staggered rows
// of rose panes expose a triangular metal frame visible from Century Avenue.
function observationSphere(batch, at, center, radius, upper) {
  const sides = 32;
  const latitudes = upper
    ? [-1, -.92, -.78, -.63, -.49, -.45, -.38, -.32, -.26, -.1, .08, .26, .44, .61, .76, .88, .96, 1]
    : [-1, -.92, -.78, -.64, -.5, -.34, -.15, .03, .12, .28, .46, .63, .78, .91, 1];
  const pink = [0x98516c, 0xa95874, 0xbb6c87, 0x92546d, 0xbf788b];
  const rim = 0xc3b4a7;
  let below;
  for (let row = 0; row < latitudes.length; row++) {
    const level = latitudes[row];
    const width = radius * Math.sqrt(Math.max(.00001, 1 - level * level));
    const above = ring(at, oval(width, width, sides, row * Math.PI / sides), center + level * radius);
    if (below) {
      const glazed = upper ? level > -.26 && level <= .96 : level > -.34 && level <= .63 && level !== .12;
      const windows = upper ? level === -.38 : level === .12;
      for (let i = 0; i < sides; i++) {
        const next = (i + 1) % sides;
        const triangles = [[below[i], above[i], below[next]], [below[next], above[i], above[next]]];
        for (const triangle of triangles) {
          if (glazed) {
            const inner = triangle.map((p, k) => p.map((v, axis) =>
              .952 * v + .024 * (triangle[(k + 1) % 3][axis] + triangle[(k + 2) % 3][axis])));
            // UVs stay inside one room of the existing day/night glass shader.
            batch.face('glass', inner, pink[(i * 3 + row) % pink.length],
              [[i + .12, row + .14], [i + .48, row + .87], [i + .87, row + .14]]);
            for (let k = 0; k < 3; k++) {
              const j = (k + 1) % 3;
              batch.face('solid', [triangle[k], triangle[j], inner[j], inner[k]], rim);
            }
          } else {
            batch.face('solid', triangle, windows ? 0x49545c : 0xbcb8af);
          }
        }
      }
    }
    below = above;
  }
}

function pearl(batch, at) {
  const concrete = 0xc2bcb1, metal = 0xb7afb0;
  // Terrace dimensions fit the existing plaza. The tripod follows the
  // three projecting arms of OSM way 40778038 in the east/south frame.
  prism(batch, at, oval(59, 54, 36), 0, 1.8, 0xb5afa4);
  prism(batch, at, oval(51, 48, 36), 1.8, 3.2, 0xc8c0b3);
  prism(batch, at, oval(38, 36, 36), 3.2, 7.2, 0x788c92, 'glass');
  prism(batch, at, oval(39, 37, 36), 7.2, 8, 0xc5c2b9);

  const shafts = [];
  for (let i = 0; i < 3; i++) {
    const angle = .64 + i * TAU / 3, dx = Math.cos(angle), dz = Math.sin(angle);
    const alongLeg = (r, y) => at(r * dx, y, r * dz);
    shafts.push([8.2 * dx, 8.2 * dz]);
    tube(batch, alongLeg(8.2, 7), alongLeg(8.2, 273), 4.5, concrete, 14);
    tube(batch, alongLeg(56, 1.8), alongLeg(8.2, 93), 3.5, concrete, 14);
    const jointRadius = 39.8;
    tube(batch, alongLeg(16, 5), alongLeg(jointRadius, 33), 2.2, concrete, 10);
    orb(batch, at, jointRadius * dx, jointRadius * dz, 33, 5.4, metal, metal, 16, 8);
  }

  observationSphere(batch, at, 93, 25, false);
  observationSphere(batch, at, 272.5, 22.5, true);
  for (const height of [140, 162, 184, 206, 228]) {
    orb(batch, at, 0, 0, height, 6, 0x8a747b, metal, 16, 8);
    for (let i = 0; i < 3; i++) {
      const [x, z] = shafts[i], [u, v] = shafts[(i + 1) % 3];
      tube(batch, at(x, height + 2, z), at(u, height + 2, v), 1.7, metal, 6);
    }
  }
  tube(batch, at(0, 290, 0), at(0, 343, 0), 3.8, concrete, 16, 3.4);
  orb(batch, at, 0, 0, 342, 8, 0xaa5b75, metal, 24, 12);
  for (const [base, top, r, end] of [[348, 372, 3.15, 2.7], [372, 407, 2, 1.55],
                                      [407, 443, 1.25, .8], [443, 468, .65, .18]]) {
    tube(batch, at(0, base, 0), at(0, top, 0), r, concrete, 12, end);
    prism(batch, at, oval(r * 1.22, r * 1.22, 12), base, base + 1.1, metal);
  }
}


function shanghaiTower(batch, at) {
  // Fair the rounded triangular ground plan through local control points. The
  // recessed return on the west side becomes the seam of the outer curtain wall.
  const controls = [
    [-4,-56],[5,-54],[30,-21],[53,15],[51,28],[34,37],[5,43],
    [-26,42],[-44,35],[-40,29],[-52,24],[-54,11],[-39,-11],[-17,-41]
  ];
  const plan = [];
  for (let i = 0; i < controls.length; i++) {
    const a = controls[i], b = controls[(i+1)%controls.length], c = controls[(i+2)%controls.length];
    for (let j = 0; j < 3; j++) {
      const t = j/3;
      plan.push(a.map((v,k) => .5*(1-t)**2*(v+b[k]) + 2*t*(1-t)*b[k] + .5*t*t*(b[k]+c[k])));
    }
  }

  const section = h => {
    const t = Math.min(h/615, 1), angle = TAU*t/3;
    const scale = 1 - .49*t**1.24, co = Math.cos(angle), si = Math.sin(angle);
    return plan.map(([x,z]) => at(scale*(x*co-z*si), h, scale*(x*si+z*co)));
  };
  const seam = 24; // Concave return between the two west-facing panes.
  const glass = plan.map((_,i) => {
    if (i === seam || i === seam+1) return 0x526f7d;
    if (i === seam-1) return 0xb6cbd0;
    return [0x89b1be,0x80a7b7,0x789eac][Math.floor(i/14)];
  });
  let lower = section(0);
  for (let zone = 1; zone <= 9; zone++) {
    const h = zone * 599/9;
    for (let step = 1; step <= 4; step++) {
      const high = section(h - (1-step/4)*599/9 - 2.4);
      join(batch, lower, high, 'glass', glass, 1.65, 4.2);
      lower = high;
    }
    const belt = section(h);
    join(batch, lower, belt, 'glass', 0x76939e, 1.65, 2.4);
    lower = belt;
  }
  // The occupied roof sits inside a rising screen. Gaps between the screen
  // members let both the sky and the far lip show through from street level.
  cap(batch, lower, 'solid', 0x677d82);
  const rim = section(615).map(([x,,z], i) => [x, 612+10*(1+Math.cos(TAU*i/plan.length)), z]);
  const rail = lower.map((p,i) => p.map((v,k) => mix(v,rim[i][k],.55)));
  const silver = 0xb3c5c9;
  const underside = rim.map(([x,y,z]) => [x,y-1.3,z]);
  const center = at(0,0,0);
  const inner = rim.map(([x,y,z]) => [mix(x,center[0],.043),y,mix(z,center[2],.043)]);
  join(batch, underside, rim, 'solid', silver);
  for (let i = 0; i < rim.length; i++) {
    const j = (i+1)%rim.length;
    batch.face('solid', [rim[i], inner[i], inner[j], rim[j]], silver);
    tube(batch, lower[i], underside[i], .54, silver, 5);
    tube(batch, rail[i], rail[j], .38, 0x90a9ae, 5);
    if (i%2 === 0) tube(batch, lower[i], rail[j], .33, silver, 5);
  }
}

function jinMao(batch, at) {
  // The four projecting bays follow the cross-shaped OSM plan. At each
  // setback the bays pull toward an octagonal core under a flared cornice.
  const profile = [
    // top of tier (m), extent along a cardinal axis (m)
    [71,46],[133,43],[186,40],[230,37],[265,34],[293,31],[315,28],
    [333,25],[348,22],[360,19],[369,16.5],[376,14],[381,12],[385.5,10]
  ];
  function planFor(radius, y) {
    const wing = .20, shoulder = .59, arm = 1 - .20*y/385.5;
    const quarter = [[arm,-wing],[arm,wing],[shoulder,wing],[shoulder,shoulder],[wing,shoulder]];
    const plan = [];
    for (let face = 0; face < 4; face++) {
      const co = Math.cos(face*TAU/4), si = Math.sin(face*TAU/4);
      for (const [x,z] of quarter) plan.push([(x*co-z*si)*radius, (x*si+z*co)*radius]);
    }
    return plan;
  }
  const trim = 0xbec5c4, shadow = 0x718089;
  let base = 0;
  for (const [top, radius] of profile) {
    const plan = planFor(radius, base);
    const ledgeDepth = Math.min(2.4, (top-base)*.21);
    const lower = ring(at, plan, base), neck = ring(at, plan, top - ledgeDepth);
    join(batch, lower, neck, 'glass', [0x91a2ac,0x738794,0x8499a4,0x768c9a,0x8296a1], 2, 4.35);
    for (let i = 0; i < plan.length; i++) {
      const j = (i+1)%plan.length;
      // Twin bright edges on each projecting pier are visible from below.
      if (i%5 < 2 || i%5 === 3) tube(batch, lower[i], neck[i], .55, trim, 5);
      if (i%5 === 0) {
        const mid = (r) => r[i].map((v,k) => mix(v,r[j][k],.5));
        tube(batch, mid(lower), mid(neck), .44, trim, 5);
      }
    }
    const lip = ring(at, plan.map(([x,z]) => [x*1.02,z*1.02]), top-.65);
    const roof = lip.map(([x,,z]) => [x,top,z]);
    join(batch, neck, lip, 'solid', shadow);
    join(batch, lip, roof, 'solid', trim);
    cap(batch, roof, 'solid', 0x9ca6a7);
    base = top;
  }
  const spire = [[385.5,8.2],[393,7.4],[396,5.6],[402,5.4],[406,3.3],[410,2.6],[420.5,.24]];
  for (let i = 1; i < spire.length; i++) {
    const [bottom,r] = spire[i-1], [top,rTop] = spire[i];
    tube(batch, at(0,bottom,0), at(0,top,0), r, i%2 ? trim : shadow, 8, rTop);
  }
}

function financialCenter(batch, at) {
  // Local X follows a diagonal of the mapped 60 m square. The two shaved
  // corners grow into wide curved faces and meet the long edge of the roof.
  const silver = 0xbed1d8;
  const section = (height) => {
    const t = height/492;
    const width = 42.3 - 9.7*t*t;
    const depth = width*(1-.81*t**1.65);
    const shoulder = width - depth + 1.0;
    return [[width,0],[shoulder,depth],[-shoulder,depth],[-width,0],[-shoulder,-depth],[shoulder,-depth]];
  };
  const shell = h => ring(at, section(h), h);
  const glass = [0x628a9e,0x6597b0,0x729aaf,0x628a9e,0x709fb5,0x7c9ead];

  let lower = shell(0);
  const sill = 432, head = 476;
  for (let band = 1; band <= 16; band++) {
    const upper = shell(sill*band/16);
    join(batch, lower, upper, 'glass', glass, 1.85, 4.2);
    for (const i of [0,1,2,3,4,5]) tube(batch, lower[i], upper[i], .48, silver, 5);
    lower = upper;
  }
  cap(batch, lower, 'solid', silver);
  // Model the two piers separately; the central airspace has an underside,
  // sloping reveals on both sides, and clear sightlines from either bank.
  function pier(h, gap, side) {
    const plan = section(h);
    const half = [[gap,-plan[1][1]],plan[5],plan[0],plan[1],[gap,plan[1][1]]];
    if (side < 0) half.reverse();
    return ring(at, half.map(([x,z]) => [side*x,z]), h);
  }
  for (const side of [-1,1]) {
    const foot = pier(sill,12.8,side), shoulder = pier(head,21.6,side);
    join(batch, foot, shoulder, 'glass', 0x769daf, 1.85, 4.2);
    for (let i = 0; i < foot.length; i++) tube(batch, foot[i], shoulder[i], .70, silver, 6);
  }
  const deck = shell(head), roof = shell(492);
  cap(batch, [...deck].reverse(), 'solid', silver);
  join(batch, deck, roof, 'glass', glass, 1.85, 4.2);
  cap(batch, roof, 'solid', silver);
  for (let i = 0; i < roof.length; i++) {
    const j = (i+1)%roof.length;
    tube(batch, deck[i], deck[j], .65, silver, 6);
  }
}

// Both IFC shafts sit directly beside the separately mapped shopping podium.
// Follow their individual faceted plans, including the diagonal end faces.
function ifc(batch, at, site) {
  const plan = polygon(site.points).map(([x,z]) => [x-site.x, z-site.z]);
  const height = site.height, trim = 0xc3ccd0;
  const shoulders = ring(at, plan, height-24);
  join(batch, ring(at, plan, 0), shoulders, 'glass', [0x839eaa,0x7395a6,0x91a9b2], 1.8, 4.2);
  const peak = Math.max(...plan.map(([x,z]) => x-z));
  const crown = plan.map(([x,z]) => at(x*.96, height-(peak-x+z)*.18, z*.96));
  join(batch, shoulders, crown, 'glass', [0xb2c1c6,0x90a6b4], 1.8, 4.2);
  cap(batch, crown, 'solid', trim);
  for (let i=0; i<plan.length; i++) {
    const [x,z] = plan[i];
    tube(batch, at(x,0,z), shoulders[i], .35, trim, 5);
    tube(batch, shoulders[i], crown[i], .35, trim, 5);
    tube(batch, crown[i], crown[(i+1)%plan.length], .38, trim, 5);
  }
}

function conference(batch, at, site) {
  const plan = polygon(site.points); // concave riverfront hall, OSM way 40778072
  const floor = h => plan.map(([x,z]) => [x,h,z]);
  const limestone = 0xc4b8a1;
  for (const [bottom,top,kind,color] of [
    [0,5,'solid',limestone], [5,12,'glass',0x719495], [12,13,'solid',limestone],
    [13,19,'glass',0x7e9fa0], [19,20.4,'solid',limestone]
  ]) join(batch, floor(bottom), floor(top), kind, color, 2.4, 3.5);
  roof(batch, plan, 20.4, 0xb4ab98);

  // Centres of the circular lobes at the two ends of the mapped building.
  // Each glass globe has a metal grid of meridians and parallels.
  for (const [x,z,radius,top] of [[15.9,-47.3,22.6,site.height],[-57.1,52.2,17.8,34.5]]) {
    const segments = 36, rows = 16;
    const point = (i,j,r) => {
      const lon = TAU*i/segments, lat = Math.PI*(j/rows-.5);
      return at(x+r*Math.cos(lat)*Math.cos(lon), top-radius+r*Math.sin(lat),
                z+r*Math.cos(lat)*Math.sin(lon));
    };
    for (let j=3; j<rows; j++) {
      const latitude = Array.from({length:segments}, (_,i) => point(i,j,radius));
      const upper = latitude.map((_,i) => point(i,j+1,radius));
      join(batch, latitude, upper, 'glass', [0x589b94,0x61a39d,0x6baba2], 3.8, 3.2);
      for (let i=0; i<segments; i++) {
        if (i%3===0) tube(batch, latitude[i], upper[i], .19, 0xa4bdae, 4);
        if (j%3===0) tube(batch, latitude[i], latitude[(i+1)%segments], .20, 0xa4bdae, 4);
      }
    }
  }
}

const landmarkBuilders = {
  pearl, 'shanghai-tower':shanghaiTower, 'jin-mao':jinMao, swfc:financialCenter,
  'ifc-north':ifc, 'ifc-south':ifc, conference
};

function landmarkFrame(site) {
  const bearing = site.id === 'swfc' ? .697 : site.id === 'pearl' ? .2 : 0;
  return frame(site.x, site.z, bearing);
}

export function landmarkFootprints(map) {
  return map.landmarks.filter(site => Object.hasOwn(landmarkBuilders, site.id)).map(site => {
    // At wheel height the Pearl's broad circular terrace surrounds its tripod.
    if (site.id !== 'pearl') return site;
    const at = landmarkFrame(site);
    return {...site, points: oval(59,54,36).map(([u,v]) => {
      const [x,,z] = at(u,0,v);
      return {x,z};
    })};
  });
}

export function createCityVisuals(THREE,ctx,map) {
  const root=new THREE.Group();
  root.name='Lujiazui architecture';
  const night={value:0};
  const materials={
    glass:glassMaterial(THREE,night),
    solid:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:.08})
  };
  const buildingFootprints=[...landmarkFootprints(map), ...skywalkFootprints(THREE,map)];
  let district, skywalk;
  function init() {
    ctx.scene.add(root);
    for(const site of map.landmarks) {
      const build=landmarkBuilders[site.id];
      if (!build) continue;
      const batch=new Surfaces(THREE,root,materials);
      build(batch,landmarkFrame(site),site);
      batch.finish(site.name||site.id,{shadows:true});
    }
    skywalk=buildSkywalk(THREE,root,map,materials);
    skywalk.setQuality(ctx.config);
    district=buildDistrict(THREE,root,map,materials,buildingFootprints);
    district.setQuality(ctx.config);
    if(ctx.origin) root.position.set(-ctx.origin.x,0,-ctx.origin.z);
  }
  return {init,buildingFootprints,
    update(frame){
      night.value=ctx.state.night||0;
      district?.update(frame,night.value);
      skywalk?.update(frame);
    },
    onRebase(delta){root.position.x-=delta.x;root.position.z-=delta.z;},
    setQuality(config){
      district?.setQuality(config);
      skywalk?.setQuality(config);
    }
  };
}
