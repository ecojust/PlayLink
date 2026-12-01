import { blocked, recipes, target } from './model.js';

export function renderer(canvas, lang) {
  const c = canvas.getContext('2d');
  const labels = {
    tomato:['番茄','Tomato'], mushroom:['菌菇','Mushroom'], pumpkin:['南瓜','Pumpkin'],
    board:['备料','Chop'], bowls:['净碗','Bowls'], serve:['出餐','Serve'],
    pot:['汤炉','Stove'], counter:['传菜台','Pass'], trash:['厨余','Scraps'], sink:['洗碗','Wash'],
  };
  const strings = {
    served:['准时出餐！','Order served!'], missed:['订单超时 −25','Order expired −25'],
    wrong:['没有匹配的订单','No matching order'],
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
  const steel=gradient(0,0,44,'#b6c7c4','#5c7d83');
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
  function fixture(state,s,now,active) {
    const x=px(s.x+.5), y=py(s.y+.5);
    const food=recipes.find(r=>r.food===s.kind);
    const wood=s.kind==='board'||s.kind==='counter';
    box(x-39,y-14,78,49,'#10282e70',8);
    box(x-37,y-29,74,55,wood?'#78533c':'#375158',6);
    c.save(); c.translate(x,y-29); box(-37,0,74,43,wood?'#c89965':steel,5); c.restore();
    box(x-33,y+16,66,2,'#f4ddad50',1);
    if (active) {
      c.strokeStyle=active; c.lineWidth=2; c.beginPath(); c.roundRect(x-37,y-29,74,55,6); c.stroke();
    }
    if(food) {
      box(x-30,y-22,60,32,'#6e4f39',4);
      for (const offset of [-16,0,16]) item({food:food.food,stage:'raw'},x+offset,y-7+Math.abs(offset)/6);
    }
    if(s.kind==='board') {
      box(x-27,y-23,54,29,'#e7bf84',5);
      box(x+18,y-18,8,16,'#56747b',2);
    }
    if(s.kind==='bowls') {
      for(let i=0;i<state.bowls;i++) item({stage:'bowl'},x,y-4-i*4);
      text(state.bowls,x+26,y-18,13,'#102d37','center');
    }
    if(s.kind==='sink') {
      box(x-28,y-22,56,30,'#477781',6);
      box(x-25,y-18,50,22,'#24545f',6);
      box(x+12,y-25,8,15,'#d2e6dc',3);
      text(state.dirty,x-12,y-8,16);
    }
    if(s.kind==='serve') {
      box(x-32,y-24,64,31,'#305951',5);
      text('↑',x,y-8,27,'#fff1bf','center');
    }
    if(s.kind==='trash') {
      box(x-21,y-21,42,30,'#203b42',6);
      for(let i=-12;i<=12;i+=8) box(x+i,y-15,2,18,'#5d767b');
    }
    if(s.kind==='pot') {
      const hot=s.item && s.cook>=5;
      ellipse(x,y+1,30,12,hot?'#ff8658':'#293e47');
      box(x-27,y-13,54,6,'#26363f',3);
      box(x-21,y-19,42,22,'#566f77',6);
      ellipse(x,y-18,22,11,'#a3b6b7');
      const color=recipes.find(r=>r.food===s.item?.food)?.color;
      ellipse(x,y-18,17,7,s.cook>=17?'#302821':color||'#2c454e');
      if (s.item) {
        for(let i=0;i<3;i++){
          const t=(now*.0008+i/3)%1;
          ellipse(x+(i-1)*9+4*Math.sin(t*5),y-20-t*28,3+t*5,2+t*4,s.cook>=17?`rgba(56,47,38,${1-t})`:`rgba(250,234,204,${(1-t)*.66})`);
        }
        box(x-26,y+10,52,5,'#263b40',2);
        box(x-26,y+10,52*Math.min(1,s.cook/(hot?17:5)),5,s.cook>=17?'#f67557':hot?'#ffcb73':'#ade8a6',2);
        if(s.cook>=17) text('!',x+29,y-23,25,'#ff9165','center');
      }
    } else item(s.item,x,y-10);
    if(s.kind==='board'&&s.item?.stage==='raw'&&s.work) {
      box(x-25,y+10,50,5,'#684f3c',2);
      box(x-25,y+10,50*Math.min(1,s.work/1.5),5,'#cbedaa',2);
    }
    if(s.kind==='sink'&&state.wash) box(x-25,y+10,50*state.wash/1.75,5,'#7ce5e7',2);
    text(labels[s.kind][lang],x,y+22,12,'#fff2d6','center');
  }
  function chef(p,i,selected,now) {
    const x=px(p.x),y=py(p.y);
    ellipse(x,y+10,23,10,'#10282e70');
    ellipse(x-7,y+9,7,4,'#162b32');
    ellipse(x+7,y+9,7,4,'#162b32');
    ellipse(x,y-1,17,14,palette[i]);
    box(x-8,y-4,16,13,'#f1e7ce',4);
    ellipse(x,y-16,12,11,'#d79b73');
    if(p.dy>=0) {
      ellipse(x-4+p.dx*3,y-15,1.3,1.5,'#283231');
      ellipse(x+4+p.dx*3,y-15,1.3,1.5,'#283231');
    }
    const bob=Math.sin(now*.007+i)*.7;
    box(x-12,y-31+bob,24,10,'#d9ded3',3);
    for(const [dx,dy] of [[-8,-32],[0,-36],[8,-32]]) ellipse(x+dx,y+dy+bob,8,8,'#fff5de');
    item(p.item,x+24*p.dx,y+(p.dy<0?-43:-2));
    box(x-10,y+16,20,13,selected?palette[i]:'#233d45',6);
    text(i+1,x,y+22,10,selected?'#122933':'#fff','center');
  }
  return function draw(state,now,solo,seat) {
    box(0,0,1100,680,bg);
    for(let i=0;i<60;i++) {
      const x=(i*137+now*.016*(i%2?-1:1)+110000)%1100;
      const y=142+(i*73)%518;
      box(x,y,12+i%22,1,i%5?'#4f849347':'#f0b97560');
    }
    for (let i=0;i<7;i++) {
      const y=223+i*53;
      line([[57,y-14],[26,y],[6,y+15]],'#89b6b335',2);
      line([[1045,y-14],[1074,y],[1094,y+15]],'#89b6b335',2);
    }
    box(78,175,944,430,'#071c26',42);
    box(85,190,930,398,'#071c26',35);
    box(109,578,882,17,'#42666c',6);
    for(const x of [145,206,267,833,894,955]) {
      ellipse(x,586,13,5,'#102b35');
      line([[x-8,586],[x+8,586]],'#81a7a5',1);
    }
    box(90,183,920,394,'#bac6ba',25);
    box(99,193,902,376,'#314b52',16);
    for(let y=0;y<6;y++) for(let x=0;x<11;x++) {
      box(px(x),py(y)-17,79,58,(x+y)%2?'#759294':'#839e9e');
      box(px(x)+1,py(y)-16,77,1,'#d1ddce51');
    }
    for(let i=0;i<9;i++) {
      box(117+i*108,185,50,8,'#4a6167',4);
      box(117+i*108,186,50,2,'#e5d8af',1);
    }
    if(blocked(state.time)) {
      const x=px(5),y=py(3);
      box(x+1,y-17,78,52,'#5b4a37',6);
      for(let i=4;i<73;i+=13) box(x+i,y-15,7,24,'#efb456',1);
      text(lang?'CART':'餐车',x+40,y+22,12,'#fff1cf','center');
    }
    const focus=state.chefs.map(p=>target(state,p));
    const actors=[
      ...state.stations.map(s=>[s.y+.5,()=>fixture(state,s,now,palette[focus.indexOf(s)])]),
      ...state.chefs.map((p,i)=>[p.y,()=>chef(p,i,!solo||seat===i,now)]),
    ];
    actors.sort((a,b)=>a[0]-b[0]).forEach(([,drawActor])=>drawActor());
    text(lang?'SERVICE TICKETS':'待出餐',34,23,14,'#e8b676');
    state.orders.forEach((ticket,i)=>{
      const x=34+i*176;
      const recipe=recipes[ticket.recipe];
      box(x,40,164,81,'#eee2c8',8);
      box(x,40,164,5,recipe.color,3);
      ingredient(recipe.food,x+24,69);
      text(recipe.name[lang],x+44,67,14,'#203239');
      text(lang?'CHOP → COOK → BOWL':'切料 → 煮汤 → 装碗',x+14,93,11,'#4a6467');
      box(x+12,106,140,5,'#bec0aa',3);
      box(x+12,106,140*ticket.life/48,5,ticket.life<10?'#da6552':'#668f77',3);
    });
    const seconds=Math.ceil(state.time);
    text(lang?'SCORE':'积分',853,24,13,'#e8b676');
    text(state.score,853,60,31);
    text(lang?'TIME LEFT':'剩余时间',968,24,13,'#e8b676');
    text(Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'),968,60,31,seconds<=20?'#ff9971':'#faefd9');
    text(lang?`Served ${state.served}   ·   Missed ${state.missed}`:`出餐 ${state.served}   ·   超时 ${state.missed}`,853,101,14);
    if(state.noticeTime>0) {
      box(408,614,284,34,'#203e45',12);
      text(strings[state.notice][lang],550,631,16,'#ffe1a4','center');
    } else {
      text(lang?'M.V. EVENING STAR   /   GALLEY 07':'晚星号渡轮  /  07 号厨房',550,631,14,'#9fbfc2','center');
    }
  };
}
