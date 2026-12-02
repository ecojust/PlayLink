import { createHullLighting } from './relight.js';
import { blocked, recipes, target } from './model.js';

export function renderer(canvas) {
  const c = canvas.getContext('2d');
  function sprite(filename) {
    const image = new Image();
    image.src = new URL(filename, import.meta.url).href;
    return image;
  }
  const ship = sprite('ship.webp');
  const surface = sprite('ship-surface.png');
  const stations = sprite('stations.webp');
  const worktops = sprite('worktops.webp');
  const stationTiles = {pot:0, sink:1, bowls:2, serve:3, trash:4};
  const worktopTiles = {tomato:0, mushroom:0, pumpkin:0, board:1, counter:2};
  let hullFrame;
  const labels = {
    tomato:'番茄', mushroom:'菌菇', pumpkin:'南瓜',
    board:'备料', bowls:'净碗', serve:'出餐',
    pot:'汤炉', counter:'传菜台', trash:'厨余', sink:'洗碗',
  };
  const strings = {
    served:'准时出餐！', missed:'订单超时 −25',
    wrong:'没有匹配的订单',
  };
  const palette = ['#68dbec','#f6ac61'];
  function box(x,y,w,h,fill,r=0) {
    c.fillStyle=fill; c.beginPath(); c.roundRect(x,y,w,h,r); c.fill();
  }
  function ellipse(x,y,rx,ry,fill) {
    c.fillStyle=fill; c.beginPath(); c.ellipse(x,y,rx,ry,0,0,Math.PI*2); c.fill();
  }
  function line(points, color, width=1) {
    c.strokeStyle=color; c.lineWidth=width; c.beginPath();
    points.forEach(([x,y],i)=> i ? c.lineTo(x,y) : c.moveTo(x,y)); c.stroke();
  }
  function text(value,x,y,size=16,color='#faefd9',align='left') {
    c.font='700 '+size+'px system-ui,sans-serif'; c.fillStyle=color;
    c.textAlign=align; c.textBaseline='middle'; c.fillText(value,x,y);
  }
  function gradient(x,y,h,top,bottom) {
    const g=c.createLinearGradient(x,y,x,y+h); g.addColorStop(0,top); g.addColorStop(1,bottom); return g;
  }
  const px=x=>110+x*80;
  const py=y=>221+y*59;
  const bg=gradient(0,0,680,'#18353f','#08252e');
  function polygon(points, fill) {
    c.beginPath();
    points.forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y));
    c.closePath();
    c.fillStyle=fill;
    c.fill();
  }
  // Orthographic cabinet geometry. Grid anchors remain at floor level.
  function cabinet(x,y,w,d,h,top,front,side) {
    const left=x-w/2, right=x+w/2, frontY=y+d/2, backY=y-d/2;
    const skew=6;
    polygon([[right-skew,backY-h],[right,frontY-h],[right,frontY],[right-skew,backY]],side);
    polygon([[left,frontY-h],[right,frontY-h],[right,frontY],[left,frontY]],front);
    polygon([[left-skew,backY-h],[right-skew,backY-h],[right,frontY-h],[left,frontY-h]],top);
    line([[left-skew,backY-h],[left,frontY-h],[right,frontY-h]],'#f1ffff60');
  }
  function volume(x,y,rx,ry,light,dark) {
    const shade=c.createRadialGradient(x-rx*.32,y-ry*.42,0,x,y,Math.max(rx,ry));
    shade.addColorStop(0,light);
    shade.addColorStop(1,dark);
    ellipse(x,y,rx,ry,shade);
  }
  function metal(x,y,w,h) {
    const shade=c.createLinearGradient(x,y,x+w,y);
    shade.addColorStop(0,'#456773');
    shade.addColorStop(.3,'#a6bec0');
    shade.addColorStop(.54,'#6c9099');
    shade.addColorStop(1,'#304f61');
    box(x,y,w,h,shade,3);
  }
  function ingredient(food,x,y) {
    if(food==='mushroom') {
      box(x-4,y-1,8,10,'#eee0bd',3);
      ellipse(x,y-3,11,6,'#bb8b61');
      ellipse(x-3,y-6,5,2,'#d7ad80');
      return;
    }
    if(food==='tomato') {
      ellipse(x,y,10,8,'#c94436');
      ellipse(x-3,y-3,5,3,'#f27054');
      line([[x-5,y-5],[x,y-7],[x+5,y-5]],'#507247',2);
      return;
    }
    ellipse(x,y,12,8,'#db7d2e');
    ellipse(x,y,8,8,'#f39d35');
    ellipse(x,y,3,8,'#ffc05a');
    line([[x,y-7],[x+1,y-11]],'#6f7543',3);
  }
  function item(value,x,y) {
    if (!value) return;
    const recipe=recipes.find(r=>r.food===value.food);
    ellipse(x,y+9,17,5,'#17282d66');
    if (value.stage==='bowl'||value.stage==='soup') {
      ellipse(x,y+3,17,10,'#93b7b9');
      ellipse(x,y,18,9,'#fcf2d8');
      ellipse(x,y,12,5,recipe?.color ?? '#bdd6d4');
    } else if (value.stage==='cut') {
      for(let i=0;i<5;i++) box(x-13+i*5,y+(i%2)*4,6,6,recipe.color,2);
    } else ingredient(value.food,x,y);
  }
  function fallbackFixture(s,x,y) {
    const food=recipes.find(r=>r.food===s.kind);
    const wood=s.kind==='board'||s.kind==='counter'||Boolean(food);
    ellipse(x,y+19,39,13,'#141d2d66');
    for(const dx of [-29,29]) metal(x+dx-3,y+12,6,13);
    cabinet(x,y-3,70,37,32,wood?'#c28c56':'#8ca8ad',
      gradient(x,y-18,34,wood?'#875732':'#4b7182',wood?'#49352e':'#233c4b'),
      wood?'#59402f':'#294554');
    box(x-31,y+1,62,17,wood?'#68442f':'#335364',2);
    line([[x-31,y+1],[x+31,y+1]],'#c7d0bc42');
    if(food) {
      cabinet(x,y-22,56,22,8,'#473426','#93613b','#59402f');
      box(x-27,y-17,54,5,'#aa7144',1);
      for(const dx of [-23,23]) ellipse(x+dx,y-15,1.5,1.5,'#e4c193');
    }
    if(s.kind==='board') {
      cabinet(x,y-25,50,23,4,'#edbb75','#aa6c3d','#875333');
      for(const dx of [-16,-7,12]) line([[x+dx-7,y-33],[x+dx+4,y-19]],'#97583246');
    }
    if(s.kind==='counter') {
      for(const dy of [-33,-28,-23,-18]) line([[x-31,y+dy],[x+31,y+dy]],'#77492f60');
    }
    if(s.kind==='sink') {
      box(x-30,y-33,55,20,'#cadad8',5);
      box(x-27,y-31,49,15,gradient(x,y-31,15,'#183947','#547e88'),4);
      line([[x-21,y-20],[x+16,y-20]],'#9cd8d8');
      ellipse(x+5,y-22,3,2,'#294c58');
      line([[x+19,y-30],[x+19,y-44],[x+13,y-48],[x+7,y-44],[x+7,y-40]],'#385668',6);
      line([[x+18,y-32],[x+18,y-44],[x+13,y-47],[x+8,y-44]],'#d1e4df',3);
    }
    if(s.kind==='serve') {
      cabinet(x,y-25,56,19,5,'#507f6d','#234d47','#1d413c');
      for(const dx of [-21,21]) {
        metal(x+dx-2,y-55,5,30);
        ellipse(x+dx,y-54,10,4,'#c88847');
        ellipse(x+dx,y-52,7,2,'#ffe2a0');
      }
    }
    if(s.kind==='trash') {
      metal(x-21,y-31,42,34);
      ellipse(x,y-31,24,10,'#a5b8b3');
      ellipse(x,y-31,19,7,'#243d45');
      for(let i=-13;i<=13;i+=7) line([[x+i,y-20],[x+i,y-3]],'#bdd1d04c');
    }
    if(s.kind==='pot') {
      const hot=s.item && s.cook>=5;
      box(x-29,y-36,58,29,'#263540',5);
      ellipse(x,y-23,27,10,hot?'#ff914c':'#111f2d');
      ellipse(x,y-24,21,7,hot?'#ffce7e':'#48616c');
      metal(x-22,y-42,44,21);
      ellipse(x,y-41,23,10,'#c6d7d4');
      ellipse(x,y-41,18,7,'#2c454e');
      for(const dx of [-26,26]) box(x+dx-5,y-38,10,5,'#21313d',2);
    }
  }
  // Reuse a feathered contact shadow under the baked freestanding fixtures.
  const contact=document.createElement('canvas');
  contact.width=96;
  contact.height=38;
  const shadow=contact.getContext('2d');
  shadow.scale(48,19);
  const penumbra=shadow.createRadialGradient(1,1,0,1,1,1);
  penumbra.addColorStop(0,'rgba(7,17,23,.64)');
  penumbra.addColorStop(.55,'rgba(7,17,23,.37)');
  penumbra.addColorStop(1,'rgba(7,17,23,0)');
  shadow.fillStyle=penumbra;
  shadow.fillRect(0,0,2,2);
  function fixture(state,s,now,active) {
    const x=px(s.x+.5), y=py(s.y+.5);
    const workshop = worktopTiles[s.kind] !== undefined;
    const atlas = workshop ? worktops : stations;
    const tile = (workshop ? worktopTiles : stationTiles)[s.kind];
    const baked = atlas.complete && atlas.naturalWidth>0 && tile!==undefined;
    if(baked) {
      c.drawImage(contact,x-45,y-6);
      c.drawImage(atlas,tile*200,0,200,224,x-50,y-81,100,112);
    } else fallbackFixture(s,x,y);
    if(active) {
      line([[x-33,y-3],[x-33,y+11],[x-25,y+11]],active,3);
      line([[x+33,y-3],[x+33,y+11],[x+25,y+11]],active,3);
    }
    const food=recipes.find(r=>r.food===s.kind);
    if(food) {
      for(const [dx,dy] of [[-16,-30],[1,-32],[16,-27],[-6,-24]]) ingredient(food.food,x+dx,y+dy);
    }
    if(s.kind==='board' && !s.item) {
      polygon([[x+4,y-23],[x+18,y-36],[x+24,y-31],[x+12,y-22]],'#e0e9db');
      line([[x+1,y-20],[x+9,y-26]],'#49332d',5);
    }
    if(s.kind==='bowls') {
      for(let i=0;i<state.bowls;i++) item({stage:'bowl'},x-5,y-24-i*5);
      box(x+16,y-32,16,15,'#10232fde',4);
      text(state.bowls,x+24,y-24,12,'#fff4d8','center');
    }
    if(s.kind==='sink') {
      box(x-18,y-28,16,15,'#10232fde',4);
      text(state.dirty,x-10,y-20,12,'#fff4d8','center');
    }
    if(s.kind==='serve') text('↑',x,y-24,17,'#ffffce','center');
    if(s.kind==='pot') {
      const hot=s.item && s.cook>=5;
      const surfaceY=y-(baked?44:41);
      if(s.item) {
        const color=recipes.find(r=>r.food===s.item.food)?.color;
        ellipse(x,surfaceY,baked?17.5:18,baked?12.5:7,s.cook>=17?'#302821':color||'#2c454e');
      }
      if(s.item && s.cook<17) {
        for(let i=0;i<4;i++) {
          const phase=(now*.002+i*.23)%1;
          ellipse(x+Math.sin(i*5)*12,surfaceY+Math.cos(i*5)*4,1+phase*2,1+phase,'#fff1b480');
        }
      }
      if (s.item) {
        for(let i=0;i<3;i++){
          const t=(now*.0008+i/3)%1;
          ellipse(x+(i-1)*9+4*Math.sin(t*5),surfaceY-2-t*24,3+t*5,2+t*4,s.cook>=17?`rgba(56,47,38,${1-t})`:`rgba(250,234,204,${(1-t)*.66})`);
        }
        box(x-26,y+10,52,5,'#263b40',2);
        box(x-26,y+10,52*Math.min(1,s.cook/(hot?17:5)),5,s.cook>=17?'#f67557':hot?'#ffcb73':'#ade8a6',2);
        if(s.cook>=17) text('!',x+29,y-23,25,'#ff9165','center');
      }
    } else item(s.item,x,y-25);
    if(s.kind==='board'&&s.item?.stage==='raw'&&s.work) {
      box(x-25,y+10,50,5,'#684f3c',2);
      box(x-25,y+10,50*Math.min(1,s.work/1.5),5,'#cbedaa',2);
    }
    if(s.kind==='sink'&&state.wash) box(x-25,y+10,50*state.wash/1.75,5,'#7ce5e7',2);
    box(x-20,y+15,40,15,'#12252fd6',4);
    text(labels[s.kind],x,y+22,12,'#fff2d6','center');
  }
  const footsteps=[];
  function chef(p,i,selected,now) {
    const x=px(p.x),y=py(p.y);
    const rear=p.dy<0;
    const turn=p.dx*6;
    const previous=footsteps[i];
    const distance=previous ? Math.hypot(p.x-previous.x,p.y-previous.y) : 0;
    const stride=distance<.25 ? (previous?.stride??0)+distance*15 : 0;
    footsteps[i]={x:p.x,y:p.y,stride};
    const step=distance>0 && distance<.25 ? Math.sin(stride)*4 : 0;
    const bob=step ? -Math.abs(step)*.5 : Math.sin(now*.008+i)*.65;
    const skin=['#f0ba8f','#b67852'][i];
    const skinShadow=['#a86647','#6e4036'][i];
    const uniform=['#135371','#9c422d'][i];
    ellipse(x,y+2,24,9,'#15212d60');
    ellipse(x,y+2,19,6,selected?palette[i]:'#58717c');
    ellipse(x,y+1,14,4,'#20343d');
    for(const side of [-1,1]) volume(x+side*8,y-2+side*step,7,5,'#536579','#172536');
    volume(x,y-16,16,16,palette[i],uniform);
    if(!rear) {
      box(x-7+turn,y-22,14,15,gradient(x,y-22,15,'#fff0cb','#aa9476'),4);
      for(const dy of [-18,-12]) ellipse(x+turn,y+dy,1.4,1.4,uniform);
    } else {
      line([[x-10,y-21],[x+9,y-12]],'#ede1c8',2);
      line([[x+10,y-21],[x-9,y-12]],'#ede1c8',2);
    }
    for(const side of [-1,1]) {
      volume(x+side*14+turn*.5,y-15-side*step*.65,6,8,palette[i],uniform);
      volume(x+side*16+turn*.5,y-10-side*step*.65,4,4,skin,skinShadow);
    }
    volume(x+turn,y-34,13,12,rear?'#594138':skin,rear?'#2b2630':skinShadow);
    if(!rear) {
      for(const dx of [-4,4]) ellipse(x+turn+dx,y-34,1.4,1.8,'#292637');
      volume(x+turn+p.dx*2,y-31,3.4,2.5,skin,skinShadow);
      line([[x+turn-2,y-27],[x+turn+2,y-27]],'#7a4839',1);
    }
    for(const [dx,dy,r] of [[-9,-46,8],[8,-46,8],[-2,-50,11]]) {
      volume(x+turn+dx,y+dy+bob,r,r,'#fff9e2','#acbcbf');
    }
    box(x+turn-12,y-45+bob,24,6,gradient(x,y-45+bob,6,'#f7edd7','#adb8b7'),2);
    item(p.item,x+27*p.dx,y+(rear?-39:-12));
    box(x-8,y+8,16,12,selected?palette[i]:'#233d45',5);
    text(i+1,x,y+14,10,selected?'#122933':'#fff','center');
  }
  function deck() {
    const outline=[[102,165],[997,165],[1032,224],[1028,539],[982,593],[119,593],[73,539],[69,224]];
    c.save();
    c.translate(0,21);
    polygon(outline,gradient(0,170,430,'#183644','#091a2a'));
    c.restore();
    polygon(outline,gradient(0,165,430,'#879da0','#41646d'));
    polygon([[106,179],[990,179],[1014,224],[1014,535],[975,576],[124,576],[87,535],[87,224]],'#172c38');
    for(let y=0;y<6;y++) for(let x=0;x<11;x++) {
      const left=px(x), top=py(y)-17;
      const light=Math.max(0,1-Math.abs(x-5)/7-y*.055);
      box(left,top,79,58,gradient(left,top,58,
        `hsl(185 16% ${38+light*16+(x+y)%2*3}%)`,
        `hsl(192 18% ${30+light*15+(x+y)%2*3}%)`),1);
      box(left+1,top+1,77,1,'#d1ddce33');
      for(let i=0;i<12;i++) {
        const offset=(x*13+y*23+i*29)%71;
        box(left+4+offset,top+5+(x*7+y*17+i*13)%49,2+i%4,1,
          i%2?'#e9e5c719':'#18323b25');
      }
      if(y===0) {
        for(const dx of [4,74]) ellipse(left+dx,top+5,1.5,1.5,'#334b55');
      }
    }
    c.save();
    c.beginPath();
    c.rect(110,204,880,353);
    c.clip();
    for(const x of [163,469,775,979]) {
      c.save();
      c.translate(x,222);
      c.scale(1,.57);
      const pool=c.createRadialGradient(0,0,0,0,0,110);
      pool.addColorStop(0,'#ffd19660');
      pool.addColorStop(1,'#ffd19600');
      ellipse(0,0,110,110,pool);
      c.restore();
    }
    c.restore();
    for(const x of [81,1019]) {
      for(let y=227;y<550;y+=37) {
        line([[x,y-12],[x,y+12]],'#172936',6);
        line([[x-1,y-12],[x-1,y+12]],'#acb9b3',2);
      }
      line([[x,212],[x,546]],'#b3c3bd',3);
    }
    cabinet(550,178,888,16,24,'#60828a','#294653','#1b3542');
    for(let i=0;i<9;i++) {
      const x=143+i*102;
      box(x-21,150,42,17,'#182d3c',5);
      box(x-18,153,36,11,gradient(x,153,11,'#f7cf8e','#b67147'),4);
      line([[x,153],[x,164]],'#554c45',2);
    }
    box(119,575,862,19,gradient(0,575,19,'#6e9197','#223d4c'),5);
    for(const x of [150,202,254,846,898,950]) {
      ellipse(x,584,15,6,'#132d3d');
      ellipse(x,583,10,3,'#567382');
      line([[x-8,582],[x+8,582]],'#abc1bf');
    }
    for(const x of [102,998]) {
      cabinet(x,567,31,20,13,'#617986','#2a4655','#182e3c');
      ellipse(x-2,554,10,5,'#203945');
      ellipse(x-2,550,8,4,'#99a6a2');
    }
    line([[320,578],[487,578]],'#9eb2af70');
    line([[613,578],[780,578]],'#9eb2af70');
    text('晚星号',550,584,13,'#c8dbd5','center');
  }
  const deckLayer=document.createElement('canvas');
  deckLayer.width=canvas.width;
  deckLayer.height=canvas.height;
  // Cache the static deck on the same context so gradients keep their coordinates.
  deck();
  deckLayer.getContext('2d').drawImage(canvas,0,0);
  function trolley() {
    const x=px(5.5),y=py(3.5);
    ellipse(x,y+18,38,11,'#17263380');
    for(const dx of [-25,25]) {
      volume(x+dx,y+15,7,7,'#70818b','#1a2830');
      ellipse(x+dx,y+15,2,2,'#aab8b7');
    }
    cabinet(x,y-1,71,33,26,'#cc9b63','#836042','#534435');
    cabinet(x-13,y-19,36,23,18,'#e6b873','#aa7945','#6a472f');
    for(const dx of [-26,-4]) line([[x+dx,y-30],[x+dx,y-11]],'#d7a367',4);
    line([[x+29,y-16],[x+29,y-44],[x+20,y-50]],'#243844',6);
    line([[x+28,y-17],[x+28,y-44],[x+20,y-49]],'#a5b8b7',2);
    text('餐车',x,y+8,12,'#fff1cf','center');
  }
  return function draw(state,now,solo,seat) {
    box(0,0,1100,680,bg);
    for(let i=0;i<95;i++) {
      const x=(i*137+now*.018*(i%2?-1:1)+110000)%1100;
      const y=133+(i*73)%534;
      box(x,y,12+i%30,1,i%8?'#73acb055':'#f0b97580');
    }
    for(let i=0;i<12;i++) {
      const y=227+i*33;
      const spread=7*Math.sin(now*.003+i);
      line([[80,y-10],[40+spread,y],[4,y+13]],'#92c8c445',2);
      line([[1020,y-10],[1060-spread,y],[1096,y+13]],'#92c8c445',2);
    }
    if(ship.complete && ship.naturalWidth>0) {
      if(hullFrame===undefined && surface.complete && surface.naturalWidth>0)
        hullFrame=createHullLighting(ship,surface);
      // Reflect the lit gunwale in the water immediately below the hull.
      c.save();
      for(let i=0;i<8;i++) {
        c.globalAlpha=.16*(1-i/8);
        const drift=Math.sin(now*.0018+i*.9)*(1+i*.45);
        c.drawImage(ship,0,604-i*5,1100,5,drift,602+i*2.3,1100,2.4);
      }
      c.restore();
      c.drawImage(hullFrame ? hullFrame(now) : ship,0,0,1100,680);
    } else c.drawImage(deckLayer,0,0);
    const focus=state.chefs.map(p=>target(state,p));
    const actors=[
      ...state.stations.map(s=>[s.y+.5,()=>fixture(state,s,now,palette[focus.indexOf(s)])]),
      ...state.chefs.map((p,i)=>[p.y,()=>chef(p,i,!solo||seat===i,now)]),
    ];
    if(blocked(state.time)) actors.push([3.5,trolley]);
    actors.sort((a,b)=>a[0]-b[0]).forEach(([,drawActor])=>drawActor());
    text('待出餐',34,23,14,'#e8b676');
    state.orders.forEach((ticket,i)=>{
      const x=34+i*176;
      const recipe=recipes[ticket.recipe];
      box(x,40,164,81,'#eee2c8',8);
      box(x,40,164,5,recipe.color,3);
      ingredient(recipe.food,x+24,69);
      text(recipe.name,x+44,67,14,'#203239');
      text('切料 → 煮汤 → 装碗',x+14,93,11,'#4a6467');
      box(x+12,106,140,5,'#bec0aa',3);
      box(x+12,106,140*ticket.life/48,5,ticket.life<10?'#da6552':'#668f77',3);
    });
    const seconds=Math.ceil(state.time);
    text('积分',853,24,13,'#e8b676');
    text(state.score,853,60,31);
    text('剩余时间',968,24,13,'#e8b676');
    text(Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'),968,60,31,seconds<=20?'#ff9971':'#faefd9');
    text(`出餐 ${state.served}   ·   超时 ${state.missed}`,853,101,14);
    if(state.noticeTime>0) {
      box(408,614,284,34,'#203e45',12);
      text(strings[state.notice],550,631,16,'#ffe1a4','center');
    } else {
      text('晚星号渡轮  /  07 号厨房',550,631,14,'#9fbfc2','center');
    }
  };
}
