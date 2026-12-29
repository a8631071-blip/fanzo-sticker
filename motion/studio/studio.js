const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],dialog=$("dialog"),detail=$("#detail"),tiles=$("#tiles")
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const code16=i=>String(i<35?i+1:i<77?i+10:i-41).padStart(3,'0')
const num=i=>String(i+1).padStart(2,'0')
let stopped=matchMedia('(prefers-reduced-motion: reduce)').matches,page=1,group=6,opened=-1,previous='',focusId=''
const visible=new Set()
const observer=new IntersectionObserver(rows=>{
 for(const row of rows){if(row.isIntersecting)visible.add(row.target);else visible.delete(row.target)}
 refresh()
},{threshold:0.08})
function refresh(){
 for(const im of all('[data-run]')){
 const on=visible.has(im)&&(!dialog.open||dialog.contains(im))&&!document.hidden&&!stopped
 const next=on?im.dataset.run:im.dataset.still
 if(im.dataset.pending===next)continue
 im.dataset.pending=next
 if(im.getAttribute('src')===next)continue
 const buffer=new Image()
 buffer.onload=()=>{if(im.isConnected&&im.dataset.pending===next)im.src=next}
 buffer.onerror=()=>{if(im.dataset.pending===next)delete im.dataset.pending}
 buffer.src=next
 }
 all('[data-pause]').forEach(x=>x.textContent=buttons[+stopped])
}
function observe(){all('[data-run]').forEach(im=>observer.observe(im));refresh()}
function unload(box){box.querySelectorAll('[data-run]').forEach(im=>{observer.unobserve(im);visible.delete(im)})}
function watch(im,src,still){im.dataset.run=src;im.dataset.still=still}
for(const im of all('main img')){
 const src=im.getAttribute('src')
 if(/^(a\d|m[234]|cat[1-9]|catMix|fx\/)/.test(src))watch(im,src,'posters/'+src.split('/').pop()+'.webp')
}
let reopen,viewURL
function reveal(title,html){
 unload(detail);$('dialog b').textContent=title;detail.innerHTML=html
 FanzoNav.open(dialog,reopen,viewURL)
 dialog.scrollTop=0;observe()
}
function playStaticPair(btn){
 const i=btn.dataset.num;reopen=()=>playStaticPair(btn);viewURL=FanzoNav.route('example',i)
 reveal(btn.innerText.replace('↗',''),'<div class="split">'+btn.dataset.pair.split('|').map((s,k)=>'<figure><img width="512" height="512" style="height:auto;object-fit:contain" src="still'+i+'.png" '+(k?'data-run="a'+i+'.png" data-still="posters/a'+i+'.png.webp"':'')+'><figcaption>'+s+'</figcaption></figure>').join('')+'</div><button data-pause class="tag"></button>')
 const note=document.createElement('p')
 note.textContent=window.fanzoText.loading;detail.prepend(note)
 const pics=Array.from(detail.querySelectorAll('img'))
 const wait=pic=>new Promise(resolve=>{
  if(pic.complete&&pic.naturalWidth)return resolve()
  pic.addEventListener('load',resolve,{once:true})
  pic.addEventListener('error',()=>{pic.alt='⚠ '+pic.getAttribute('src');resolve()},{once:true})
 })
 Promise.all(pics.map(wait)).then(()=>note.remove())
}
function copy(b){
 const initial=b.textContent;const text=b.parentNode.querySelector('p').innerText
 function done(){b.textContent=L[20];setTimeout(()=>b.textContent=initial,1500)}
 function backup(){const t=document.createElement('textarea');b.parentNode.append(t);t.value=text;t.select();if(document.execCommand('copy')){done();t.remove()}}
 if(navigator.clipboard)navigator.clipboard.writeText(text).then(done,backup);else backup()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.hasAttribute('data-pause')){stopped=!stopped;refresh()}
 if(b.dataset.num)playStaticPair(b)
 if(b.hasAttribute('data-copy'))copy(b)
 if(b.classList.contains('replay')){stopped=false;refresh();b.closest('section').querySelectorAll('[data-run]').forEach(im=>{if(visible.has(im)){im.src=im.dataset.run+'?r='+Date.now()}})}
 if(b.id==='close')dialog.close()
 if(b.dataset.bg)$('#stage').className=b.dataset.bg
 if(b.dataset.fx)openFx(+b.dataset.fx)
 if(b.dataset.group){group=+b.dataset.group;page=1;render()}
 if(b.dataset.page){page=+b.dataset.page;render();$('#library').scrollIntoView({behavior:'instant'})}
 if(b.dataset.clear){$('#find').nextElementSibling.textContent='';matchList=null;group=6;page=1;$('#find').value='';render()}
})
function syncLang(){if(!location.hash.startsWith('#r='))all('.lang').forEach(a=>a.hash=location.hash)}
dialog?.addEventListener('close',()=>{if(!dialog.open){unload(detail);detail.replaceChildren();opened=-1;syncLang();refresh()}})
dialog.addEventListener('click',e=>{if(e.target===dialog){let r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}})
const safeKeys=new Set(['bounce','breath','scale','jelly','swayX','swayY','shake'])
const normalize=q=>q.normalize('NFKC').toLowerCase().trim()
const topics=[
 ['嘴巴 嘴唇 眼睛 眼皮 耳朵 表情 局部 連底 保護 嘴 mouth eyes ears face lips region safe 口 目 耳 部分 境界保護 ปาก ตา หู เฉพาะส่วน ป้องกันขอบ',[5,6,7,8,9,10,16]],
 ['星星 配件 三物件 拆件 分離 分拆 星星旋轉 自動拆件 多物件 stars accessories object split parts 星 パーツ 分割 ดาว วัตถุ แยกชิ้น',[10,14,34,47,48,52]],
 ['商品 瓶子 香水 金屬 展示 products bottle metal perfume 商品 ボトル 金属 香水 สินค้า ขวด โลหะ น้ำหอม',[1,19,38,53,64]],
 ['生氣 驚訝 尷尬 情緒 漫畫 震驚 表情 angry surprise comic emotion 怒り 驚き 漫画 感情 โกรธ ตกใจ การ์ตูน อารมณ์',[70,71,74,75,84]],
 ['文字 標題 廣告 招牌 字型 價格 促銷 text title ads price sale 文字 タイトル 広告 価格 ข้อความ หัวข้อ โฆษณา ราคา',[19,30,32,67,77,82,86]],
 ['標誌 品牌 logo brand ロゴ ブランド โลโก้ แบรนด์',[19,36,42,46,82]]
]
function matchFx(i,query){
 const [key,name,group]=catalog[i],code=code16(i)
 const aliases=topics.filter(t=>t[1].includes(+code)).map(t=>t[0])
 const text=normalize([code,key,name,L[group],...aliases].join(' '))
 return query.split(/[\s,，/／]+/u).every(q=>/^\d{1,3}$/.test(q)?+q===+code:text.includes(q))
}
function render(){
 const query=normalize($('#find').value)
 const matches=catalog.map((v,i)=>i).filter(i=>(group===6||catalog[i][2]===group)&&(matchList&&query?matchList.includes(i):matchFx(i,query)))
 const count=Math.max(1,Math.ceil(matches.length/50));page=Math.max(1,Math.min(count,page))
 $('.filter').innerHTML=[6,7,8,9,10,11].map(j=>'<button class="tag" data-group="'+j+'" aria-pressed="'+(group===j)+'">'+L[j]+'</button>').join('')
 for(const p of all('.pager'))p.innerHTML='<button data-page="'+(page-1)+'" '+(page===1?'disabled':'')+'>← '+L[12]+'</button><b>'+page+' / '+count+'　·　'+matches.length+'</b><button data-page="'+(page+1)+'" '+(page===count?'disabled':'')+'>'+L[13]+' →</button>'
 unload(tiles)
 tiles.innerHTML=matches.slice((page-1)*50,page*50).map(i=>'<button data-fx="'+i+'"><img width="256" height="256" decoding="async" src="fx/'+num(i)+'.webp" data-still="fx/'+num(i)+'.webp" data-run="fx/'+num(i)+'.png"><small>'+code16(i)+' / '+L[catalog[i][2]]+'</small><b>'+esc(catalog[i][1])+'</b></button>').join('')||'<p>'+L[57]+' <button data-clear="1">'+L[52]+'</button></p>'
 observe()
}
function openFx(i,deep=false){
 if(opened<0)previous=deep?'#library':location.hash
 const [key,name,category,scopes,params]=catalog[i],aux=i===37?L[37]:i===42?L[38]:''
 const safe=safeKeys.has(key),region=scopes.includes(L[16])
 const scopeLabels=scopes.filter(s=>s!==L[16])
 if(region){if(safe)scopeLabels.push(L[64]);scopeLabels.push(L[65])}
 const note=region?(safe?L[66]:L[67]):L[68]
 reopen=()=>openFx(i);viewURL='#'+key;opened=i
 window.fanzoEvent?.('view_effect',+code16(i))
 const fn=x=>esc(x.replace('@',name+' ('+key+')'))
 reveal(L[70]+' '+code16(i)+'　'+name,`<div class="fxdetail"><div><div id="stage"><img src="fx/${num(i)}.png"></div><div class="filter">${['night','light','check'].map((bg,n)=>'<button class="tag" data-bg="'+bg+'">'+L[n+22]+'</button>').join('')}</div><div class="pager"><button data-fx="${(i+85)%86}">←</button><b>${esc(name)}</b><button data-fx="${(i+1)%86}">→</button></div></div><article><div class="fanzo-votes" data-id="${code16(i)}"></div><em>${L[category]} / ${key}</em><h3>${L[17]}</h3>${scopeLabels.join(' · ')}<div class="scope">${note}</div><h3>${L[34]}</h3>${fn(L[i>=77?36:35])} ${aux}<h3>${L[18]}</h3>${params.map(([a,b])=>'<div class="param"><b>'+esc(a)+'</b> '+esc(b)+'</div>').join('')||L[39]}<div class="prompt"><small>${L[42]}</small><p>${aux} ${fn(L[21])}</p><button data-copy>${L[19]}</button></div><a href="${document.querySelector('header nav a:nth-child(3)').getAttribute('href')}#quick-start">${L[51]} ↗</a></article></div>`)
 window.fanzoVotes?.();syncLang()
}
function jump(){
 if(location.hash.startsWith('#r='))return
 syncLang();const key=location.hash.slice(1)
 if(tiles){
 let i=catalog.findIndex(v=>v[0]===key)
 if(i>=0){if(dialog.open)return;FanzoNav.replace('#library');if(!prior)page=Math.floor(i/50)+1;render();openFx(i,true);return}
 if(key==='actions'){page=2;render();$('#library').scrollIntoView()}
 }
 const el=document.getElementById(key)
 if(el?.tagName==='SECTION'){
  el.scrollIntoView({block:'start',behavior:'instant'})
 }
 if(el?.tagName==='DETAILS'){
  el.open=true
  const locate=()=>{if(location.hash.slice(1)===key&&el.open)el.scrollIntoView({block:'start',behavior:'instant'})}
  locate()
  document.fonts.ready.then(()=>requestAnimationFrame(locate))
 }
}
let matchList=null
const prior=FanzoNav.translate(location.pathname.split('/').pop().split(/[.-]/)[0],()=>tiles?{page,group,stopped,q:$('#find').value,ids:catalog.map((_,i)=>i).filter(i=>matchFx(i,normalize($('#find').value)))}:{})
if(tiles){
 const hint=document.createElement('small');$('#find').after(hint)
 if(prior){
  page=prior.page;group=prior.group;stopped=prior.stopped;$('#find').value=prior.q
  if(prior.q&&prior.ids.length&&!catalog.some((_,i)=>(group===6||catalog[i][2]===group)&&matchFx(i,normalize(prior.q)))){
   matchList=prior.ids;hint.textContent=FanzoNav.labels[3]
  }
 }
 $('#find').oninput=()=>{matchList=null;hint.textContent='';page=1;render()};render()
}
if(dialog){FanzoNav.share($('#close').parentNode);$('#close').parentNode.append($('#close'))}
for(const lesson of all('details[id^="lesson-"]'))lesson.addEventListener('toggle',()=>{
 if(lesson.open)FanzoNav.replace('#'+lesson.id)
 else if(location.hash==='#'+lesson.id)FanzoNav.replace(location.pathname+location.search)
 syncLang()
})
window.addEventListener('hashchange',()=>{if(FanzoNav.returning)syncLang();else jump()});document.addEventListener('visibilitychange',refresh);jump();observe()
document.addEventListener('keydown',e=>{if(opened>=0&&!document.querySelector('.fanzo-box[open]')&&['ArrowLeft','ArrowRight'].includes(e.key))openFx((opened+(e.key==='ArrowLeft'?85:1))%86)})

for(const im of all('.case img[data-run]')){
 im.tabIndex=0;im.role='button';im.setAttribute('aria-label',fanzoText.zoom+' · '+im.alt)
 const zoomCase=()=>{
  reopen=zoomCase;viewURL=FanzoNav.route('case',all('.case img[data-run]').indexOf(im)+1)
  reveal(fanzoText.zoom,'<div class="fanzo-closeup"><div class="crop"><img alt=""></div><div class="pager"></div><p></p></div>')
  const box=detail.querySelector('.crop'),bar=detail.querySelector('.pager')
  const img=box.querySelector('img')
  img.src=im.dataset.run;img.alt=im.alt
  detail.querySelector('p').textContent=im.alt
  ;[fanzoText.whole,...fanzoText.parts.split(',')].forEach((label,i)=>{
   const btn=document.createElement('button')
   btn.className='tag';btn.textContent=label
   btn.onclick=()=>{box.dataset.crop=i;[...bar.children].forEach(b=>b.setAttribute('aria-pressed',b===btn))}
   bar.append(btn);if(!i)btn.click()
  })
 }
 im.onclick=zoomCase;im.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();zoomCase()}}
}

const incoming=/^(case|example)-(\d+)$/.exec(new URL(location.href).searchParams.get('view'))
if(incoming){
 const target=all(incoming[1]==='case'?'.case img[data-run]':'[data-num]')[+incoming[2]-1]
 if(target){FanzoNav.replace(FanzoNav.route());target.click()}
}
