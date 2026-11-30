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
    const rnd = random(202611);
    c.scale(w/woodWidth, h/woodDepth); c.translate(woodWidth/2,woodDepth/2);
    c.fillStyle = '#182c3e'; c.fillRect(-17,-9.5,34,19);
    c.save(); c.beginPath(); c.rect(-14,-7.5,28,15); c.clip();
    const row = .19;
    for (let z=-7.52; z<7.5; z+=row) {
      for (let x=-17-rnd()*2; x<14;) {
        const len=1.5+rnd()*1.75, v=rnd(), hue=30+rnd()*8;
        c.fillStyle = 'hsl('+hue+' 49% '+(52+v*14)+'%)'; c.fillRect(x,z,len+.01,row+.008);
        c.fillStyle='rgba(72,38,19,.15)'; c.fillRect(x,z,len,.009); c.fillRect(x,z,.014,row);
        for(let i=0;i<11;i++) {
          const start=x+rnd()*len*.45, yy=z+rnd()*row;
          c.beginPath(); c.moveTo(start,yy);
          c.bezierCurveTo(x+len*.53,yy-.015,x+len*.56,yy+.02,x+len*(.63+.36*rnd()), yy+.006);
          c.strokeStyle=i%2?'rgba(96,50,18,.18)':'rgba(255,237,177,.27)';
          c.lineWidth=.006+rnd()*.009; c.stroke();
        }
        x+=len;
      }
    }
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
    // Soft pools of warm light crossing the hardwood.
    for(const x of [-9,0,9]) {
      const g=c.createRadialGradient(x,-2,0,x,-2,7.3);
      g.addColorStop(0,'rgba(255,243,200,.19)');g.addColorStop(1,'rgba(255,243,200,0)');
      c.fillStyle=g;c.fillRect(x-7.3,-9.3,14.6,14.6);
    }
  });
}

export function jerseyTexture(number, team) {
  return texture(256,128,(c,w,h)=>{
    const base=team?'#e55b32':'#127391', accent=team?'#ffd49a':'#9dfcf1', ink=team?'#701e16':'#07425d';
    c.fillStyle=base;c.fillRect(0,0,w,h);
    for(const x of [4,132]) {
      c.fillStyle=ink;c.fillRect(x,0,14,h);
      c.fillStyle=accent;c.fillRect(x+12,0,3,h);
    }
    c.textAlign='center'; c.textBaseline='middle';
    for(const x of [64,192]) {
      c.fillStyle=accent; c.font='bold 13px sans-serif'; c.fillText(team?'山城':'海港',x,39);
      c.strokeStyle=ink;c.lineWidth=4;c.font='900 51px sans-serif';
      c.strokeText(String(number),x,78);c.fillStyle='#fff3da';c.fillText(String(number),x,78);
      c.fillStyle=ink;c.beginPath();c.moveTo(x-18,0);c.lineTo(x,21);c.lineTo(x+18,0);c.fill();
      c.strokeStyle=accent;c.lineWidth=3;c.stroke();
    }
  });
}

export function ribbonTexture() {
  return texture(2048,96,(c,w,h)=>{
    const gradient=c.createLinearGradient(0,0,w,0);
    gradient.addColorStop(0,'#18455b');gradient.addColorStop(.5,'#156577');gradient.addColorStop(1,'#203e53');
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
    for(let x=-50;x<w;x+=88) {
      c.fillStyle='rgba(158,255,245,.075)';c.beginPath();c.moveTo(x,0);c.lineTo(x+40,0);c.lineTo(x+5,h);c.lineTo(x-35,h);c.fill();
    }
    c.textAlign='center';c.textBaseline='middle';c.fillStyle='#d6fff6';c.font='bold 53px sans-serif';
    c.fillText('海 港 蓝 鲸',w*.18,h*.51);c.fillText('全 场 篮 球',w*.5,h*.51);c.fillText('山 城 赤 狐',w*.82,h*.51);
  });
}

export function spectatorsTexture() {
  return texture(768,512,c=>{
    const rng=random(4810);
    const shirts=['#8193a5','#82a2a5','#2e7188','#816266','#4e6884','#c09470','#9c694d','#78898a','#3f7c75','#9e9890','#495d70'];
    const skins=['#c88f76','#a07663','#ddaa8a','#b98a70','#bb897e','#846a59'];
    for(let i=0;i<48;i++) {
      c.save();c.translate((i%8)*96,Math.floor(i/8)*85);
      const skin=skins[i%skins.length], shirt=shirts[Math.floor(rng()*shirts.length)],hair=i%3?'#342b2c':'#50433c';
      const x=46+rng()*5, y=18+rng()*7, sway=(rng()-.5)*5;
      function oval(x,y,rx,ry,fill,tilt=0) {
        c.beginPath();c.ellipse(x,y,rx,ry,tilt,0,Math.PI*2);c.fillStyle=fill;c.fill();
      }
      function stroke(a,b,cc,w) {c.lineCap='round';c.strokeStyle=cc;c.lineWidth=w;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();}
      // Small portraits include a jaw, hair, a jersey neckline and a variety of seated poses.
      const cheered=i%9===1;
      c.fillStyle=shirt;c.beginPath();c.moveTo(x-6,y+13);c.bezierCurveTo(x-15,y+15,x-21,y+17,x-24,y+24);
      c.lineTo(x-20,75);c.quadraticCurveTo(x,82,x+21,75);c.lineTo(x+23,y+24);
      c.quadraticCurveTo(x+18,y+15,x+7,y+13);c.fill();
      for(const s of [-1,1]) {
        const shoulder=[x+18*s,y+23],elbow=cheered?[x+29*s,y+8]:[x+23*s,y+39];
        const wrist=cheered?[x+25*s,y-5]:[x+(13+rng()*7)*s,y+45];
        stroke(shoulder,elbow,shirt,10);stroke(elbow,wrist,skin,6);oval(...wrist,3.7,4.5,skin);
      }
      if(i%4===1) {stroke([x-17,y+20],[x-11,y+58],'#7abebf',3);stroke([x+17,y+20],[x+11,y+58],'#7abebf',3);}
      stroke([x,y+6],[x,y+16],skin,9);
      oval(x+sway,y,9.4,12.2,skin,sway*.02);
      c.fillStyle=hair;c.beginPath();c.moveTo(x+sway-9,y+1);
      c.bezierCurveTo(x+sway-15,y-16,x+sway+10,y-19,x+sway+10,y-3);
      c.lineTo(x+sway+7,y+1);c.lineTo(x+sway+5,y-7);c.quadraticCurveTo(x+sway-3,y-2,x+sway-7,y-4);c.fill();
      if(i%6===2)oval(x+sway-9,y+3,3.2,8.2,hair,-.17);
      c.fillStyle='#543e3b';c.fillRect(x-5+sway,y,2,1.3);c.fillRect(x+3+sway,y,2,1.3);
      c.fillStyle='rgba(20,30,40,.3)';c.fillRect(x+1,y+9,3,1.3);
      c.restore();
    }
  });
}
