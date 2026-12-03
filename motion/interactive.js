(() => {
'use strict';
/* Each renderer owns a real target and registers only the events it needs. */
const recipes={};
const def=(id,trigger,hint,build)=>{recipes['v1-'+id]={trigger,hint,build}};
const node=(tag,cls,value)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(value)x.textContent=value;return x};
const put=(el,...children)=>{el.append(...children);return el};
const button=(label,cls='demo-button')=>{const b=node('button',cls,label);b.type='button';return b};
const card=(mark,title,sub)=>put(node('article','press-card'), node('span','press-mark',mark),node('strong','press-title',title),node('small','press-sub',sub));
const cards=()=>[card('楔','鑿刀起筆','樣張 A'),card('曲','銅版轉折','樣張 B'),card('格','活字組版','樣張 C')];
const line=(v,a,b)=>Math.min(b,Math.max(a,v));
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const fx=(el,keys,options)=>el.animate(keys,{fill:'none',...options,duration:reduced()?0:(options?.duration??430)});
const transform=(x,y,s=1)=>'translate('+x+'px,'+y+'px) scale('+s+')';
const label=(text)=>node('span','demo-note',text);
const v=(x,kind='x')=>kind==='x'?x.clientX:x.clientY;
const current=(n,e)=>{const b=n.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top,b}};
def(95,'指標','移動指標靠近按鈕。離開吸力範圍後，按鈕會彈回原位。',(host)=>{
  const field=node('div','mag-field');const b=button('選這張字樣');let x=0,y=0,tween;
  put(field,b);host.append(field);
  const reset=()=>{tween?.cancel();b.style.transform='';if(x||y)tween=fx(b,[{transform:transform(x,y)},{transform:transform(-x*.15,-y*.15)},{transform:'none'}],{duration:290});x=y=0;field.dataset.active='false'};
  field.onpointermove=e=>{const box=field.getBoundingClientRect(),dx=e.clientX-(box.left+box.width/2),dy=e.clientY-(box.top+box.height/2);if(Math.hypot(dx,dy)>Math.min(105,box.width*.44)){reset();return;}tween?.cancel();x=dx*.5;y=dy*.5;field.dataset.active='true';b.style.transform=transform(x,y)};
  field.onpointerleave=reset;b.onclick=()=>{b.textContent='字樣已選';host.dataset.state='selected'};return()=>tween?.cancel();
});
def(97,'拖曳','拖住試印卡，快速放開可看到慣性；碰到邊界會反彈。',(host)=>{
  const field=node('div','drift-field'),moving=button('試印卡','drift-card');field.append(moving);host.append(field);let x=0,y=0,bx,by,last,anim;
  const bounds=()=>[(field.clientWidth-moving.offsetWidth)/2,(field.clientHeight-moving.offsetHeight)/2];
  const show=()=>{moving.style.transform=transform(x,y);};
  moving.onpointerdown=e=>{cancelAnimationFrame(anim);moving.setPointerCapture(e.pointerId);bx=e.clientX-x;by=e.clientY-y;last={x,y,t:performance.now(),vx:0,vy:0};host.dataset.state='drag'};
  moving.onpointermove=e=>{if(!moving.hasPointerCapture(e.pointerId))return;const [mx,my]=bounds(),nx=line(e.clientX-bx,-mx,mx),ny=line(e.clientY-by,-my,my),t=performance.now(),dt=Math.max(8,t-last.t);last={x:nx,y:ny,t,vx:(nx-x)/dt*15,vy:(ny-y)/dt*15};x=nx;y=ny;show()};
  moving.onpointerup=()=>{let {vx,vy}=last||{vx:0,vy:0};if(performance.now()-(last?.t||0)>100)vx=vy=0;if(reduced())vx=vy=0;host.dataset.state='toss';const f=()=>{const [mx,my]=bounds();x+=vx;y+=vy;if(Math.abs(x)>mx){x=line(x,-mx,mx);vx*=-.65}if(Math.abs(y)>my){y=line(y,-my,my);vy*=-.65}vx*=.93;vy*=.93;show();if(Math.hypot(vx,vy)>.2)anim=requestAnimationFrame(f);else host.dataset.state='rest'};anim=requestAnimationFrame(f)};
  moving.onpointercancel=()=>host.dataset.state='rest';moving.onkeydown=e=>{const d={ArrowUp:[0,-8],ArrowDown:[0,8],ArrowLeft:[-8,0],ArrowRight:[8,0]}[e.key];if(!d)return;e.preventDefault();const [mx,my]=bounds();x=line(x+d[0],-mx,mx);y=line(y+d[1],-my,my);show()};
  return()=>cancelAnimationFrame(anim);
});
def(111,'點擊','點一下愛心，看它彈跳並迸出彩紙；再點一次可收回。',(host)=>{
  const wrap=node('div','burst-field'),b=button('♡  0');b.setAttribute('aria-pressed','false');wrap.append(b);host.append(wrap);
  b.onclick=()=>{const yes=b.getAttribute('aria-pressed')==='false';b.setAttribute('aria-pressed',String(yes));b.textContent=yes?'♥  1':'♡  0';if(!yes||reduced())return;fx(b,[{transform:'scale(.88)'},{transform:'scale(1.22)',offset:.46},{transform:'scale(1)'}]);for(let i=0;i<12;i++){const a=i*Math.PI/6,r=56+i%3*19;const p=node('i','confetti-bit');p.style.setProperty('--bit',['#ffeea4','#60d9bf','#ed72a9'][i%3]);wrap.append(p);const t=fx(p,[{transform:'translate(0,0)',opacity:1},{transform:transform(Math.cos(a)*r,Math.sin(a)*r,.4),opacity:0}],{duration:520});t.onfinish=()=>p.remove();}};
});
def(180,'拖曳','用滑鼠或手指刮去銀色表層，露出底下的原創試印。',(host)=>{
  const wrap=put(node('div','scratch-field'),card('彩','試印完成','煩躁胖子字型工房'));
  const overlay=node('canvas','scratch-sheet');overlay.width=620;overlay.height=300;overlay.setAttribute('aria-label','可刮除的銀色表層');wrap.append(overlay);host.append(wrap);
  const c=overlay.getContext('2d');c.fillStyle='#a9a9c2';c.fillRect(0,0,620,300);for(let i=-300;i<650;i+=18){c.strokeStyle='#edebf7';c.lineWidth=4;c.beginPath();c.moveTo(i,300);c.lineTo(i+300,0);c.stroke()}
  c.fillStyle='#232046';c.textAlign='center';c.font='bold 32px sans-serif';c.fillText('試印／刮開看',310,158);
  let old;let reveal=button('揭開表層','demo-button demo-small');host.append(reveal);
  const erase=e=>{const b=overlay.getBoundingClientRect(),x=(e.clientX-b.left)*620/b.width,y=(e.clientY-b.top)*300/b.height;c.globalCompositeOperation='destination-out';c.lineWidth=63;c.lineCap='round';c.beginPath();c.moveTo(...(old||[x+.02,y+.02]));c.lineTo(x,y);c.stroke();old=[x,y];host.dataset.state='scratched'};
  overlay.onpointerdown=e=>{overlay.setPointerCapture(e.pointerId);erase(e)};overlay.onpointermove=e=>{if(overlay.hasPointerCapture(e.pointerId))erase(e)};overlay.onpointerup=overlay.onpointercancel=()=>{old=null};reveal.onclick=()=>{overlay.hidden=true;host.dataset.state='revealed'};
});
def(235,'拖曳','把滑鈕拖到最右側才會確認，放太早會回到起點。鍵盤可用方向鍵。',(host)=>{
  const track=node('div','slide-track'),text=label('滑動以確認試印'),knob=node('input','slide-knob');knob.type='range';knob.min=0;knob.max=100;knob.value=0;knob.setAttribute('aria-label','滑動以確認試印');track.append(text,knob);host.append(track);let done=false,releasing=false;
  const update=()=>{track.style.setProperty('--pct',knob.value+'%');host.dataset.progress=knob.value};
  const release=()=>{if(done||releasing)return;releasing=true;if(+knob.value>=96){knob.value=100;done=true;text.textContent='試印確認';host.dataset.state='confirmed';track.dataset.done='true';knob.disabled=true;update();releasing=false;return;}const from=+knob.value,t=performance.now();const go=now=>{const u=reduced()?1:line((now-t)/230,0,1);knob.value=Math.round(from*(1-u)**3);update();if(u<1&&host.isConnected)requestAnimationFrame(go);else releasing=false};requestAnimationFrame(go)};
  knob.oninput=update;knob.onpointerup=release;knob.onpointercancel=release;knob.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();release()}};knob.onkeyup=e=>{if(e.key==='End')release()};
});
def(236,'長按','按住「封存試樣」直到進度走完；提早鬆開會取消。',(host)=>{
  const b=button('封存試樣','demo-button hold-demo');host.append(b);let start=0,val=0,last=0,id,held=false,done=false;
  const draw=()=>{b.style.setProperty('--pct',val*100+'%');host.dataset.progress=String(Math.round(val*100))};
  const tick=(now)=>{val=held?line((now-start)/930,0,1):Math.max(0,val-(now-last)/380);last=now;draw();
    if(val>=1&&held){b.textContent='已封存';b.disabled=true;held=false;done=true;host.dataset.state='confirmed';return}if(held||val>0)id=requestAnimationFrame(tick);};
  const press=()=>{if(held||done)return;cancelAnimationFrame(id);held=true;start=performance.now();id=requestAnimationFrame(tick)};
  const release=()=>{if(!held||done)return;held=false;host.dataset.state='cancelled';last=performance.now()};
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press()};b.onpointerup=b.onpointercancel=release;
  b.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();press()}};b.onkeyup=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();release()}};b.onblur=release;
  return()=>cancelAnimationFrame(id);
});
def(242,'勾選','逐項勾選試印流程，勾勾會畫出來，文字會劃掉。',(host)=>{
  const list=node('div','check-demo');host.append(list);
  for(const title of ['檢查字重','校正墨色','完成試印']){
    const l=node('label','check-line'),i=node('input');i.type='checkbox';const box=node('span','proof-box');box.setAttribute('aria-hidden','true');
    box.innerHTML='<svg viewBox="0 0 22 22"><path d="m4 11 4 4 10-10" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>';
    l.append(i,box,node('span','check-word',title));list.append(l);
    i.onchange=()=>{const path=box.querySelector('path');if(i.checked){fx(box,[{scale:'.75'},{scale:'1.15'},{scale:'1'}],{duration:230});fx(path,[{strokeDashoffset:25},{strokeDashoffset:0}],{duration:240})}host.dataset.checked=String(list.querySelectorAll(':checked').length)};
  }
});
def(251,'拖放','把檔案拖進框裡，或點「選檔」。這是本地試映，檔案不會上傳。',(host)=>{
  const field=node('div','drop-demo');const input=node('input');input.type='file';input.hidden=true;const choose=button('選檔');const meter=node('progress');meter.max=100;meter.hidden=true;const hint=label('拖放一張試樣');field.append(hint,choose,meter,input);host.append(field);let req;
  const accept=f=>{if(!f)return;cancelAnimationFrame(req);hint.textContent=f.name;meter.hidden=false;meter.value=0;const start=performance.now();const f1=(n)=>{meter.value=Math.min(100,(n-start)/8);if(meter.value<100)req=requestAnimationFrame(f1);else{hint.textContent='✓ '+f.name;host.dataset.state='complete'}};req=requestAnimationFrame(f1)};
  choose.onclick=()=>input.click();input.onchange=()=>accept(input.files[0]);
  field.ondragover=e=>{e.preventDefault();field.dataset.drag='true';e.dataTransfer.dropEffect='copy'};
  field.ondragleave=()=>field.dataset.drag='false';field.ondrop=e=>{e.preventDefault();field.dataset.drag='false';accept(e.dataTransfer.files[0])};return()=>cancelAnimationFrame(req);
});
def(256,'指標','移動滑鼠或觸碰畫板，兩條準星會跟著走，座標會同步更新。',(host)=>{
  const f=node('div','cross-field'),pt=label('X 000 / Y 000');f.append(pt);host.append(f);
  const draw=e=>{const {x,y,b}=current(f,e),u=line(x/b.width,0,1),z=line(y/b.height,0,1);f.style.setProperty('--x',u*100+'%');f.style.setProperty('--y',z*100+'%');pt.style.left=line(u*100+2,2,71)+'%';pt.style.top=line(z*100+5,3,90)+'%';pt.textContent='X '+String(Math.round(u*999)).padStart(3,'0')+' / Y '+String(Math.round(z*999)).padStart(3,'0')};f.onpointermove=f.onpointerdown=draw;
});
def(257,'指標','移動指標看看，兩隻眼睛會看向同一個位置。',(host)=>{
  const f=node('div','eyes-demo');f.tabIndex=0;f.setAttribute('aria-label','追蹤指標的兩隻眼睛');const eyes=[node('i','paper-eye'),node('i','paper-eye')];eyes.forEach(e=>{e.append(node('span','paper-pupil'));f.append(e)});host.append(f);
  f.onpointermove=e=>{for(const eye of eyes){const b=eye.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2,len=Math.max(75,Math.hypot(dx,dy));eye.firstChild.style.transform=transform(dx/len*20,dy/len*20)}};
  f.onpointerleave=()=>{eyes.forEach(e=>e.firstChild.style.transform='none')};
  const clock=reduced()||host.closest('.wall-mini')?0:setInterval(()=>eyes.forEach(eye=>fx(eye,[{scale:'1 1'},{scale:'1 .08'},{scale:'1 1'}],{duration:215})),3300);return()=>clearInterval(clock);
});
def(262,'指標','滑過印刷樣圖，圖像只在框內放大，題名從下方滑上。',(host)=>{
  const f=button('','print-zoom'),img=node('span','print-image','壓'),caption=node('span','print-caption','機台字樣・壓印');f.append(img,caption);host.append(f);f.setAttribute('aria-label','放大機台字樣壓印');f.onclick=()=>f.classList.toggle('is-zoomed');
});
def(272,'捲動','在內嵌樣張上往下捲，卡片會隨進度翻面；往回捲會轉回來。',(host)=>{
  const f=node('div','scroll-pad');f.tabIndex=0;f.setAttribute('aria-label','捲動翻卡試紙');const runway=node('div','scroll-runway'),viewport=node('div','scroll-view'),turn=node('div','turn-card');
  const a=card('工','字型工房','樣張正面'),b=card('印','墨與紙','樣張背面');a.classList.add('turn-front');b.classList.add('turn-back');turn.append(a,b);viewport.append(turn);runway.append(viewport);f.append(runway);host.append(f);
  f.onscroll=()=>{const u=f.scrollTop/Math.max(1,f.scrollHeight-f.clientHeight);turn.style.transform='rotateY('+u*180+'deg) scale('+(1+u*.13)+')';host.dataset.progress=String(Math.round(u*100))};
});
def(275,'捲動','快速捲動樣張牆時，圖片會沿速度方向歪斜，停下自動回正。',(host)=>{
  const f=node('div','skew-scroll');f.tabIndex=0;f.setAttribute('aria-label','速度感應印樣牆');f.append(...cards(),...cards());host.append(f);let old=0,t=performance.now(),timer;
  f.onscroll=()=>{const n=performance.now(),z=f.scrollTop,angle=reduced()?0:line((z-old)/Math.max(9,n-t)*15,-19,19);old=z;t=n;f.style.setProperty('--skew',angle+'deg');clearTimeout(timer);timer=setTimeout(()=>f.style.setProperty('--skew','0deg'),100);host.dataset.progress=String(z)};
  return()=>clearTimeout(timer);
});
def(276,'捲動','往下捲，散落的字會一個個飛回原位，拼成標題。',(host)=>{
  const f=node('div','scroll-pad');f.tabIndex=0;f.setAttribute('aria-label','捲動聚合字樣');const r=node('div','scroll-runway'),view=node('div','scroll-view scatter-title');
  const glyphs=Array.from('活字試印',g=>node('span','scatter-glyph',g));view.append(...glyphs);r.append(view);f.append(r);host.append(f);
  const render=()=>{const u=f.scrollTop/Math.max(1,f.scrollHeight-f.clientHeight);glyphs.forEach((g,i)=>{const d=1-line((u-i*.075)/.7,0,1);g.style.transform='translate('+[78,-45,59,-82][i]*d+'px,'+[-70,60,-45,65][i]*d+'px) rotate('+[63,-88,114,-71][i]*d+'deg) scale('+(1-d*.37)+')'});host.dataset.progress=String(Math.round(u*100))};f.onscroll=render;render();
});
def(291,'指標','把指標移到某一格，整列和整欄會一起亮起；鍵盤可逐格跳轉。',(host)=>{
  const table=node('table','chart-demo');table.setAttribute('aria-label','印刷樣張比對表');const nums=[17,22,36,81,74,66,28,38,44];let cells=[];
  for(let i=0;i<4;i++){const tr=node('tr');for(let j=0;j<4;j++){
    const td=node(i&&j?'td':'th','',i&&j?'':i===0?['紙材','薄磅','中磅','厚磅'][j]:['','青墨','朱墨','黑墨'][i]);if(i&&j){const n=button(String(nums[(i-1)*3+j-1]),'chart-value');td.append(n);cells.push({i,j,td});const focus=()=>{cells.forEach(x=>x.td.dataset.lit=x.i===i&&x.j===j?'hit':(x.i===i||x.j===j?'same':''));host.dataset.state=i+','+j};n.onfocus=td.onpointerenter=focus;}tr.append(td)}table.append(tr)}
  table.onpointerleave=()=>cells.forEach(x=>delete x.td.dataset.lit);host.append(table);
});
def(302,'拖曳','拖動工序可重新排序。鍵盤也能用 Alt＋方向鍵移動選中的一列。',(host)=>{
  const list=node('ol','order-demo');const labels=['取出活字','排列版面','滾墨試印','晾乾成品'];let grabbed;
  function move(el,before){if(!el||el===before)return;const old=new Map([...list.children].map(n=>[n,n.getBoundingClientRect().top]));list.insertBefore(el,before);for(const n of list.children){const d=(old.get(n)||0)-n.getBoundingClientRect().top;if(d)fx(n,[{transform:transform(0,d)},{transform:'none'}],{duration:190})}host.dataset.order=[...list.children].map(x=>x.textContent).join('、')}
  for(const name of labels){const li=node('li'),b=button(name,'order-row');li.append(b);list.append(li);
    b.onpointerdown=e=>{grabbed=li;b.setPointerCapture(e.pointerId);li.dataset.grab='true'};
    b.onpointermove=e=>{if(grabbed!==li)return;const found=[...list.children].filter(n=>n!==li).find(n=>{const b=n.getBoundingClientRect();return e.clientY<b.top+b.height/2});if(found!==li.nextElementSibling)move(li,found||null)};
    b.onpointerup=b.onpointercancel=()=>{delete li.dataset.grab;grabbed=null};
    b.onkeydown=e=>{if(!e.altKey)return;if(e.key==='ArrowUp'&&li.previousElementSibling){e.preventDefault();move(li,li.previousElementSibling);b.focus()}if(e.key==='ArrowDown'&&li.nextElementSibling){e.preventDefault();move(li,li.nextElementSibling.nextElementSibling);b.focus()}};
  }host.append(list);
});
def(307,'點擊','翻兩張牌。配對正確會亮起並留下；不一樣會翻回。',(host)=>{
  const g=node('div','match-board');const order=['印','墨','字','印','字','墨'];let first=null,busy=false,timer,done=0;
  order.forEach((ch,i)=>{const b=button('','match-card');b.setAttribute('aria-label','翻第 '+(i+1)+' 張');const face=node('span','match-inner');face.append(node('i','match-back','✶'),node('i','match-front',ch));b.append(face);g.append(b);
    b.onclick=()=>{if(busy||b.dataset.open==='true')return;b.dataset.open='true';if(!first){first={b,ch};return}if(ch===first.ch){b.dataset.match=first.b.dataset.match='true';done+=2;host.dataset.matched=String(done);first=null;fx(b,[{scale:'1'},{scale:'1.12'},{scale:'1'}],{duration:290});return}
      busy=true;const last=first.b;timer=setTimeout(()=>{last.dataset.open=b.dataset.open='false';first=null;busy=false},650);};
  });host.append(g);return()=>clearTimeout(timer);
});
def(321,'鍵盤／點擊','按「叫出指令」或 Ctrl/⌘＋K 搜尋；上下鍵移動，Enter 執行選項。',(host,ctx)=>{
  const open=button('叫出指令');const pane=node('div','command-demo'),i=node('input');i.type='search';i.placeholder='找個工序';i.setAttribute('aria-label','搜尋工序');const options=node('div','command-options'),status=label('尚未選擇工序');
  pane.hidden=true;pane.append(i,options);host.append(open,pane,status);let active=0,choices=[];const names=['開啟試印架','檢查套色','預覽樣張','整理活字'];
  const select=name=>{status.textContent='已選：'+name;host.dataset.state=name;pane.hidden=true;open.focus()};
  const render=()=>{choices=names.filter(x=>x.includes(i.value.trim()));active=line(active,0,Math.max(0,choices.length-1));options.replaceChildren(...choices.map((name,id)=>{const b=button(name,'command-choice');b.dataset.active=String(active===id);b.onclick=()=>select(name);return b}));};
  const launch=()=>{pane.hidden=false;render();i.focus()};open.onclick=launch;
  i.oninput=()=>{active=0;render()};i.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();active+=e.key==='ArrowDown'?1:-1;render()}if(e.key==='Enter'&&choices[active])select(choices[active]);if(e.key==='Escape'){pane.hidden=true;open.focus()}};
  const key=e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&document.activeElement&&ctx.root.contains(document.activeElement)){e.preventDefault();launch()}};if(!ctx.root.inert)document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key);
});
// These entries use the source description plus new display content.
function svgN(tag,attr={}){const n=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.entries(attr).forEach(([k,v])=>n.setAttribute(k,String(v)));return n}
def(133,'匯入／描繪','可以匯入自己的線條 SVG。此處只讀取圖形路徑，不執行檔案內的程式。',(host)=>{
  const shell=node('div','native-diagram'),art=svgN('svg',{viewBox:'0 0 360 150','aria-label':'線條描繪樣片'});
  const original=[{d:'M35 107 L78 38 L121 108 M58 80 L99 80'},{d:'M143 104 L185 34 L226 104 L185 80 Z'},{d:'M248 42 Q318 21 315 75 Q312 101 274 112 L249 112 Z'}];
  let paths=original;
  const colors=['#ffeea4','#8ce1cc','#f7b1cf'];
  const replay=()=>{art.replaceChildren();paths.forEach(({d,tr},j)=>{const p=svgN('path',{d,transform:tr||'',fill:'none',stroke:colors[j%3],'stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round'});art.append(p);const l=p.getTotalLength();p.style.strokeDasharray=l+' '+l;p.style.strokeDashoffset='0';fx(p,[{strokeDashoffset:l},{strokeDashoffset:0}],{duration:450+j*180});});host.dataset.strokes=String(paths.length)};
  const input=node('input');input.type='file';input.hidden=true;input.accept='image/svg+xml,.svg';
  const pick=button('選線條 SVG'),play=button('描繪一次'),msg=label('原創線條字樣');pick.onclick=()=>input.click();play.onclick=replay;
  const shape=n=>{switch(n.localName){case'line':return 'M'+n.getAttribute('x1')+' '+n.getAttribute('y1')+' L'+n.getAttribute('x2')+' '+n.getAttribute('y2');case'polyline':return 'M'+n.getAttribute('points');case'polygon':return 'M'+n.getAttribute('points')+'Z';default:return n.getAttribute('d')}};
  input.onchange=async()=>{const f=input.files[0];if(!f||f.size>2_000_000)return;try{const svgText=await f.text();if(/<!DOCTYPE|<!ENTITY/i.test(svgText))throw Error('不接受包含外部定義的 SVG');const doc=new DOMParser().parseFromString(svgText,'image/svg+xml');const root=doc.documentElement;const raw=root.getAttribute('viewBox');
    if(root.localName!=='svg'||!raw||!/^[\s\-+.,\d]+$/.test(raw)||raw.trim().split(/[\s,]+/).length!==4)throw Error('請使用含 viewBox 的 SVG');
    const result=[...root.querySelectorAll('path,line,polygon,polyline')].slice(0,72).flatMap(n=>{const d=shape(n),tr=n.getAttribute('transform')||'';
      return d&&d.length<18000&&/^[\s,.+\-\daAcCeEhHlLmMqQsStTvVzZ]+$/.test(d)&&(!tr||/^(?:\s*(?:matrix|translate|scale|rotate|skewX|skewY)\([\s,\d.+eE\-]+\)\s*)+$/.test(tr))?[{d,tr}]:[];});
    if(!result.length)throw Error('找不到可描繪路徑');if(!host.isConnected)return;paths=result;art.setAttribute('viewBox',raw);msg.textContent=f.name;replay();}catch(e){msg.textContent=e.message||'無法解析 SVG';}};
  const bar=put(node('div','v47-demo-tools'),play,pick,input);shell.append(art,bar,msg);host.append(shell);if(!host.closest('.wall-mini'))replay();
});
def(139,'點擊／進場','圓環和中央百分比一起從 0 增加。修改目標百分比後再試一次。',(host)=>{
  const art=svgN('svg',{viewBox:'0 0 160 160','aria-label':'圓環完工進度'}),outline=svgN('circle',{cx:80,cy:80,r:65,fill:'none',stroke:'#695080','stroke-width':7}),arc=svgN('circle',{cx:80,cy:80,r:65,fill:'none',stroke:'#ffeea4','stroke-width':8,transform:'rotate(-90 80 80)','stroke-linecap':'round'}),val=svgN('text',{x:80,y:89,fill:'#ffeea4','text-anchor':'middle','font-size':33,'font-weight':900});const bar=node('div','v47-demo-tools'),target=node('input'),go=button('跑完工進度');target.type='number';target.min=0;target.max=100;target.value=84;target.setAttribute('aria-label','目標完成百分比');art.append(outline,arc,val);bar.append(target,go);host.append(put(node('div','progress-ring'),art),bar);
  const circumference=130*Math.PI;arc.setAttribute('stroke-dasharray',circumference);let frame;
  function run(){cancelAnimationFrame(frame);const goal=line(+target.value||0,0,100),time=performance.now();const tick=(now)=>{const q=reduced()?1:line((now-time)/1060,0,1),pct=Math.round(goal*(1-(1-q)**3));arc.setAttribute('stroke-dashoffset',circumference*(1-pct/100));val.textContent=pct+'%';host.dataset.progress=String(pct);if(q<1)frame=requestAnimationFrame(tick);};frame=requestAnimationFrame(tick);}
  go.onclick=run;val.textContent='0%';arc.setAttribute('stroke-dashoffset',circumference);if(!host.closest('.wall-mini'))run();return()=>cancelAnimationFrame(frame);
});
def(198,'捲動','把統計表捲入視野，長條才由下往上長，數字會同步累加。',(host)=>{
  const sc=node('div','skew-scroll growth-scroll');sc.tabIndex=0;sc.setAttribute('aria-label','捲動看印量長條表');const start=node('div','bar-intro','往下捲看本週試印數');const chart=node('div','count-bars');const barData=[52,80,66,93,41];let req,done=false;
  barData.forEach((n,i)=>{const wrap=node('div','bar-col'),bar=node('span','bar-ink'),number=node('strong','bar-count','0');wrap.append(number,bar,node('small','',String(i+1)));chart.append(wrap);});
  sc.append(start,chart);host.append(sc);
  const ob=new IntersectionObserver(([entry])=>{if(!entry.isIntersecting||done)return;done=true;const begin=performance.now();
    const step=(now)=>{let active=false;for(let i=0;i<chart.children.length;i++){const k=chart.children[i],u=reduced()?1:line((now-begin-i*73)/800,0,1),prog=1-(1-u)**3,amount=barData[i];k.firstChild.textContent=Math.round(prog*amount);k.children[1].style.height=(amount*prog+6*Math.sin(7*u)*Math.sin(Math.PI*u))+'%';active||=u<1;}
      host.dataset.state=active?'counting':'complete';if(active)req=requestAnimationFrame(step);};req=requestAnimationFrame(step);},{root:sc,threshold:.58});
  ob.observe(chart);return()=>{ob.disconnect();cancelAnimationFrame(req);};
});
def(221,'點擊','把字樣送進樣冊。點按後，縮圖沿弧線飛進去，樣冊數字跳一下。',(host)=>{
  const board=node('div','cart-demo'),paper=card('鉛','十二點鉛字','紙上試印'),add=button('收進樣冊'),count=label('樣冊：0');count.setAttribute('aria-live','polite');board.append(paper,add,count);host.append(board);let n=0;
  add.onclick=()=>{const ghost=node('span','cart-flight','鉛'),a=paper.getBoundingClientRect(),b=count.getBoundingClientRect(),box=board.getBoundingClientRect(),s=board.closest('.wall-mini')?.getBoundingClientRect().width/460||1,x=(a.left+a.width/2-box.left)/s,y=(a.top+a.height/2-box.top)/s,dx=(b.left+b.width/2-box.left)/s-x,dy=(b.top+b.height/2-box.top)/s-y;ghost.style.left=x+'px';ghost.style.top=y+'px';board.append(ghost);const trail=Array.from({length:11},(_,i)=>{const q=i/10;return{transform:'translate('+dx*q+'px,'+(dy*q-76*4*q*(1-q))+'px) scale('+(1-.81*q)+')',opacity:1-.87*q};});const motion=fx(ghost,trail,{duration:460});motion.onfinish=()=>{ghost.remove();count.textContent='樣冊：'+(++n);host.dataset.count=String(n);fx(count,[{scale:'1'},{scale:'1.3'},{scale:'1'}],{duration:280});};};
});
def(277,'捲動','捲動這片試紙，輪廓會按進度從星形變成愛心，再收成方塊。',(host)=>{
  const f=node('div','scroll-pad');f.tabIndex=0;f.setAttribute('aria-label','捲動控制圖形變形');const runway=node('div','scroll-runway'),view=node('div','scroll-view');
  const svg=svgN('svg',{viewBox:'0 0 240 165',width:'240',height:'157','aria-label':'可變輪廓'}),shape=svgN('polygon',{fill:'#f6a4ca',stroke:'#ffeea4','stroke-width':2});svg.append(shape);view.append(svg);runway.append(view);f.append(runway);host.append(f);
  const count=72,vertices=Array.from({length:count},(_,i)=>{const a=i*Math.PI*2/count-Math.PI/2,k=1/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))),z=a+Math.PI/2;
    return [[(41+24*Math.cos(5*z))*Math.cos(a),(41+24*Math.cos(5*z))*Math.sin(a)],[3.7*16*Math.sin(z)**3,-3.7*(13*Math.cos(z)-5*Math.cos(2*z)-2*Math.cos(3*z)-Math.cos(4*z))],[48*k*Math.cos(a),48*k*Math.sin(a)]];});
  const render=()=>{const p=f.scrollTop/Math.max(1,f.scrollHeight-f.clientHeight),from=p<.5?0:1,q=2*p-from;
    shape.setAttribute('points',vertices.map(v=>v[from].map((x,i)=>Math.floor((i?83:120)+x*(1-q)+v[from+1][i]*q)).join(',')).join(' '));shape.setAttribute('transform','rotate('+p*32+' 120 83)');host.dataset.progress=String(Math.round(p*100));};
  f.onscroll=render;render();
});
const v47=(num,hint,build)=>{recipes['v47-'+num]={trigger:'工具操作',hint,build}};
v47(1,'點選印樣上的一格，替換內容或補回底層。選取框有實際遮罩。',(host)=>{
  const box=node('div','patch-board'),tiles=[],marks=['煩','躁','胖','子','字','型','工','房'];
  let i=2;const hole=new Set([2]);
  const update=()=>{tiles.forEach((t,k)=>{t.textContent=hole.has(k)?'□':marks[k];t.dataset.hole=String(hole.has(k));t.setAttribute('aria-pressed',String(k===i));});host.dataset.selected=String(i);};
  marks.forEach((_,k)=>{const b=button('','patch-tile');b.setAttribute('aria-label','選取第 '+(k+1)+' 格');b.onclick=()=>{i=k;update();};box.append(b);tiles.push(b);});
  const tools=node('div','v47-demo-tools'),patch=button('換成「印」'),fill=button('還原原字'),cut=button('挖空');
  const orig=[...marks];patch.onclick=()=>{marks[i]='印';hole.delete(i);host.dataset.state='replaced';update()};
  fill.onclick=()=>{marks[i]=orig[i];hole.delete(i);host.dataset.state='filled';update()};
  cut.onclick=()=>{hole.add(i);host.dataset.state='cut';update()};
  tools.append(patch,fill,cut);host.append(box,tools);update();
});
v47(2,'拖進度查看兩個圖層。調整三個關鍵影格的高度，就能改變指定圖層的走位。',(host)=>{
  const panel=node('div','timeline-demo'),a=node('span','track-mark','印'),b=node('span','track-mark track-two','墨');panel.append(a,b);
  const ui=node('div','timeline-demo-ui'),scrub=node('input','track-scrub'),select=node('select');
  for(const t of ['印','墨'])select.add(new Option(t,t));select.setAttribute('aria-label','選擇圖層');
  scrub.type='range';scrub.min=0;scrub.max=100;scrub.value=0;scrub.setAttribute('aria-label','圖層預覽進度');
  const values={印:[24,-32,18],墨:[-13,38,-16]}, keys=[0,50,100], fields=[];
  const evalY=(track,q)=>{const k=q>=.5?1:0,u=2*q-k,s=u*u*(3-2*u);return track[k]+(track[k+1]-track[k])*s;};
  const render=()=>{const p=+scrub.value/100;a.style.transform=transform((p-.5)*124,evalY(values.印,p));b.style.transform=transform((.5-p)*102,evalY(values.墨,p));host.dataset.progress=scrub.value;};
  scrub.oninput=render;
  const fieldsWrap=node('div','timeline-keyframes');
  keys.forEach((k,j)=>{const l=node('label','',k+'%'),input=node('input');input.type='number';input.min=-60;input.max=60;input.setAttribute('aria-label',k+'% 高度');l.append(input);fieldsWrap.append(l);fields.push(input);input.oninput=()=>{values[select.value][j]=line(+input.value||0,-60,60);render();};});
  const load=()=>fields.forEach((f,j)=>f.value=String(values[select.value][j]));select.onchange=load;
  ui.append(scrub,select,fieldsWrap);host.append(panel,ui);load();render();
});
v47(46,'選 2～24 張同尺寸的 PNG。按檔名的數字順序播放，畫布保留透明。檔案只在這一頁使用，不上傳。',(host)=>{
  const c=node('canvas','frame-demo');c.width=480;c.height=235;c.setAttribute('aria-label','透明序列預覽');
  const x=c.getContext('2d'),input=node('input');input.hidden=true;input.type='file';input.accept='image/png,.png';input.multiple=true;
  const bar=node('div','v47-demo-tools'),pick=button('選 PNG 影格'),play=button('播放序列'),scrub=node('input');scrub.type='range';scrub.min=0;scrub.max=7;scrub.value=0;scrub.setAttribute('aria-label','逐幀預覽');
  const status=label('示範：原創透明試樣 8 幀');bar.append(pick,play,scrub,input);host.append(c,bar,status);
  let frames=[],running=false,timer,epoch=0;
  const render=()=>{const k=+scrub.value;host.dataset.frame=String(k);x.clearRect(0,0,480,235);if(frames.length){const m=frames[k],s=Math.min(430/m.width,203/m.height);x.drawImage(m,240-m.width*s/2,117-m.height*s/2,m.width*s,m.height*s);}else{x.save();x.translate(240+Math.sin(k*Math.PI/4)*84,120-Math.abs(Math.sin(k*Math.PI/4))*41);x.rotate(k*Math.PI/16);x.fillStyle='#641888';x.fillRect(-51,-46,102,92);x.fillStyle='#fff1a7';x.font='900 54px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('印',0,0);x.restore();}};
  const halt=()=>{clearInterval(timer);play.textContent='播放序列';running=false;};
  play.onclick=()=>{if(running){halt();return;}running=true;play.textContent='暫停';timer=setInterval(()=>{scrub.value=(+scrub.value+1)%(+scrub.max+1);render();},124);};
  scrub.oninput=()=>{halt();render();};pick.onclick=()=>input.click();input.onchange=async()=>{halt();const turn=++epoch,list=Array.from(input.files).sort((a,b)=>a.name.localeCompare(b.name,'zh-Hant',{numeric:true}));if(list.length<2||list.length>24||list.some(f=>!/\.png$/i.test(f.name)||f.size>4_000_000)){status.textContent='請選 2～24 張 PNG，每張不超過 4 MB。';return;}const loaded=[];try{for(const f of list){const image=await createImageBitmap(f);loaded.push(image);if(image.width*image.height>1_500_000||(loaded[0]&&(loaded[0].width!==image.width||loaded[0].height!==image.height)))throw Error();}if(!host.isConnected||turn!==epoch){loaded.forEach(f=>f.close());return;}const m=loaded[0];if(m.width*m.height>1_500_000||loaded.some(f=>f.width!==m.width||f.height!==m.height))throw Error();frames.forEach(f=>f.close());frames=loaded;scrub.max=frames.length-1;scrub.value=0;status.textContent='已載入 '+frames.length+' 幀';render();}catch{loaded.forEach(f=>f.close());if(host.isConnected)status.textContent='PNG 無法讀取、尺寸不同或超過像素上限。';}};
  render();return()=>{epoch++;halt();frames.forEach(f=>f.close());};
});
/* Original press-room specimens, controlled by their own visible inputs. */
const hub=(host,cls,...children)=>{const field=put(node('div','workbench '+cls),...children);host.append(field);return field};
const scrollField=(host,cls,child,draw)=>{
  const well=hub(host,'work-scroll '+cls), inner=node('div','work-scroll-track'), pin=node('div','work-scroll-pin');
  pin.append(child);inner.append(pin);well.append(inner);well.tabIndex=0;well.setAttribute('aria-label','捲動展示區');
  const render=()=>{const p=line(well.scrollTop/Math.max(1,well.scrollHeight-well.clientHeight),0,1);draw(p,well.scrollTop);host.dataset.progress=p.toFixed(3);};well.onscroll=render;render();
  const reset=button('回到起點');host.append(reset);reset.onclick=()=>{well.scrollTop=0;render();};
  return well;
};
def(85,'指標','游標靠近時會推開活字；離開後回原位。',(host)=>{
  const f=hub(host,'work-disperse'), glyphs=Array.from('活字排印').map(ch=>node('span','',ch));f.append(...glyphs);
  f.onpointermove=e=>{for(const g of glyphs){const dx=e.clientX-(f.getBoundingClientRect().left+g.offsetLeft+g.offsetWidth/2),dy=e.clientY-(f.getBoundingClientRect().top+g.offsetTop+g.offsetHeight/2),dist=Math.hypot(dx,dy),m=45*Math.max(0,1-dist/125);g.style.transform=transform(-m*dx/Math.max(6,dist),-m*dy/Math.max(6,dist));}};
  f.onpointerleave=()=>glyphs.forEach(g=>g.style.transform='');
});
def(89,'切換','選一個輪廓，上一個形狀會連續變形成新形狀。',(host)=>{
  const c=node('canvas','work-canvas');c.width=600;c.height=284;c.setAttribute('aria-label','形狀變形畫布');const ctx=c.getContext('2d');
  const f=hub(host,'work-morph',c), menu=node('div','work-bar');f.append(menu);let token, from,begin;
  const routes=Array.from({length:4},(_,k)=>Array.from({length:120},(_,i)=>{const u=i/120,a=u*Math.PI*2,star=(1+Math.cos(a*5))*.5, cloud=1+.13*Math.cos(a*6)+.08*Math.sin(a*3);
    if(k===2)return [300+5.8*(16*Math.sin(a)**3),138-5.8*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))];
    const r=k===1?50+51*star:k===3?86*cloud:88;return [300+r*Math.sin(a)*(k===3?1.22:1),136-r*Math.cos(a)];}));
  const paint=(pts)=>{ctx.clearRect(0,0,600,284);ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle='#ecff91';ctx.fill();ctx.strokeStyle='#71e4d8';ctx.lineWidth=3;ctx.stroke();};
  let points=routes[0];paint(points);
  const controls=['圓形','星形','心形','雲朵'].map((s,i)=>{const b=button(s);b.setAttribute('aria-pressed',String(i===0));b.onclick=()=>{cancelAnimationFrame(token);from=points;begin=performance.now();controls.forEach((t,j)=>t.setAttribute('aria-pressed',String(i===j)));host.dataset.target=s;
    const step=now=>{const p=reduced()?1:line((now-begin)/520,0,1),g=p*p*(3-2*p);points=from.map(([x,y],j)=>[x+(routes[i][j][0]-x)*g,y+(routes[i][j][1]-y)*g]);paint(points);if(p<1)token=requestAnimationFrame(step);else host.dataset.shape=s;};token=requestAnimationFrame(step);};return b;});
  menu.append(...controls);return ()=>cancelAnimationFrame(token);
});
def(91,'切換','切換排法，同一批活字卡會從原位置滑到新位置。',(host)=>{
  const rows=hub(host,'work-reflow',...cards(),card('拓','手工拓印','樣張 D')),b=button('切換成橫排');host.append(b);let row=false;const kids=[...rows.children];
  b.onclick=()=>{const first=kids.map(k=>k.getBoundingClientRect());kids.forEach(k=>k.getAnimations().forEach(a=>a.cancel()));row=!row;rows.classList.toggle('is-row',row);b.textContent=row?'切換成方格':'切換成橫排';host.dataset.layout=row?'row':'grid';kids.forEach((k,i)=>{const last=k.getBoundingClientRect(),old=first[i];if(last.width>0&&last.height>0)fx(k,[{transform:`translate(${old.x-last.x}px,${old.y-last.y}px) scale(${old.width/last.width},${old.height/last.height})`},{transform:'none'}],{duration:450,easing:'cubic-bezier(.2,.8,.3,1)'});});};
});
def(92,'捲動','在框內往下捲。三張樣張逐一淡入，上方進度同步。',(host)=>{
  const fill=node('i'), stack=put(node('div','work-scroll-stack'),...cards());const bar=put(node('div','work-progress'),fill);const scene=put(node('div','work-scroll-scene'),bar,stack);
  scrollField(host,'',scene,p=>{fill.style.transform='scaleX('+p+')';[...stack.children].forEach((el,i)=>{const q=line(p*1.61-i*.25,0,1);el.style.opacity=.2+.8*q;el.style.transform=transform(0,25*(1-q));});});
});
def(93,'捲動','在框內向下捲，橫向樣張列會隨進度往左走。',(host)=>{
  const strip=put(node('div','work-hstrip'),...cards(),card('壓','壓印色版','樣張 D'),card('藏','完工收藏','樣張 E'));
  scrollField(host,'work-scroll-h',strip,p=>{const viewport=strip.parentElement.clientWidth;strip.style.transform=transform(-p*Math.max(0,strip.scrollWidth-viewport+10),0);});
});
def(102,'指標','滑入按鈕，字樣逐字翻轉，箭頭轉向。也可用 Tab 聚焦。',(host)=>{
  const b=button('','demo-button work-flip-button'),row=node('span','work-flip-label'),a=node('span','work-flip-arrow','↗');b.setAttribute('aria-label','翻看活字');row.setAttribute('aria-hidden','true');a.setAttribute('aria-hidden','true');
  [...'翻看活字'].forEach((l,i)=>{const g=put(node('span','work-flip-glyph'),node('span','',l),node('span','',l));g.style.setProperty('--delay',i*39+'ms');row.append(g);});b.append(row,a);hub(host,'work-center',b);b.onclick=()=>b.classList.toggle('is-active');
});
def(103,'指標','從按鈕不同位置滑入或滑出，看色塊跟著入口和出口。',(host)=>{
  const b=button('推開色版','demo-button work-ripple-button'),ink=node('span','work-ripple-ink'),t=node('span','work-ripple-title',b.textContent);b.replaceChildren(ink,t);hub(host,'work-center',b);let anim;
  const at=(e,inside)=>{const {x,y,b:r}=current(b,e);let a=x,d=y;if(!Number.isFinite(a)||e.type==='click'&&e.detail===0){a=r.width/2;d=r.height/2;}
    const radius=Math.ceil(Math.hypot(Math.max(a,r.width-a),Math.max(d,r.height-d)))+1,init='circle(0px at '+a+'px '+d+'px)',end='circle('+radius+'px at '+a+'px '+d+'px)';
    anim?.cancel();ink.style.clipPath=inside?end:init;anim=fx(ink,[{clipPath:inside?init:end},{clipPath:inside?end:init}],{duration:400,easing:'ease-out'});host.dataset.ink=inside?'in':'out';};
  b.onpointerenter=e=>at(e,true);b.onpointerleave=e=>at(e,false);b.onclick=e=>at(e,host.dataset.ink!=='in');b.onblur=e=>{if(host.dataset.ink==='in')at(e,false);};return()=>anim?.cancel();
});
def(107,'指標','在網格上移動游標。附近格線會隨指標亮起。',(host)=>{
  const f=hub(host,'work-gridlight',node('strong','','版面座標'));f.onpointermove=e=>{const p=current(f,e);f.style.setProperty('--mx',(p.x/p.b.width*100)+'%');f.style.setProperty('--my',(p.y/p.b.height*100)+'%');host.dataset.lit='on';};
  f.onpointerleave=()=>host.dataset.lit='off';
});
def(112,'指標','滑入紙樣，卡片浮起、框內圖樣放大。鍵盤聚焦也可試。',(host)=>{
  const b=button('','work-lift'),pic=put(node('span','work-lift-pic'),node('b','','版'));b.append(pic,node('strong','','孔版試印'),node('small','','朱紅／第一版'));hub(host,'work-center',b);b.onclick=()=>b.classList.toggle('is-active');
});
def(113,'指標','移動游標，卡緣與卡內的光會跟著移動。',(host)=>{
  const sheet=card('絹','絹網版','移動指標看反光'),f=hub(host,'work-cardlight',sheet);
  sheet.onpointermove=e=>{const p=current(sheet,e);sheet.style.setProperty('--mx',p.x+'px');sheet.style.setProperty('--my',p.y+'px');f.classList.add('is-active');};
  sheet.onpointerleave=()=>f.classList.remove('is-active');sheet.onclick=()=>f.classList.toggle('is-active');
});
def(122,'點擊','點任意位置，波紋從落點向外擴散。',(host)=>{
  const f=hub(host,'work-water',node('strong','','點這張靛藍紙'));f.tabIndex=0;f.setAttribute('role','button');f.setAttribute('aria-label','點一下產生波紋');
  const drop=(x,y)=>{const ring=node('i','work-wave');f.append(ring);ring.style.left=x+'px';ring.style.top=y+'px';const a=fx(ring,[{transform:'translate(-50%,-50%) scale(.08)',opacity:.95},{transform:'translate(-50%,-50%) scale(9)',opacity:0}],{duration:720,easing:'ease-out'});a.onfinish=()=>ring.remove();host.dataset.ripples=String(+(host.dataset.ripples||0)+1);};
  f.onclick=e=>{const p=current(f,e);drop(p.x,p.y);};f.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();drop(f.clientWidth/2,f.clientHeight/2);}};
});
def(124,'指標','移動游標照亮暗藏的活字，點一下可將光保留。',(host)=>{
  const b=button('','work-torch');b.setAttribute('aria-label','照亮紙樣');const sheet=put(node('span','work-torch-print'),node('strong','','夜間試印'),node('small','','只在光圈裡看得到'));b.append(sheet);hub(host,'work-center',b);let held=false;
  b.onpointermove=e=>{const p=current(b,e);b.style.setProperty('--mx',p.x+'px');b.style.setProperty('--my',p.y+'px');b.classList.add('is-lit');};
  b.onpointerleave=()=>b.classList.toggle('is-lit',held);b.onclick=()=>{held=!held;b.classList.toggle('is-lit',held);};
});
def(152,'捲動','往下捲，句子會依閱讀順序逐字點亮。',(host)=>{
  const para=node('p','work-reading'),chars=[...'紙面上的每一道刻痕，都留著手工試印的節奏。'].map(ch=>node('span','',ch));para.append(...chars);
  scrollField(host,'',para,p=>{chars.forEach((g,i)=>{const q=line(p*(chars.length+3)-i,0,1);g.style.opacity=.25+.75*q;g.classList.toggle('is-read',q>.85);});});
});
def(153,'捲動','小幅印樣放大到填滿框之後，才會出現標題。',(host)=>{
  const tile=put(node('div','work-zoom-tile'),node('span','','雕')),title=node('strong','work-zoom-title','雕版完成'),layer=put(node('div','work-zoom-layer'),tile,title);
  scrollField(host,'',layer,p=>{const s=.25+.75*line(p/.77,0,1);tile.style.transform=`scale(${s})`;title.style.opacity=line((p-.74)/.26,0,1);});
});
def(162,'指標','底線從左向右生長；離開從右端收起。可用 Tab 聚焦。',(host)=>{
  const b=button('查看試印','work-underlink');hub(host,'work-center',b);b.onclick=()=>b.classList.toggle('is-active');
});
def(163,'指標','滑入空心大字，看字從左側填實；也可以點按。',(host)=>{
  const b=button('','work-outline');b.setAttribute('aria-label','填滿試印二字');const txt=node('span','','試印'),cover=node('span','work-outline-fill','試印');cover.setAttribute('aria-hidden','true');b.append(txt,cover);hub(host,'work-center',b);b.onclick=()=>b.classList.toggle('is-active');
});

const scrollPanel=(host,cls,draw,...children)=>scrollField(host,cls,put(node('div','work-scroll-composition'),...children),draw);
const scrollHeader=(host,hide)=>{
  const nav=put(node('div','work-navwash'),node('b','','版房'),node('span','','試印　校樣　收藏'));
  const text=put(node('div','work-nav-copy'),node('strong','','留在紙面的刀痕'),node('small','','滑動版面查看頁首變化'));
  let last=0;
  scrollPanel(host,'', (p,top)=>{const gone=hide&&top>22&&top>last;nav.style.transform=gone?'translateY(-110%)':'none';nav.style.minHeight=hide?'52px':(69-28*p)+'px';nav.style.backgroundColor='rgba(65,39,99,'+(0.14+p*.62)+')';nav.style.backdropFilter='blur('+(p*13)+'px)';nav.firstElementChild.style.transform='scale('+(1-.26*p)+')';host.dataset.nav=gone?'hidden':(hide?'shown':p>.4?'compact':'expanded');last=top;},text,nav);
};
def(117,'捲動','往下捲，頁首由高變矮，標誌縮小，底下變成毛玻璃。',h=>scrollHeader(h,false));
def(127,'捲動','捲動延伸時間線，線碰到一個站點才顯示對應步驟。',(host)=>{
  const fill=node('i','work-timeline-fill'), rail=put(node('div','work-timeline-rail'),fill), rows=node('div','work-timeline-rows');
  const steps=['刻版','上墨','用紙','收存'].map((n,i)=>put(node('div','work-timeline-step'),node('span','',String(i+1)),node('b','',n)));rows.append(...steps);
  scrollPanel(host,'',p=>{fill.style.transform='scaleY('+p+')';let n=0;steps.forEach((el,i)=>{const q=line((p-i*.28)*8,0,1);el.style.opacity=q;el.style.transform=transform((1-q)*19,0);if(q>.95)n++;});host.dataset.steps=n;},put(node('div','work-timeline'),rail,rows));
});
def(132,'捲動','三張紙樣和說明從不同側入場，第二列與其他列反向。',(host)=>{
  const list=node('div','work-zlist');const rows=['色版','拓樣','成品'].map((n,i)=>put(node('div','work-zrow'),node('b','',n),node('span','','紙樣 0'+(i+1))));list.append(...rows);
  scrollPanel(host,'',p=>{rows.forEach((r,i)=>{const q=line((p-i*.27)*3.9,0,1),a=i%2?-1:1;r.firstElementChild.style.transform=transform((1-q)*-72*a,0);r.lastElementChild.style.transform=transform((1-q)*72*a,0);r.style.opacity=q;});},list);
});
def(154,'捲動','向下捲會逐張疊上新印樣，後面的舊紙樣會縮小與變暗。',(host)=>{
  const f=put(node('div','work-so-stack'),...cards());
  scrollPanel(host,'',p=>{const v=p*2.55;[...f.children].forEach((e,i)=>{const q=line(v-i+1,0,1),behind=line(v-i-.75,0,1);e.style.transform=transform((i-1)*15,144*(1-q)-26*behind,1-.16*behind);e.style.filter='brightness('+(1-behind*.36)+')';e.style.opacity=q;});host.dataset.topCard=String(Math.min(2,Math.floor(v)));},f);
});
def(156,'捲動','先往下捲再往上。向下時頁首收起；向上頁首立即滑出。',h=>scrollHeader(h,true));
def(157,'捲動','隨捲動描出一條串起三個工序的曲線。',(host)=>{
  const ns='http://www.w3.org/2000/svg', mk=(tag,attrs)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
  const svg=mk('svg',{viewBox:'0 0 540 218',role:'img','aria-label':'工序路線'}), path='M57 154 C180 172 145 47 273 73 S404 171 488 79';
  const front=mk('path',{d:path,pathLength:100,fill:'none',stroke:'#c6ffb7','stroke-width':5,'stroke-linecap':'round','stroke-dasharray':100});
  svg.append(mk('path',{d:path,fill:'none',stroke:'#684694','stroke-width':5}),front);
  [[57,154],[266,73],[488,79]].forEach(([cx,cy],i)=>{svg.append(mk('circle',{cx,cy,r:8,fill:'#f5add4'}));const t=mk('text',{x:cx,y:cy+31,fill:'#ffefbb','text-anchor':'middle','font-size':21});t.textContent=['開版','校色','完稿'][i];svg.append(t);});
  scrollPanel(host,'',p=>front.style.strokeDashoffset=100*(1-p),svg);
});
def(158,'捲動','往下捲時，框內圖案只移動一小段，標籤移得更快。',(host)=>{
  const art=put(node('div','work-parallax-art'),node('b','','山脊'),node('span','','手刻風景'));const frame=put(node('div','work-parallax-frame'),art), cap=node('span','work-parallax-caption','手工印刷／地形');
  scrollPanel(host,'',p=>{art.style.transform=transform(0,31-61*p);cap.style.transform=transform(0,57-114*p);},frame,cap);
});
def(159,'捲動','三行字隨捲動反向滑動，中間一行保持空心。',(host)=>{
  const lines=['字樣工作台','原創試印室','紙面有聲音'].map(s=>node('b','',s));const child=put(node('div','work-scroll-text'),...lines);
  scrollPanel(host,'',p=>{lines.forEach((n,i)=>n.style.transform=transform((i===1?-1:1)*(p-.5)*(170+i*28),0));},child);
});
def(160,'捲動','捲過三個區段，色調、字樣和對齊方式一起切換。',(host)=>{
  const top=node('span','','研發／01'), name=node('strong','','手刻'), stage=put(node('div','work-chapter-panel'),top,name);
  scrollPanel(host,'',p=>{const i=Math.min(2,Math.floor(p*3));stage.dataset.chapter=i;top.textContent=['研發／01','試樣／02','發行／03'][i];name.textContent=['手刻','拓色','完稿'][i];},stage);
});
def(210,'捲動','捲動右欄，左邊的原創紙樣固定，隨對應步驟交換。',(host)=>{
  const art=node('b','work-stage-key','拓'), col=put(node('div','work-side-sequence'),...cards(),card('收','歸檔印張','樣張 D'));const layout=put(node('div','work-side-compose'),art,col);
  scrollPanel(host,'',p=>{const i=Math.min(3,Math.floor(p*4));art.textContent=['拓','雕','印','藏'][i];art.dataset.plate=i;col.style.transform=transform(0,-p*Math.max(0,col.scrollHeight-183));},layout);
});
def(211,'捲動','往下捲看到右下角的進度按鈕，點了回到起點。',(host)=>{
  const flag=button('↑','work-top-ring');flag.setAttribute('aria-label','依閱讀進度返回頂部');const d=put(node('div','work-scroll-composition'),node('strong','','手工樣張索引'),flag);let well;
  well=scrollField(host,'',d,p=>{flag.hidden=p<.05;flag.style.setProperty('--turn',Math.round(p*360)+'deg');flag.setAttribute('title','已讀 '+Math.round(p*100)+'%');});
  flag.onclick=()=>well.scrollTo({top:0,behavior:reduced()?'instant':'smooth'});
});
def(281,'捲動','向下捲，左右門片從中間分開，露出下一份紙樣。',(host)=>{
  const a=node('b','work-door','開'),b=node('b','work-door','印'),reveal=node('strong','work-door-back','手工壓印');const gate=put(node('div','work-door-frame'),reveal,a,b);
  scrollPanel(host,'',p=>{a.style.transform='translateX('+(-p*111)+'%)';b.style.transform='translateX('+(p*111)+'%)';reveal.style.opacity=.45+.55*p;},gate);
});

v47('inkflow','自製的瀏覽器墨流試驗。以流場帶動透明顏料，朝字形聚集；不是 V47 原引擎或輸出檔。',(host)=>{
  const canvas=node('canvas','work-ink-canvas');canvas.width=576;canvas.height=312;canvas.setAttribute('aria-label','透明墨流試驗畫布');
  const ctx=canvas.getContext('2d'), temp=node('canvas');temp.width=144;temp.height=78;const t=temp.getContext('2d',{willReadFrequently:true});
  const field=hub(host,'work-ink',canvas),bar=node('div','work-bar'),textInput=node('input');textInput.type='text';textInput.maxLength=8;textInput.value='墨印';textInput.setAttribute('aria-label','聚墨目標文字');
  const origin=node('select');origin.setAttribute('aria-label','墨水注入方式');for(const [value,txt] of [['side','側邊注墨'],['swirl','迴旋注墨']]){const o=node('option','',txt);o.value=value;origin.append(o);}
  const go=button('模擬墨流'),play=button('播放'),seek=node('input');seek.type='range';seek.min=0;seek.max=15;seek.value=0;seek.setAttribute('aria-label','墨流影格');
  const status=label('按「模擬墨流」生成透明影格。');status.setAttribute('role','status');play.disabled=seek.disabled=true;
  bar.append(textInput,origin,go,play,seek);host.append(bar,status);let worker,timer,frames=[];
  const draw=()=>{const i=+seek.value;if(!frames[i])return;t.putImageData(new ImageData(frames[i],144,78),0,0);ctx.clearRect(0,0,576,312);ctx.imageSmoothingQuality='high';ctx.drawImage(temp,0,0,576,312);host.dataset.frame=i;};
  const stop=()=>{clearInterval(timer);timer=undefined;play.textContent='播放';};
  const run=()=>{const sample=textInput.value.trim();if(!sample){status.textContent='請先輸入要聚合的文字。';return;}stop();worker?.terminate();t.clearRect(0,0,144,78);t.fillStyle='#fff';t.textAlign='center';t.textBaseline='middle';t.font='900 44px sans-serif';t.fillText(sample,72,41,107);
    const data=t.getImageData(0,0,144,78).data,mask=new Float32Array(144*78);for(let i=0;i<mask.length;i++)mask[i]=data[4*i+3]/255;
    worker=window.makeOfflineInkWorker?.()??new Worker(new URL('ink-worker.js',document.baseURI));go.disabled=play.disabled=seek.disabled=true;host.dataset.inkstate='simulating';status.textContent='正在計算顏料流動與沉積…';
    const fail=()=>{go.disabled=false;host.dataset.inkstate='error';status.textContent='這次沒有產生影格，請再試一次。';worker?.terminate();worker=null;};
    worker.addEventListener('error',fail);worker.onmessage=e=>{if(e.data.error){fail();return;}frames=e.data.frames;worker.terminate();worker=null;go.disabled=play.disabled=seek.disabled=false;seek.max=frames.length-1;seek.value=Math.min(3,frames.length-1);status.textContent='已算出 '+frames.length+' 張透明影格';host.dataset.inkstate='ready';draw();};
    worker.postMessage({w:144,h:78,mask,count:16,source:origin.value},[mask.buffer]);
  };
  go.onclick=run;seek.oninput=()=>{stop();draw();};play.onclick=()=>{if(timer){stop();return;}if(+seek.value>=+seek.max)seek.value=0;draw();play.textContent='暫停';timer=setInterval(()=>{if(+seek.value>=+seek.max){stop();return;}seek.value=+seek.value+1;draw();},166);};return()=>{stop();worker?.terminate();};
});

const toggleClass=(el,key='is-active')=>el.classList.toggle(key);
const buttonPress=(b,event)=>{b.setAttribute('aria-pressed',String(event));};
def(116,'拖曳','拖動分線比對原色與套色版。鍵盤左右鍵也可以。',h=>{
  const A=node('div','work-compare-plate','原版'),B=node('div','work-compare-plate work-compare-top','套色'),f=hub(h,'work-compare',A,B),r=node('input');r.type='range';r.min=0;r.max=100;r.value=50;r.setAttribute('aria-label','左右對照分線');f.append(r);
  const apply=()=>{f.style.setProperty('--split',r.value+'%');h.dataset.split=r.value;};r.oninput=apply;apply();
});
def(144,'切換','切換頁籤，觀察膠囊先拉長再移到選中的位置。',h=>{
  const marker=node('i','work-tab-marker'),buttons=['刻版','套色','拓紙'].map(t=>button(t,'work-tab-button'));
  const f=hub(h,'work-tab-track',marker,...buttons);let active=0,animation;
  const apply=(i,motion)=>{const old=buttons[active],b=buttons[i],left=b.offsetLeft,prev=old.offsetLeft;animation?.cancel();marker.style.width=b.offsetWidth+'px';marker.style.transform='translateX('+left+'px)';if(motion){animation=fx(marker,[{transform:'translateX('+prev+'px)',width:old.offsetWidth+'px'},{transform:'translateX('+Math.min(left,prev)+'px)',width:(Math.abs(left-prev)+b.offsetWidth)+'px'},{transform:'translateX('+left+'px)',width:b.offsetWidth+'px'}],{duration:430,easing:'ease-out'});fx(b,[{transform:'scale(.88)'},{transform:'scale(1.14)'},{transform:'scale(1)'}]);}active=i;buttons.forEach((el,j)=>buttonPress(el,j===i));h.dataset.tab=i;};
  buttons.forEach((b,i)=>b.onclick=()=>apply(i,true));const obs=new ResizeObserver(()=>apply(active,false));obs.observe(f);apply(0,false);return()=>{obs.disconnect();animation?.cancel();};
});
def(146,'點擊','點一下，按鈕縮成圓形轉圈，完成打勾，再回原狀。',h=>{
  const b=button('準備印樣','work-status-button'),f=hub(h,'work-center',b);let a,bTimer;
  b.onclick=()=>{if(b.disabled)return;b.disabled=true;b.dataset.state='working';b.textContent='◌';h.dataset.status='working';a=setTimeout(()=>{b.dataset.state='done';b.textContent='✓';h.dataset.status='done';bTimer=setTimeout(()=>{b.dataset.state='idle';b.textContent='準備印樣';b.disabled=false;h.dataset.status='idle';},750);},1050);};
  return()=>{clearTimeout(a);clearTimeout(bTimer);};
});
def(147,'點擊','按加減，數字會從相對應的方向滾進。',h=>{
  const prev=button('−'),next=button('＋'),slot=put(node('span','work-count-slot'),node('b','','12'));prev.setAttribute('aria-label','減一張');next.setAttribute('aria-label','加一張');const f=hub(h,'work-inline',prev,slot,next);let n=12;
  const step=d=>{const old=slot.lastElementChild,b=node('b','',String(n+=d));slot.replaceChildren(old,b);fx(old,[{transform:'none'},{transform:transform(0,-31*d),opacity:0}],{duration:340}).onfinish=()=>old.remove();fx(b,[{transform:transform(0,31*d),opacity:0},{transform:'none',opacity:1}],{duration:340});h.dataset.count=n;};prev.onclick=()=>step(-1);next.onclick=()=>step(1);
});
def(148,'輸入','聚焦輸入框，標籤上移，底線從中間伸展。',h=>{
  const f=node('label','work-floating-label'),i=node('input'),l=node('span','','紙樣名稱');i.setAttribute('aria-label','紙樣名稱');i.placeholder=' ';f.append(i,l);hub(h,'work-center',f);
});
def(149,'點擊','點選星星，左側各星會依次點亮、彈起。',h=>{
  const stars=Array.from({length:5},(_,i)=>{const b=button('☆','work-star');b.setAttribute('aria-label','評 '+(i+1)+' 顆星');return b;});hub(h,'work-inline',...stars);
  stars.forEach((el,i)=>el.onclick=()=>{h.dataset.rating=i+1;stars.forEach((b,j)=>{b.getAnimations().forEach(a=>a.cancel());b.textContent=j<=i?'★':'☆';buttonPress(b,i===j);if(j<=i)fx(b,[{transform:'translateY(0)'},{transform:'translateY(-10px) scale(1.16)'},{transform:'none'}],{duration:310,delay:j*70});});});
});
def(151,'輸入','輸入三個以上字元的樣張編號；輸入太短會顯示錯誤。',h=>{
  const i=node('input'),b=button('檢查編號'),a=node('span','work-validation','');i.setAttribute('aria-label','樣張編號');a.setAttribute('role','status');const f=hub(h,'work-center',put(node('div','work-check-code'),i,b,a));
  const validate=()=>{const wrong=i.value.trim().length<3;h.dataset.valid=String(!wrong);i.setAttribute('aria-invalid',String(wrong));a.textContent=wrong?'樣張編號至少三個字元。':'編號可使用。';if(wrong)fx(i,[{transform:'translateX(0)'},{transform:'translateX(-9px)'},{transform:'translateX(8px)'},{transform:'translateX(-4px)'},{transform:'none'}]);fx(a,[{transform:'translateY(-7px)',opacity:0},{transform:'none',opacity:1}],{duration:260});};
  b.onclick=validate;i.onkeydown=e=>{if(e.key==='Enter')validate();};
});
def(165,'指標','把游標移到圓形紙樣，它會展開成直式作品卡。',h=>{
  const b=button('','work-unfold');b.setAttribute('aria-label','展開試印作品');b.append(node('strong','','朱'),node('small','','孔版朱印'));hub(h,'work-center',b);b.onclick=()=>toggleClass(b);
});
def(166,'指標','滑過一排圖示，左右鄰居也會被推開。',h=>{
  const icons=['◇','版','墨','紙','印','○'].map((t,i)=>button(t,'work-dock-button')),f=hub(h,'work-dock',...icons);
  const apply=n=>{icons.forEach((el,i)=>{const z=n<0?1:1+.52*Math.max(0,1-Math.abs(n-i)/2.3);el.style.setProperty('--dock-size',Math.round(40*z)+'px');el.style.setProperty('--dock-lift',Math.round((1-z)*20)+'px');});h.dataset.dock=n;};icons.forEach((b,i)=>{b.onpointerenter=b.onfocus=()=>apply(i);b.onclick=()=>apply(i);});f.onpointerleave=()=>apply(-1);f.onfocusout=e=>{if(!f.contains(e.relatedTarget))apply(-1);};
});
def(167,'指標','掃過三個選項，底色會從上一個位置跟過去。',h=>{
  const opts=['試印','墨色','紙樣'].map(s=>button(s,'work-tab-button')),m=node('i','work-hover-marker'),f=hub(h,'work-tab-track work-hover-track',m,...opts);
  const place=i=>{m.style.width=opts[i].offsetWidth+'px';m.style.transform='translateX('+opts[i].offsetLeft+'px)';m.style.opacity=1;h.dataset.hoverTab=i;};opts.forEach((b,i)=>{b.onpointerenter=b.onfocus=b.onclick=()=>place(i);});f.onpointerleave=()=>m.style.opacity=0;
});
def(168,'指標','滑過窄紙樣，這一片展開並顯示自己的說明。',h=>{
  const tabs=['一版','重印','色票','落款'].map((s,i)=>{const b=button(s,'work-panel-tile');b.style.setProperty('--plate',['#864a73','#3c7285','#98565a','#545da2'][i]);return b;});
  const f=hub(h,'work-panel-row',...tabs);const choose=i=>{tabs.forEach((b,j)=>b.classList.toggle('is-active',i===j));h.dataset.panel=i;};tabs.forEach((b,i)=>{b.onpointerenter=b.onfocus=b.onclick=()=>choose(i);});choose(0);
});
def(169,'指標','滑過或聚焦紙樣圖示，說明會由下方彈出。',h=>{
  const b=button('◫','work-tooltip-button'),hint=node('span','work-tooltip','打開原創版面');b.setAttribute('aria-label','查看紙樣提示');b.append(hint);hub(h,'work-center',b);b.onclick=()=>toggleClass(b);
});
def(171,'指標','滑過按鈕，看四邊分段依序描線。',h=>{
  const b=button('查看墨色','work-edge-button');b.append(...Array.from({length:4},(_,i)=>{const e=node('i','work-edge edge-'+i);return e;}));hub(h,'work-center',b);b.onclick=()=>toggleClass(b);
});
def(232,'點擊','按住壓印鍵，按鈕向下直到厚度消失。',h=>{
  const b=button('按住壓印','work-press-key');hub(h,'work-center',b);b.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')b.classList.add('is-active');};b.onkeyup=b.onblur=()=>b.classList.remove('is-active');
});
def(233,'點擊','點擊果凍章，章面壓扁、拉長再彈回。',h=>{
  const b=button('彈性章','work-jelly-key');hub(h,'work-center',b);const shake=()=>{b.getAnimations().forEach(a=>a.cancel());fx(b,[{transform:'scale(1)'},{transform:'scale(1.23,.74)'},{transform:'scale(.84,1.17)'},{transform:'scale(1.1,.93)'},{transform:'scale(1)'}],{duration:580,easing:'ease-out'});};b.onpointerenter=shake;b.onclick=shake;
});
def(237,'指標','滑過後箭頭向右退出，另一支由左進場，文字留出空間。',h=>{
  const b=button('','work-arrow-key'),left=node('span','work-arrow-left','→'),right=node('span','work-arrow-right','→');b.append(left,node('b','','查看樣張'),right);hub(h,'work-center',b);b.onclick=()=>toggleClass(b);
});
def(240,'指標','滑到加號上，按鈕伸長，文字從右側出現。',h=>{
  const b=button('','work-expand-key');b.setAttribute('aria-label','新增試樣');b.append(node('b','','＋'),node('span','','新增試樣'));hub(h,'work-center',b);b.onclick=()=>toggleClass(b);
});
def(245,'拖曳','調整刀痕深度，膠囊數值會跟著滑桿。',h=>{
  const r=node('input'),val=node('output','work-slider-value','45');r.type='range';r.min=0;r.max=100;r.value=45;r.setAttribute('aria-label','刀痕深度');const pin=put(node('div','work-value-range'),val,r);hub(h,'work-center',pin);
  const apply=()=>{pin.style.setProperty('--mark',r.value+'%');val.textContent=r.value;h.dataset.depth=r.value;};
  r.oninput=apply;r.onpointerdown=()=>pin.classList.add('is-active');r.onpointerup=r.onpointercancel=()=>pin.classList.remove('is-active');r.onblur=()=>pin.classList.remove('is-active');apply();
});
def(247,'切換','點放大鏡，圓鈕向左展開輸入框；Esc 關閉。',h=>{
  const b=button('⌕','work-search-key'),i=node('input'),f=hub(h,'work-expand-search',i,b);b.setAttribute('aria-label','展開搜尋框');i.setAttribute('aria-label','試印搜尋');i.placeholder='搜尋版面';i.disabled=true;
  const change=()=>{const on=toggleClass(f);i.disabled=!on;buttonPress(b,on);if(on)i.focus();else b.focus();};b.onclick=change;i.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();change();}};
});
def(248,'切換','打開選單，樣式一項項滑入，箭頭跟著翻向上。',h=>{
  const b=button('選擇紙張 ▾'),list=node('div','work-drop-list');list.hidden=true;hub(h,'work-demo-dropdown',b,list);
  const apply=show=>{b.setAttribute('aria-expanded',String(show));list.hidden=!show;b.textContent=(b.dataset.val||'選擇紙張')+(show?' ▴':' ▾');h.dataset.expanded=String(show);if(show)[...list.children].forEach((item,i)=>fx(item,[{opacity:0,transform:'translateY(-9px)'},{opacity:1,transform:'none'}],{duration:250,delay:i*60}));};
  ['厚磅紙','棉紙','牛皮紙'].forEach(text=>{const option=button(text);option.onclick=()=>{b.dataset.val=text;apply(false);b.focus();};list.append(option);});b.onclick=()=>apply(list.hidden);apply(false);
});
def(249,'輸入','輸入文字按 Enter 加入。按 × 或在空欄按退格會移除標籤。',h=>{
  const input=node('input'),bag=node('div','work-tag-bag');input.setAttribute('aria-label','新增試印標籤');input.placeholder='輸入標籤';hub(h,'work-tags',bag,input);
  const count=()=>h.dataset.tags=bag.querySelectorAll('button:not([disabled])').length;
  const drop=b=>{if(!b||b.disabled)return;b.disabled=true;count();fx(b,[{transform:'scale(1)',opacity:1},{transform:'scale(.65)',opacity:0}],{duration:220}).onfinish=()=>b.remove();};
  input.onkeydown=e=>{if(e.key==='Enter'&&input.value.trim()){if(+h.dataset.tags>=10)return;const b=button(input.value.trim().slice(0,14)+' ×','work-tag');bag.append(b);input.value='';b.onclick=()=>drop(b);count();fx(b,[{transform:'scale(.65)',opacity:0},{transform:'scale(1.06)',opacity:1},{transform:'scale(1)'}]);}else if(e.key==='Backspace'&&!input.value)drop([...bag.children].filter(x=>!x.disabled).at(-1));};count();
});

function has(id){return Object.hasOwn(recipes,id)}
function mount(id,root){const r=recipes[id];if(!r)return;const scene=node('div','native-interaction');scene.tabIndex=-1;scene.dataset.effect=id;scene.setAttribute('aria-label',r.trigger+'操作區');root.replaceChildren(scene);
  const cleanup=r.build(scene,{root});return()=>{cleanup?.();scene.querySelectorAll('*').forEach(el=>el.getAnimations().forEach(a=>a.cancel()));scene.remove();};
}
window.InteractiveDesk={has,mount,get:id=>recipes[id],ids:Object.keys(recipes)};
})();
