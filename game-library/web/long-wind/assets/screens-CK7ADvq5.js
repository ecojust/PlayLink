var e=[`零`,`一`,`二`,`三`,`四`,`五`,`六`,`七`,`八`,`九`,`十`],t=t=>t<=10?e[t]:t<20?`十`+e[t-10]:String(t),n=[{tt:`风起`,en:`长风初起`},{tt:`草动`,en:`草木惊动`},{tt:`剑鸣`,en:`长剑清鸣`},{tt:`云散`,en:`云开雾散`},{tt:`雁回`,en:`群雁归来`}],r={no:`终回`,tt:`长风`,en:`长风万里`},i={风起:`长风初起`,草动:`草木惊动`,剑鸣:`长剑清鸣`,云散:`云开雾散`,长风:`长风万里`,雁回:`群雁归来`,风定:`天地归静`},a={swordmaster:{name:`寒山客`,sub:`寒山剑客`},boss:{name:`寒山客`,sub:`寒山剑客`},bandit_heavy:{name:`断岳`,sub:`破山力士`},assassin:{name:`夜枭`,sub:`暗夜行者`}},o=[[`W A S D`,`行`,`移动`],[`鼠标`,`顾`,`环视`],[`鼠标左键`,`斩`,`轻击`],[`按住鼠标左键`,`劈`,`重击`],[`鼠标右键`,`格`,`格挡，命中瞬间可招架`],[`空格`,`闪`,`闪避`],[`Shift`,`疾`,`疾跑`],[`Q · Tab`,`锁`,`锁定目标`],[`E`,`气`,`剑气`],[`F`,`剑`,`拔剑／收剑`],[`Esc`,`歇`,`暂停`]],s=[0,2,4,5,7,8],c={lines:[`十步杀一人`,`千里不留行`,`事了拂衣去`,`深藏身与名`],en:`十步杀一人，千里不留行。<br>事了拂衣去，深藏身与名。`,src:`李白《侠客行》`,go:[`再战`,`再战一场`]},l={lines:[`风萧萧兮易水寒`,`壮士一去兮不复还`],en:`风萧萧兮易水寒，<br>壮士一去兮不复还。`,src:`《易水歌》`,go:[`再起`,`重新启程`]},u=e=>String(e).replace(/[&<>"]/g,e=>({"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`})[e]),d=`
<svg class="defs" aria-hidden="true" focusable="false"><defs>
  <filter id="wx-ink" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="4" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="wx-ink-live" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="3" seed="7" result="n">
      <animate attributeName="baseFrequency" dur="18s" values="0.026;0.034;0.026" repeatCount="indefinite"/>
    </feTurbulence>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feGaussianBlur in="d" stdDeviation="0.35"/>
  </filter>
</defs></svg>`,f=`
${d}
<div class="lyr marks"></div>
<div class="lyr fxl"></div>
<div class="edge"></div>
<div class="qi"></div>
<div class="play vitals">
  <div class="focus"><div class="wash"></div><div class="rt m"></div><div class="r m"></div><div class="pulse m"></div><div class="g">气</div></div>
  <div class="health"><div class="tr m"></div><div class="gh m"></div><div class="fl m"></div></div>
</div>
<div class="play boss"><div class="nm"></div><div class="sb"></div>
  <div class="bar"><div class="tr m"></div><div class="gh m"></div><div class="fl m"></div></div>
  <div class="po"><div class="a m"></div><div class="b m"></div></div>
</div>
<div class="ret"><div class="e m"></div><div class="d"></div></div>
<div class="banner"><div class="wash"></div><div class="no"></div><div class="tt"></div><div class="ru m"></div><div class="en"></div><img class="seal" alt=""></div>
<div class="hint">${s.map(e=>`<kbd>${o[e][0]}</kbd><span>${o[e][1]}<i>${o[e][2]}</i></span>`).join(``)}</div>

<div class="scr title">
  <div class="shade"></div>
  <div class="col"><div class="tt">长风</div><div class="tg">天苍苍 · 野茫茫</div><img class="seal" alt=""></div>
  <div class="en"><b>长风</b><i>风行于先，剑随其后</i></div>
  <div class="go"><div class="ln m"></div><div class="t"><b>点击 · 启程</b><i>开始游戏</i></div><div class="ln r m"></div></div>
</div>

<div class="scr pause">
  <div class="shade"></div>
  <div class="pn">
    <div class="hd">歇<small>已暂停</small></div>
    <div class="mn">
      <button data-act="resume"><b>继续</b><i>继续游戏</i></button>
      <button data-act="restart"><b>重来</b><i>重新开始</i></button>
      <button data-act="controls"><b>招式</b><i>操作说明</i></button>
      <div class="vol"><b>声</b><div class="sl"><div class="tr m"></div><div class="fl m"></div></div><i>音量</i></div>
      <div class="qual"><b>画</b><span class="qo" data-q="low">流畅</span><span class="qo" data-q="med">均衡</span><span class="qo" data-q="high">极致</span><i>画质</i></div>
      <div class="ctl">${o.map(([e,t,n])=>`<kbd>${e}</kbd><span>${t}<i>${n}</i></span>`).join(``)}</div>
    </div>
  </div>
  <div class="ft">草木静待，长风不息</div>
</div>

<div class="scr end victory">
  <div class="shade"></div>
  <div class="st"></div>
  <div class="body"></div>
  <div class="tr"></div>
  <div class="go" data-act="restart"></div>
</div>
<div class="scr end defeat">
  <div class="shade"></div>
  <div class="body"></div>
  <div class="tr"></div>
  <div class="go" data-act="restart"></div>
</div>`;function p(e,t,n){let r=e.querySelector(`.body`);r.innerHTML=t.lines.map((e,t)=>`<div class="ln${t>=2?` sm`:``}" style="--i:${t}">${u(e)}</div>`).join(``)+(n?`<img class="seal" src="${n}" alt="">`:``),e.querySelector(`.tr`).innerHTML=`${t.en}<small>${u(t.src)}</small>`,e.querySelector(`.go`).innerHTML=`<b>${u(t.go[0])}</b><i>${u(t.go[1])}</i>`}export{d as a,e as c,i as d,u as f,l as i,c as l,t as m,r as n,s as o,p,o as r,f as s,a as t,n as u};