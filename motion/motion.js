(() => {
'use strict';
const W=880,H=490,X=W/2,Y=H/2, PI=Math.PI, TAU=PI*2;
let violet='#181715',ink='#0f0e0d',yellow='#f5c451',ice='#3fd19a',pink='#ea5823',white='#f7f4ec',lilac='#9e9588';
let STAGE_THEME='dark',USER_PNG=null,USE_PNG=false,CUR_SAMPLE='動態工房',LAST_USED_PNG=false;
function applyPalette(theme){
  STAGE_THEME=theme||'dark';
  if(STAGE_THEME==='light'){
    violet='#f7f4ec';ink='#181715';yellow='#ea5823';ice='#199646';pink='#c93b1a';white='#181715';lilac='#787166';
  }else if(STAGE_THEME==='checker'){
    violet='#f7f4ec';ink='#181715';yellow='#ea5823';ice='#199646';pink='#d44619';white='#181715';lilac='#6b655c';
  }else{
    violet='#181715';ink='#0d0c0b';yellow='#f5c451';ice='#3fd19a';pink='#ea5823';white='#f7f4ec';lilac='#9e9588';
  }
  if(typeof swatches!=='undefined'){swatches[0]=yellow;swatches[1]=ice;swatches[2]=pink;swatches[3]=lilac;}
}
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const mix=(a,b,p)=>a+(b-a)*p;
const ease=t=>(t=clamp(t),t*t*(3-2*t));
const out=t=>1-(1-clamp(t))**3;
const phase=(p,a=.12,b=.75)=>ease((p-a)/(b-a));
const S=(p,k=1)=>Math.sin(p*TAU*k);
const ramp=p=>Math.sin(PI*clamp(p));
const rand=i=>((Math.sin(i*91.73+30.21)*48293.342)%1+1)%1;
function rr(c,x,y,w,h,r,color){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function dot(c,x,y,r,color){if(r<=0)return;c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill()}
function circle(c,x,y,r,color,w=2){if(r<=0)return;c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle=color;c.lineWidth=w;c.stroke()}
function line(c,pts,color,w=2){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.lineWidth=w;c.stroke()}
function mask(c,fn,draw){c.save();c.beginPath();fn();c.clip();draw();c.restore()}
function drawUserPng(c,size){LAST_USED_PNG=true;const img=USER_PNG;const aspect=(img.naturalWidth||1)/(img.naturalHeight||1);const maxH=Math.min(300,Math.max(120,size*2.3));const maxW=Math.min(460,maxH*1.6);let dw=maxH*aspect,dh=maxH;if(dw>maxW){dw=maxW;dh=dw/aspect;}c.drawImage(img,-dw/2,-dh/2,dw,dh);}
function text(c,t,x=X,y=Y,size=105,col=yellow,o={}){c.save();c.translate(x,y);c.rotate(o.r||0);c.scale(o.sx??1,o.sy??1);c.globalAlpha*=clamp(o.a??1);if(o.blur)c.filter='blur('+o.blur+'px)';if(USE_PNG&&USER_PNG&&!o._char&&t===CUR_SAMPLE){drawUserPng(c,size);}else{c.font=(o.weight||900)+' '+size+'px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';c.textAlign='center';c.textBaseline='middle';if(o.stroke){c.strokeStyle=col;c.lineWidth=o.stroke;c.strokeText(t,0,0,660)}else{c.fillStyle=col;c.fillText(t,0,0,660)}}c.restore()}
function label(c,t,x,y,col=white){c.font='700 18px monospace';c.fillStyle=col;c.textAlign='left';c.textBaseline='alphabetic';c.fillText(t,x,y)}
function base(c,p){
  c.setTransform((c.canvas?.width||W)/W,0,0,(c.canvas?.height||H)/H,0,0);c.globalAlpha=1;c.filter='none';
  if(STAGE_THEME==='checker'){
    const sz=22;c.fillStyle='#f7f4ec';c.fillRect(0,0,W,H);c.fillStyle='#e2ded3';
    for(let y=0;y<H;y+=sz)for(let x=((y/sz)%2)*sz;x<W;x+=sz*2)c.fillRect(x,y,sz,sz);
    c.strokeStyle='#c9c1b2';c.lineWidth=1;c.strokeRect(48.5,38.5,W-97,H-77);
    return;
  }
  c.fillStyle=violet;c.fillRect(0,0,W,H);
  const dotCol=STAGE_THEME==='light'?'#d4cdbe':'#2b2824';
  const lineCol=STAGE_THEME==='light'?'#cfc7b7':'#35312c';
  for(let x=20;x<W;x+=28)for(let y=19;y<H;y+=28)dot(c,x,y,1.1,dotCol);
  c.strokeStyle=lineCol;c.lineWidth=1;c.strokeRect(54.5,42.5,W-109,H-85);
  for(const [x,y] of [[54,42],[W-54,42],[54,H-42],[W-54,H-42]]){line(c,[[x-5,y],[x+5,y]],lilac,1.2);line(c,[[x,y-5],[x,y+5]],lilac,1.2)}
}
function orb(c,x,y,r,col=yellow,angle=0){c.save();c.translate(x,y);c.rotate(angle);dot(c,0,0,r,col);dot(c,-r*.28,-r*.32,r*.13,white);c.restore()}
function paper(c,x,y,w,h,col=yellow,a=1,r=0){c.save();c.translate(x,y);c.rotate(r);c.globalAlpha*=clamp(a);rr(c,-w/2+9,-h/2+10,w,h,10,ink);rr(c,-w/2,-h/2,w,h,10,col);rr(c,-w/2+15,-h/2+15,w*.33,5,2,ink);dot(c,w/2-17,-h/2+19,4,ink);c.restore()}
function perChar(c,p,t,fn){const g=Array.from(t).slice(0,8);const size=Math.min(118,590/g.length),stride=size*1.07;g.forEach((a,i)=>{const b=fn(i,g.length);text(c,b.char??a,X+(i-(g.length-1)/2)*stride+(b.x||0),Y+(b.y||0),size,b.col||yellow,{...b,_char:true})})}
function path(c,p,s,kind=0){const points=Array.from({length:101},(_,i)=>curve(i/100,kind));line(c,points,'#a88dee',2);const [x,y]=curve(p,kind);orb(c,x,y,19,yellow,p*TAU);text(c,s,x,y-38,41,white)}
function curve(p,kind){return kind===1?[X+242*S(p),Y+96*S(p,2)]:kind===2?[X+186*Math.cos(TAU*p),Y+112*S(p)]:[mix(137,743,p),Y+57-180*4*p*(1-p)]}
const parts=(count)=>Array.from({length:count},(_,i)=>[rand(i+6),rand(55+i),rand(105+i),rand(255+i)]);
const P=parts(200);
const scenes={
  bounce(c,p,t){perChar(c,p,t,i=>({y:-62*Math.max(0,S(p*1.4-i*.13))**1.3,sy:1+.1*S(p*1.4-i*.13),col:i%2?yellow:ice}))},
  wave(c,p,t){perChar(c,p,t,i=>({y:47*S(p-i*.1),r:.17*S(p-i*.07),col:i%2?yellow:ice}))},
  float(c,p,t){text(c,t,X+34*S(p),Y+35*S(p+.18),115,yellow,{r:.09*S(p)})},
  breathe(c,p,t){text(c,t,X,Y,114,yellow,{sx:1+.17*S(p-.22),sy:1+.17*S(p-.22)});circle(c,X,Y,114+39*ramp(p),lilac,3)},
  heartbeat(c,p,t){const q=p% .38,z=1+.32*Math.exp(-((q-.11)**2)/.001)+.2*Math.exp(-((q-.214)**2)/.0012);text(c,t,X,Y,110,p<.52?yellow:pink,{sx:z,sy:z})},
  squash(c,p,t){const s=Math.max(0,S(p));text(c,t,X,Y-66*s,112,yellow,{sx:1+.15*S(p+.07),sy:1-.23*S(p+.07)})},
  jitter(c,p,t){const a=(1-p)**2;text(c,t,X+38*S(p,15)*a,Y+18*S(p,12)*a,108,yellow,{r:.24*S(p,8)*a})},
  rise(c,p,t){perChar(c,p,t,i=>{const q=phase(p,.08+i*.055,.59+i*.055);return {y:95*(1-q),a:q,col:i%2?yellow:ice}})},
  fade(c,p,t){text(c,t,X,Y+35*(1-out(p)),112,yellow,{a:out(p)})},
  blur(c,p,t){perChar(c,p,t,i=>{const q=phase(p,i*.068,.68+i*.03);return{y:53*(1-q),blur:19*(1-q),a:.18+.82*q}})},
  drop(c,p,t){const q=clamp(p/.68);const y=q<.55?mix(-150,0,(q/.55)**2):-39*Math.abs(Math.sin((q-.55)*22))*(1-q)/.45;text(c,t,X,Y+y,114,yellow,{sy:1-.28*Math.exp(-((q-.56)**2)/.002)})},
  zoom(c,p,t){const q=phase(p,.01,.87);text(c,t,X,Y,110,yellow,{sx:.35+1.65*q,sy:.35+1.65*q,a:1-.32*q})},
  flip(c,p,t){const a=PI*phase(p,.13,.77);paper(c,X,Y,475,193,p<.46?yellow:ice,1);mask(c,()=>c.rect(X-244,Y-104,488,208),()=>{rr(c,X-238,Y-97,476,194,11,violet);c.save();c.translate(X,Y);c.scale(Math.max(.015,Math.abs(Math.cos(a))),1);paper(c,0,0,456,177,a<PI/2?yellow:ice);text(c,a<PI/2?t:'下一幕',0,1,96,ink);c.restore()})},
  flipLetters(c,p,t){perChar(c,p,t,i=>{const a=PI*phase(p,.09+i*.07,.61+i*.055);return{sx:Math.max(.02,Math.abs(Math.cos(a))),col:a<PI/2?yellow:ice}})},
  flap(c,p,t){const g=Array.from(t).slice(0,6),w=Math.min(91,490/g.length);g.forEach((x,i)=>{const z=phase(p,.15+i*.045,.47+i*.045),cx=X+(i-(g.length-1)/2)*(w+8);rr(c,cx-w/2,Y-66,w,132,7,ink);c.save();c.translate(cx,Y);c.scale(1,Math.max(.04,Math.abs(Math.cos(z*PI))));text(c,z<.5?String(i+1):x,0,0,67,z<.5?lilac:yellow);c.restore();line(c,[[cx-w/2,Y],[cx+w/2,Y]],violet,3)})},
  type(c,p,t){const g=Array.from(t),k=Math.floor(clamp(p/.65)*g.length);text(c,g.slice(0,k).join('')+(Math.floor(p*9)%2?'▎':''),X,Y,108,yellow)},
  retype(c,p,t){const first=Array.from(t),b=Array.from('再來一次'),k=p<.25?phase(p,0,.25):p<.55?1-phase(p,.31,.55):phase(p,.58,.89);const g=p<.55?first:b;text(c,g.slice(0,Math.ceil(g.length*k)).join('')+(Math.floor(p*12)%2?'▎':''),X,Y,100,yellow)},
  scramble(c,p,t){const chars='ワ#光8＋ヲ×Z米尹';perChar(c,p,t,(i,n)=>({char:p>(i+1)/(n+2)?Array.from(t)[i]:chars[(Math.floor(p*32)+i*3)%chars.length],col:p>(i+1)/(n+2)?yellow:pink}))},
  counter(c,p){text(c,String(Math.floor(out(p)*1284)).padStart(4,'0'),X,Y-10,136,yellow);label(c,'FRAME COUNT',382,342,lilac)},
  ink(c,p,t){const q=phase(p,.04,.88);text(c,t,X,Y,111,lilac,{a:.35});mask(c,()=>{P.slice(0,23).forEach(([u,v,d])=>{const rad=42*phase(q,u*.68,1);if(rad>0){c.moveTo(165+u*550+rad,210+v*78);c.arc(165+u*550,210+v*78,rad,0,TAU)}})},()=>text(c,t,X,Y,111,yellow))},
  fill(c,p,t){const q=phase(p,.07,.87);text(c,t,X,Y,110,lilac,{stroke:2});mask(c,()=>{c.moveTo(35,350);for(let x=35;x<=850;x+=8)c.lineTo(x,322-157*q+8*S(x/175+p));c.lineTo(850,350);c.closePath()},()=>text(c,t,X,Y,110,ice))},
  outline(c,p,t){text(c,t,X,Y,115,yellow,{stroke:3});text(c,t,X,Y,115,yellow,{a:phase(p,.2,.8)})},
  outlineDraw(c,p,t){c.save();c.setLineDash([10+1100*phase(p,0,.95),480]);text(c,t,X,Y,111,ice,{stroke:3});c.restore()},
  fadeSwap(c,p,t){const q=phase(p,.24,.72);text(c,t,X,Y-36*q,112,yellow,{a:1-q});text(c,'下一幕',X,Y+46*(1-q),112,ice,{a:q})},
  strike(c,p,t){const q=phase(p,.16,.46),r=phase(p,.48,.82);text(c,t,X,Y-37*r,106,yellow,{a:1-r*.7});line(c,[[X-250,Y+11-37*r],[X-250+500*q,Y-11-37*r]],pink,9);text(c,'改好了',X,Y+70,72,ice,{a:r})},
  gradient(c,p,t){const g=c.createLinearGradient(150+70*S(p),170,725+70*S(p),322);[pink,lilac,ice,yellow].forEach((col,i)=>g.addColorStop(i/3,col));text(c,t,X,Y,120,g)},
  highlight(c,p,t){const q=phase(p,.1,.72);rr(c,150,Y-35,580*q,75,4,pink);text(c,t,X,Y,112,q>.7?ink:yellow)},
  stamp(c,p,t){const q=out(p/.55),s=1+1.04*(1-q),r=-.14-.23*(1-q);c.save();c.translate(X,Y);c.rotate(r);c.scale(s,s);c.globalAlpha=q;rr(c,-231,-74,462,148,15,yellow);rr(c,-222,-65,444,130,9,violet);text(c,t,0,0,98,yellow);c.restore()},
  marquee(c,p,t){mask(c,()=>c.rect(70,112,740,270),()=>{for(let i=-1;i<4;i++){const x= i*410+540-410*p;text(c,t,x,Y-52,91,yellow);text(c,t,W-x,Y+57,91,ice,{stroke:2})}})},
  rain(c,p,t){const g=Array.from(t);for(let i=0;i<48;i++){const u=rand(i),z=rand(i+62);text(c,g[i%g.length],80+720*u,58+(p*(180+200*z)+rand(i+22)*330)%370,18+z*24,i%3?lilac:yellow,{a:.4+.6*z})}},
  trail(c,p,t){const q=phase(p,.07,.9);for(let i=6;i>=0;i--){const u=clamp(q-i*.055);text(c,t,mix(234,647,u),Y-56*Math.sin(u*PI),101,i?ice:yellow,{a:i?.06+(6-i)*.055:1,r:-.13*(1-u)})}},
  reflect(c,p,t){text(c,t,X,Y-52,110,yellow);for(let i=0;i<16;i++){const y=Y+9+i*6;mask(c,()=>c.rect(110,y,660,6),()=>text(c,t,X+9*S(p+i*.1),Y+69,110,ice,{sy:-.72,a:.51-i*.025}))}line(c,[[92,Y+6],[788,Y+6]],lilac,1)},
  orbit(c,p,t){const a=TAU*p;text(c,t,X,Y,95,yellow);for(let i=0;i<7;i++){const n=a+i*TAU/7,s=Math.sin(n),k=.8+.2*s;orb(c,X+260*Math.cos(n),Y+135*s,15*k,i%2?pink:ice,n)}},
  infinity(c,p,t){path(c,p,t,1)},
  path(c,p,t){path(c,phase(p,0,.95),t,0)},
  curvedText(c,p,t){const g=Array.from(t);g.forEach((a,i)=>{const n=clamp(.19+(g.length===1?.28:i/(g.length-1)*.57)+.09*S(p));const [x,y]=curve(n,0);text(c,a,x,y,75,i%2?ice:yellow,{r:(n-.5)*1.4})});line(c,Array.from({length:51},(_,i)=>{const [x,y]=curve(i/50,0);return[x,y+50]}),lilac,2)},
  fan(c,p,t){const q=phase(p,.11,.67);for(let i=-3;i<=3;i++){const a=i*.17*q;paper(c,X+i*70*q,Y+Math.abs(i)*8*q,164,127,i%2?ice:pink,.9,a);text(c,Array.from(t)[(i+3)%Array.from(t).length],X+i*70*q,Y+Math.abs(i)*8*q,64,ink,{r:a})}},
  clones(c,p,t){for(let i=0;i<5;i++){const a=i*TAU/5-PI/2,q=phase(p,.14+i*.067,.48+i*.067);if(q>0)text(c,i%2?'！':'咦',X+q*221*Math.cos(a),Y+q*131*Math.sin(a),48,i%2?pink:ice,{r:.32*S(p+i/5)*q,a:q})}text(c,t,X,Y,98,yellow)},
  impact(c,p,t){const q=phase(p,.2,.7);text(c,t,X,Y,94,yellow,{sx:1+.13*ramp(q),sy:1-.17*ramp(q)});for(let n=0;n<16;n++){const a=n*TAU/16,r=102+q*200;line(c,[[X+Math.cos(a)*r,Y+Math.sin(a)*r*.62],[X+Math.cos(a)*(r+26),Y+Math.sin(a)*(r+26)*.62]],n%2?pink:ice,3)}},
  particles(c,p,t){const q=phase(p,.04,.9);for(const [u,v,z,s] of P){const a=u*TAU+q*2.7,r=mix(270+90*s,22+z*65,q);dot(c,X+r*Math.cos(a),Y+r*.62*Math.sin(a),1.5+3*v,u>.57?pink:u>.3?ice:yellow)}text(c,t,X,Y,105,yellow,{a:phase(q,.6,1)})},
  disintegrate(c,p,t){const q=phase(p,.13,.88);text(c,t,X,Y,106,yellow,{a:1-q});P.forEach(([u,v,z,s])=>{if(q>u*.65)dot(c,153+u*574+q*(z-.4)*290,Y+(v-.5)*(73+q*212),1+z*3,q> .7?lilac:yellow)})},
  confetti(c,p,t){text(c,t,X,Y+57,95,yellow,{sx:1+.12*ramp(p),sy:1+.12*ramp(p)});P.slice(0,68).forEach(([u,v,z,s])=>{const q=clamp((p-u*.24)/.75),a=PI*(1.12+u*.76);c.save();c.translate(X+Math.cos(a)*(50+460*q)*z,Y+Math.sin(a)*(60+475*q)*z+228*q*q);c.rotate(p*(8+v*8)+z*PI);c.globalAlpha*=q>0?Math.min(1,8*q,5*(1-q)):0;rr(c,-3,-3,6+s*8,4+z*7,2,[yellow,pink,ice,lilac][Math.floor(v*4)]);c.restore()})},
  scatter(c,p,t){perChar(c,p,t,i=>{const q=1-phase(p,.1+i*.04,.68+i*.04);return{x:(rand(i)-.54)*410*q,y:(rand(i+12)-.58)*280*q,r:(rand(i+15)-.5)*4*q,a:1-.3*q}})},
  burst(c,p,t){perChar(c,p,t,(i,n)=>{const q=phase(p,.18,.83),a=i*TAU/n;return{x:180*q*Math.cos(a),y:100*q*Math.sin(a),r:q*2*(rand(i)-.5),a:1-.8*q}})},
  ripple(c,p,t){for(let i=0;i<5;i++){const x=clamp(p*1.24-i*.135);if(x>0){c.globalAlpha=1-x;circle(c,X,Y,280*x, i%2?ice:yellow,3);c.globalAlpha=1}}text(c,t,X,Y,102,yellow,{sx:1+.06*S(p,3),sy:1-.04*S(p,3)})},
  rings(c,p){for(let i=0;i<6;i++){const q=(p+i/6)%1;c.globalAlpha=1-q;circle(c,X,Y,20+211*q,i%2?yellow:ice,4);c.globalAlpha=1}orb(c,X,Y,19,yellow)},
  cut(c,p,t){const q=phase(p,.24,.8);for(const sign of [-1,1]){c.save();c.translate(0,sign*q*69);mask(c,()=>c.rect(0,sign<0?0:Y,W,sign<0?Y:H-Y),()=>text(c,t,X,Y,117,sign<0?yellow:ice));c.restore()}if(p>.13&&p<.55)line(c,[[120,Y],[120+640*phase(p,.13,.35),Y]],pink,4)},
  dissolve(c,p,t){const q=phase(p,.12,.78);text(c,t,X,Y,110,lilac,{a:.28});mask(c,()=>{for(let i=0;i<150;i++)if(rand(i)<q){const x=147+(i%30)*20,y=194+Math.floor(i/30)*22;c.rect(x,y,20.5,22.5)}},()=>text(c,'下一幕',X,Y,110,ice))},
  parallax(c,p,t){const q=S(p);for(let i=0;i<3;i++){const x=X+(i-1)*154+(i+1)*32*q,y=Y+(i-1)*35;paper(c,x,y,195,140,[lilac,ice,pink][i],.88,(i-1)*.1)}text(c,t,X+75*q,Y+8,93,ink)},
  focus(c,p,t){const q=phase(p,.18,.82);text(c,t,X-101,Y+36,98,yellow,{blur:13*q,a:1-.46*q});text(c,'焦點',X+150,Y-72,75,ice,{blur:13*(1-q),a:.54+.46*q})},
  stack(c,p,t){for(let i=5;i>=0;i--){const q=phase(p,.08+i*.043,.56+i*.043);text(c,t,X+i*3,Y+i*20-54*(1-q),106,i?lilac:yellow,{a:q*(1-i*.11),stroke:i?2:0})}},
  lens(c,p,t){text(c,t,X,Y,101,lilac);const x=160+560*phase(p,0,.95),y=Y+23*S(p);mask(c,()=>c.arc(x,y,87,0,TAU),()=>{dot(c,x,y,87,'#5b43bc');c.save();c.translate(x,y);c.scale(1.46,1.46);c.translate(-x,-y);text(c,t,X,Y,101,yellow);c.restore()});circle(c,x,y,87,ice,3)},
  holo(c,p,t){const q=S(p-.2);c.save();c.translate(X,Y);c.rotate(.18*q);c.scale(1-.19*Math.abs(q),1);const g=c.createLinearGradient(-215+150*q,-105,230+150*q,98);[pink,ice,white,lilac,yellow].forEach((col,i)=>g.addColorStop(i/4,col));rr(c,-241,-119,482,238,22,g);text(c,t,0,0,99,ink);c.restore()},
  draw(c,p){const pts=[[150,341],[230,283],[314,301],[394,176],[482,226],[581,142],[719,177]],q=phase(p,.05,.9)*(pts.length-1);line(c,pts,'#826bca',4);const seg=pts.slice(0,Math.floor(q)+1);if(q<pts.length-1){const i=Math.floor(q),f=q-i;seg.push([mix(pts[i][0],pts[i+1][0],f),mix(pts[i][1],pts[i+1][1],f)])}line(c,seg,yellow,8);orb(c,...seg[seg.length-1],10,ice)},
  check(c,p){const q=phase(p,.11,.8);circle(c,X,Y,118,ice,6);const a=[X-51,Y+2],b=[X-11,Y+39],d=[X+63,Y-43];line(c,q<.37?[a,[mix(a[0],b[0],q/.37),mix(a[1],b[1],q/.37)]]:[a,b,[mix(b[0],d[0],(q-.37)/.63),mix(b[1],d[1],(q-.37)/.63)]],yellow,15)},
  bars(c,p){for(let i=0;i<9;i++){const q=out((p-i*.045)/.55),h=(60+190*rand(i))*q;rr(c,150+i*66,367-h,45,h,5,i%2?ice:yellow)}line(c,[[120,368],[756,368]],lilac,2)},
  toggle(c,p){const q=phase(p,.19,.7);rr(c,X-169,Y-64,338,128,64,q>.5?ice:ink);dot(c,mix(X-104,X+104,q),Y,49,yellow);label(c,q>.5?'ON':'OFF',X-20,Y+117)},
  radar(c,p){for(let i=1;i<=4;i++)circle(c,X,Y,i*39,lilac,1);for(let i=0;i<22;i++){const a=(p-i*.006)*TAU;c.globalAlpha=(22-i)/45;line(c,[[X,Y],[X+156*Math.cos(a),Y+156*Math.sin(a)]],ice,4)}c.globalAlpha=1;for(let i=0;i<14;i++)dot(c,X+130*rand(i)*S(i),Y+130*rand(i+47)*S(i+.25),3, yellow)},
  network(c,p){const g=P.slice(0,40).map(([u,v,z,s])=>[110+660*u+29*S(p+z),76+338*v+19*S(p+s)]);g.forEach(([x,y],i)=>{g.slice(i+1).forEach(([a,b])=>{const d=Math.hypot(a-x,b-y);if(d<108){c.globalAlpha=(1-d/108)*.65;line(c,[[x,y],[a,b]],ice,2)}});c.globalAlpha=1;dot(c,x,y,2.8,i%3?ice:yellow)})},
  stars(c,p){P.slice(0,78).forEach(([u,v,z,s])=>dot(c,70+u*740,62+v*367,(1+z*4)*(.28+.72*Math.abs(S(p+s))),v>.6?ice:yellow))},
  melt(c,p,t){const q=phase(p,.09,.82);text(c,t,X,Y+q*25,112,yellow,{sy:1-.24*q});P.slice(0,22).forEach(([u,v,z])=>{if(q>v*.52)rr(c,166+u*545,Y+29,5+z*10,q*(15+z*137),5,yellow)})},
  ringsMask(c,p,t){text(c,t,X,Y,106,yellow);const q=phase(p,.14,.85);mask(c,()=>c.arc(X,Y,q*460,0,TAU),()=>{rr(c,0,0,W,H,0,ink);text(c,'下一幕',X,Y,110,ice)})},
  blinds(c,p,t){text(c,t,X,Y,106,yellow);for(let i=0;i<9;i++){const q=phase(p,.12+i*.035,.52+i*.035);mask(c,()=>c.rect(i*W/9,0,W/9,H*q),()=>{rr(c,0,0,W,H,0,ink);text(c,'下一幕',X,Y,110,ice)})}},
  slide(c,p,t){const q=phase(p,.12,.83);text(c,t,X-620*q,Y,103,yellow,{a:1-.38*q});text(c,'下一幕',X+620*(1-q),Y,103,ice,{a:.62+.38*q})},
  letterSpace(c,p,t){perChar(c,p,t,(i,n)=>({x:(i-(n-1)/2)*27*ramp(p),a:.7+.3*ramp(p)}))},
  marqueePath(c,p,t){const g=Array.from(t);g.forEach((v,i)=>{const a=TAU*p+i*.28;text(c,v,X+214*Math.cos(a),Y+126*Math.sin(a),46,i%2?yellow:ice,{r:a+PI/2})})},
  scan(c,p,t){const q=phase(p,.1,.82);text(c,t,X,Y,108,lilac,{stroke:2});mask(c,()=>c.rect(85,80,710,335*q),()=>text(c,t,X,Y,108,ice));line(c,[[84,80+335*q],[797,80+335*q]],yellow,3)},
  merge(c,p){const q=phase(p,.09,.9),z=ramp(q),gap=mix(160,48,z);orb(c,X-gap,Y,77,ice);orb(c,X+gap,Y,77,ice);if(gap<99){c.beginPath();c.moveTo(X-gap,Y-44);c.bezierCurveTo(X-15,Y-12,X+15,Y-12,X+gap,Y-44);c.lineTo(X+gap,Y+44);c.bezierCurveTo(X+15,Y+12,X-15,Y+12,X-gap,Y+44);c.fillStyle=ice;c.fill()}},
  fall(c,p,t){perChar(c,p,t,i=>{const q=phase(p,.09+i*.08,.58+i*.058);return{y:128*q,r:i%2?-q*.9:q*1.12,a:1-.49*q}})},
  squashPanel(c,p,t){const q=S(p),x=250+148*S(p+.12);paper(c,X,Y,x,205,pink);text(c,t,X,Y,73,ink,{sx:.87+.19*q})}
};
function starShape(i){const a=i/190*TAU,n=Math.sin(5*a),r=78+(n*.5+.5)*53;return [X+r*Math.sin(a),Y-r*Math.cos(a)];}
scenes.particleMorph=(c,p)=>{
  const q=phase(p,.12,.88),m=ramp(q);
  P.slice(0,190).forEach(([u,v,z,k],i)=>{
    const [tx,ty]=starShape(i),a=i/190*TAU;
    const x=mix(X+123*Math.sin(a),tx,q)+(z-.5)*185*m;
    const y=mix(Y+105*Math.cos(a),ty,q)+(k-.5)*120*m;
    dot(c,x,y,2.4+v*2,i%4===0?pink:i%4===1?ice:yellow);
  });
  label(c,'A  /  '+Math.round(q*100)+'%  /  B',350,380);
};
scenes.spatialSpin=(c,p,t)=>{
  const theta=p*TAU,SZ=85,cos=Math.cos(theta),sin=Math.sin(theta);
  const palette=[ice,yellow,pink,lilac];
  const project=(x,y,z)=>{const a=x*cos-z*sin,b=x*sin+z*cos;const f=490/(490+b);return [X+a*f,Y+y*f,b]};
  const sides=[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]];
  const faces=sides.map(([x,z,a,b],i)=>({i,points:[project(x*SZ,-SZ,z*SZ),project(a*SZ,-SZ,b*SZ),project(a*SZ,SZ,b*SZ),project(x*SZ,SZ,z*SZ)]}));
  faces.sort((a,b)=>b.points.reduce((s,p)=>s+p[2],0)-a.points.reduce((s,p)=>s+p[2],0));
  for(const {i,points} of faces){c.beginPath();points.forEach(([x,y],k)=>k?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=palette[i];c.fill();c.strokeStyle=ink;c.lineWidth=3;c.stroke()}
  label(c,'3D / '+Math.round(p*360)+'°',380,386);
};
scenes.explode3d=(c,p,t)=>{
  const q=phase(p,.05,.45)*(1-phase(p,.57,.97));const a=p*TAU;
  for(let i=0;i<6;i++){const z=i*TAU/6+a,r=(35+135*q);const y=Y+r*.55*Math.sin(z),x=X+r*Math.cos(z);paper(c,x,y,88,64,[yellow,pink,ice][i%3],1,z*.13);}
  text(c,t,X,Y,66,ink);
};
scenes.heatglass=(c,p,t)=>{
  text(c,t,X,Y,111,lilac,{stroke:2});
  const x=X+262*S(p-.22),y=Y+36*S(p);
  mask(c,()=>c.arc(x,y,105,0,TAU),()=>{
    dot(c,x,y,105,'#5a46c4');
    for(let i=0;i<35;i++){const h=6,dy=y-105+i*h,offset=14*S((dy-y)/127+p);
    mask(c,()=>c.rect(x-106,dy,212,h+.35),()=>text(c,t,X+offset,Y,111,ice));}
  });
  circle(c,x,y,105,white,3);circle(c,x-3,y-1,96,lilac,1);
};
scenes.boxRegions=(c,p,t)=>{
  const tile=132;
  for(let i=0;i<8;i++){
    const x=176+(i%4)*tile,y=111+Math.floor(i/4)*tile,q=phase(p,.04+i*.045,.36+i*.045);
    mask(c,()=>c.rect(x,y,tile-2,tile-2),()=>{const z=1+.12*S(p+i*.09)*q;text(c,t,X,Y+9*S(p+i*.09)*q,112,i%2?ice:yellow,{sx:z,sy:z,a:.39+.61*q});});
    c.strokeStyle='#8c78d5';c.lineWidth=1;c.strokeRect(x,y,tile-2,tile-2);
  }
};
const map={v1:{1:'drop',2:'cut',3:'flip',4:'burst',5:'disintegrate',6:'heartbeat',8:'drop',9:'wave',10:'jitter',11:'rain',12:'lens',13:'scramble',14:'fall',15:'gradient',16:'marqueePath',17:'reflect',18:'bounce',24:'fan',26:'float',27:'dissolve',29:'trail',31:'infinity',34:'jitter',36:'ink',37:'scatter',39:'fall',40:'float',41:'burst',42:'rise',43:'stamp',44:'zoom',45:'stack',46:'zoom',47:'squash',52:'marquee',59:'marqueePath',62:'flap',63:'flip',64:'type',66:'counter',67:'fadeSwap',69:'outline',73:'fill',74:'highlight',76:'rise',77:'scramble',78:'retype',79:'drop',80:'flipLetters',81:'scatter',83:'fadeSwap',84:'counter',86:'rise',87:'squash',88:'highlight',90:'path',94:'parallax',98:'fan',99:'confetti',108:'network',122:'ripple',125:'fade',127:'draw',139:'rings',140:'check',141:'toggle',161:'ringsMask',164:'flip',169:'fade',170:'bounce',175:'rain',176:'merge',177:'particles',179:'ripple',181:'confetti',182:'breathe',183:'float',189:'fan',195:'fill',196:'radar',197:'draw',198:'bars',202:'blinds',214:'fan',226:'rings',228:'stars',229:'parallax',233:'squash',234:'ripple',258:'lens',261:'confetti',269:'blinds',274:'zoom',276:'scatter',278:'fan',279:'focus',280:'curvedText',281:'blinds',282:'cut',283:'letterSpace',288:'highlight',289:'holo',296:'blur',297:'strike',299:'stack',301:'fadeSwap',309:'flip',311:'flip',315:'slide',322:'draw'},v47:{3:'fadeSwap',4:'rise',5:'retype',6:'counter',7:'flap',8:'scramble',9:'strike',11:'ringsMask',12:'scan',14:'slide',15:'dissolve',16:'ringsMask',17:'blinds',18:'draw',19:'blinds',20:'clones',21:'fan',22:'trail',23:'impact',24:'fall',28:'orbit',29:'float',31:'flip',32:'outlineDraw',33:'curvedText',36:'letterSpace',38:'outline',40:'parallax',41:'focus',42:'zoom',43:'fan',47:'dissolve',48:'gradient',49:'merge',50:'particles',51:'network',52:'draw',54:'lens',55:'blinds',56:'scan',x44:'cut',x45:'fill',x46:'ink',x47:'confetti',x48:'path',x49:'disintegrate',x50:'ripple',x52:'flip',x53:'holo',x54:'flip',x55:'cut',x56:'trail',x57:'dissolve',x58:'melt',x62:'lens',x65:'reflect',x66:'fan',x67:'highlight',x68:'lens',x71:'impact',x74:'squashPanel stamp',x76:'stamp',x78:'blinds',x79:'squash',x80:'radar',x81:'flap',x82:'outlineDraw'}};
Object.assign(map.v47,{44:'spatialSpin',45:'explode3d',50:'particleMorph',54:'heatglass',55:'boxRegions'});
Object.assign(map.v1,{60:'spatialSpin',273:'spatialSpin'});
for(const id of [1,8,10,24,26,42,44,46,83,88,98,122,127,139,169,175,181,195,202,229,233,234,274,281,288,301,309,311,322])delete map.v1[id];
for(const id of [3,4,6,12,13,14,18,19,22,24,28,29,31,32,36,42,43,47,48,51,52,56,'x50','x54','x55','x57','x67','x68','x74','x78','x82'])delete map.v47[id];
const types={
文字:'bounce wave rise blur flipLetters flap type retype scramble counter outline outlineDraw strike marquee marqueePath curvedText letterSpace',
'粒子／自然':'particles disintegrate confetti ripple rings network stars merge rain melt particleMorph',
'材質／光':'ink fill gradient highlight reflect lens holo focus scan dissolve heatglass',
'轉場／版面':'flip fadeSwap cut ringsMask blinds slide parallax fan stack spatialSpin explode3d boxRegions',
'位移／節奏':'float breathe heartbeat squash jitter fade drop zoom path infinity trail orbit clones impact scatter burst fall squashPanel stamp',
'介面／圖形':'toggle bars check draw radar'};
// Single-object V47 samples. Artwork is generated here, independently of V47.
const stampPiece=(c,t,opts={})=>{
  const {x=X,y=Y,a=0,sx=1,sy=1,col=yellow,opacity=1,blur=0}=opts;
  c.save();c.translate(x,y);c.rotate(a);c.scale(sx,sy);c.globalAlpha*=opacity;
  if(blur)c.filter='blur('+blur+'px)';
  rr(c,-174,-89,348,178,12,ink);rr(c,-174,-98,348,178,12,col);
  rr(c,-163,-87,326,156,8,ink);rr(c,-160,-84,320,150,6,col);
  text(c,t,0,0,79,ink);
  for(const x0 of [-150,150])for(const y0 of [-72,55])dot(c,x0,y0,3.3,ink);
  c.restore();
};
const bounceCurve=q=>{if(q===0||q===1)return q;return 2**(-9*q)*Math.sin((q*9-.74)*TAU/3)+1};
const ribbon=(c,p,t,type)=>{
  const amp=type==='heat'?5+13*ramp(p):22;
  for(let j=0;j<46;j++){const y=Y-112+j*5;const dx=amp*S(p*2+j*.071)+4*S(j*.13-p);
    mask(c,()=>c.rect(X-215,y,430,5.4),()=>stampPiece(c,t,{x:X+dx,col:type==='heat'?pink:ice}));
  }
};
const lightSweep=(c,p,t,single)=>{
  stampPiece(c,t);
  const q=single?phase(p,.12,.78):p;
  mask(c,()=>c.roundRect(X-171,Y-96,342,174,10),()=>{
    const x=mix(X-236,X+236,q);
    const g=c.createLinearGradient(x-70,0,x+90,0);
    [[0,'#fff0'],[.37,'#fff0'],[.52,'#fff9'],[.68,'#fff3'],[1,'#fff0']].forEach(([a,b])=>g.addColorStop(a,b));
    c.save();c.translate(x,0);c.transform(1,0,-.28,1,0,0);c.fillStyle=g;c.fillRect(-72,0,163,H);c.restore();
  });
};
function beat(p){return .25*Math.exp(-((p-.22)**2)/.002)+.16*Math.exp(-((p-.37)**2)/.0016)}
const makeEffect=(num,cat,fn)=>{const k='v47single'+num;scenes[k]=fn;map.v47['x'+num]=k;types[cat]+=' '+k};
const TYP='文字', NATURE='粒子／自然', LIGHT='材質／光', MONTAGE='轉場／版面', MOVE='位移／節奏', UI='介面／圖形';
makeEffect(1,LIGHT,(c,p,t)=>{const q=(1+S(p-.25))/2;c.save();c.shadowBlur=10+35*q;c.shadowColor=yellow;stampPiece(c,t,{col:yellow});c.restore();c.globalAlpha=.08+.12*q;rr(c,X-186,Y-108,372,201,16,ice);c.globalAlpha=1;});
makeEffect(2,LIGHT,(c,p,t)=>{stampPiece(c,t,{col:'hsl('+Math.round(57+66*S(p))+' 82% 76%)'});});
makeEffect(3,LIGHT,(c,p,t)=>{const h=110*S(p),g=c.createLinearGradient(X-178+h,Y-95,X+178+h,Y+82);g.addColorStop(0,pink);g.addColorStop(.43,yellow);g.addColorStop(1,ice);stampPiece(c,t,{col:g});});
makeEffect(4,LIGHT,(c,p,t)=>{ribbon(c,p,t,'heat');P.slice(0,42).forEach(([a,b,d,e])=>{const q=(p+b)%1;dot(c,X+(a-.5)*(290-120*q)+17*S(p+e),Y+67-q*(160+60*d),2.8*(1-q),d>.55?pink:yellow)});});
makeEffect(5,MOVE,(c,p,t)=>{const q=Math.abs(S(p)),b=1-.12*q;stampPiece(c,t,{y:Y-53*q,sx:b,sy:1+.14*q});});
makeEffect(6,MOVE,(c,p,t)=>{const s=1+.105*S(p-.25);stampPiece(c,t,{sx:s,sy:s});});
makeEffect(7,MOVE,(c,p,t)=>{const s=1+.031*S(p,2);stampPiece(c,t,{sx:s,sy:s,col:ice});});
makeEffect(8,MOVE,(c,p,t)=>{const q=.23*S(p,2)*Math.exp(-p*1.3);stampPiece(c,t,{sx:1+q,sy:1-q,a:q/5});});
makeEffect(9,MOVE,(c,p,t)=>stampPiece(c,t,{x:X+85*S(p),col:ice}));
makeEffect(10,MOVE,(c,p,t)=>stampPiece(c,t,{y:Y+62*S(p-.25),col:pink}));
makeEffect(11,LIGHT,(c,p,t)=>{const q=(1+S(p,2))/2;stampPiece(c,t,{col:'hsl(54 85% '+Math.round(50+32*q)+'%)',opacity:.5+.5*q});});
makeEffect(12,MOVE,(c,p,t)=>{if(![2,5,6].includes(Math.floor(p*10)))stampPiece(c,t,{col:pink});});
makeEffect(13,MOVE,(c,p,t)=>{const q=beat(p);stampPiece(c,t,{sx:1+q,sy:1+q,col:pink});});
makeEffect(14,MOVE,(c,p,t)=>stampPiece(c,t,{a:p*TAU,col:ice}));
makeEffect(15,MOVE,(c,p,t)=>{const q=.59+.41*bounceCurve(clamp(p/.48));stampPiece(c,t,{sx:q,sy:q,a:Math.PI/40*S(p,4)*(1-p)});});
makeEffect(16,MOVE,(c,p,t)=>{const i=Math.floor(p*60),d=8+9*ramp(p);stampPiece(c,t,{x:X+d*(rand(i)-.5),y:Y+d*(rand(i+11)-.5),a:.054*(rand(i+34)-.5),col:pink});});
makeEffect(17,LIGHT,(c,p,t)=>{for(let i=0;i<18;i++){const tick=Math.floor(p*24),x=(rand(i+tick*31)-.5)*(i%3?19:100);mask(c,()=>c.rect(20,Y-109+i*12,840,12.25),()=>stampPiece(c,t,{x:X+x,col:i%3?ice:pink}));}});
makeEffect(18,MOVE,(c,p,t)=>ribbon(c,p,t,'wave'));
makeEffect(19,LIGHT,(c,p,t)=>lightSweep(c,p,t,false));
makeEffect(20,MOVE,(c,p,t)=>{const q=S(p-.25);stampPiece(c,t,{y:Y+31*(1-q),sy:.76+.22*q,col:ice});});
makeEffect(21,MOVE,(c,p,t)=>stampPiece(c,t,{x:X+29*S(p),a:Math.PI*.18*S(p)}));
makeEffect(22,MOVE,(c,p,t)=>{const stop=.37;let y=p<stop?-153*(1-(p/stop)**2):-32*Math.abs(S((p-stop)*2.7))*Math.exp(-(p-stop)*5);const q=.16*Math.exp(-((p-stop)**2)/.0015);line(c,[[X-185,Y+83],[X+185,Y+83]],lilac,2);stampPiece(c,t,{y:Y+y,sx:1+q,sy:1-q});});
makeEffect(23,MOVE,(c,p,t)=>{const q=phase(p,.12,.39)*(1-phase(p,.58,.87));stampPiece(c,t,{y:Y+59*q,sy:1-.59*q,sx:1+.13*q,col:pink});});
makeEffect(24,MOVE,(c,p,t)=>{line(c,[[X+151,Y+39],[X+199,Y+45+33*S(p)],[X+240,Y+21+49*S(p+.1)]],ice,23);dot(c,X+240,Y+21+49*S(p+.1),11,ice);stampPiece(c,t,{col:yellow});});
makeEffect(25,MOVE,(c,p,t)=>{const q=Math.max(0,S(p+.14))**2;for(const dx of [-50,50])rr(c,X+dx-22,Y+57+(dx<0?18*q:18*(1-q)),44,35,9,ice);stampPiece(c,t,{y:Y-21*q,a:.071*S(p)});line(c,[[X-186,Y+110],[X+184,Y+110]],pink,4);});
makeEffect(26,LIGHT,(c,p,t)=>{const q=Math.exp(-((p-.28)**2)/.012);for(let i=4;i>0;i--)stampPiece(c,t,{sx:1+.12*i*q,sy:1+.12*i*q,opacity:.11*q,blur:i*q*2,col:ice});stampPiece(c,t,{sx:1+.26*q,sy:1+.26*q,blur:3*q});});
makeEffect(27,LIGHT,(c,p,t)=>stampPiece(c,t,{col:'hsl('+Math.floor(p*360)+' 82% 76%)'}));
makeEffect(28,LIGHT,(c,p,t)=>stampPiece(c,t,{col:[yellow,pink,ice,lilac,white][Math.min(4,Math.floor(p*5))]}));
makeEffect(29,MONTAGE,(c,p,t)=>{const q=phase(p,.04,.45)*(1-phase(p,.59,.98));mask(c,()=>c.rect(X-175,Y-98,350*q,185),()=>stampPiece(c,t));});
makeEffect(30,LIGHT,(c,p,t)=>{stampPiece(c,t,{col:ink});c.save();c.shadowColor=pink;c.shadowBlur=12+18*ramp(p);text(c,t,X,Y,84,pink,{stroke:3});c.restore();});
makeEffect(31,LIGHT,(c,p,t)=>{stampPiece(c,t,{col:ice});c.save();c.translate(X,Y-9);c.beginPath();c.roundRect(-193,-106,386,214,23);c.shadowColor=yellow;c.shadowBlur=14+16*ramp(p);c.strokeStyle=yellow;c.lineWidth=3;c.setLineDash([210,59,35,44]);c.lineDashOffset=-p*350;c.stroke();c.restore();});
makeEffect(32,LIGHT,(c,p,t)=>{stampPiece(c,t,{col:ink});const head=(p*13)%13;for(let i=0;i<13;i++){const a=i*TAU/13,span=(head-i+13)%13;if(span<7){c.globalAlpha=1-span/8;dot(c,X+190*Math.cos(a),Y+108*Math.sin(a),6,ice);c.globalAlpha=1}}text(c,t,X,Y,80,ice,{stroke:2});});
makeEffect(33,NATURE,(c,p,t)=>{stampPiece(c,t);const m=Math.floor(p*35);for(let j=0;j<5;j++){let a=(rand(j+m)+p)*TAU;const pts=[];for(let i=0;i<7;i++){const w=a+(i-3)*.065;const r=137+rand(i+m+j)*41;pts.push([X+Math.cos(w)*r*1.4,Y+Math.sin(w)*r*.79]);}line(c,pts,j%2?white:ice,2.6);}});
makeEffect(34,NATURE,(c,p,t)=>{stampPiece(c,t);P.slice(0,30).forEach(([u,v,z,s])=>{const a=u*TAU,r=117+82*v,w=7*Math.max(0,S(p*2+s))**3;const x=X+Math.cos(a)*r*1.24,y=Y+Math.sin(a)*r*.82;if(w>1){line(c,[[x-w,y],[x+w,y]],z>.5?white:ice,2);line(c,[[x,y-w],[x,y+w]],z>.5?white:ice,2)}});});
makeEffect(35,LIGHT,(c,p,t)=>{const q=ramp(p)**2,i=Math.floor(p*32);for(let n=3;n>0;n--)stampPiece(c,t,{x:X+(rand(i+n*13)-.5)*115*q,y:Y+(rand(i+n*23)-.5)*28*q,opacity:q*.2,col:n%2?ice:pink});stampPiece(c,t,{x:X+(rand(i)-.5)*36*q});});
makeEffect(36,MOVE,(c,p,t)=>{const q=clamp((p-.06)/.78),s=.21+.79*bounceCurve(q);stampPiece(c,t,{y:Y+91*(1-s),sx:s,sy:s,col:ice});});
makeEffect(37,MOVE,(c,p,t)=>{const q=phase(p,.02,.19)*(1-phase(p,.2,.32));const flight=clamp((p-.22)/.45),height=4*flight*(1-flight);stampPiece(c,t,{y:Y-152*height+36*q,sx:1+.24*q,sy:1-.37*q,col:pink});line(c,[[X-200,Y+89],[X+200,Y+89]],lilac,2);});
makeEffect(38,LIGHT,(c,p,t)=>lightSweep(c,p,t,true));
function flipStamp(c,p,t,axis,lift){const a=PI*phase(p,.12,.83)*(lift?.53:2),s=Math.max(.01,Math.abs(Math.cos(a)));const f=1+.17*Math.abs(Math.sin(a));stampPiece(c,Math.cos(a)>=0?t:'背面',{x:X,y:Y-(lift?67:0)*Math.sin(a),sx:axis==='x'?s:f,sy:axis==='y'?s:f,col:Math.cos(a)>=0?yellow:ice});}
makeEffect(39,MONTAGE,(c,p,t)=>flipStamp(c,p,t,'x',false));
makeEffect(40,MONTAGE,(c,p,t)=>flipStamp(c,p,t,'y',false));
makeEffect(41,MONTAGE,(c,p,t)=>flipStamp(c,p,t,'y',true));
makeEffect(42,MONTAGE,(c,p,t)=>{const dx=345/7,dy=176/4;for(let i=0;i<28;i++){const x=X-172+(i%7)*dx,y=Y-97+Math.floor(i/7)*dy;const q=1-phase(p,.03+rand(i)*.23,.55+rand(i+11)*.35);const ox=(rand(i+52)-.5)*585*q,oy=(rand(i+42)-.5)*405*q;c.save();c.translate(ox,oy);mask(c,()=>c.rect(x,y,dx+.25,dy+.25),()=>stampPiece(c,t,{opacity:1-.53*q}));c.restore();}});
makeEffect(43,MONTAGE,(c,p,t)=>{const q=phase(p,.18,.42)*(1-phase(p,.47,.72));for(let i=0;i<22;i++){const y=Y-104+i*8.5,dx=(rand(i+4)-.5)*259*q,dy=(rand(i+39)-.5)*18*q;c.save();c.translate(dx,dy);mask(c,()=>c.rect(X-180,y,360,8.9),()=>stampPiece(c,t,{col:i%3?yellow:mix(.2,.8,q)>.4?pink:yellow}));c.restore();}});
makeEffect(44,MONTAGE,(c,p,t)=>{const q=phase(p,.17,.46),d=phase(p,.34,.88);mask(c,()=>c.rect(X-195,Y-105,390,100),()=>stampPiece(c,t,{y:Y-12*q}));for(let i=0;i<12;i++){const w=32.9,x=X-197+i*w,u=phase(d,rand(i)*.42,.97);c.save();c.translate(u*(rand(i+4)-.5)*112,156*u*u);mask(c,()=>c.rect(x,Y-5,w+.2,110),()=>stampPiece(c,t,{y:Y+17*q,opacity:1-u*.72}));c.restore();}if(q>0&&d<.35)line(c,[[X-209,Y-7],[X-209+417*q,Y-7]],pink,4);});
makeEffect(50,LIGHT,(c,p,t)=>{const r=phase(p,.03,.95)*325;for(let i=0;i<42;i++){const y=Y-104+i*5.4,k=Math.abs(y-Y),q=.9*Math.exp(-((k-r*.39)**2)/1790),off=26*q*S((k-r*.39)/54);mask(c,()=>c.rect(X-213,y,426,5.8),()=>stampPiece(c,t,{x:X+off,col:ice}));}c.globalAlpha=(1-p)*.4;circle(c,X,Y,r,ice,3);c.globalAlpha=1;});
makeEffect(51,MOVE,(c,p,t)=>{const q=phase(p,.13,.47)*(1-phase(p,.52,.88))+.12*S((p-.5)*2)*phase(p,.57,.79);for(let i=0;i<35;i++){const y=Y-106+i*6.2,k=1-(Math.abs(y-Y)/118)**2;mask(c,()=>c.rect(X-201,y,530,6.5),()=>stampPiece(c,t,{x:X+k*63*q,sx:1+q*k*.42,col:ice}));}orb(c,X+167+137*q,Y,8,pink);});
makeEffect(54,MONTAGE,(c,p,t)=>{const q=phase(p,.06,.47)*(1-phase(p,.61,.93));const folds=8,w=348/folds;for(let i=0;i<folds;i++){const x=X-174+i*w,shrink=.39+.61*q,dx=(1-shrink)*(174-i*w),dy=(1-shrink)*(i%2?16:-16);c.save();c.translate(dx,dy);mask(c,()=>c.rect(x,Y-105,w+.28,201),()=>stampPiece(c,t,{col:i%2?ice:yellow}));c.restore();}});
makeEffect(55,MONTAGE,(c,p,t)=>{const q=phase(p,.18,.83),cut=Array.from({length:15},(_,i)=>[X+(rand(i)-.5)*25,Y-110+i*15]);for(const side of [-1,1]){c.save();c.translate(side*q*107,side*q*13);c.rotate(0);mask(c,()=>{c.moveTo(X+side*390,Y-121);cut.forEach(([x,y])=>c.lineTo(x,y));c.lineTo(X+side*390,Y+111);c.closePath();},()=>stampPiece(c,t,{col:side<0?yellow:ice}));line(c,cut,pink,1);c.restore();}});
makeEffect(57,LIGHT,(c,p,t)=>{const q=phase(p,.1,.81),size=Math.max(1,Math.round(2+45*(1-q)**2));const raster=document.createElement('canvas');raster.width=Math.ceil(W/size);raster.height=Math.ceil(H/size);const a=raster.getContext('2d');a.scale(raster.width/W,raster.height/H);stampPiece(a,t,{col:pink});c.imageSmoothingEnabled=false;c.drawImage(raster,0,0,W,H);c.imageSmoothingEnabled=true;});
makeEffect(59,LIGHT,(c,p,t)=>{stampPiece(c,t,{col:ice});const q=phase(p,.09,.68);mask(c,()=>c.rect(X-170,Y-92,340*q,172),()=>{for(let x=X-168;x<X+168;x+=10)for(let y=Y-91;y<Y+77;y+=10){const scale=.8+2.2*(1+S(x/201+y/136+p));dot(c,x,y,scale,ink);}});});
makeEffect(60,NATURE,(c,p,t)=>{stampPiece(c,t,{col:ice});for(let j=0;j<26;j++){const [[u,v,z,s],i]=[P[j],j],q=phase(p,.12+s*.27,.56+s*.35);if(q<.01)continue;const x=X+(u-.5)*350,y=Y+(i%2?76:-96),step=i%2?-1:1,h=(11+z*44)*q;line(c,[[x,y],[x+(v-.5)*22*q,y+h*step]],white,1.8);for(let k=1;k<4;k++){const a=k/4;line(c,[[x-9*q,y+(a+.13)*h*step],[x,y+a*h*step],[x+8*q,y+(a+.15)*h*step]],ice,1.3);}}});
makeEffect(61,MONTAGE,(c,p,t)=>{const turn=p*TAU;for(let i=0;i<8;i++){const a=i*TAU/8;const r=170;c.save();c.translate(X,Y);c.rotate(a+turn);if(i%2)c.scale(-1,1);mask(c,()=>{c.moveTo(0,0);c.lineTo(-87,-220);c.lineTo(87,-220);c.closePath();},()=>stampPiece(c,t,{x:0,y:-r,col:i%2?ice:pink,sx:.47,sy:.7}));c.restore();}});
makeEffect(63,LIGHT,(c,p,t)=>{const q=phase(p,.08,.72),d=q*40;for(let i=d;i>0;i-=1.4)text(c,t,X+i*.58,Y+i*.74,112,ink);text(c,t,X,Y,112,yellow);});
makeEffect(64,LIGHT,(c,p,t)=>{const ang=1.6+.83*S(p),x=X+240*Math.cos(ang+PI),y=Y+125*Math.sin(ang+PI);orb(c,x,y,14,white);c.globalAlpha=.63;for(let d=109;d>0;d-=1.4)text(c,t,X+Math.cos(ang)*d,Y+Math.sin(ang)*d,110,'#201134');c.globalAlpha=1;text(c,t,X,Y,110,yellow);});
makeEffect(67,TYP,(c,p,t)=>{text(c,t,X,Y,107,yellow);const q=phase(p,.24,.82);c.beginPath();c.ellipse(X,Y-8,253,93,-.11,.06,.06+q*TAU*1.03);c.lineWidth=8;c.lineCap='round';c.strokeStyle=pink;c.stroke();});
makeEffect(68,LIGHT,(c,p,t)=>{text(c,t,X,Y,112,'#7463a4');const x=mix(108,778,phase(p,.04,.94));const g=c.createRadialGradient(x,Y,10,x,Y,110);g.addColorStop(0,'#fff6e4a8');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,W,H);mask(c,()=>c.arc(x,Y,91,0,TAU),()=>text(c,t,X,Y,112,yellow));});
makeEffect(69,LIGHT,(c,p,t)=>{const pts=Array.from({length:80},(_,i)=>{const a=i*TAU/80,s=1+.18*S(p+i/18)+.1*S(p*2+i/10);return [X+247*s*Math.cos(a),Y+117*s*Math.sin(a)]});c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=pink;c.fill();text(c,t,X,Y,100,ink);});
makeEffect(70,TYP,(c,p,t)=>{stampPiece(c,t);const y=Y-129-25*ramp(p);const q=phase(p,.1,.6);text(c,'！',X+139,y,75,pink,{sx:.65+.48*q,sy:1+.32*ramp(q),r:.26*S(p)});orb(c,X+181,y+49,9,ice);});
makeEffect(72,MOVE,(c,p,t)=>{const q=phase(p,.11,.89);for(let i=0;i<17;i++){const s=(17-i)/17,a=q*PI*1.3*s;text(c,Array.from(t)[i%Array.from(t).length],X+(1-q)*s*257*Math.cos(a+i),Y+(1-q)*s*130*Math.sin(a+i),45*s+11,i%2?pink:ice,{r:a+i*.4,a:1-q*.78});}text(c,t,X,Y,112,yellow,{sx:1-q*.92,sy:1-q*.92,r:q*PI,a:1-q*.93});});
makeEffect(73,NATURE,(c,p,t)=>{const q=phase(p,.07,.56);P.slice(0,63).forEach(([u,v,z,s],i)=>{const a=u*TAU,d=q*(140+180*s);dot(c,X+d*Math.cos(a),Y+d*.57*Math.sin(a),q*(1+13*z*z),i%3===0?ice:pink)});text(c,t,X,Y,112,yellow,{a:q});});
makeEffect(74,TYP,(c,p,t)=>{const q=phase(p,.06,.53),s=.65+.35*bounceCurve(q);c.save();c.translate(X,Y);c.scale(s,s);c.beginPath();for(let i=0;i<24;i++){const a=TAU*i/24,r=i%2?1:.77;const x=r*262*Math.cos(a),y=r*121*Math.sin(a);i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.fillStyle=yellow;c.fill();line(c,[[50,68],[124,136],[120,73]],yellow,19);text(c,t,0,0,96,ink);c.restore();});
makeEffect(75,TYP,(c,p,t)=>{const q=phase(p,.13,.7);stampPiece(c,t,{col:'hsl(53 '+(100-100*q)+'% '+(82-19*q)+'%)',y:Y+25*q});for(let i=0;i<11;i++){const x=X-130+i*26;line(c,[[x,Y-95],[x,Y-95+(23+34*rand(i))*q]],ink,5)}});
makeEffect(77,MOVE,(c,p,t)=>{const q=S(p-.19);for(let i=0;i<44;i++){const x=X-178+i*8;const k=(x-X)/185,off=61*q*(1-k*k);c.save();c.translate(0,off);mask(c,()=>c.rect(x,Y-105,8.33,200),()=>stampPiece(c,t,{col:ice}));c.restore();}});
makeEffect(78,MONTAGE,(c,p,t)=>{const q=phase(p,.06,.49)*(1-phase(p,.58,.95));stampPiece(c,t);for(let n=0;n<13;n++){const w=31*(1-q),x=X+(n-6)*28,e=w*(n<6?-1:1);rr(c,x+e-w/2,Y-108,w,201,3,n%2?ink:lilac);}});
makeEffect(82,LIGHT,(c,p,t)=>{const q=phase(p,.08,.85);text(c,t,X,Y,112,yellow,{a:phase(q,.63,1)});c.save();c.shadowColor=ice;c.shadowBlur=14;c.setLineDash([30+1800*q,1750]);text(c,t,X,Y,112,ice,{stroke:2});c.restore();});
const effectV1=(num,cat,fn)=>{const k='v1original'+num;scenes[k]=fn;map.v1[num]=k;types[cat]+=' '+k};
function glyphArc(c,t,n,theta,x=X,y=Y,rx=175,ry=112,col=yellow,reverse=false){const g=Array.from(t);for(let i=0;i<n;i++){const a=theta+i*TAU/n;text(c,g[i%g.length],x+rx*Math.cos(a),y+ry*Math.sin(a),27,col,{r:a+(reverse?-PI/2:PI/2)});}}
effectV1(1,MOVE,(c,p,t)=>{const strike=phase(p,.04,.26),flash=Math.sin(PI*phase(p,.16,.34))**2;const points=[[X+38,21],[X-1,79],[X+20,86],[X-30,134],[X-10,137],[X-22,201]];const n=Math.min(6,Math.floor(strike*7));if(n>1&&p<.38){c.globalAlpha=1-phase(p,.26,.38);line(c,points.slice(0,n),ice,17);line(c,points.slice(0,n),white,7);c.globalAlpha=1}text(c,t,X+11*flash*S(p,34),Y-115*(1-strike),113,yellow,{a:phase(p,0,.18),sx:1+.22*flash,sy:1-.24*flash});});
effectV1(3,MONTAGE,(c,p,t)=>{const r=111,a=phase(p,.09,.92)*TAU*2,s=Math.max(.028,Math.abs(Math.cos(a)));c.save();c.translate(X,Y);c.scale(s,1);orb(c,8,0,r,ink);orb(c,0,0,r,Math.cos(a)>0?yellow:ice);circle(c,0,0,95,ink,2);text(c,Math.cos(a)>0?Array.from(t)[0]:'印',0,0,96,ink);c.restore();});
effectV1(7,TYP,(c,p,t)=>{for(let i=0;i<8;i++){const a=TAU*i/8+p*TAU*.25,rx=153+18*S(p);c.save();c.translate(X+rx*Math.cos(a),Y+rx*.76*Math.sin(a));c.rotate(a+PI/2);if(i%2)c.scale(-1,1);text(c,t,0,0,46,[yellow,ice,pink,lilac][i%4]);c.restore()}circle(c,X,Y,38,white,2);});
effectV1(8,TYP,(c,p)=>{const n=Math.min(3,Math.floor(p*4)),q=(p*4)%1;const z=.81+.19*ease(q);text(c,['三','二','一','開印'][n],X,Y-138*(1-q)**4,156,n%2?ice:yellow,{sx:z,sy:2-z,a:out(q*5)});});
effectV1(10,MOVE,(c,p,t)=>{const frame=Math.floor(p*9),x=(rand(frame)-.52)*48,y=(rand(frame+7)-.5)*31;stampPiece(c,t,{x:X+x,y:Y+y,a:(rand(frame+54)-.5)*.45,col:frame%3===0?pink:yellow});});
effectV1(12,LIGHT,(c,p,t)=>{text(c,t,X,Y-22,99,lilac);const x=174+532*phase(p,.09,.89),y=Y-12+31*S(p);mask(c,()=>c.arc(x,y,73,0,TAU),()=>{dot(c,x,y,73,ink);c.save();c.translate(x,y);c.scale(1.71,1.71);c.translate(-x,-y);text(c,t,X,Y-22,99,yellow);c.restore()});circle(c,x,y,73,ice,5);line(c,[[x+51,y+52],[x+110,y+113]],ice,13);});
effectV1(14,TYP,(c,p,t)=>perChar(c,p,t,(i,n)=>{const q=phase(p,.05+i*.069,.43+i*.065);return {r:q*PI/2,x:32*q,y:30*q,a:1-.22*q}}));
effectV1(16,TYP,(c,p,t)=>{glyphArc(c,t,18,p*TAU,X,Y,198,150,yellow);glyphArc(c,t,16,-p*TAU,X,Y,126,87,ice,true);circle(c,X,Y,38,lilac,1);});
effectV1(19,TYP,(c,p,t)=>perChar(c,p,t,i=>{const a=p-i*.11;return{y:23*S(a),sx:.87+.25*S(a+.3),sy:1+.11*S(a),r:.14*S(a+.12),col:i%2?ice:yellow}}));
effectV1(20,MOVE,(c,p,t)=>{const y=p<.5?mix(50,-120,1-(p*2)**2):mix(50,-120,phase(p,.5,.9));line(c,[[X-229,Y-126],[X+229,Y-126]],ice,2);line(c,[[X-229,Y+71],[X+229,Y+71]],pink,2);text(c,t,X,Y+y,95,yellow,{r:.13*S(p,2)});});
effectV1(21,MOVE,(c,p,t)=>{const u=phase(p,.13,.8);for(let i=0;i<7;i++){const a=TAU*i/7,v=phase(u,i*.04,.84+i*.02),r=238*(1-v)+34;orb(c,X+r*Math.cos(a),Y+r*.55*Math.sin(a),13,ice)}text(c,t,X,Y,96,yellow);});
effectV1(22,TYP,(c,p,t)=>{const g=Array.from(t);for(let i=0;i<20;i++){const a=.74+.26*S(p-(i%5)*.07-Math.floor(i/5)*.12);text(c,g[i%g.length],X+112*(i%5-2),Y+75*(Math.floor(i/5)-1.5),56,i%3===0?ice:yellow,{sx:a,sy:a,a:.45+.5*a})}});
effectV1(23,TYP,(c,p,t)=>{const q=(1+S(p-.25))/2;text(c,t,X,Y,111,yellow,{weight:100+Math.round(q*8)*100,stroke:q>.56?1.1+q*1.5:0});if(q>.56)text(c,t,X,Y,111,yellow,{weight:100+Math.round(q*8)*100});});
effectV1(24,TYP,(c,p,t)=>{const q=phase(p,.1,.64);const g=Array.from(t);for(let i=0;i<g.length;i++){const a=(i-(g.length-1)/2)*.26*q;text(c,g[i],X+Math.sin(a)*266,Y-164+Math.cos(a)*151,98,i%2?ice:yellow,{r:-a*1.3,a:.9})}});
effectV1(25,TYP,(c,p,t)=>{const g=Array.from(t),idx=Math.min(g.length-1,Math.floor(p*g.length));const w=Math.min(114,540/g.length),u=(p*g.length)%1;perChar(c,p,t,i=>({col:i===idx?yellow:lilac,a:i<=idx?1:.53}));orb(c,X+(idx-(g.length-1)/2)*w,Y-73-30*ramp(u),10,ice);});
effectV1(26,TYP,(c,p,t)=>perChar(c,p,t,i=>{const a=.36*S(p-i*.093);return{x:34*Math.sin(a),y:29*(1-Math.cos(a)),r:a,col:i%2?ice:yellow}}));
effectV1(28,TYP,(c,p,t)=>{const a=p*TAU;glyphArc(c,t,19,-a,X,Y,218,151,lilac);const j=Math.min(3,Math.floor(p*4)),q=(p*4)%1;text(c,[t,'壓印','校色','收版'][j],X,Y+23*(.5-q),96,j%2?ice:yellow,{a:.36+.64*ramp(q)});});
effectV1(30,TYP,(c,p,t)=>{const g=Array.from(t);for(let i=0;i<18;i++){const f=PI*phase((p+(i%2)*.15)%1,.08,.87);const x=X+(i%6-2.5)*82,y=Y+(Math.floor(i/6)-1)*74;rr(c,x-38,y-34,76,68,5,'#30206d');text(c,Math.cos(f)>0?g[i%g.length]:g[(i+1)%g.length],x,y,47,i%2?ice:yellow,{sx:Math.abs(Math.cos(f))});}});
effectV1(32,TYP,(c,p,t)=>{const q=phase(p,.18,.81),g=Array.from(t);const stride=Math.min(112,640/g.length);g.forEach((x,i)=>{const j=g.length-1-i;const u=i%2?1:-1;text(c,x,X+mix(i,j,q)*stride-(g.length-1)*stride/2,Y+u*63*ramp(q),96,i%2?ice:yellow,{r:u*.41*ramp(q)});});});
effectV1(33,TYP,(c,p,t)=>{const q=phase(p,.06,.89);const g=Array.from(t);for(let i=0;i<30;i++){const r=19+i*7.2,a=.47*i+q*6;const x=X+r*Math.cos(a),y=Y+r*.66*Math.sin(a);text(c,g[i%g.length],x,y,18+i*.65,i%3===0?pink:ice,{r:a*.41,a:.37+i*.021})}});
effectV1(35,TYP,(c,p,t)=>perChar(c,p,t,i=>{const a=.42*S(p-i*.093);return{sx:1+a*.42,sy:1-a,y:13*S(p+i*.13),col:i%2?ice:yellow}}));
effectV1(38,TYP,(c,p,t)=>{const sample=Array.from(t);for(let i=0;i<35;i++){const x=X+(i%7-3)*75,y=Y+(Math.floor(i/7)-2)*67;const u=phase(p,(i%7)*.06,.48+(i%7)*.055);text(c,sample[i%sample.length],x,y,20+24*u,i%3?ice:yellow,{weight:200+(i%5)*150,a:.3+.7*u,sx:.8+.2*u});}});
effectV1(42,TYP,(c,p,t)=>perChar(c,p,t,i=>{const q=phase(p,.05+i*.083,.21+i*.083);return{a:q,y:-35*(1-q),sx:1+.12*ramp(q),sy:1-.18*ramp(q)}}));
effectV1(44,MOVE,(c,p,t)=>{const q=phase(p,.12,.38),r=phase(p,.4,.77),z=.42+q*.95-r*.37;for(let i=0;i<5;i++){c.globalAlpha=(1-r)*q*.2;circle(c,X,Y,65+i*30+42*r,ice,3);c.globalAlpha=1}text(c,t,X,Y,110,yellow,{sx:z,sy:z});});
effectV1(46,MONTAGE,(c,p,t)=>{const q=phase(p,.09,.89),z=.38+4.73*q;text(c,t,X,Y,105,yellow,{stroke:2,sx:z,sy:z,a:1-phase(q,.63,1)});text(c,'下一版',X,Y,92,ice,{a:phase(q,.56,1),sx:.62+.38*q,sy:.62+.38*q});});
effectV1(48,TYP,(c,p,t)=>{const x=mix(1240,-390,p),col=yellow;text(c,t,x,Y-5,194,col,{stroke:1.5});text(c,t,x+6,Y+14,194,col,{a:.42});});
effectV1(49,TYP,(c,p,t)=>{const g=Array.from(t);for(let k=0;k<5;k++){const rise=(k%2?1:-1)*((p*395+k*34)%420);for(let i=-2;i<8;i++)text(c,g[(i+14+k)%g.length],X+(k-2)*112,Y+i*69+rise,52,k%2?pink:ice,{a:.82});}});
effectV1(50,TYP,(c,p,t)=>{for(let b=-1;b<=1;b++){c.save();c.translate(X,Y+b*120);c.rotate(-.29);rr(c,-530,-38,1060,76,0,b%2?pink:yellow);for(let j=-1;j<=2;j++)text(c,t,j*330+330*(b%2?p:1-p),0,51,ink);c.restore();}});
effectV1(51,TYP,(c,p,t)=>{const points=Array.from({length:160},(_,i)=>[i*5.6,Y+35*S(i/110+p)]);line(c,points,ice,63);const gs=Array.from(t+t+t);for(let i=0;i<gs.length;i++){const x=(p*980+i*62)%880,y=Y+35*S(x/610+p);text(c,gs[i],x,y,46,ink,{r:.28*S(x/610+p+.25)});}});
effectV1(53,TYP,(c,p,t)=>{for(let z=-1;z<=1;z++){const g=Array.from(t);for(let i=-5;i<8;i++)text(c,g[(i+30)%g.length],X+z*173,Y+i*92+((p*(z+2)*92+420)%92),70+z*11,[lilac,ice,yellow][z+1],{a:.82});}});
effectV1(54,TYP,(c,p,t)=>{for(const d of [-1,1]){c.save();c.translate(X,Y+d*20);c.rotate(d*.38);rr(c,-560,-37,1120,74,0,d<0?yellow:pink);for(let i=-2;i<3;i++)text(c,t,i*311+p*311*d,0,52,ink);c.restore();}});
effectV1(55,TYP,(c,p,t)=>{for(let i=8;i>=0;i--){const q=(i+p)/9;const z=.52+2.1*q**2;text(c,t,X,Y,110,i%2?ice:yellow,{sx:z,sy:z,stroke:1.1+1.8*q,a:q*.87});}});
effectV1(56,TYP,(c,p,t)=>{for(let i=0;i<10;i++){const z=(i+p)/10,s=.32+z*1.12;const a=z*90;for(const d of [-1,1])text(c,t,X+d*(z*.53*790),Y-a,81,ice,{a:.16+.7*z,sy:s,sx:.47+z*.19,stroke:2,r:d*z*.15});}dot(c,X,Y-62,12,yellow);});
effectV1(57,TYP,(c,p,t)=>{const g=Array.from(t);const rows=[];for(let i=0;i<16;i++){const a=p*TAU+i*TAU/16;rows.push({a,z:Math.cos(a)});}rows.sort((a,b)=>a.z-b.z);for(const {a,z} of rows){const x=X+246*Math.sin(a);text(c,g[Math.floor((a/TAU%1)*g.length)%g.length],x,Y,109,z>0?yellow:ice,{sx:.19+.81*Math.abs(z),a:.24+.76*Math.max(0,z)});}});
effectV1(58,TYP,(c,p,t)=>{for(let i=0;i<7;i++){const z=(i+p)/7,s=.19+z*.83;glyphArc(c,t,16,TAU*(p*.4+i*.17),X,Y,315*s,199*s,i%2?yellow:ice);}});
effectV1(61,TYP,(c,p,t)=>{const a=.38+.27*S(p),d=22+11*S(p+.16);for(let i=d;i>0;i-=1.3)text(c,t,X-i*Math.cos(a),Y+i*Math.sin(a),112,i%5<2?ink:'#6d51c5');text(c,t,X,Y,112,yellow);});
effectV1(65,TYP,(c,p,t)=>{const g=Array.from(t+'印字排版');for(let i=0;i<4;i++){const q=phase(p,.01+i*.064,.52+i*.09),x=X+(i-1.5)*98,roll=q*(8+i),f=roll%1;rr(c,x-45,Y-69,90,138,8,ink);mask(c,()=>c.rect(x-44,Y-64,88,128),()=>{for(let j=-1;j<=1;j++)text(c,g[(Math.floor(roll)+i+j+g.length)%g.length],x,Y+(j-f)*87,62,j===0?yellow:ice);});}});
effectV1(66,TYP,(c,p)=>{const val=Math.min(7183,Math.floor(out(p)*7184));const str=String(val).padStart(4,'0');for(let i=0;i<4;i++){const x=X+(i-1.5)*95,y=Y,ch=+str[i],f=(p*30/(4-i))%1;rr(c,x-44,y-63,88,126,8,ink);mask(c,()=>c.rect(x-41,y-61,82,122),()=>{text(c,String(ch),x,y+f*78*(1-p),76,yellow);text(c,String((ch+1)%10),x,y+(f*78-78)*(1-p),76,lilac,{a:.63*(1-p)});});}});
effectV1(68,TYP,(c,p,t)=>{const xs=35,ys=13,d=13;const w=xs*d,h=ys*d;const img=document.createElement('canvas');img.width=xs;img.height=ys;const k=img.getContext('2d',{willReadFrequently:true});k.font='900 10px sans-serif';k.textAlign='center';k.textBaseline='middle';k.fillText(t,xs/2,ys/2,xs-1);const q=k.getImageData(0,0,xs,ys).data;rr(c,X-w/2-14,Y-h/2-14,w+28,h+28,8,ink);for(let i=0;i<xs*ys;i++){const x=i%xs,y=Math.floor(i/xs),on=q[i*4+3]>73;dot(c,X-w/2+x*d+5,Y-h/2+y*d+5,on?4.5:2.7,on?(S(p+x*.027)>.42?white:yellow):'#4b387d');}});
effectV1(70,TYP,(c,p,t)=>{const step=Math.floor(p*22),q=.25+.75*(S(p,3)**2);for(let i=0;i<14;i++){const y=Y-95+i*13.5,dx=(rand(i+step*5)-.5)*112*q;mask(c,()=>c.rect(113,y,661,13.8),()=>{text(c,t,X+dx*.69,Y,116,ice);text(c,t,X+dx,Y+3,116,i%3?yellow:pink,{a:.73});});}});
effectV1(71,TYP,(c,p,t)=>{const buf=document.createElement('canvas');buf.width=W;buf.height=H;const ctx=buf.getContext('2d');text(ctx,t,X,Y,120,white);ctx.globalCompositeOperation='source-atop';for(let i=-4;i<20;i++){const x=i*57+57*p;line(ctx,[[x-180,70],[x+180,425]],i%3?ice:pink,31);}c.drawImage(buf,0,0);});
effectV1(72,TYP,(c,p,t)=>{const ang=.28+p*1.28;for(let i=68;i>0;i-=1.9)text(c,t,X+i*Math.cos(ang),Y+i*Math.sin(ang),116,'#241650');text(c,t,X,Y,116,yellow);});
effectV1(74,TYP,(c,p,t)=>{const q=phase(p,.1,.73);text(c,t,X,Y,110,white);mask(c,()=>c.rect(146,Y-69,585*q,138),()=>{rr(c,146,Y-45,585,91,5,pink);text(c,t,X,Y,110,ink);});});
effectV1(75,TYP,(c,p,t)=>{const x=phase(p,.1,.84)*920-20;text(c,t,X,Y,112,ice);mask(c,()=>{c.moveTo(0,0);c.lineTo(x+179,0);c.lineTo(x-179,H);c.lineTo(0,H);c.closePath();},()=>{rr(c,0,0,W,H,0,ice);text(c,t,X,Y,112,ink);});});
// Layer-effect specimens use original artwork and observable, deterministic time.
const layerEffect=(num,cat,fn)=>{const k='v47layer'+num;scenes[k]=fn;map.v47[num]=k;types[cat]+=' '+k;};
const stamps=['剪','排','印','藏'];
function specimen(c,n,x,y,s=1,col=yellow,a=0,opacity=1){stampPiece(c,stamps[n%stamps.length],{x,y,sx:s,sy:s,col,a,opacity});}
function rectMask(c,x,y,w,h,draw){mask(c,()=>c.rect(x,y,w,h),draw);}
function springBody(c,ax,ay,bx,by,thick,col){line(c,[[ax,ay],[bx,by]],col,thick);dot(c,ax,ay,thick*.21,white);}
function poly(c,pts,color,stroke=null,width=2){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
layerEffect(3,MONTAGE,(c,p,t)=>{const q=p*3,n=Math.min(2,Math.floor(q)),a=phase(q-n,.17,.72);specimen(c,n,X-a*346,Y,1,yellow,-a*.18,1-a);specimen(c,n+1,X+(1-a)*350,Y,1,ice,(1-a)*.15,a);text(c,'樣片 '+(n+1)+' › '+(n+2),X,Y+143,26,white);});
layerEffect(4,TYP,(c,p,t)=>perChar(c,p,t,(i,n)=>{const enter=phase(p,.05+i*.072,.2+i*.072),accent=i===Math.min(n-1,2),hit=accent?phase(p,.46,.54)*(1-phase(p,.67,.89)):0;return {y:45*(1-enter)-18*hit,a:enter,sx:1+.39*hit,sy:1+.23*hit,col:accent?pink:yellow};}));
layerEffect(6,TYP,(c,p)=>{const v=phase(p,0,.93)*24;const labelText='印量';text(c,labelText,X-169,Y,72,white);for(let i=0;i<3;i++){const x=X+(i+1)*63,y=Y,k=i===2?v:i===1?v*.1:v*.014,n=Math.floor(k),f=k%1;rr(c,x-29,y-56,59,112,8,ink);rectMask(c,x-28,y-47,56,94,()=>{for(let j=-1;j<=1;j++)text(c,String((n+j+10)%10),x,y+(j-f)*79,57,ice);});}});
layerEffect(10,MONTAGE,(c,p)=>{const slide=phase(p,.05,.94);specimen(c,slide<.48?0:2,X,Y,1,slide<.48?yellow:ice);const x=mix(-400,1115,slide);c.save();c.translate(x,Y);c.rotate(-.15);rr(c,-254,-160,508,320,13,'#8b3a80');for(let i=-2;i<=2;i++)line(c,[[i*68-48,-155],[i*68+42,159]],pink,3);c.restore();});
layerEffect(12,MONTAGE,(c,p)=>{const q=phase(p,0,.54),vy=Y-101+198*q;specimen(c,0,X,Y,1,lilac,0,.5*(1-q));const width=51,height=43;for(let i=0;i<28;i++){const x=X-177+(i%7)*width,y=Y-103+Math.floor(i/7)*height,d=phase(p,.21+rand(i)*.29,.68+rand(i+2)*.25);c.save();c.translate((1-d)*(rand(i+17)-.5)*218,-39*(1-d));rectMask(c,x,y,width+.3,height+.3,()=>specimen(c,2,X,Y,1,ice,0,d));c.restore();}if(q<1)line(c,[[X-219,vy],[X+219,vy]],yellow,4);});
layerEffect(13,MONTAGE,(c,p)=>{const q=phase(p,.14,.72);const x=mix(X-117,X+120,q),y=mix(Y+49,Y-37,q);specimen(c,q<.55?1:2,x,y,1.13-.4*q,q<.55?yellow:pink);line(c,[[x-19,y],[x+19,y]],white,1);line(c,[[x,y-19],[x,y+19]],white,1);});
layerEffect(14,MONTAGE,(c,p)=>{const q=phase(p,.19,.62),after=phase(p,.6,.84),step=q>=.58,dx=step?mix(240,0,after):-660*q;const blur=22*Math.sin(PI*q);stampPiece(c,step?'落印':'入場',{x:X+dx,sx:1+.33*ramp(q),a:(step?1:-1)*.13*ramp(q),col:step?ice:yellow,blur});});
layerEffect(18,MONTAGE,(c,p)=>{const q=phase(p,.05,.84),x=mix(X-205,X+205,q),path=[];specimen(c,0,X,Y,1,yellow);rectMask(c,X-174,Y-102,348*q,186,()=>specimen(c,2,X,Y,1,ice));for(let h=0;h<40;h++){const t=h/39*q;path.push([mix(X-205,x,t),Y+53*S(t*.57-p)]);}line(c,path,pink,6);orb(c,x,Y+53*S(q*.57-p),10,white);});
layerEffect(19,MONTAGE,(c,p)=>{const q=phase(p,.13,.77);specimen(c,2,X,Y,1,ice);for(const side of [-1,1]){c.save();c.translate(X,Y);c.scale(side,1);poly(c,[[0+q*169,-99],[176,-99],[176,82],[q*169,82+q*16]],side<0?pink:yellow,ink,3);line(c,[[13+q*158,-67],[13+q*158,57]],white,3);c.restore();}});
layerEffect(22,MOVE,(c,p)=>{const f=u=>[X+245*S(u),Y+98*S(u*2+.14)];let prev=f(p);for(let i=1;i<=8;i++){const pt=f(p-i*.043);line(c,[prev,pt],i%2?ice:pink,10-i*.55);orb(c,...pt,Math.max(7,25-2*i),i%2?ice:pink);prev=pt;}orb(c,...f(p),31,yellow);});
layerEffect(24,MOVE,(c,p)=>{const floor=Y+121;line(c,[[161,floor],[719,floor]],pink,3);for(let i=0;i<6;i++){const q=clamp((p-.07*i)/.54),goal=floor-18-i*26,bounce=q<.66?106*(q/.66)**2:106-28*Math.abs(S((q-.66)*7))*(1-q)/.34;const y=goal-106+bounce;paper(c,X+(i%2?12:-12)*(1-q),y,134,34,[yellow,ice,pink][i%3],1,.14*S(q,3)*(1-q));}});
layerEffect(25,MONTAGE,(c,p)=>{const q=phase(p,.1,.88),m=ramp(q);for(let i=0;i<18;i++){const r=i%6,j=Math.floor(i/6);const sx=X+(r-2.5)*50,sy=Y+(j-1)*40,a=TAU*i/18,x=mix(sx,X+128*Math.cos(a),q)+102*m*Math.cos(a*2),y=mix(sy,Y+111*Math.sin(a),q)+37*m*Math.sin(a*3);c.save();c.translate(x,y);c.rotate(q*a*.62);rr(c,-22,-17,44,34,4,[yellow,pink,ice][j]);c.restore();}});
layerEffect(26,MOVE,(c,p)=>{const q=S(p),bodyY=Y+13*S(p,2),walk=S(p+.21);for(const side of [-1,1]){const hip=[X+29*side,bodyY+47],knee=[hip[0]+23*side*walk,bodyY+97],toe=[knee[0]-side*27*q,bodyY+136-Math.max(0,side*q)*39];springBody(c,...hip,...knee,17,lilac);springBody(c,...knee,...toe,13,ice);const sh=[X+42*side,bodyY-22], elbow=[sh[0]+74*side,bodyY-14+38*side*q],paw=[elbow[0]+side*34,elbow[1]-28+30*side*walk];springBody(c,...sh,...elbow,17,pink);springBody(c,...elbow,...paw,14,pink);dot(c,...paw,12,yellow);}rr(c,X-57,bodyY-37,114,96,23,ice);orb(c,X,bodyY-81,51,yellow);dot(c,X-16,bodyY-83,4,ink);dot(c,X+17,bodyY-83,4,ink);line(c,[[X-12,bodyY-64],[X+10,bodyY-62]],ink,3);});
layerEffect(27,MOVE,(c,p,t)=>{const pins=[[X-101,Y-55,42],[X+99,Y+38,-61],[X+33,Y-51,36]];for(let j=0;j<18;j++){for(let i=0;i<30;i++){const x=X-186+i*12.4,y=Y-109+j*11.3;let ox=0,oy=0;for(let k=0;k<pins.length;k++){const [u,v,a]=pins[k],f=Math.exp(-Math.hypot(x-u,y-v)/36);ox+=a*f*S(p+k*.32);oy+=a*f*.71*S(p+k*.32+.26)}c.save();c.translate(ox,oy);rectMask(c,x,y,12.8,11.6,()=>stampPiece(c,t,{col:ice}));c.restore();}}for(const [x,y] of pins)circle(c,x,y,7,pink,2);});
layerEffect(28,MONTAGE,(c,p)=>{const a=p*TAU,b=p*TAU+PI,back=z=>Math.sin(z)<0,draw=z=>orb(c,X+199*Math.cos(z),Y+76*Math.sin(z),back(z)?23:37,back(z)?lilac:pink);[a,b].filter(back).forEach(draw);specimen(c,2,X,Y,1,ice);[a,b].filter(z=>!back(z)).forEach(draw);});
layerEffect(29,MOVE,(c,p)=>{const root=[X,Y-151],v=.60*Math.exp(-p*1.1)*S(p*1.7),x=root[0]+211*Math.sin(v),y=root[1]+211*Math.cos(v);line(c,[root,[x,y]],white,4);orb(c,...root,11,pink);specimen(c,2,x,y,.68,ice,v);});
layerEffect(30,MONTAGE,(c,p)=>{const q=phase(p,.11,.52)*(1-phase(p,.67,.94));for(let i=0;i<5;i++){const x=X+(i-2)*74*q,y=Y+Math.abs(i-2)*21*(1-q);const a=(i-2)*.34*(1-q);c.save();c.translate(x,y);c.transform(.36+.64*q,a,0,1,0,0);paper(c,0,0,73,179,i%2?ice:yellow);poly(c,[[-29,32],[0,-37],[29,32]],i%2?pink:lilac);c.restore();}});
layerEffect(31,MONTAGE,(c,p)=>{const q=phase(p,.1,.85),x=X+174-q*348;specimen(c,2,X,Y,1,ice);rectMask(c,X-174,Y-101,Math.max(0,x-X+174),184,()=>specimen(c,0,X,Y,1,pink));if(q>0&&q<1){poly(c,[[x,Y-98],[x+54*ramp(q),Y-79],[x+54*ramp(q),Y+85],[x,Y+82]],white,ink,2);line(c,[[x,Y-98],[x,Y+82]],pink,2);}});
const cutTraces=[[[300,147],[443,147],[541,140]],[[475,148],[404,197],[330,212]],[[326,211],[330,320],[461,320]],[[386,204],[443,181],[548,194],[543,293],[500,317]],[[465,200],[466,349]]];
layerEffect(32,TYP,(c,p)=>{cutTraces.forEach((s,i)=>{line(c,s,'#7666bc',8);const q=phase(p,.05+i*.14,.19+i*.14)*(s.length-1),a=Math.floor(q),out=s.slice(0,a+1);if(a<s.length-1)out.push([mix(s[a][0],s[a+1][0],q-a),mix(s[a][1],s[a+1][1],q-a)]);line(c,out,i%2?ice:yellow,15);if(q>0&&q<s.length-1)orb(c,...out.at(-1),8,pink);});});
const starVerts=Array.from({length:60},(_,i)=>{const a=i*TAU/60,n=i%12,u=n/12,k=Math.floor(i/12),a0=k*TAU/5-PI/2,a1=a0+TAU/10,a2=a0+TAU/5;const v1=u<.5?[a0,135,a1,57,u*2]:[a1,57,a2,135,(u-.5)*2];return [X+mix(Math.cos(v1[0])*v1[1],Math.cos(v1[2])*v1[3],v1[4]),Y+mix(Math.sin(v1[0])*v1[1],Math.sin(v1[2])*v1[3],v1[4]),a]});
layerEffect(34,MONTAGE,(c,p)=>{const q=phase(p,.07,.61);const pts=starVerts.map(([x,y,a])=>{const u=16*Math.sin(a)**3,v=13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a);return [mix(x,X+9*u,q),mix(y,Y-9*v,q)]});poly(c,pts,pink,ink,4);});
layerEffect(35,TYP,(c,p)=>{const q=phase(p,.11,.8);text(c,'字',mix(X+63,X-67,q),Y-23*ramp(q),114,yellow);text(c,'印',X-113-85*q,Y+59*q,111,pink,{a:1-q});text(c,'體',X+94+60*(1-q),Y-51*(1-q),111,ice,{a:q});});
layerEffect(36,TYP,(c,p,t)=>{const q=phase(p,.1,.83);perChar(c,p,t,(i,n)=>({sx:.58+.58*q,weight:100+100*Math.round(q*8),x:(i-(n-1)/2)*28*q,col:i%2?ice:yellow}));});
layerEffect(37,TYP,(c,p,t)=>{const plate=document.createElement('canvas');plate.width=W;plate.height=H;const a=plate.getContext('2d');text(a,t,X,Y,161,white);a.globalCompositeOperation='source-in';rr(a,0,0,W,H,0,'#b4669d');for(let i=0;i<16;i++){const x=(i*47+522*p)%850;orb(a,x,Y+73*S(p+i*.11),19+11*rand(i),i%2?ice:yellow);}c.drawImage(plate,0,0);text(c,t,X,Y,161,ice,{stroke:1.6});});
layerEffect(39,LIGHT,(c,p,t)=>{const q=phase(p,.16,.78);for(let i=0;i<3;i++){const e=phase(q,i*.19,.61+i*.19),d=39*(1-e);text(c,t,X+(i-1)*d,Y+(i%2?-.8:.7)*d,111,[ice,pink,yellow][i],{a:.38+.37*e});}if(q>.92)text(c,t,X,Y,111,white,{a:phase(q,.92,1)});for(const z of [-1,1]){line(c,[[X+z*262,Y-81],[X+z*238,Y-81]],pink,2);line(c,[[X+z*251,Y-92],[X+z*251,Y-70]],pink,2);}});
layerEffect(42,MONTAGE,(c,p)=>{const k=phase(p,.06,.86),s=1+.59*ramp(k),dx=97*S(k),dy=-39*S(k+.06);c.save();c.translate(X+dx,Y+dy);c.scale(s,s);for(let i=-4;i<=4;i++){line(c,[[i*85,-173],[i*85,174]],lilac,1);line(c,[[-335,i*42],[335,i*42]],lilac,1);}specimen(c,2,0,0,1,ice);c.restore();});
layerEffect(43,MONTAGE,(c,p)=>{const cards=Array.from({length:5},(_,i)=>{const a=i*TAU/5+p*TAU;return {i,a,z:Math.cos(a)};});cards.sort((a,b)=>a.z-b.z);for(const {i,a,z} of cards){const s=.36+.32*(1+z)/2,x=X+258*Math.sin(a),y=Y-45*(1-z);specimen(c,i,x,y,s,[yellow,pink,ice][i%3],.22*Math.sin(a),.63+.37*(1+z)/2);}});
layerEffect(47,MONTAGE,(c,p)=>{const q=phase(p,.05,.9),w=ramp(q);for(let i=0;i<40;i++){const y=Y-109+i*5.6,k=17*w*S(p+i*.042);c.save();c.translate(k,0);rectMask(c,X-203,y,406,5.84,()=>{specimen(c,1,X,Y,1,yellow,0,1-q);specimen(c,2,X,Y,1,ice,0,q);});c.restore();}});
layerEffect(48,LIGHT,(c,p)=>{const q=phase(p,.17,.77),h=ramp(q),k=h*13;stampPiece(c,q<.51?'樣片':'定稿',{blur:k,sx:1+h*.48,sy:1+h*.48,col:q<.51?yellow:ice,opacity:1-.52*h});const x=X+220*S(p-.26);const flare=c.createRadialGradient(x,Y,12,x,Y,210);flare.addColorStop(0,'rgba(255,248,237,'+(h*.82)+')');flare.addColorStop(1,'rgba(255,248,237,0)');c.fillStyle=flare;c.fillRect(0,0,W,H);});
layerEffect(51,NATURE,(c,p)=>{const q=phase(p,.1,.47)*(1-phase(p,.55,.95)),mx=X+104*S(p),my=Y+52*S(p+.16);for(let i=0;i<100;i++){const [a,b,z,s]=P[i],x=X+(a-.5)*570,y=Y+(b-.5)*290,d=(.24+.62*z)*q;const push=p>.51?-.69:1;const xx=x+(mx-x)*d*push,yy=y+(my-y)*d*push;dot(c,xx,yy,1.9+s*3,z>.46?ice:yellow);}circle(c,mx,my,16,pink,2);text(c,p>.51?'反斥':'吸引',X,Y+169,24,white);});
layerEffect(52,NATURE,(c,p)=>{const q=phase(p,.06,.95),curve=a=>[X-257+514*a,Y+83*S(a*.76+.14)];const seq=Array.from({length:78},(_,i)=>curve(q*i/77));line(c,seq,ice,4);for(let i=0;i<28;i++){const u=i/28;if(u>q)break;const [x,y]=curve(u),s=phase(q,u,u+.14),w=10+22*rand(i);line(c,[[x,y],[x+11*s,y-32*s],[x+w*s,y-48*s]],pink,2.7);dot(c,x+w*s,y-48*s,4*s,yellow);}orb(c,...curve(q),9,white);});
const reactionCache=(()=>{const w=52,h=31,n=w*h,frames=[];let u=new Float32Array(n).fill(1),v=new Float32Array(n).fill(0),a=new Float32Array(n),b=new Float32Array(n);
for(let i=0;i<10;i++){const x=3+Math.floor(rand(i+90)*(w-7)),y=3+Math.floor(rand(i+125)*(h-7));for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){const z=(x+dx)+(y+dy)*w;u[z]=.48;v[z]=.32+.11*rand(z);}}
for(let j=0;j<81;j++){if(j%3===0)frames.push(Float32Array.from(v));for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,L=y*w+(x+w-1)%w,R=y*w+(x+1)%w,T=(y+h-1)%h*w+x,B=(y+1)%h*w+x,uvv=u[i]*v[i]*v[i];a[i]=u[i]+.18*(u[L]+u[R]+u[T]+u[B]-4*u[i])-uvv+.044*(1-u[i]);b[i]=v[i]+.088*(v[L]+v[R]+v[T]+v[B]-4*v[i])+uvv-(.044+.060)*v[i];}[u,a]=[a,u];[v,b]=[b,v];}
return {w,h,frames};})();
layerEffect(53,NATURE,(c,p)=>{const {w,h,frames}=reactionCache,n=Math.min(frames.length-1,Math.floor(p*frames.length)),f=frames[n],ww=10,hh=9;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=f[y*w+x];c.fillStyle=v>.29?yellow:v>.17?pink:v>.077?'#513699':ink;c.fillRect(X-w*ww/2+x*ww,Y-h*hh/2+y*hh,ww+.3,hh+.3);}label(c,'反應擴散  /  '+n,189,408,lilac);});
layerEffect(56,LIGHT,(c,p,t)=>{const plate=document.createElement('canvas');plate.width=W;plate.height=H;const ctx=plate.getContext('2d');text(ctx,t,X,Y,151,white);ctx.globalCompositeOperation='source-in';rr(ctx,0,0,W,H,0,'#281743');for(let i=0;i<35;i++){const y=Y-111+i*7;const g=ctx.createLinearGradient(X-305+123*S(p+i*.033),0,X+284,0);g.addColorStop(0,'#3d226c');g.addColorStop(.27,pink);g.addColorStop(.5,ice);g.addColorStop(.62,yellow);g.addColorStop(1,'#37205f');ctx.fillStyle=g;ctx.fillRect(X-350,y,700,7.4);}c.drawImage(plate,0,0);text(c,t,X,Y,151,ice,{stroke:1.4});});
/* Individually composed autoplay specimens, using the press-workshop visual system. */
const revealLine=(c,points,p,color,w)=>{
  const n=(points.length-1)*clamp(p),j=Math.floor(n);
  const pts=points.slice(0,j+1);
  if(j+1<points.length)pts.push([mix(points[j][0],points[j+1][0],n-j),mix(points[j][1],points[j+1][1],n-j)]);
  if(pts.length>1)line(c,pts,color,w);
  return pts.at(-1);
};
effectV1(82,MOVE,(c,p)=>{for(let y=-3;y<=3;y++)for(let x=-5;x<=5;x++){const d=Math.hypot(x*.88,y),a=.44+.56*(.5+.5*S(p-d*.12))**2,s=28*a;rr(c,X+x*49-s/2,Y+y*44-s/2,s,s,4,d<2?pink:d<4?ice:yellow);}});
effectV1(88,TYP,(c,p,t)=>{text(c,t,X,Y,103,yellow);const ring=Array.from({length:81},(_,j)=>{const a=j*TAU/80+.43,r=1+.034*S(j/80,5);return [X+r*264*Math.cos(a),Y+r*92*Math.sin(a)];});revealLine(c,ring,phase(p,.08,.64),ice,5);revealLine(c,[[X-188,Y+68],[X-48,Y+64],[X+29,Y+69],[X+189,Y+60]],phase(p,.65,.91),pink,6);});
effectV1(106,LIGHT,(c,p)=>{c.fillStyle='#10163d';c.fillRect(0,0,W,H);c.globalCompositeOperation='screen';for(let i=0;i<6;i++){const x=X+245*S(p+i*.18),y=Y+115*S(p+i*.17+.17),r=130+i*18,g=c.createRadialGradient(x,y,12,x,y,r);g.addColorStop(0,['#56af99a0','#9460c88a','#5c96dd9c'][i%3]);g.addColorStop(.5,['#56af9940','#9460c852','#5c96dd5b'][i%3]);g.addColorStop(1,'#00000000');c.fillStyle=g;c.fillRect(0,0,W,H);}c.globalCompositeOperation='source-over';});
effectV1(126,TYP,(c,p)=>{const copy=['刀痕落在紙上','濃墨透過細孔','每一張皆為試印','自然留下手感'];copy.forEach((row,i)=>{const q=phase(p,.06+i*.14,.31+i*.14);text(c,row,X,Y+(i-1.5)*61,42,i%2?ice:yellow,{a:q,blur:8*(1-q),y:0});});});
effectV1(129,MONTAGE,(c,p)=>{for(let i=0;i<4;i++){const x=X+(i-1.5)*172,y=Y+(i%2?28:-30),a=phase(p,i*.19+.03,i*.19+.19);if(i>0){const start=[x-109,Y+(i%2?-30:28)],end=[x-60,y];revealLine(c,[start,[start[0]+16,start[1]],[end[0]-16,end[1]],end],phase(p,i*.19-.12,i*.19+.02),ice,4);}if(a>0){paper(c,x,y+32*(1-a),120,103,i%2?ice:yellow,a);text(c,['刻','沾','拓','晾'][i],x,y+32*(1-a),49,ink,{a});}}});
effectV1(134,TYP,(c,p)=>{const p0=phase(p,.02,.73),p1=phase(p,.74,.94);const curves=Array.from({length:121},(_,i)=>{const u=i/120;return [178+522*u,Y-58*S(u*3.25)*Math.sin(PI*u)+27*S(u*7.5)*Math.sin(PI*u)];});const pt=revealLine(c,curves,p0,yellow,6);const under=revealLine(c,[[375,Y+61],[475,Y+54],[577,Y+47],[704,Y+36]],p1,ice,4);if(p<.94)dot(c,...(p1>0?under:pt),8,pink);});
effectV1(135,TYP,(c,p)=>{const strokes=[[[358,175],[522,175],[572,206],[547,258],[333,258],[308,205],[358,175]],[[333,258],[333,307],[547,307],[547,258]],[[352,219],[529,219]],[[392,195],[413,230],[453,230],[477,195]],[[367,307],[367,331],[514,331],[514,307]]];strokes.forEach((pts,i)=>revealLine(c,pts,phase(p,.06+i*.12,.22+i*.12),i%2?ice:lilac,5));c.globalAlpha=.3*phase(p,.72,.98);poly(c,strokes[0],pink);c.globalAlpha=1;});
effectV1(137,UI,(c,p)=>{const coords=[[133,268],[291,184],[457,269],[617,183],[752,253]];for(let i=0;i<coords.length-1;i++){const l=[coords[i],coords[i+1]];c.save();c.setLineDash([9,11]);c.lineDashOffset=-p*80;line(c,l,lilac,3);c.restore();const z=(p*2+i*.21)%1;dot(c,mix(l[0][0],l[1][0],z),mix(l[0][1],l[1][1],z),6,yellow);}coords.forEach(([x,y],i)=>{circle(c,x,y,17,ice,3);dot(c,x,y,7,i%2?pink:ice);});});
effectV1(138,NATURE,(c,p)=>{for(let l=0;l<4;l++){const y=Y+37*l,n=[ice,'#7a57b7','#b17dac',pink][l],a=25-3*l,pts=Array.from({length:128},(_,i)=>{const x=i*W/127;return [x,y+a*S(i/67+p*(l+1)*.55)+.43*a*S(i/39-p*.5)];});poly(c,[...pts,[W,H],[0,H]],n);}});
effectV1(187,MONTAGE,(c,p)=>{const layers=[{x:X-110,y:Y+7,a:-.14,color:ice,g:'山'},{x:X+75,y:Y-19,a:.20,color:pink,g:'印'},{x:X+121,y:Y+85,a:-.18,color:yellow,g:'帖'}];layers.forEach((row,i)=>{const t=phase(p,.08+i*.18,.33+i*.18);c.save();c.translate(row.x,row.y-54*(1-t));c.rotate(row.a+.25*(1-t));c.scale(.84+.16*t,.84+.16*t);c.globalAlpha=t;paper(c,0,0,154,160,row.color);text(c,row.g,0,14,86,ink);c.restore();});const a=phase(p,.63,.87);c.save();c.translate(X,Y-121);c.rotate(-.089);c.globalAlpha=a;rr(c,-113,-20,226,40,4,'#f4e3ac');text(c,'版房剪貼簿',0,2,23,ink);c.restore();});
effectV1(188,TYP,(c,p,t)=>{const q=phase(p,.09,.79),d=1-q;rectMask(c,75,Y-88,W-150,88,()=>text(c,t,X-330*d,Y,126,ice,{a:q}));rectMask(c,75,Y,W-150,87,()=>text(c,t,X+330*d,Y,126,q>.965?ice:yellow,{a:q}));if(q<.97)line(c,[[X-260,Y],[X+260,Y]],lilac,1);});
effectV1(193,UI,(c,p)=>{for(let i=0;i<25;i++){const x=X+(i-12)*22,ph=p*(2+i%4)+rand(i)*4,v=.24+.76*Math.abs(.62*S(ph)+.38*S(ph-i*.14,2)),h=17+v*149;rr(c,x-7,Y-h/2,14,h,6,[ice,'#72a7df',lilac,pink,yellow][Math.floor(i/5)]);}});
effectV1(224,NATURE,(c,p)=>{for(let i=0;i<23;i++){const [a,b,d,e]=P[i],u=(p*.72+b)%1,x=105+a*670+20*S(u+i*.19),y=mix(419,73,u),r=11+38*d,g=c.createRadialGradient(x,y,r*.12,x,y,r);g.addColorStop(0,['#eb6cbca0','#73e7c6aa','#f4e795ab'][i%3]);g.addColorStop(1,'#00000000');c.globalAlpha=ramp(u)*(.5+e*.5);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}c.globalAlpha=1;});
effectV1(227,LIGHT,(c,p,t)=>{for(let i=0;i<21;i++){const a=p*TAU/7+i*TAU/21,w=.03+.052*rand(i),r=173+rand(25+i)*90,x=X+r*Math.cos(a),y=Y+r*Math.sin(a),g=c.createLinearGradient(X,Y,x,y);g.addColorStop(0,i%2?'#f4f48ea2':'#97e5e8a3');g.addColorStop(1,'#00000000');poly(c,[[X,Y],[X+r*Math.cos(a-w),Y+r*Math.sin(a-w)],[X+r*Math.cos(a+w),Y+r*Math.sin(a+w)]],g);}text(c,t,X,Y,111,yellow,{stroke:1.5});text(c,t,X,Y,110,white,{a:.94});});
effectV1(327,UI,(c,p)=>{const v=Array.from({length:7},(_,i)=>[X+124*Math.cos(i*TAU/6),Y+124*Math.sin(i*TAU/6)]);revealLine(c,v,phase(p,.05,.57),ice,6);const q=phase(p,.50,.78);if(q>0){const rr=44+51*(1-q);poly(c,Array.from({length:10},(_,i)=>{const a=i*TAU/10-PI/2,r=i%2?rr*.46:rr;return [X+r*Math.cos(a),Y+r*Math.sin(a)];}),yellow,ink,3);}for(let i=0;i<9;i++){const a=i*TAU/9,z=ramp(phase(p,.71,.99));if(z>.001)line(c,[[X+142*Math.cos(a),Y+142*Math.sin(a)],[X+(142+38*z)*Math.cos(a),Y+(142+38*z)*Math.sin(a)]],pink,4);}});

let swatches=[yellow,ice,pink,lilac];
const rawPrint=(c,cx,cy,w,h,col,letter)=>{rr(c,cx-w/2,cy-h/2,w,h,8,col);for(let j=0;j<5;j++){const yy=cy-h*.4+j*h*.17;line(c,[[cx-w*.37,yy],[cx+w*.35,yy+h*.02]],'#25156d35',2);}text(c,letter,cx,cy,h*.49,ink);};
effectV1(83,TYP,(c,p)=>{text(c,'今日試印：',X-167,Y,70,white);const n=Math.floor(p*3)%3,q=(p*3)%1;rectMask(c,X-11,Y-42,279,84,()=>{text(c,['蜡刻','套色','拓版'][n],X+113,Y-71*ease(q),70,ice);text(c,['套色','拓版','蜡刻'][n],X+113,Y+71*(1-ease(q)),70,yellow);});});
effectV1(98,MONTAGE,(c,p)=>{for(let i=0;i<5;i++){const q=phase(p,.06+i*.073,.34+i*.073)*(1-phase(p,.81-i*.023,.99-i*.023));const a=(i-2)*.21*q,x=X+(i-2)*91*q,y=Y+(i-2)**2*10+270*(1-q);c.save();c.translate(x,y);c.rotate(a);rawPrint(c,0,0,135,167,swatches[i%4],'木版墨紙彩'[i]);c.restore();}});
effectV1(104,MONTAGE,(c,p)=>{for(let i=0;i<9;i++){const x=X+(i%3-1)*180,y=Y+(Math.floor(i/3)-1)*110,delay=(i%3+Math.floor(i/3))*.09,q=phase(p,.03+delay,.27+delay)*(1-phase(p,.84+delay*.16,1));c.save();c.globalAlpha=q;c.filter='blur('+(1-q)*11+'px)';rawPrint(c,x,y+45*(1-q),149,85,swatches[i%4],String(i+1));c.restore();}});
effectV1(114,UI,(c,p)=>{const a=phase(p,.46,.75);paper(c,X,Y,480,230,'#422972');for(let i=0;i<5;i++){const y=Y-72+i*34,w=[180,132,204,156,101][i];rr(c,X-165,y,w,14,7,'#785fb4');const h=116+647*phase(p,.02,.56),g=c.createLinearGradient(h-110,0,h+110,0);g.addColorStop(0,'#ffffff00');g.addColorStop(.5,'#e9deffaa');g.addColorStop(1,'#ffffff00');rr(c,X-165,y,w,14,7,g);}c.globalAlpha=a;rawPrint(c,X,Y,458,208,ice,'校樣');c.globalAlpha=1;});
effectV1(115,LIGHT,(c,p)=>{const u=phase(p,.08,.83),z=1+.45*(1-u);rectMask(c,X-272,Y+151-302*u,544,302*u,()=>{c.save();c.translate(X,Y);c.scale(z,z);rawPrint(c,0,0,548,302,pink,'套版');c.restore();});});
effectV1(118,UI,(c,p)=>{for(let i=0;i<3;i++){const t=phase(p,.08+i*.13,.30+i*.13),f=phase(p,.62+i*.10,.86+i*.06);c.save();c.globalAlpha=t*(1-f);const x=X+134+210*(1-t)+130*f,y=Y+111-i*60+22*(1-t);rr(c,x-160,y-25,320,51,9,swatches[i]);text(c,['收到新樣','校色完成','樣張已儲存'][i],x,y,25,ink);c.restore();}});
effectV1(128,MONTAGE,(c,p)=>{const cards=[[X-206,Y-112,224,89,'標'],[X+111,Y-112,380,89,'版房'],[X-116,Y+40,404,151,'紙'],[X+212,Y+40,199,151,'墨']];cards.forEach(([x,y,w,h,t],i)=>{const q=phase(p,.06+i*.16,.36+i*.16);c.save();c.globalAlpha=q;rawPrint(c,x-43*(1-q),y+41*(1-q),w,h,swatches[i],t);c.restore();});});
effectV1(130,UI,(c,p)=>{const q=phase(p,.06,.45);text(c,'試印準備就緒',X,Y-68+30*(1-q),60,yellow,{a:q});const h=phase(p,.46,.71),a=phase(p,.67,.99);c.save();c.globalAlpha=h;if(a>0&&a<1){c.globalAlpha=(1-a)*.55;rr(c,X-89-36*a,Y+27-18*a,178+72*a,58+36*a,23+13*a,ice);c.globalAlpha=h;}rr(c,X-89,Y+27,178,58,23,pink);text(c,'開始套印',X,Y+56,28,ink);c.restore();});
effectV1(131,LIGHT,(c,p)=>{const u=phase(p,.1,.85),x=X-284+568*u;rectMask(c,X-284,Y-138,568,276,()=>{rawPrint(c,X,Y,568,276,'#7e62aa','山');rectMask(c,X-284,Y-138,Math.max(0,568*u-26),276,()=>rawPrint(c,X,Y,568,276,ice,'山'));c.globalAlpha=.8*Math.sin(PI*u);const g=c.createLinearGradient(x-30,0,x+30,0);g.addColorStop(0,'#a4e8e800');g.addColorStop(.49,'#eafffcba');g.addColorStop(1,'#f3ffad00');rr(c,x-30,Y-138,60,276,0,g);c.globalAlpha=1;});});
effectV1(143,UI,(c,p)=>{rawPrint(c,X,Y,620,330,ice,'版');const q=phase(p,.07,.49)*(1-phase(p,.78,.99));c.globalAlpha=q*.61;c.fillStyle='#120b30';c.fillRect(0,0,W,H);c.globalAlpha=1;const y=H+28-232*q+13*ramp(q);rr(c,X-269,y,538,264,19,pink);for(let k=0;k<3;k++){rr(c,X-195,y+55+k*49,391,38,7,'#f8e6e8');text(c,['開新樣張','查看墨色','收藏此版'][k],X,y+73+k*49,25,ink);}});
effectV1(150,MOVE,(c,p)=>{const q=phase(p,.05,.35),inward=phase(p,.54,.85),end=phase(p,.67,.93);text(c,'手工版房',X,Y-56*(1-end),71,ice,{a:end});const s=(.18+q*1.13+.12*ramp(phase(p,.21,.58)))*(.95+inward*8);c.save();c.globalAlpha=1-end;c.translate(X,Y);c.scale(s,s);dot(c,0,0,68,yellow);text(c,'版',0,4,57,ink);c.restore();});
effectV1(175,TYP,(c,p)=>{const a='甲乙丙墨版壓印紙';for(let i=0;i<15;i++){const x=87+i*50,s=rand(i+40),y=(660*p*(.5+s)+i*108)%640-70;for(let t=0;t<7;t++){const yy=y-t*28;if(yy>44&&yy<446)text(c,a[(i+t+Math.floor(p*17))%a.length],x,yy,27,t===0?yellow:ice,{a:.94/(t+1)});}}});
effectV1(184,MONTAGE,(c,p)=>{const a=phase(p,.05,.37),b=phase(p,.65,.97);c.save();c.filter='blur('+((1-a)*21+b*24)+'px)';rawPrint(c,X-674*(1-a)+666*b,Y,445,239,pink,'風景');c.restore();});
effectV1(185,TYP,(c,p,t)=>perChar(c,p,t,i=>{const q=phase(p,.07+i*.078,.34+i*.078);return{r:-PI*(1-q),sx:.12+.88*q,sy:.12+.88*q,y:30*(1-q),a:q,col:swatches[i%4]};}));
effectV1(186,LIGHT,(c,p,t)=>{const step=Math.floor(p*39),a=p>.49?1:(rand(step+41)>.31?1:.16);c.save();c.shadowColor=pink;c.shadowBlur=25*a;text(c,t,X,Y,123,pink,{a,stroke:4});text(c,t,X,Y,123,white,{a:a*.61,stroke:1});c.restore();});
effectV1(190,MOVE,(c,p,t)=>{const a=phase(p,.04,.45),b=phase(p,.73,.99);text(c,t,X-(1-a)*646+b*622,Y+(1-a)*95-b*78,120,yellow,{r:-.27*(1-a)+.12*b,a:1-b*.9});});
effectV1(191,MONTAGE,(c,p)=>{rectMask(c,X-279,Y-144,558,288,()=>{const s=1.01+.25*phase(p,0,1);c.save();c.translate(X-31*p,Y-12*p);c.scale(s,s);rr(c,-291,-151,582,302,0,'#326874');poly(c,[[-290,81],[-158,-29],[-62,17],[81,-75],[282,99],[282,159],[-290,159]],ice);poly(c,[[-291,96],[-168,18],[-32,117],[116,-11],[282,99],[282,159],[-291,159]],'#5c4f8d');dot(c,140,-62,31,yellow);c.restore();});});
effectV1(192,UI,(c,p)=>{const a=phase(p,.04,.25),b=phase(p,.23,.47),cc=phase(p,.47,.66),j=phase(p,.64,.94),x=X-105*j;revealLine(c,Array.from({length:55},(_,i)=>[x+75*Math.sin(i*TAU/54),Y-75*Math.cos(i*TAU/54)]),a,ice,6);revealLine(c,[[x-55,Y-54],[x+53,Y-54],[x+53,Y+54],[x-55,Y+54],[x-55,Y-54]],b,yellow,5);dot(c,x,Y,cc*18,pink);text(c,'煩躁胖子',X+114+99*(1-j),Y,59,white,{a:j});});
effectV1(194,LIGHT,(c,p)=>{const pts=Array.from({length:201},(_,i)=>[X+(i/200-.5)*650,Y+78*S(i/133)+21*S(i/60)]);c.save();for(let i=1;i<pts.length;i++){const g=(i/200+p)%1;line(c,[pts[i-1],pts[i]],'hsl('+Math.round(159+168*g)+' 85% 68%)',5);}c.shadowColor=yellow;c.shadowBlur=14;dot(c,...pts[Math.floor(p*200)],9,yellow);c.restore();});
effectV1(195,UI,(c,p)=>{const h=out(p);circle(c,X,Y,124,ice,4);mask(c,()=>c.arc(X,Y,121,0,TAU),()=>{const pts=Array.from({length:70},(_,i)=>[X-127+i*254/69,Y+123-246*h+9*S(i/35+p*2)]);poly(c,[...pts,[X+131,Y+126],[X-132,Y+126]],ice);});text(c,Math.round(h*100)+'%',X,Y,60,h>.54?ink:yellow);});
effectV1(200,UI,(c,p)=>{for(let i=0;i<3;i++){const q=(p*1.7+i*.23)%1,x=X+(i-1)*142,y=Y-71*ramp(q);c.save();c.translate(x,y);c.rotate(PI*q);if(i===0)dot(c,0,0,36,ice);if(i===1)rr(c,-34,-34,68,68,6,pink);if(i===2)poly(c,[[-39,26],[0,-39],[39,26]],yellow);c.restore();}});
effectV1(201,TYP,(c,p,t)=>{for(let i=0;i<31;i++){const y=Y-105+i*7,w=S(i*.082+p*1.6);rectMask(c,80,y,W-160,7.22,()=>{text(c,t,X+w*19,Y+4*S(p+i*.033),128,i%4===0?ice:yellow);});}});
effectV1(219,MONTAGE,(c,p)=>{for(let col=0;col<4;col++){let y=79;for(let row=0;row<3;row++){const i=col*3+row,h=71+63*rand(i+17),q=phase(p,.02+row*.18+col*.04,.25+row*.18+col*.04);if(q>0){c.save();c.globalAlpha=q;c.translate(X+(col-1.5)*144,y+h/2-48*(1-q));c.rotate(.23*(1-q)*(col%2?1:-1));rawPrint(c,0,0,129,h,swatches[i%4],['刻','壓','印','紙'][i%4]);c.restore();}y+=h+9;}}});
effectV1(222,LIGHT,(c,p)=>{const x=X+239*S(p),y=Y+138*S(p+.23),g=c.createLinearGradient(x-311,13,x+392,H-y*.1);g.addColorStop(0,'#33214f');g.addColorStop(.39,'#875dc1');g.addColorStop(.76,'#b66189');g.addColorStop(1,'#4e9bab');c.fillStyle=g;c.fillRect(0,0,W,H);c.globalAlpha=.18;for(let i=0;i<480;i++){const t=Math.floor(p*47);dot(c,rand(i+t*441)*W,rand(i*3+t)*H,.4+3*rand(i+t),i%2?white:ink);}c.globalAlpha=1;});
effectV1(223,NATURE,(c,p)=>{rr(c,0,0,W,H,0,'#241451');const horizon=Y+29;rectMask(c,0,0,W,horizon,()=>{for(let i=0;i<14;i++){const y=Y-154+i*14,a=y-(Y-49),bound=Math.sqrt(Math.max(0,109*109-a*a));line(c,[[X-bound,y],[X+bound,y]],i<6?yellow:pink,Math.max(2,10-i*.5));}});for(let i=0;i<19;i++){const z=(i+p)/19,y=horizon+H*.49*z*z;line(c,[[0,y],[W,y]],lilac,1+z);}for(let i=-10;i<=10;i++)line(c,[[X+i*15,horizon],[X+i*91,H]],'#b675e6',1.6);});
effectV1(231,NATURE,(c,p)=>{for(let i=0;i<21;i++){const x=86+rand(i+73)*708+29*S(p+i*.16),y=69+rand(i+29)*352+26*S(p+i*.27),r=8+18*rand(i);c.save();c.translate(x,y);c.rotate(p*TAU*.6+i);c.globalAlpha=.45+.35*rand(i+32);if(i%4===0)dot(c,0,0,r,ice);if(i%4===1)rr(c,-r,-r,2*r,2*r,3,pink);if(i%4===2)poly(c,[[0,-r],[-r,r],[r,r]],yellow);if(i%4===3)circle(c,0,0,r,lilac,3);c.restore();}});
effectV1(293,TYP,(c,p,t)=>perChar(c,p,t,i=>{const q=.5+.5*S(p-i*.14);return{weight:100+100*Math.round(q*8),sx:.86+.30*q,stroke:q>.64?1.8:0,col:i%2?ice:yellow};}));
effectV1(295,TYP,(c,p,t)=>{const a=document.createElement('canvas');a.width=W;a.height=H;const ac=a.getContext('2d');text(ac,t,X,Y,176,white);ac.globalCompositeOperation='source-atop';const x=64*S(p),y=40*S(p+.22);rr(ac,0,0,W,H,0,'#e3b3b0');poly(ac,[[0,265+y],[152+x,169],[277+x,250],[415+x,133],[619+x,225],[W,166],[W,H],[0,H]],ice);poly(ac,[[0,350],[165+x,248],[395+x,326+y],[509+x,229],[W,315],[W,H],[0,H]],'#4d8b9d');dot(ac,X+201+x,Y-105+y,58,yellow);c.drawImage(a,0,0);});
effectV1(326,NATURE,(c,p)=>{const shape=(dx,dy,scale)=>Array.from({length:101},(_,i)=>{const a=i*TAU/100,r=100+18*Math.sin(a*3+p*TAU)+12*Math.sin(a*5-p*TAU);return [X+dx+scale*r*1.6*Math.cos(a),Y+dy+scale*r*Math.sin(a)];});poly(c,shape(19,20,1.04),'#2d175f');poly(c,shape(0,0,1),pink);});
effectV1(328,UI,(c,p)=>{const pts=Array.from({length:156},(_,i)=>{const x=i/155,z=(x*3.5)%1,sharp=Math.max(0,1-Math.abs(z-.47)*19),neg=Math.max(0,1-Math.abs(z-.55)*19);return [136+x*604,Y-75*sharp+37*neg-9*Math.sin(z*TAU*2)];});line(c,pts,'#7459a4',1);const tip=revealLine(c,pts,p,ice,4);c.save();c.shadowColor=ice;c.shadowBlur=19;dot(c,...tip,9,yellow);c.restore();label(c,'脈搏 '+Math.round(73+7*Math.abs(S(p,4)))+' BPM',141,Y+111,white);});
effectV1(329,NATURE,(c,p)=>{const trunk=[[X,Y+153],[X-17,Y+76],[X+8,Y+11],[X-18,Y-64],[X+6,Y-149]];revealLine(c,trunk,phase(p,.05,.52),yellow,12);for(let i=0;i<7;i++){const d=i%2?1:-1,b=trunk[1+i%3],x=b[0]+d*(93+32*rand(i)),y=b[1]-50-41*rand(i+3),q=phase(p,.31+i*.04,.58+i*.04);revealLine(c,[b,[b[0]+d*38,b[1]-31],[x,y]],q,ice,6);const leaf=phase(p,.60+i*.034,.74+i*.034);for(let k=0;k<4;k++)dot(c,x+d*(6+k*9),y-(k%2?24:4),leaf*(7+4*rand(k+i)),swatches[(i+k)%4]);}});
effectV1(330,UI,(c,p)=>{const gears=[[X-137,Y-19,79,16,1],[X-11,Y-19,52,11,-16/11],[X+110,Y-19,74,15,16/15]];gears.forEach(([x,y,r,teeth,rate],j)=>{const phi=TAU*p*rate+(j===1?.12:0);const pts=Array.from({length:teeth*4},(_,i)=>{const a=i*TAU/(teeth*4)+phi,s=r+(i%4===1||i%4===2?9:-3);return [x+s*Math.cos(a),y+s*Math.sin(a)];});poly(c,pts,swatches[j],ink,3);dot(c,x,y,r*.37,ink);dot(c,x,y,r*.15,swatches[(j+1)%4]);});});

const glyphChip=(c,x,y,t,bg=yellow,fg=ink,w=168,h=62)=>{rr(c,x-w/2,y-h/2,w,h,13,bg);text(c,t,x,y+1,27,fg);};
effectV1(96,MOVE,(c,p,t)=>{text(c,t,X,Y,117,yellow);const route=q=>[X+277*S(q),Y+125*S(q*2+.08)];for(let i=9;i>0;i--){const [x,y]=route(p-i*.016);dot(c,x,y,2+10*(1-i/10),ice);}const [x,y]=route(p);c.save();c.globalCompositeOperation='difference';dot(c,x,y,29,white);c.restore();});
effectV1(105,MONTAGE,(c,p)=>{const dx=83*S(p),dy=37*S(p+.12),x=X+dx*.19,y=Y+dy*.24;c.save();c.translate(x,y);c.transform(1,dx*.0018,dy*-.002,1,0,0);rr(c,-252,-146,504,293,14,'#603b80');rectMask(c,-244,-138,488,275,()=>{rawPrint(c,dx*.39,dy*.61,534,287,pink,'版');poly(c,[[-240,84],[-93+dx,18],[27,-23+dy],[249,71],[252,145],[-248,145]],ice);const g=c.createLinearGradient(dx-152,-102,dx+98,102);g.addColorStop(0,'#ffffff00');g.addColorStop(.49,'#ffffff70');g.addColorStop(1,'#ffffff00');rr(c,-241,-139,482,283,0,g);glyphChip(c,0,148-47*ramp(p),'雕版的反光',ink,white,227,38);});c.restore();});
effectV1(109,LIGHT,(c,p)=>{const q=phase(p,.14,.66),dy=14*ramp(q),x=X-135+294*q;glyphChip(c,X,Y-dy,'拓印按鈕',yellow,ink,272,82);mask(c,()=>c.roundRect(X-136,Y-41-dy,272,82,14),()=>{const g=c.createLinearGradient(x-67,Y-38,x+45,Y+32);g.addColorStop(0,'#ffffff00');g.addColorStop(.49,'#ffffffb6');g.addColorStop(1,'#ffffff00');poly(c,[[x-53,Y-55-dy],[x+26,Y-55-dy],[x+60,Y+47-dy],[x-20,Y+47-dy]],g);});});
effectV1(110,LIGHT,(c,p)=>{const ang=p*TAU;const x=X+143*Math.cos(ang),y=Y+47*Math.sin(ang);const g=c.createLinearGradient(x,y,2*X-x,2*Y-y);g.addColorStop(0,yellow);g.addColorStop(.47,pink);g.addColorStop(1,ice);c.save();c.shadowColor=pink;c.shadowBlur=16+10*ramp(p);rr(c,X-143,Y-50,286,100,26,g);c.restore();glyphChip(c,X,Y,'流動邊線',ink,white,274,87);});
effectV1(119,UI,(c,p)=>{rawPrint(c,X,Y,486,267,ice,'印');const x=X-312+p*624,y=Y-53+41*S(p),r=6+36*phase(p,.13,.42)*(1-phase(p,.70,.91));dot(c,x,y,r,ink);if(r>22)text(c,'查看',x,y,15,yellow);});
effectV1(120,MONTAGE,(c,p)=>{const q=Math.min(2,Math.floor(p*3)),u=p%(.33333),x=X+133+82*S(p),y=Y-41+68*S(p+.13);['朱墨試印','靛青拓色','紙纖觀察'].forEach((a,i)=>glyphChip(c,X-208,Y+(i-1)*57,a,i===q?yellow:ink,i===q?ink:white,187,49));c.save();c.translate(x,y);c.rotate(.24*S(p));c.globalAlpha=Math.min(1,u*17+.25);rawPrint(c,0,0,225,165,swatches[q],'色紙拓'[q]);c.restore();});
effectV1(121,MOVE,(c,p)=>{const path=q=>[X+269*S(q*.83-.13),Y+114*S(q*1.32+.28)];let pt=path(p);for(let i=1;i<=26;i++){const tp=path(p-i*.012),a=1-i/27;c.globalAlpha=a;line(c,[pt,tp],i<8?yellow:ice,1+10*a);pt=tp;}c.globalAlpha=1;dot(c,...path(p),11,pink);});
effectV1(123,TYP,(c,p)=>{const x=X+218*S(p),y=Y+99*S(p+.16);glyphArc(c,'煩躁胖子印刷樣張',15,p*TAU,x,y,76,76,ice);dot(c,x,y,6,yellow);});
effectV1(136,UI,(c,p)=>{const y=-23*ramp(p),pts=[[X-68,Y+28+y],[X-43,Y-57+y],[X+54,Y-57+y],[X+77,Y+29+y],[X-68,Y+28+y]];line(c,pts,'#7057af',4);revealLine(c,pts,phase(p,.06,.63),ice,7);revealLine(c,[[X-24,Y+8+y],[X+19,Y+8+y],[X+25,Y-22+y]],phase(p,.52,.82),yellow,6);});
effectV1(172,NATURE,(c,p)=>{const a=phase(p,.41,.73);for(let i=0;i<85;i++){const [r,k,v]=P[i],ang=k*TAU,u=(r+p*(.52+a*.38))%1,d=u*493,h=d*(.04+.12*v)*(.4+a),pt=[X+d*Math.cos(ang),Y+d*Math.sin(ang)];line(c,[pt,[pt[0]-h*Math.cos(ang),pt[1]-h*Math.sin(ang)]],i%4?ice:yellow,1+u*2);}});
effectV1(173,NATURE,(c,p)=>{const px=X+208*S(p),py=Y+108*S(p+.3);for(let i=0;i<720;i++){const [a,b,d]=P[i%200],s=i/720,x=(a*W+s*193+p*181)%W,y=(b*H+s*251)%H,z=Math.exp(-((x-px)**2+(y-py)**2)/15000),v=.49*S(x/440+y/390+p)+z*Math.atan2(y-py,x-px),r=5+8*d;line(c,[[x,y],[x+r*Math.cos(v),y+r*Math.sin(v)]],z>.45?pink:(i%3?'#9789db':'#bddeed'),1);}});
effectV1(174,NATURE,(c,p)=>{const xg=X+195*S(p),yg=Y+73*S(p+.14);for(let i=0;i<41;i++){const [a,b,d,v]=P[i],x=(75+730*a+55*S(p+b))%W,y=(H*(b+p*(.28+.54*d)))%H,k=Math.exp(-((x-xg)**2+(y-yg)**2)/8000),r=7+11*v;c.save();c.translate(x+31*k*Math.sign(x-xg),y+15*k*Math.sign(y-yg));c.rotate(i+p*TAU);c.fillStyle=swatches[i%4];c.beginPath();c.ellipse(0,0,r,r*.46,0,0,TAU);c.fill();c.restore();}});
effectV1(178,MOVE,(c,p)=>{const a=X+245*S(p),b=Y+119*S(p+.15);for(let j=0;j<15;j++)for(let i=0;i<30;i++){const x=23+i*29,y=24+j*31,dx=x-a,dy=y-b,dist=Math.hypot(dx,dy),s=43*Math.max(0,1-dist/130);dot(c,x+s*dx/Math.max(3,dist),y+s*dy/Math.max(3,dist),2+s*.19,s>6?yellow:ice);}});
effectV1(181,NATURE,(c,p)=>{for(let j=0;j<3;j++){const q=(p*1.15+j*.32)%1,x=X+(j-1)*184,y=Y-64+31*j;if(q<.27){dot(c,x,mix(H-40,y,q/.27),7,yellow);continue;}const t=(q-.27)/.73;for(let i=0;i<38;i++){const a=TAU*i/38,b=50+92*rand(i+j*54),r=out(t)*b;c.globalAlpha=1-t;dot(c,x+r*Math.cos(a),y+r*Math.sin(a)+t*t*32,4*(1-t)+1,swatches[(i+j)%4]);}}c.globalAlpha=1;});
effectV1(202,MONTAGE,(c,p)=>{rawPrint(c,X,Y,526,297,p<.48?ice:pink,p<.48?'甲':'乙');for(let i=0;i<3;i++){const q=phase(p,.04+i*.07,.34+i*.04),f=phase(p,.56+i*.05,.84+i*.05),x=X-264+i*176;rr(c,x, Y-446+300*q+301*f,176,302,0,swatches[(i+1)%4]);}});
effectV1(203,UI,(c,p)=>{const q=phase(p,.08,.47)*(1-phase(p,.84,1));rawPrint(c,X,Y,634,329,ice,'活版');mask(c,()=>c.arc(X+252,Y-109,611*q,0,TAU),()=>{rr(c,X-317,Y-165,634,331,0,ink);for(let i=0;i<3;i++)text(c,['樣張','字體','紙材'][i],X,Y+(i-1)*73,52,swatches[i]);});dot(c,X+252,Y-109,25,pink);for(let i=0;i<3;i++){const a=(i-1)*q*.72,k=(i-1)*8*(1-q),dx=13*Math.cos(a),dy=13*Math.sin(a);if(i===1&&q>.4)continue;line(c,[[X+252-dx,Y-109+k-dy],[X+252+dx,Y-109+k+dy]],ink,3);}});
effectV1(204,MONTAGE,(c,p)=>{const q=phase(p,.07,.46)*(1-phase(p,.84,1));rr(c,90,77,700,336,12,'#352463');for(let i=0;i<5;i++)glyphChip(c,190,129+i*50,['試印','紙樣','顏色','裁切','收藏'][i],ice,ink,145,38);c.save();c.translate(X+224*q,Y);c.scale(1-.36*q,1-.36*q);rawPrint(c,0,0,695,338,pink,'版房');c.restore();});
effectV1(205,UI,(c,p)=>{const q=phase(p,.08,.53)*(1-phase(p,.79,1));c.save();c.filter='blur('+9*q+'px)';rawPrint(c,X,Y,620,328,yellow,'樣本');c.restore();c.globalAlpha=q*.5;c.fillStyle=ink;c.fillRect(0,0,W,H);c.globalAlpha=q;c.save();c.translate(X,Y+50*(1-q));c.scale(.72+.28*q,.72+.28*q);rawPrint(c,0,0,360,181,ice,'試印完成');c.restore();c.globalAlpha=1;});
effectV1(208,MONTAGE,(c,p)=>{const q=phase(p,.21,.79);for(let i=0;i<8;i++){const x=X+(i%4-1.5)*142,y=Y+(Math.floor(i/4)-.5)*110,keep=i%2===0,u=i/2;const a=keep?1:1-phase(q,.03,.51);c.save();c.globalAlpha=a;c.translate(keep?mix(x,X+(u-1.5)*142,phase(q,.17,1)):x,keep?mix(y,Y,phase(q,.17,1)):y);c.scale(a,a);rawPrint(c,0,0,124,88,swatches[i%4],'甲乙丙丁戊己庚辛'[i]);c.restore();}});
effectV1(212,MONTAGE,(c,p)=>{const tick=p*3,j=Math.floor(tick),f=ease(tick%1);for(let i=-2;i<3;i++){const u=i-f,depth=clamp(1-Math.abs(u)*.45);if(depth<=0)continue;c.save();c.globalAlpha=.3+.7*depth;c.translate(X+u*165,Y+31*(1-depth));c.scale(.57+.43*depth,.57+.43*depth);rawPrint(c,0,0,158,192,swatches[(i+j+8)%4],'墨版紙色'[(i+j+8)%4]);c.restore();}});
effectV1(217,MONTAGE,(c,p)=>{rectMask(c,65,102,750,277,()=>{for(let j=0;j<2;j++)for(let i=-3;i<7;i++)rawPrint(c,X+i*169+(j?1:-1)*p*338,Y+(j-.5)*135,154,112,swatches[(i+j+8)%4],'試印排紙'[(i+j+8)%4]);});});
effectV1(218,TYP,(c,p)=>{const a=Math.min(2,Math.floor(p*3)),v=(p*3)%1;orb(c,X-209,Y,34,swatches[a]);text(c,['一','二','三'][a],X-209,Y,32,ink);text(c,['紙會記住壓力','墨色靠手感定調','每次拓印都有差別'][a],X+79,Y-41*phase(v,.73,1),45,white,{a:phase(v,0,.26)*(1-phase(v,.82,1))});rr(c,X-233,Y+89,473,5,2,'#6954a5');rr(c,X-233,Y+89,473*v,5,2,ice);});
effectV1(220,MONTAGE,(c,p)=>{const j=Math.min(2,Math.floor(p*3)),a=ramp((p*3)%1);for(let i=0;i<3;i++){const yes=i===j;const q=yes?1+.13*a:1-.08*a;c.save();c.translate(X+(i-1)*173,Y-(yes?26*a:0));c.scale(q,q);c.globalAlpha=yes?1:1-.6*a;rawPrint(c,0,0,151,193,swatches[i],['墨','刀','拓'][i]);c.restore();}});

const cats=Object.entries(types).flatMap(([a,b])=>b.split(' ').map(x=>[x,a]));const toCat=Object.fromEntries(cats);
function key(id){const [s,v]=id.split('-');return map[s]?.[v]}
function cat(x){const k=key(x.id);if(k)return toCat[k];const t=x.n;return /粒子|雨|火|煙|星|液滴|氣泡|花瓣|球|紋路/.test(t)?'粒子／自然':/光|材質|暈|霧|墨|色|影|水|像素|玻璃/.test(t)?'材質／光':/字|筆|文字|數字|文案/.test(t)?'文字':/切換|圖|卡|轉場|重排|版面|面板|頁|門/.test(t)?'轉場／版面':/游標|按鈕|控制|進度|圖示|清單|滑桿|單選|輸入|提示|體驗|列/.test(t)?'介面／圖形':'位移／節奏'}

/* === 20 組新增高質感原子動效 === */
scenes.lineBoil=(c,p,t)=>{
  const f=Math.floor(p*12);
  const jx=(rand(f*13+1)-.5)*5,jy=(rand(f*13+2)-.5)*5,jr=(rand(f*13+3)-.5)*.032;
  c.save();c.translate(X+jx,Y+jy);c.rotate(jr);
  c.strokeStyle=pink;c.lineWidth=4;c.beginPath();
  for(let i=0;i<=28;i++){const a=i/28*TAU,rx=210+(rand(f*31+i)-.5)*8,ry=108+(rand(f*37+i)-.5)*7;const px=Math.cos(a)*rx,py=Math.sin(a)*ry;i?c.lineTo(px,py):c.moveTo(px,py);}
  c.closePath();c.stroke();
  text(c,t,0,0,104,yellow,{sx:1+(rand(f*17)-.5)*.03,sy:1+(rand(f*19)-.5)*.03});
  c.restore();
};
scenes.hitStop=(c,p,t)=>{
  let sx=1,sy=1,dx=0,dy=0,ring=0;
  if(p<.22){const q=ease(p/.22);sx=1+.22*q;sy=1-.24*q;dx=-36*q;}
  else if(p<.36){const q=out((p-.22)/.14);sx=mix(1.22,1.28,q);sy=mix(.76,1.26,q);dx=mix(-36,18,q);ring=q;}
  else if(p<.50){const shake=S((p-.36)*26);sx=1.24;sy=1.24;dx=18+shake*14;dy=S((p-.36)*31)*9;ring=1;}
  else{const q=out((p-.50)/.42);const b=Math.sin(q*PI*2.5)*Math.exp(-q*4)*.14;sx=1+b;sy=1-b;dx=18*(1-q);ring=Math.max(0,1-q*1.6);}
  if(ring>0){circle(c,X+18,Y,90+ring*150,pink,5*(1-ring*.5));for(let i=0;i<10;i++){const a=i/10*TAU+.2;line(c,[[X+18+Math.cos(a)*(125+ring*40),Y+Math.sin(a)*(85+ring*30)],[X+18+Math.cos(a)*(175+ring*90),Y+Math.sin(a)*(115+ring*55)]],yellow,4*(1-ring*.4));}}
  text(c,t,X+dx,Y+dy,108,yellow,{sx,sy});
};
scenes.secondaryTail=(c,p,t)=>{
  const lead=S(p)*175;
  for(let i=5;i>=1;i--){
    const lag=S(p-i*.055)*175,bend=(lead-lag)*.35;
    c.save();c.globalAlpha=.22+(5-i)*.13;
    rr(c,X+lag-28-i*14,Y+26+i*18-Math.abs(bend)*.2,56+i*6,22,11,i%2?pink:ice);
    c.restore();
  }
  text(c,t,X+lead,Y-24,98,yellow,{r:clamp((lead-S(p-.04)*175)*.004,-.22,.22)});
};
scenes.comicSpeed=(c,p,t)=>{
  const f=Math.floor(p*16),pop=p<.18?out(p/.18)*1.18:1+.08*S(p*3);
  for(let i=0;i<36;i++){
    const a=i/36*TAU+rand(f+i)*.05;
    const r0=155+rand(f*7+i)*55,r1=460;
    line(c,[[X+Math.cos(a)*r0,Y+Math.sin(a)*r0*.68],[X+Math.cos(a)*r1,Y+Math.sin(a)*r1*.68]],i%3===0?pink:lilac,i%4===0?4:1.8);
  }
  text(c,t,X+(rand(f+2)-.5)*6,Y+(rand(f+3)-.5)*6,108,yellow,{sx:pop,sy:pop});
};
scenes.rubberPop=(c,p,t)=>{
  const q=(p*1.5)%1;
  let y=0,sx=1,sy=1;
  if(q<.18){const u=ease(q/.18);sx=1+.30*u;sy=1-.28*u;y=32*u;}
  else if(q<.56){const u=(q-.18)/.38;y=-130*Math.sin(u*PI);const v=Math.cos(u*PI);sx=1-.20*Math.abs(v);sy=1+.26*Math.abs(v);}
  else{const u=(q-.56)/.44,d=Math.exp(-u*5)*Math.cos(u*PI*3.5);sx=1+.28*d;sy=1-.24*d;y=24*Math.max(0,d);}
  rr(c,X-140*sx,Y+108,280*sx,14,7,lilac);
  text(c,t,X,Y+y,106,yellow,{sx,sy});
};
scenes.caustics=(c,p,t)=>{
  c.save();
  for(let k=0;k<2;k++){
    c.strokeStyle=k?ice:yellow;c.lineWidth=2.5;c.globalAlpha=.45;
    for(let i=-4;i<=4;i++){
      c.beginPath();
      for(let s=0;s<=36;s++){
        const u=s/36,x=80+u*(W-160);
        const y=Y+i*38+Math.sin(u*TAU*2+(k?-1:1)*p*TAU+i*.9)*24+Math.cos(u*TAU*3+p*TAU*2)*10;
        s?c.lineTo(x,y):c.moveTo(x,y);
      }
      c.stroke();
    }
  }
  c.restore();
  text(c,t,X,Y,108,white,{});
};
scenes.chromaticSplit=(c,p,t)=>{
  const pulse=Math.exp(-(((p%.5)-.18)**2)/.0032);
  const off=pulse*28;
  c.save();c.globalCompositeOperation=STAGE_THEME==='dark'?'screen':'multiply';
  text(c,t,X-off,Y-off*.25,112,'#ff3b30',{a:.85});
  text(c,t,X+off,Y+off*.25,112,'#00d4ff',{a:.85});
  c.restore();
  text(c,t,X,Y,112,white,{});
};
scenes.auroraFlow=(c,p,t)=>{
  c.save();
  const cols=[pink,ice,yellow];
  for(let layer=0;layer<3;layer++){
    c.beginPath();
    for(let s=0;s<=40;s++){
      const u=s/40,x=60+u*(W-120);
      const y=Y-30+layer*28+Math.sin(u*TAU*1.5+p*TAU+layer*1.8)*52+Math.cos(u*TAU*.8-p*TAU)*24;
      s?c.lineTo(x,y):c.moveTo(x,y);
    }
    c.strokeStyle=cols[layer];c.lineWidth=34-layer*6;c.globalAlpha=.34;c.lineCap='round';c.stroke();
  }
  c.restore();
  text(c,t,X,Y,104,white,{});
};
scenes.metaballInk=(c,p,t)=>{
  const sep=125*(.5-.5*Math.cos(p*TAU));
  const x1=X-sep,x2=X+sep,r=76;
  dot(c,x1,Y,r,pink);dot(c,x2,Y,r,pink);
  if(sep<118){
    const bridge=clamp(1-sep/118);
    c.fillStyle=pink;c.beginPath();
    c.moveTo(x1,Y-r*.82);c.quadraticCurveTo(X,Y-r*(.15+.65*bridge),x2,Y-r*.82);
    c.lineTo(x2,Y+r*.82);c.quadraticCurveTo(X,Y+r*(.15+.65*bridge),x1,Y+r*.82);
    c.closePath();c.fill();
  }
  text(c,t,X,Y,72,white,{});
};
scenes.glassPrism=(c,p,t)=>{
  text(c,t,X,Y,108,white,{});
  const gx=mix(140,W-140,ease(p)),gw=130;
  mask(c,()=>{c.roundRect(gx-gw/2,Y-120,gw,240,22);},()=>{
    c.fillStyle=STAGE_THEME==='dark'?'rgba(255,255,255,.09)':'rgba(24,23,21,.07)';c.fillRect(gx-gw/2,Y-120,gw,240);
    text(c,t,X-6,Y,116,pink,{a:.75});
    text(c,t,X+6,Y,116,ice,{a:.75});
    text(c,t,X,Y,116,yellow,{});
  });
  c.strokeStyle=white;c.lineWidth=2.5;c.beginPath();c.roundRect(gx-gw/2,Y-120,gw,240,22);c.stroke();
  line(c,[[gx-gw/2+18,Y-100],[gx-gw/2+18,Y+100]],white,3);
};
scenes.popUpBook=(c,p,t)=>{
  const q=phase(p,.1,.52)*(1-phase(p,.78,.98));
  rr(c,X-260,Y+45,520,120,14,STAGE_THEME==='dark'?'#282521':'#e8e2d5');
  line(c,[[X,Y+45],[X,Y+165]],lilac,2);
  c.save();c.translate(X,Y+75);c.scale(1,.18+.82*q);c.globalAlpha=.25+.75*q;
  rr(c,-170,-190,340,185,12,pink);
  rr(c,-170,-190,340,185,12,'transparent');
  c.strokeStyle=ink;c.lineWidth=3;c.strokeRect(-168,-188,336,181);
  text(c,t,0,-95,64,white,{});
  c.restore();
};
scenes.accordionFold=(c,p,t)=>{
  const q=Math.sin(p*PI);const folds=5,fullW=480,seg=fullW/folds,comp=1-.55*q;
  const startX=X-fullW*comp/2;
  for(let i=0;i<folds;i++){
    const x=startX+i*seg*comp,skew=(i%2?-1:1)*q*18;
    c.save();c.beginPath();
    c.moveTo(x,Y-95+skew);c.lineTo(x+seg*comp,Y-95-skew);
    c.lineTo(x+seg*comp,Y+95-skew);c.lineTo(x,Y+95+skew);c.closePath();
    c.fillStyle=i%2?pink:yellow;c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke();
    c.restore();
  }
  text(c,t,X,Y,76,ink,{sx:comp,sy:1});
};
scenes.polaroidShuffle=(c,p,t)=>{
  const cyc=(p*3)%1,idx=Math.floor(p*3);
  for(let i=2;i>=0;i--){
    const active=i===0;
    const pull=active?Math.sin(cyc*PI):0;
    const tx=active?pull*190:(i-1)*18,ty=active?-pull*30:i*8,rot=active?pull*.22:(i-1)*.08;
    c.save();c.translate(X+tx,Y+ty);c.rotate(rot);
    rr(c,-105,-125,210,245,8,'#f7f4ec');
    c.strokeStyle='#181715';c.lineWidth=3;c.strokeRect(-105,-125,210,245);
    rr(c,-88,-108,176,162,4,swatches[(idx+i)%4]);
    text(c,active?t:['01','02','03'][(idx+i)%3],0,-28,active?42:56,'#181715',{});
    c.restore();
  }
};
scenes.pageCurl=(c,p,t)=>{
  const q=phase(p,.1,.6)*(1-phase(p,.8,.98));
  const bw=480,bh=260,bx=X-bw/2,by=Y-bh/2;
  rr(c,bx,by,bw,bh,12,ice);text(c,'下一頁',X,Y,72,ink,{});
  const cut=q*340;
  mask(c,()=>{c.moveTo(bx,by);c.lineTo(bx+bw,by);c.lineTo(bx+bw,by+bh-cut);c.lineTo(bx+bw-cut,by+bh);c.lineTo(bx,by+bh);c.closePath();},()=>{
    rr(c,bx,by,bw,bh,12,yellow);text(c,t,X,Y,78,ink,{});
  });
  if(cut>4){
    c.fillStyle=white;c.beginPath();c.moveTo(bx+bw,by+bh-cut);c.lineTo(bx+bw-cut,by+bh);c.lineTo(bx+bw-cut*.82,by+bh-cut*.82);c.closePath();c.fill();
    c.strokeStyle=ink;c.lineWidth=2;c.stroke();
  }
};
scenes.highlighterMark=(c,p,t)=>{
  const q=out(phase(p,.1,.55))*(1-phase(p,.82,.98));
  c.save();c.translate(X,Y+6);c.rotate(-.025);
  rr(c,-250,-48,500*q,96,12,pink);
  c.restore();
  text(c,t,X,Y,102,white,{});
};
scenes.handwriteStroke=(c,p,t)=>{
  const pts=[];for(let i=0;i<=80;i++){const u=i/80;pts.push([140+u*600,Y+Math.sin(u*TAU*2.2)*68+Math.cos(u*TAU)*22]);}
  const n=Math.max(2,Math.floor(pts.length*phase(p,.05,.72)));
  line(c,pts.slice(0,n),yellow,12);
  const [hx,hy]=pts[n-1];dot(c,hx,hy,11,pink);
  text(c,t,X,Y-120,48,white,{a:.75});
};
scenes.shadowCast=(c,p,t)=>{
  const lx=X+S(p)*260,ly=85;
  dot(c,lx,ly,18,yellow);circle(c,lx,ly,32,pink,2);
  const dx=(X-lx)*.22,dy=(Y-ly)*.22;
  for(let i=7;i>=1;i--){text(c,t,X+dx*i*.35,Y+dy*i*.35,108,ink,{a:.14*(1-i/9)});}
  text(c,t,X,Y,108,white,{});
};
scenes.marchingAnts=(c,p,t)=>{
  const bx=X-220,by=Y-100,bw=440,bh=200;
  c.save();c.lineWidth=3.5;c.setLineDash([12,10]);
  c.strokeStyle=white;c.lineDashOffset=-p*176;c.strokeRect(bx,by,bw,bh);
  c.strokeStyle=pink;c.lineDashOffset=-p*176+11;c.strokeRect(bx,by,bw,bh);
  c.restore();
  for(const [cx,cy] of [[bx,by],[bx+bw,by],[bx,by+bh],[bx+bw,by+bh]]){rr(c,cx-6,cy-6,12,12,3,yellow);}
  text(c,t,X,Y,96,white,{});
};
scenes.depthParallax=(c,p,t)=>{
  const cam=S(p)*95;
  c.save();c.globalAlpha=.38;rr(c,X-230-cam*.4,Y-110,460,220,16,lilac);c.restore();
  rr(c,X-170-cam*1.0,Y-85,340,170,14,pink);
  text(c,t,X-cam*1.0,Y,72,white,{});
  rr(c,X+70-cam*1.75,Y+35,120,72,10,yellow);text(c,'前景',X+130-cam*1.75,Y+71,30,ink,{});
};
scenes.glitchSlice=(c,p,t)=>{
  const hit=(p>.18&&p<.32)||(p>.62&&p<.74);
  if(!hit){text(c,t,X,Y,108,white,{});return;}
  const f=Math.floor(p*40);
  for(let i=0;i<6;i++){
    const sy=Y-90+i*30,sh=30,ox=(rand(f*11+i)-.5)*90;
    mask(c,()=>{c.rect(0,sy,W,sh);},()=>{
      text(c,t,X+ox+6,Y,108,pink,{a:.8});
      text(c,t,X+ox-6,Y,108,ice,{a:.8});
      text(c,t,X+ox,Y,108,white,{});
    });
  }
};

function draw(c,k,p,t,opts){
  const th=opts?.theme||STAGE_THEME;
  if(th!==STAGE_THEME)applyPalette(th);
  USE_PNG=!!(opts?.usePng&&USER_PNG);
  LAST_USED_PNG=false;
  CUR_SAMPLE=t||'動態工房';
  base(c,p);
  if(scenes[k])scenes[k](c,p,CUR_SAMPLE);
  USE_PNG=false;
  return LAST_USED_PNG;
}
window.MotionDesk={
  draw,key,cat,
  setTheme:applyPalette,
  getTheme:()=>STAGE_THEME,
  setUserImage:img=>{USER_PNG=img||null;},
  getUserImage:()=>USER_PNG,
  lastUsedPng:()=>LAST_USED_PNG,
  categories:Object.keys(types),
  sceneKeys:Object.keys(scenes)
};
})();
