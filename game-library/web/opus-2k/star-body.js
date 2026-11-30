// Proportions are relative to the neutral rig. World scale is set by each player's listed height.
import * as T from './vendor/three.module.min.js';

export const builds = {
  curry:          {chest:.94,waist:.93,muscle:.89,reach:.98,leg:1.00,shorts:.29,upper:0xeff4ed,sole:0x82b7dd,ankleBrace:true},
  bryant:         {chest:.99,waist:.88,muscle:.96,reach:1.04,leg:1.02,shorts:.285,upper:0x382a56,sole:0xe5bb65,sleeve:1},
  james:          {chest:1.12,waist:1.01,muscle:1.15,reach:1.06,leg:.99,shorts:.29,upper:0xebdfcd,sole:0x9c292b,sleeve:-1,tights:1,high:true},
  nowitzki:       {chest:.96,waist:.96,muscle:.91,reach:1.01,leg:1.07,shorts:.3,upper:0xe3e9e8,sole:0x376481,knee:-1},
  oneal:          {chest:1.22,waist:1.17,muscle:1.27,reach:1.09,leg:.95,shorts:.33,upper:0x282934,sole:0xf0e8d6,high:true},
  iverson:        {chest:.89,waist:.85,muscle:.82,reach:1.03,leg:.98,shorts:.36,upper:0xebe8db,sole:0xa63832,sleeve:1,high:true},
  harden:         {chest:1.10,waist:1.11,muscle:1.05,reach:1.03,leg:.99,shorts:.3,upper:0xd54d3c,sole:0xf3d8b6,tights:2},
  durant:         {chest:.89,waist:.82,muscle:.81,reach:1.15,leg:1.10,shorts:.265,upper:0x739f91,sole:0xefe7c7,tights:2,sleeve:-1},
  antetokounmpo:  {chest:1.08,waist:.90,muscle:1.08,reach:1.13,leg:1.06,shorts:.25,upper:0xe6deb8,sole:0x48775e,knee:1},
  jokic:          {chest:1.11,waist:1.15,muscle:1.05,reach:1.01,leg:.99,shorts:.30,upper:0xebebeb,sole:0x485d8c,knee:-1}
};

// Build the knitted tank from elliptical cross sections, with directional folds where the hem is tucked.
// All profiles run from the lowest y to the highest. The optional fourth value shifts the section in z.
function jerseySurface(rows, segments) {
  const pos=[], uv=[], ix=[];
  for(let j=0; j<rows.length; j++) {
    const [y,rx,rz,z=0]=rows[j];
    for(let i=0; i<=segments; i++) {
      const a=i*Math.PI*2/segments, u=1-i/segments;
      const hem=Math.max(0,1-Math.abs(y-.11)/.20), side=Math.abs(Math.cos(a));
      const folds=(.0042*Math.sin(9*a+12*y)+.0027*Math.cos(13*a-18*y))*hem+
        .0027*Math.sin(5*a-19*y)*side*Math.max(0,1-Math.abs(y-.32)/.155);
      pos.push(Math.cos(a)*(rx+folds), y, Math.sin(a)*(rz+folds)+z);
      uv.push(u,(y-rows[0][0])/(rows.at(-1)[0]-rows[0][0]));
      if(j && i<segments) {
        const k=j*(segments+1)+i;
        ix.push(k-segments-1,k,k+1,k+1,k-segments,k-segments-1);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals();
  const normals=g.attributes.normal;
  for(let j=0;j<rows.length;j++) {
    const left=j*(segments+1),right=left+segments;
    const normal=new T.Vector3(normals.getX(left)+normals.getX(right),normals.getY(left)+normals.getY(right),normals.getZ(left)+normals.getZ(right)).normalize();
    normals.setXYZ(left,normal.x,normal.y,normal.z);normals.setXYZ(right,normal.x,normal.y,normal.z);
  }
  return g;
}

function shoeVolume(sole) {
  const stations=[
    [-.105,.002,-.037,-.014],[-.102,.020,-.077,.025],[-.089,.054,-.093,.054],[-.061,.066,-.096,.066],
    [-.024,.067,-.096,.058],[.023,.064,-.094,.050],[.079,.070,-.092,.024],
    [.128,.073,-.089,.006],[.171,.065,-.084,-.009],[.195,.044,-.072,-.021],[.204,.012,-.055,-.029],[.206,.001,-.054,-.030]
  ];
  const positions=[],indices=[], n=18;
  for(let j=0;j<stations.length;j++) {
    const [z,w,base,upper]=stations[j], soleTop=base+.022;
    const lo=sole?base:soleTop-.003,hi=sole?soleTop:upper;
    for(let i=0;i<=n;i++) {
      const angle=i*2*Math.PI/n,sy=Math.sin(angle),cx=Math.cos(angle);
      positions.push(Math.sign(cx)*Math.pow(Math.abs(cx),.66)*w*(sole?1.025:1),
        (lo+hi)/2+Math.sign(sy)*Math.pow(Math.abs(sy),.52)*(hi-lo)/2,z);
      if(j && i<n){const k=j*(n+1)+i;indices.push(k-n-1,k-n,k,k-n,k+1,k);}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
}

// One continuous upper body carries the knit pattern and exposed skin. The UV cut of
// the neck and arm openings follows this surface to the top of each shoulder.
const jerseyProfile=[
  [-.015,.218,.149], [.032,.222,.153],[.12,.216,.147],[.22,.211,.147],
  [.32,.224,.152,.003],[.392,.238,.162,.005],[.443,.246,.166,.006],
  [.475,.249,.16,.005],[.505,.245,.145,.004],[.532,.235,.131],
  [.546,.214,.121,-.001],[.556,.183,.115,-.004],[.566,.153,.106,-.005],
  [.582,.121,.095,-.006],[.606,.100,.082,-.006],[.636,.081,.074,-.006],
  [.672,.075,.069,-.006]
];
export const shapes = {
  sphere:new T.SphereGeometry(1,14,10), tube:new T.CylinderGeometry(1,1,1,16),
  jersey:jerseySurface(jerseyProfile,56), shoe:shoeVolume(false), sole:shoeVolume(true)
};
