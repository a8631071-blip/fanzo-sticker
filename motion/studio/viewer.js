let z=[],focusSide=1,linked=true,view=0,fitMode=true,full=false,serial=0,wanted=0,current=null,holding=false
const clamp=(a,m,M)=>Math.max(m,Math.min(M,a))
const dims=[1024,960],stage=$('.stage'),notice=$('#notice')
const pathFor=(a,i,hq)=>hq?[a.src,a.ani][i]:[a.src,a.ani][i].replace('.png','.webp')
const fitted=i=>Math.min(panes[i].clientWidth/widthOf(i),panes[i].clientHeight/(widthOf(i)*1.5))
const widthOf=i=>full?dims[i]:360
function draw(){
 if(!current)return
 panes.forEach((p,i)=>{
  if(p.hidden)return
  const a=z[i],still=!i||holding,w=widthOf(still?0:1)*a.s
  const dx=Math.max(0,(w-p.clientWidth)/2),dy=Math.max(0,(w*1.5-p.clientHeight)/2)
  a.x=clamp(a.x,-dx,dx);a.y=clamp(a.y,-dy,dy)
  for(const im of p.querySelectorAll('img')){
   im.style.width=(widthOf(im.classList.contains('still')?0:1)*a.s)+'px'
   im.style.transform='translate(-50%,-50%) translate('+a.x+'px,'+a.y+'px)'
  }
  p.classList.toggle('selected',!linked&&!view&&focusSide===i)
  p.querySelector('span').textContent=(still?words.still+' · '+rows[cur].name:words.motion+' · '+rows[cur].motion)+' · '+Math.round(a.s*100)+'%'
 })
 const val=Math.round(z[focusSide].s*100)
 $('#pct').min=$('#slider').min=Math.min(25,val)
 $('#pct').max=$('#slider').max=Math.max(500,val)
 $('#pct').value=$('#slider').value=val
 $('#sync').disabled=!!view;$('#sync').classList.toggle('on',linked);$('#sync').textContent=linked?words.sync:words.ind
}
function fit(){fitMode=true;z=panes.map((p,i)=>({s:fitted(i)||1,x:0,y:0}));draw()}
function update(i,s,x=0,y=0,mx=0,my=0){
 if(!current)return
 focusSide=i;const a=z[i];fitMode=false;const r=s/a.s
 z[i]={s,x:x+(a.x-x)*r+mx,y:y+(a.y-y)*r+my}
 if(linked&&!view)z[1-i]={...z[i]}
 draw()
}
function zoom(s,i=focusSide,x=0,y=0){update(i,clamp(s,.25,5),x,y)}
function mode(m){
 view=m;focusSide=m===1?0:1;panes[0].hidden=m===2;panes[1].hidden=m===1
 all('.controls .tabs button').forEach((a,i)=>a.classList.toggle('on',i===m))
 $('#hold').disabled=m===1;fit()
}
all('.controls .tabs button').forEach((a,i)=>a.onclick=()=>mode(i))
$('#fit').onclick=fit
$('#actual').onclick=()=>{if(!full)return loadPair(wanted,true,true);fit();zoom(1);if(!view&&!linked){z[1-focusSide].s=1;draw()}}
$('#sync').onclick=()=>{linked=!linked;if(linked)z[1-focusSide]={...z[focusSide]};draw()}
$('#minus').onclick=()=>zoom(z[focusSide].s/1.25);$('#plus').onclick=()=>zoom(z[focusSide].s*1.25)
$('#slider').oninput=$('#pct').onchange=e=>zoom(+e.target.value/100)
$('#pct').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();stage.tabIndex=-1;stage.focus({preventScroll:true})}}
panes.forEach((p,i)=>{
 const points=new Map()
 let swipe=null
 function pos(e){const b=p.getBoundingClientRect();return [e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2]}
 p.onwheel=e=>{e.preventDefault();if(current)zoom(z[i].s*Math.exp(-e.deltaY*.0016),i,...pos(e))}
 p.ondblclick=e=>{if(!current)return;if(z[i].s>fitted(i)*1.1)fit();else zoom(Math.max(1,fitted(i)*2),i,...pos(e))}
 p.onpointerdown=e=>{
  if(!current)return
  focusSide=i;points.set(e.pointerId,pos(e));p.setPointerCapture(e.pointerId);draw()
  swipe=e.pointerType==='touch'&&points.size===1&&(fitMode||z[i].s<=fitted(i)+.001)?pos(e):null
 }
 p.onpointermove=e=>{
  if(!points.has(e.pointerId)||!current||swipe)return
  const [x,y]=points.get(e.pointerId),[u,v]=pos(e),s=z[i].s
  if(points.size===2){
   const [X,Y]=[...points].find(([id])=>id!==e.pointerId)[1]
   update(i,clamp(s*Math.hypot(u-X,v-Y)/Math.max(1,Math.hypot(x-X,y-Y)),.25,5),(x+X)/2,(y+Y)/2,(u-x)/2,(v-y)/2)
  }else update(i,s,0,0,u-x,v-y)
  points.set(e.pointerId,[u,v])
 }
 p.onlostpointercapture=p.onpointercancel=p.onpointerup=e=>{
  if(!points.delete(e.pointerId))return
  if(swipe&&e.type==='pointerup'){
   const [x,y]=pos(e),dx=x-swipe[0]
   if(Math.abs(dx)>38&&Math.abs(dx)>1.6*Math.abs(y-swipe[1]))step(dx<0?1:-1)
  }
  swipe=null
 }
})
function hold(on){
 if(!current)return
 holding=on;panes[1].querySelector('.still').hidden=!on;panes[1].querySelector('.motion').hidden=on;draw()
}
$('#hold').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);hold(true)}
$('#hold').onlostpointercapture=()=>hold(false)
$('#replay').onclick=()=>{if(view===1)mode(0);loadPair(wanted,full,false,true)}
$('#quality').onclick=()=>loadPair(wanted,!full)
const warmed=new Map()
function preload(){
 const keep=new Set()
 for(const offset of [-1,1])for(let i=0;i<2;i++){
  const url=pathFor(rows[(cur+offset+rows.length)%rows.length],i,false)
  keep.add(url)
  if(!warmed.has(url)){const im=new Image();im.fetchPriority='low';im.src=url;warmed.set(url,im)}
 }
 for(const key of warmed.keys())if(!keep.has(key))warmed.delete(key)
}
async function loadPair(i,hq,actual=false,replay=false){
 const token=++serial,a=rows[i];wanted=i
 notice.hidden=false;notice.textContent=words.loading+' '+a.id+' · '+(hq?words.high:words.fast)
 const images=[0,1].map(k=>{
  const im=new Image();im.alt=k?a.motion:a.name;im.className=k?'motion':'still'
  im.src=pathFor(a,k,hq)+(replay&&k?'?replay='+token:'')
  return im
 })
 let timer
 try{
  await Promise.race([Promise.all(images.map(im=>im.decode())),new Promise((_,reject)=>timer=setTimeout(reject,60000))])
  if(token!==serial||!d.open)return
  const reset=!current||full!==hq
  holding=false;current=a;full=hq;cur=i
  panes.forEach((p,k)=>{p.querySelectorAll('img').forEach(im=>im.remove());p.prepend(images[k])})
  const alt=images[0].cloneNode();alt.hidden=true;panes[1].prepend(alt)
  stage.style.setProperty('--paper',a.color)
  describeArt(i)
  $('#quality').textContent=(hq?words.fast:words.load+' · '+(sizes[Number(a.id)-1].reduce((x,y)=>x+y)).toFixed(1)+' MB')
  $('#quality').classList.toggle('on',hq)
  $('#qualityState').textContent=hq?words.high:words.fast+' · 360 × 540'
  if(reset||fitMode)fit();else draw()
  if(actual){fitMode=false;z.forEach(t=>t.s=1);draw()}
  notice.hidden=true;preload()
 }catch{
  if(token!==serial||!d.open)return
  notice.textContent=words.fail+' '+a.id+' '
  const retry=document.createElement('button');retry.className='btn';retry.textContent=words.retry
  retry.onclick=()=>loadPair(i,hq,actual,replay);notice.append(retry)
 }finally{clearTimeout(timer)}
}
function openArt(i){
 if(!d.open){
  current=null;linked=true;full=false;holding=false
  all('.more details').forEach(e=>e.open=false)
  d.querySelector('strong').textContent='';$('#save').replaceChildren()
  $('#quality').textContent=words.high;$('#qualityState').textContent=''
  d.showModal();mode(0)
 }
 loadPair(i,full)
}
function step(k){if(rows.length)loadPair((wanted+k+rows.length)%rows.length,full)}
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1)
d.onkeydown=e=>{
 if(e.target.tagName==='INPUT')return
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
}
d.addEventListener('close',()=>{serial++;current=null;warmed.clear();all('.pane img').forEach(im=>im.remove())})
new ResizeObserver(()=>{if(d.open&&current)fitMode?fit():draw()}).observe(stage)
