// The MakeHuman limb vertices and their four deform weights are authored in the same
// bind pose as our basketball rig. Both legs, both arms and shorts share one draw call.
import * as T from './vendor/three.module.min.js';
import { anatomy } from './star-anatomy.js';
import { random, texture } from './court-art.js';

const normal = new T.Vector3();
const mix=T.MathUtils.lerp, smooth=T.MathUtils.smoothstep;
const surfaceTint=hex=>'#'+hex.toString(16).padStart(6,'0');

function uniformAtlas(profile,build,team) {
  return texture(768,512,(ctx,w,h)=>{
    const skin=surfaceTint(profile.skin), fabric=team?'#b44732':'#dfe2db';
    const ink=team?'#582728':'#14485f', piping=team?'#f1bb81':'#66adae';
    const rng=random(1489+profile.number);
    for(let i=0;i<4;i++) {
      const arm=i<2,side=i%2===0?-1:1, column=i*112, y=v=>(arm?.13-v:.03-v)*h/(arm?.93:1.00);
      ctx.save();ctx.beginPath();ctx.rect(column,0,112,h);ctx.clip();ctx.translate(column,0);
      ctx.fillStyle=skin;ctx.fillRect(0,0,112,h);
      // Individual ink-work on the outer upper arm; subdued so the shoulders still read under raking light.
      const inked=['iverson','bryant','james','durant','antetokounmpo'].includes(profile.key);
      if(arm&&inked) {
        ctx.save();ctx.globalAlpha=.27;ctx.lineCap='round';ctx.strokeStyle='#282825';
        for(let j=0;j<7;j++) {
          const x=34+rng()*34,v=y(.048)-j*.7, length=25+rng()*42;
          ctx.lineWidth=.7+rng()*1.0;ctx.beginPath();
          ctx.moveTo(x,v);ctx.bezierCurveTo(x+26,v+19,x+9,v+length-9,x-12,v+length);ctx.stroke();
        }
        ctx.restore();
      }
      for(let k=0;k<750;k++){ctx.fillStyle=k%2?'rgba(85,45,24,.08)':'rgba(255,225,185,.075)';ctx.fillRect(rng()*112,rng()*h,1.35,1);}
      if(arm&&build.sleeve===side) {
        ctx.fillStyle=profile.key==='iverson'||profile.key==='durant'?'#e1dfd8':'#26333f';
        ctx.fillRect(0,y(-.096),112,y(-.535)-y(-.096));
        ctx.fillStyle='rgba(20,27,32,.32)';ctx.fillRect(0,y(-.10),112,2);ctx.fillRect(0,y(-.522),112,2);
        ctx.strokeStyle='rgba(118,128,133,.50)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(19,y(-.10));ctx.bezierCurveTo(34,y(-.29),17,y(-.3),25,y(-.52));ctx.stroke();
      }
      if(arm && ((profile.key==='oneal'&&side>0)||(profile.key==='bryant'&&side<0))) {
        ctx.fillStyle='#ece4d4';ctx.fillRect(0,y(-.493),112,y(-.538)-y(-.493));
      }
      if(!arm) {
        if(build.tights===2||build.tights===side) {ctx.fillStyle='#282d32';ctx.fillRect(0,0,112,y(-.80));}
        if(build.knee===side) {
          ctx.fillStyle='#2c3036';ctx.fillRect(0,y(-.37),112,y(-.555)-y(-.37));
          ctx.strokeStyle='#50555b';ctx.lineWidth=2;ctx.strokeRect(8,y(-.39),96,y(-.539)-y(-.39));
        }
        ctx.fillStyle='#e9e4d7';ctx.fillRect(0,y(-.773),112,h);
        ctx.fillStyle=ink;ctx.fillRect(0,y(-.783),112,3);ctx.fillRect(0,y(-.796),112,2);
        ctx.fillStyle='rgba(29,39,46,.13)';
        for(let sx=2;sx<112;sx+=4)ctx.fillRect(sx,y(-.773),1,90);
      }
      ctx.restore();
    }
    ctx.save();ctx.translate(448,0);const sw=320;
    ctx.fillStyle=fabric;ctx.fillRect(0,0,sw,h);
    for(let n=0;n<4000;n++) {
      ctx.fillStyle=n%2?'rgba(255,255,240,.10)':'rgba(8,30,45,.16)';ctx.fillRect(rng()*sw,rng()*h,1,1.1);
    }
    ctx.fillStyle=ink;ctx.fillRect(0,0,sw,48);ctx.fillStyle=piping;ctx.fillRect(0,24,sw,6);
    // Side insert: curved piping with a small inset chevron and a reinforced cuff.
    for(const x of [0,sw]) {
      ctx.save();ctx.translate(x,0);ctx.scale(x===0?1:-1,1);
      ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(0,47);ctx.lineTo(18,47);ctx.bezierCurveTo(10,170,31,330,39,475);
      ctx.lineTo(0,496);ctx.fill();ctx.strokeStyle=piping;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(18,47);
      ctx.bezierCurveTo(10,170,31,330,39,475);ctx.stroke();
      ctx.fillStyle=piping;ctx.beginPath();ctx.moveTo(0,427);ctx.lineTo(19,466);ctx.lineTo(0,456);ctx.fill();ctx.restore();
    }
    ctx.fillStyle=ink;ctx.fillRect(0,486,sw,26);ctx.fillStyle=piping;ctx.fillRect(0,486,sw,7);
    ctx.strokeStyle='rgba(240,241,218,.55)';ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(0,504);ctx.lineTo(sw,504);ctx.stroke();ctx.restore();
  });
}

export function addBasketballSkin(rig,profile,build,team) {
  const positions=[], normals=[], uv=[], boneIDs=[], weights=[], index=[], bones=[];
  function bone(joint){const i=bones.indexOf(joint);if(i>=0)return i;bones.push(joint);return bones.length-1;}
  const hip=bone(rig.pelvis), chest=bone(rig.chest);
  function limb(source, joints, side, anchor, arm) {
    const {position,normal:sn,weights:weight,index:faces}=source, start=positions.length/3;
    const scaleX=build.muscle*(arm?1.14:1.03),scaleY=arm?build.reach:build.leg,scaleZ=scaleX;
    const column=arm?(side<0?0:1):(side<0?2:3);
    for(let j=0;j<position.length/3;j++) {
      const x=position[3*j]/10000,y=position[3*j+1]/10000,z=position[3*j+2]/10000;
      positions.push(anchor.x+side*x*scaleX,anchor.y+y*scaleY,anchor.z+z*scaleZ);
      normal.set(side*sn[3*j]/scaleX,sn[3*j+1]/scaleY,sn[3*j+2]/scaleZ).normalize();
      normals.push(normal.x,normal.y,normal.z);
      uv.push((column*112+56+T.MathUtils.clamp(x*450,-53,53))/768,1-(arm?.13-y:.03-y)/(arm?.93:1));
      for(let k=0;k<4;k++) {boneIDs.push(joints[k]);weights.push(weight[4*j+k]);}
    }
    const upperLegCutoff=-(build.shorts-.022)*10000/scaleY;
    for(let j=0;j<faces.length;j+=3) {
      if (!arm && Math.min(position[3*faces[j]+1],position[3*faces[j+1]+1],position[3*faces[j+2]+1])>upperLegCutoff) continue;
      index.push(start+faces[j],start+faces[j+(side>0?1:2)],start+faces[j+(side>0?2:1)]);
    }
  }
  // Continuous across the waistband and crotch; toward the cuff each panel follows its own thigh.
  function shorts(side,thigh) {
    const start=positions.length/3, seg=40, rows=11;
    const hipW=.219*build.waist,hipD=.159*build.waist;
    for(let row=0;row<rows;row++) {
      const t=row/(rows-1), split=smooth(t,.13,.76), bend=smooth(t,.11,.9);
      for(let j=0;j<=seg;j++) {
        const a=j/seg*Math.PI*2, co=Math.cos(a),si=Math.sin(a);
        const ripple=(.005*Math.sin(7*a+t*2.6)+.004*Math.sin(11*a-t*1.9))*Math.sin(t*Math.PI);
        const shortsW=.131*(.75+.25*build.muscle)+(profile.key==='iverson'?.014:0);
        const innerSplit=co<0?smooth(t,.17-.29*co,.84):split;
        const sx=mix(Math.max(0,co)*hipW, .112*build.waist+co*shortsW,innerSplit);
        const sz=mix(si*hipD,si*(shortsW*1.13+.019)+.008,split);
        positions.push(side*(sx+co*ripple),.070-t*(build.shorts+.055)+.015*t*t*Math.cos(a+.5),sz+si*ripple);
        normals.push(0,0,0);uv.push((448.5+319*j/seg)/768,1-t);
        const legWeight=Math.round(255*bend*(.84+.15*(1-t*t)));
        boneIDs.push(hip,thigh,0,0);weights.push(255-legWeight,legWeight,0,0);
        if(row&&j<seg) {
          const k=start+row*(seg+1)+j,lo=k-seg-1;
          if(side>0)index.push(lo,k+1,k,k+1,lo,lo+1);
          else index.push(lo,k,k+1,k+1,lo+1,lo);
        }
      }
    }
  }
  for(let i=0;i<2;i++) {
    const s=i===0?-1:1,a=rig.arms[i],l=rig.legs[i];
    const origin=a.upper.position.clone().add(rig.chest.position);
    limb(anatomy.arm,[chest,bone(a.upper),bone(a.fore),bone(a.hand)],s,origin,true);
    limb(anatomy.leg,[hip,bone(l.thigh),bone(l.shin),bone(l.foot)],s,l.thigh.position,false);
  }
  const clothStart=positions.length/3;
  shorts(-1,bone(rig.legs[0].thigh));shorts(1,bone(rig.legs[1].thigh));
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  g.computeVertexNormals();
  const norm=g.attributes.normal;
  for(let j=0;j<clothStart;j++)norm.setXYZ(j,normals[3*j],normals[3*j+1],normals[3*j+2]);
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(boneIDs,4));
  g.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4,true));
  const material=new T.MeshPhongMaterial({map:uniformAtlas(profile,build,team),specular:0x201c19,shininess:21});
  const mesh=new T.SkinnedMesh(g,material);
  mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
  rig.pelvis.add(mesh);rig.player.updateMatrixWorld(true);
  mesh.bind(new T.Skeleton(bones));
  return mesh;
}
