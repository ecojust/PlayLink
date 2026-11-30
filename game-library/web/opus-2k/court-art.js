// All arena graphics are drawn locally in court metres. The canvas maps -z to its top edge.
import * as T from './vendor/three.module.min.js';

export const woodWidth = 34;
export const woodDepth = 19;
const blue = '#12354a', ice = '#7fefe5', ivory = '#fff4cf';

export function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function texture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function fin(c) {
  c.beginPath();
  c.moveTo(-1.52, -.37);
  c.bezierCurveTo(-.8, -.4, -.22, -.16, .12, .26);
  c.bezierCurveTo(.63, -.55, 1.19, -.76, 1.7, -.82);
  c.bezierCurveTo(1.37, -.25, 1.12, .04, .76, .27);
  c.bezierCurveTo(.55, .4, .42, .65, .31, .97);
  c.lineTo(-.08,.94);
  c.bezierCurveTo(-.25, .4, -.47, .31, -.79, .25);
  c.bezierCurveTo(-1.1, .18, -1.32, -.13, -1.52, -.37);
  c.closePath(); c.fillStyle = blue; c.fill();
  c.lineWidth = .055; c.strokeStyle = ivory; c.stroke();
  c.beginPath(); c.moveTo(-1.15, -.18); c.quadraticCurveTo(-.38,-.04,.08,.57);
  c.quadraticCurveTo(.65,-.23,1.34,-.54); c.strokeStyle = ice; c.stroke();
}

export function floorTexture() {
  return texture(2048, 1152, (c, w, h) => {
    c.scale(w/woodWidth,h/woodDepth); c.translate(woodWidth/2,woodDepth/2);
    c.fillStyle='#101d32'; c.fillRect(-17,-9.5,34,19);
    c.clearRect(-14,-7.5,28,15);
    c.save(); c.beginPath(); c.rect(-14,-7.5,28,15); c.clip();
    // Stained keys and a contrasting chevron just inside each end line.
    for(const side of [-1,1]) {
      c.save(); c.scale(side,1);
      c.fillStyle='rgba(20,59,79,.90)'; c.fillRect(8.2,-2.45,5.8,4.9);
      c.fillStyle='rgba(65,156,163,.18)'; c.fillRect(8.2,-2.45,5.8,.15); c.fillRect(8.2,2.3,5.8,.15);
      c.restore();
    }
    c.restore();
    function line(x1,z1,x2,z2) {
      c.beginPath(); c.moveTo(x1,z1); c.lineTo(x2,z2); c.stroke();
    }
    function arc(x,z,r,start,end) { c.beginPath();c.arc(x,z,r,start,end);c.stroke(); }
    c.strokeStyle=ivory; c.lineWidth=.064;
    c.strokeRect(-14,-7.5,28,15);
    line(0,-7.5,0,7.5);
    c.fillStyle='#38758a'; c.beginPath(); c.arc(0,0,1.82,0,Math.PI*2); c.fill();
    c.strokeStyle=ivory; arc(0,0,1.82,0,Math.PI*2);
    c.save(); c.scale(1.04,1.04); fin(c); c.restore();
    for (const side of [-1,1]) {
      c.save(); c.scale(side,1);
      c.strokeStyle=ivory; c.lineWidth=.062;
      c.strokeRect(8.2,-2.45,5.8,4.9);
      arc(8.2,0,1.8,Math.PI*.5,Math.PI*1.5);
      c.setLineDash([.25,.25]); arc(8.2,0,1.8,-Math.PI*.5,Math.PI*.5); c.setLineDash([]);
      const r=6.75, corner=6.61, angle=Math.asin(corner/r), join=12.425-Math.sqrt(r*r-corner*corner);
      arc(12.425,0,r,Math.PI-angle,Math.PI+angle);
      line(join,-corner,14,-corner); line(join,corner,14,corner);
      arc(12.425,0,1.25,Math.PI*.5,Math.PI*1.5);
      for(const z of [-2.45,2.45]) for(const x of [9.05,10,11,12.15]) line(x,z,x,z+Math.sign(z)*.17);
      c.restore();
    }
    // Names are painted on the out-of-bounds apron and face the broadcast camera.
    c.textAlign='center'; c.textBaseline='middle';
    c.fillStyle='#bcced4'; c.font='bold .35px sans-serif'; c.fillText('海 港 蓝 鲸 篮 球 俱 乐 部',0,8.22);
    for (const sx of [-1,1]) {
      c.save(); c.translate(15.15*sx,0); c.rotate(-Math.PI*sx/2);
      c.fillStyle='#95cfd0'; c.font='900 .70px sans-serif'; c.fillText('海 港 球 馆',0,0); c.restore();
    }
    c.fillStyle='#559297'; c.fillRect(-13.9,-8.02,27.8,.034); c.fillRect(-13.9,7.93,27.8,.034);
  });
}

export function jerseyTexture(profile, team) {
  return texture(768,384,(c,w,h)=>{
    const base=team?'#b94732':'#e1e5de', accent=team?'#f1bb81':'#66adae', ink=team?'#582728':'#14485f';
    const thread=team?'#9b382b':'#27647b', paper=team?'#fff2da':'#113d54';
    c.fillStyle=base;c.fillRect(0,0,w,h);
    const swatch=document.createElement('canvas');swatch.width=8;swatch.height=7;
    const sc=swatch.getContext('2d');sc.fillStyle='rgba(247,240,212,.12)';sc.fillRect(1,2,1,2);
    sc.fillStyle='rgba(12,27,38,.24)';sc.fillRect(5,4,1,2);
    c.fillStyle=c.createPattern(swatch,'repeat');c.fillRect(0,0,w,h);
    // Bias folds gather around the underarms and the tucked waistband.
    c.save();
    for (const cx of [w*.25,w*.75]) for(const side of [-1,1]) {
      for(let k=0;k<4;k++) {
        const y=212+43*k, reach=39+(k%3)*10;
        c.strokeStyle='rgba(36,45,51,.065)';c.lineWidth=2.5;
        c.beginPath();c.moveTo(cx+side*139,y);
        c.quadraticCurveTo(cx+side*(121-reach*.24),y+5,cx+side*(125-reach),y+14+(k%2)*7);c.stroke();
        c.strokeStyle='rgba(255,250,232,.10)';c.lineWidth=2;
        c.beginPath();c.moveTo(cx+side*137,y-3);c.lineTo(cx+side*(135-reach),y+11);c.stroke();
      }
    }
    c.restore();
    // Sublimated side panels at the two shirt seams. The same stripe continues down each leg.
    for(const x of [0,w/2,w]) {
      c.save();c.translate(x,0);
      for(const s of [-1,1]) {
        c.save();c.scale(s,1);c.fillStyle=ink;c.beginPath();c.moveTo(0,0);c.lineTo(36,0);
        c.bezierCurveTo(15,90,12,155,25,208);c.lineTo(41,h);c.lineTo(0,h);c.fill();
        c.strokeStyle=accent;c.lineWidth=3;c.beginPath();c.moveTo(33,0);c.bezierCurveTo(13,92,12,158,22,203);c.lineTo(36,h);c.stroke();
        c.fillStyle=thread;
        for(let y=52;y<h;y+=25) {c.beginPath();c.moveTo(0,y);c.lineTo(12,y+14);c.lineTo(0,y+6);c.fill();}
        c.restore();
      }
      c.restore();
    }
    c.fillStyle=ink;c.fillRect(0,0,w,13);c.fillStyle=accent;c.fillRect(0,4,w,4);
    c.fillStyle='rgba(250,244,220,.32)';c.fillRect(0,h-9,w,2);
    c.setLineDash([3,3]);c.strokeStyle=ink;c.lineWidth=1;c.beginPath();c.moveTo(0,h-4);c.lineTo(w,h-4);c.stroke();c.setLineDash([]);
    const front=w*.75, back=w*.25;
    c.textAlign='center'; c.textBaseline='middle';c.fillStyle=paper;
    c.font='900 37px "Noto Sans SC",sans-serif'; c.fillText(team?'山 城 赤 狐':'海 港 蓝 鲸',front,137,225);
    c.font='bold 28px Arial,sans-serif';
    // Keep long surnames between the back armholes on the curved jersey.
    c.fillText(profile.surname,back,96,140);
    for(const [cx,cy] of [[front,211],[back,192]]) {
      // Heavy stitched numerals stay distinct on the broadcast view and in portrait closeups.
      c.font='900 124px "Barlow Condensed","Arial Narrow",sans-serif';
      c.lineJoin='round';c.strokeStyle=team?ink:'#568b92';c.lineWidth=9;c.strokeText(String(profile.number),cx,cy,167);
      c.strokeStyle=team?accent:'#f0eee3';c.lineWidth=4;c.strokeText(String(profile.number),cx,cy,167);
      c.fillStyle=paper;c.fillText(String(profile.number),cx,cy,167);
    }
    // A small original woven crest, yearless and free of commercial marks.
    c.save();c.translate(front+89,81);c.fillStyle=ink;
    c.beginPath();c.moveTo(-14,-12);c.lineTo(14,-12);c.lineTo(12,7);c.lineTo(0,16);c.lineTo(-12,7);c.closePath();c.fill();
    c.strokeStyle=accent;c.lineWidth=2;c.stroke();
    c.fillStyle=accent;c.beginPath();
    if(team) { c.moveTo(-9,-7);c.lineTo(-1,-2);c.lineTo(8,-8);c.lineTo(5,5);c.lineTo(-1,10);c.lineTo(-6,4); }
    else {c.moveTo(-10,-4);c.quadraticCurveTo(-3,-4,1,3);c.quadraticCurveTo(5,-5,12,-7);c.quadraticCurveTo(7,2,4,4);c.lineTo(2,9);c.lineTo(-1,8);}
    c.closePath();c.fill();c.restore();
    c.fillStyle=ink;c.fillRect(front-94,h-40,38,22);c.fillStyle=accent;c.fillRect(front-91,h-37,32,3);
    c.fillStyle='#f3eedf';c.font='bold 10px sans-serif';c.fillText(String(profile.number),front-75,h-24);
    // The skin atlas and cloth meet on the same continuous upper-body surface.
    const skin='#'+profile.skin.toString(16).padStart(6,'0');
    function cutout() {
      c.lineJoin='round';c.strokeStyle=ink;c.lineWidth=8;c.stroke();
      c.strokeStyle=accent;c.lineWidth=4;c.stroke();c.fillStyle=skin;c.fill();
    }
    for (const [cx,depth] of [[front,106],[back,73]]) {
      c.beginPath();c.moveTo(cx-168,-8);c.lineTo(cx-125,27);
      c.bezierCurveTo(cx-97,37,cx-92,depth-17,cx-5,depth);
      c.quadraticCurveTo(cx,depth+2,cx+5,depth);
      c.bezierCurveTo(cx+92,depth-17,cx+97,37,cx+125,27);c.lineTo(cx+168,-8);c.closePath();cutout();
    }
    for(const x of [0,w/2,w]) {
      c.beginPath();c.moveTo(x,37);c.bezierCurveTo(x+18,40,x+39,70,x+40,105);
      c.quadraticCurveTo(x+40,145,x,155);c.quadraticCurveTo(x-40,145,x-40,105);
      c.bezierCurveTo(x-39,70,x-18,40,x,37);c.closePath();cutout();
    }
    c.fillStyle=skin;c.fillRect(0,0,w,28);
    c.strokeStyle='rgba(106,58,34,.18)';c.lineWidth=2.5;
    for(const side of [-1,1]) {
      c.beginPath();c.moveTo(front+side*8,67);
      c.bezierCurveTo(front+side*33,59,front+side*55,62,front+side*78,51);c.stroke();
    }
  });
}

export function ribbonTexture() {
  return texture(1536,80,(c,w,h)=>{
    c.fillStyle='#1c1830';c.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=256){
      for(let i=0;i<6;i++){
        c.fillStyle=i%2?'#847196':'#564b6d';c.beginPath();c.moveTo(x+i*8,72);
        c.lineTo(x+i*8+4,72);c.lineTo(x+i*8+55,8);c.lineTo(x+i*8+51,8);c.fill();
      }
      c.fillStyle='#d8d2dd';c.textAlign='center';c.textBaseline='middle';
      c.font='700 28px "Noto Sans SC",sans-serif';c.fillText(x%512?'海港球馆':'城市篮球联赛',x+169,41,150);
    }
  });
}
