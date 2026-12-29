(()=>{
'use strict'
const $=id=>document.getElementById(id), T=window.fanzoText, names=T.effects.split(','), emit=(k,v)=>window.fanzoEvent?.(k,v)
const E=['breath','bounce','jelly','swayX','swayY','spin','heartbeat','wag','shine','glow','flash','sparkle']
const presets=[[0,8],[1,2],[7,9],[4,0],[7,11],[3,8,9],[1,5,11],[6,10]]
const clone=x=>JSON.parse(JSON.stringify(x)),fmt=JSON.stringify,clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x)),round=x=>Math.round(x*10000)/10000
const field=(i,p=50)=>({power:p,speed:1,dir:1,color:i===9?'#3bcaff':i===11?'#ffe272':'#ffffff',off:false})
const makeFx=arr=>Object.fromEntries(arr.map(i=>[E[i],field(i)]))
const target=(rect=null,fx={})=>({rect,fx,mode:'auto',mute:false,lock:false,name:''})
const demo=()=>[target(null,{breath:field(0,28)}),target([.032,.275,.168,.22],makeFx([5])),target([.808,.45,.145,.182],makeFx([1])),target([.447,.509,.105,.093],makeFx([2]))].map((x,i)=>({...x,name:i?T.parts.split(',')[i-1]:''}))
const trial=document.createElement('canvas'),checkView=FanzoPreview(trial)
trial.id='trial'
const before=document.createElement('canvas'),previous=FanzoPreview(before)
let isCat=true
if(matchMedia('(max-width:850px)').matches)document.querySelector('.panel details').open=false
const engine=FanzoPreview($('output')),lite=FanzoPreview($('lite')),simple=[target(null,makeFx([0,8]))]
let ts=demo(),index=0,key='breath',solo=null,edit='',drag,paused=matchMedia('(prefers-reduced-motion:reduce)').matches,original=false,zoom=1,bg=0,clock=0,last=0,ready=false,dirty=true,candidate=null,variants=[],history=[],future=[],timer,limit=0,seq=0
const now=()=>ts[index],label=i=>i?T.part+' '+i:T.whole
function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3400)}
function button(text,fn,on,cls=''){
 const b=document.createElement('button');b.textContent=text;b.onclick=fn;if(on!==undefined)b.setAttribute('aria-pressed',on);b.className=cls;return b
}
function guard(){if(now().lock){toast(T.locked);return false}return true}
function snapshot(){return fmt(ts)}
function save(prev=snapshot()){touch();if(history.at(-1)!==prev)history.push(prev);if(history.length>60)history.shift();future=[];resetDiff()}
function resetDiff(){variants=[];candidate=null;$('diff').replaceChildren();dirty=true}
function change(fn,force=false){if(!force&&!guard())return;const prev=snapshot();save(prev);fn();if(snapshot()!==prev)emit('adjust');original=false;edit='';render()}
function restore(a,b){touch();if(!a.length)return;b.push(snapshot());ts=JSON.parse(a.pop());index=Math.min(index,ts.length-1);edit='';solo=null;original=false;resetDiff();render()}
function select(i){index=i;solo=null;original=false;edit='';key=Object.keys(now().fx)[0];render()}
function setBox(){
 const area=$('overlay');area.replaceChildren();area.className=edit?'draw':''
 if(!edit)return
 const list=ts.slice(1).map(t=>t.rect);if(drag?.newBox)list.push(drag.newBox)
 list.forEach((r,j)=>{
  const [x,y,w,h]=engine.bounds(r),box=document.createElement('div')
  Object.assign(box.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'})
  box.dataset.i=j+1;const b=document.createElement('b');b.textContent=j+1;box.append(b)
  if(index===j+1&&edit==='edit'){
   box.className='focus';box.style.zIndex=2
   for(const a of ['00','01','10','11']){
    const p=document.createElement('i');p.dataset.corner=a;p.style.left=a[0]*100+'%';p.style.top=a[1]*100+'%';box.append(p)
   }
  }
  area.append(box)
 })
}
function point(e){const r=$('overlay').getBoundingClientRect();return engine.hit((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height).map(x=>clamp(x))}
$('overlay').onpointerdown=e=>{
 if(!edit||drag||!e.isPrimary||e.button!==0)return
 const id=+e.target.closest('[data-i]')?.dataset.i
 if(edit==='edit'&&id&&id!==index){if(ts[id].lock)return toast(T.locked);index=id;key=null;render()}
 const r=now().rect,corner=e.target.dataset.corner
 drag={start:point(e),r,corner,move:edit==='edit'&&id===index&&!corner,prev:snapshot()}
 $('overlay').setPointerCapture(e.pointerId)
}
$('overlay').onpointermove=e=>{
 if(!drag)return
 let [x,y]=point(e),[u,v]=drag.start,r=drag.r,q
 if(drag.move)q=[clamp(r[0]+x-u,0,1-r[2]),clamp(r[1]+y-v,0,1-r[3]),r[2],r[3]]
 else{
  if(drag.corner){u=r[0]+(1-drag.corner[0])*r[2];v=r[1]+(1-drag.corner[1])*r[3]}
  q=[Math.min(u,x),Math.min(v,y),Math.abs(u-x),Math.abs(v-y)]
 }
 if(q[2]<.02||q[3]<.02)return
 q=q.map(round);q[2]=round(Math.min(q[2],1-q[0]));q[3]=round(Math.min(q[3],1-q[1]))
 if(edit==='add')drag.newBox=q;else now().rect=q
 dirty=true;setBox()
}
$('overlay').onpointerup=()=>{
 if(!drag)return
 if(drag.newBox){ts.push(target(drag.newBox));index=ts.length-1;key=null;edit='edit';emit('region_add',index)}
 if(snapshot()!==drag.prev){save(drag.prev);emit('adjust')}
 drag=null;render()
}
$('overlay').onpointercancel=()=>{if(drag)ts=JSON.parse(drag.prev);drag=null;render()}
function press(id,on){$(id).setAttribute('aria-pressed',on)}
function render(){
 dirty=true
 $('run').textContent=paused?T.run:T.pause;press('original',original);$('undo').disabled=!history.length;$('redo').disabled=!future.length
 $('finish').hidden=!edit;$('targets').replaceChildren(...ts.map((t,i)=>button((t.lock?'▣ ':'')+(t.name||label(i))+' · '+Object.keys(t.fx).length,()=>select(i),index===i)))
 if(ts.length<4)$('targets').append(button('＋ '+T.add,()=>{edit=edit==='add'?'':'add';solo=null;original=false;render();if(edit&&mobile.matches)$('pad').scrollIntoView({block:'center'})},edit==='add'))
 const op=$('ops'),t=now();op.replaceChildren()
 const tip=document.querySelector('.tips')
 tip.textContent=edit==='add'?T.draw:index&&!Object.keys(t.fx).length?T.newPart:edit?T.draw:ts.length===1?(isCat?T.add:T.your):isCat&&ts.length===4&&ts.slice(1).every((a,i)=>a.name===T.parts.split(',')[i])?T.demoNote:T.countPart+' '+(ts.length-1)+'/3 · '+(index?T[t.mode]:T.choose)
 if(index){
  const inp=document.createElement('input');inp.placeholder=T.name;inp.setAttribute('aria-label',T.name);inp.value=t.name;inp.maxLength=24;inp.disabled=t.lock
  inp.onchange=()=>{if(validName(inp.value)){save();t.name=inp.value.trim();refreshUI();$('targets').children[index].textContent=(t.name||label(index))+' · '+Object.keys(t.fx).length;$('undo').disabled=false;$('redo').disabled=true;}else{inp.value=t.name;toast(T.bad)}}
  const s=document.createElement('select');s.setAttribute('aria-label',T.auto);for(const v of ['auto','soft','cut'])s.add(new Option(T[v],v));s.value=t.mode;s.disabled=t.lock;s.onchange=()=>change(()=>t.mode=s.value)
  op.append(button(T.edit,()=>{if(guard()){edit=edit==='edit'?'':'edit';render()}},edit==='edit'),Object.assign(document.createElement('label'),{textContent:T.name,htmlFor:inp.id='region-name'}),inp,s)
 }
 op.append(button(T.mute,()=>change(()=>t.mute=!t.mute),t.mute),button(T.solo,()=>{solo=solo===index?null:index;render()},solo===index),button(T.lock,()=>change(()=>t.lock=!t.lock,true),t.lock))
 if(index)op.append(button('× '+T.del,()=>{if(ts.slice(index).some(x=>x.lock))return toast(T.locked);change(()=>{ts.splice(index,1);index=0;solo=null})}))
 const ch=$('choices');ch.replaceChildren()
 for(const [start,end,title] of [[0,8,T.motion],[8,12,T.light]]){
  const h=document.createElement('strong'),grid=document.createElement('div');h.textContent=title;ch.append(h,grid)
  for(let i=start;i<end;i++){
   const k=E[i],exists=!!t.fx[k]
   const b=button((exists?(t.fx[k].off?'Ⅱ ':'✓ '):'')+names[i],()=>{
    if((!exists||mode==='single')&&!guard())return
    if(!exists||mode==='single'){save();if(mode==='single')t.fx={[k]:t.fx[k]||field(i)};else t.fx[k]=field(i);emit('effect_apply',i+1);if(Object.keys(t.fx).length>1)emit('effect_combo',Object.keys(t.fx).length)}
    key=k;edit='';original=false;render()
   },exists,exists&&key===k?'active':'')
   b.dataset.effect=k;grid.append(b)
  }
 }
 knobs();setBox();refreshUI()
}
function knobs(){
 const k=$('knobs'),t=now();k.replaceChildren()
 if(!t.fx[key]){key=Object.keys(t.fx)[0];if(key)document.querySelector('[data-effect="'+key+'"]').classList.add('active')}
 const e=t.fx[key];if(!e)return
 const i=E.indexOf(key),h=document.createElement('strong');h.textContent=names[i];k.append(h)
 for(const [id,min,max,step] of [['power',0,100,1],['speed',.25,3,.25]]){
  const r=document.createElement('label'),s=document.createElement('input'),v=document.createElement('output');r.className='sl'
  Object.assign(s,{type:'range',min,max,step,value:e[id],disabled:t.lock,id})
  let moving=false
  s.oninput=()=>{if(!moving){save();moving=true}if(e[id]!==+s.value)emit('adjust');e[id]=+s.value;v.value=e[id]+(id==='power'?'%':'×');dirty=true;$('undo').disabled=false}
  s.onchange=()=>{if(+s.value!==e[id])s.oninput();moving=false;refreshUI()};v.value=e[id]+(id==='power'?'%':'×');r.append(T[id],s,v);k.append(r)
 }
 const row=document.createElement('div');row.className='tools'
 if(i>=8){const c=document.createElement('input');c.type='color';c.value=e.color;c.title=T.color;c.disabled=t.lock;c.onchange=()=>change(()=>e.color=c.value);row.append(c)}
 row.append(button(T.reverse,()=>change(()=>e.dir*=-1),e.dir<0),button(T.mute,()=>change(()=>e.off=!e.off),e.off),button(T.default,()=>change(()=>t.fx[key]=field(i))),button('× '+T.del,()=>change(()=>delete t.fx[key])))
 k.append(row)
}
function use(arr){change(()=>{now().fx=makeFx(arr);now().mute=false;key=E[arr[0]];emit('effect_combo',arr.length)})}
T.sets.split(',').forEach((s,i)=>$('presets').append(button(s,()=>use(presets[i]))))
$('presets').append(button('⤨ '+T.random,()=>use([Math.floor(Math.random()*8),8+Math.floor(Math.random()*4)])))
T.levels.split(',').forEach((s,i)=>$('presets').append(button(s,()=>change(()=>Object.values(now().fx).forEach(e=>e.power=[22,50,90][i])))))
$('undo').onclick=()=>restore(history,future);$('redo').onclick=()=>restore(future,history)
$('clear').onclick=()=>{if(ts.some(t=>t.lock))return toast(T.locked);change(()=>{ts=[target()];index=0;solo=null})}
$('run').onclick=()=>{paused=!paused;edit='';original=false;render()}
$('again').onclick=()=>{clock=0;paused=false;original=false;edit='';render()}
$('original').onclick=()=>{edit='';original=!original;render()}
$('finish').onclick=()=>{edit='';original=false;emit('region_preview',ts.length-1);render()}
$('zoom').onclick=()=>{
 zoom=zoom===1?2:1;$('zoom').textContent=zoom+'×'
 const a=$('screen'),p=$('pad');a.style.maxWidth=zoom===1?'':'none';a.style.width=zoom===1?'':Math.min(p.clientWidth,p.clientHeight)*2+'px'
 requestAnimationFrame(()=>{p.scrollLeft=(p.scrollWidth-p.clientWidth)/2;p.scrollTop=(p.scrollHeight-p.clientHeight)/2})
}
$('bg').onclick=()=>{$('pad').className=['','dark','white'][bg=(bg+1)%3]}
$('size').onchange=()=>{touch();engine.resize($('size').selectedIndex);if($('size').selectedIndex)emit('line_preview',$('size').selectedIndex);render()}
function load(img,isDemo){
 isCat=isDemo;previous.load(img);remember(img,isDemo);engine.load(img);checkView.load(img);engine.resize($('size').selectedIndex);ts=isDemo?demo():[target(null,makeFx([0]))]
 ready=true;index=0;key='breath';solo=null;original=false;edit='';history=[];future=[];clock=0;resetDiff();render();if(!restoring)emit(isDemo?'play_start':'image_ready')
}
window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#r=')){$('paste').value=location.hash;check()}})
$('againPro').onclick=()=>{const a=document.querySelector('#compare img');a.src='studio-cat.png?repeat='+Date.now()}
const cat=new Image()
cat.onload=()=>{lite.load(cat);lite.resize(0);if(!seq){load(cat,true);if(location.hash.startsWith('#r=')){ $('paste').value=location.hash;check();$('recipe').scrollIntoView() }}}
cat.src=window.FanzoCat
$('demo').onclick=()=>{if(touched&&!confirm(T.confirmReset))return;seq++;if(cat.naturalWidth)load(cat,true)}
$('pick').onclick=()=>$('file').click()
$('file').onchange=async()=>{
 const f=$('file').files[0];$('file').value='';if(!f)return
 if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>12000000)return toast(T.invalid)
 const u=URL.createObjectURL(f),im=new Image(),ticket=++seq
 try{im.src=u;await im.decode();if(ticket!==seq)return
  if(!im.width||Math.max(im.width,im.height)>8192)throw Error()
  if(!touched||confirm(T.confirmReset))load(im,false)
 }catch{toast(T.invalid)}finally{URL.revokeObjectURL(u)}
}
function animate(t){
 requestAnimationFrame(animate)
 if(encoding||!ready||document.hidden||t-last<33||(!dirty&&paused))return
 if(!paused)clock+=Math.min(.1,(t-last)/1000)
 last=t;dirty=false
 const {parts,clip}=engine.frame(ts,clock,solo,original||!!edit)
 if(!original&&!edit)FanzoExport.watermark($('output'))
 if(trial.isConnected){for(const [v,state] of [[previous,ts],[checkView,candidate]]){v.resize($('size').selectedIndex);v.frame(state,clock,null,false)}}
 if(clip)limit=t+800
 const notes=[]
 for(const [i,p] of parts.entries())if(p){
  if(!p.ink)notes.push(label(i)+' · '+T.empty)
  if(p.cut&&ts[i].fx.spin&&!ts[i].fx.spin.off)notes.push(T.spinTip);if(p.cut&&p.detach)notes.push(T.cutWarn)
  for(const q of parts.slice(1,i))if(q.x<p.x+p.a&&p.x<q.x+q.a&&q.y<p.y+p.b&&p.y<q.y+q.b)notes.push(T.overlap)
 }
 if(t<limit&&!edit&&!original)notes.push(T.clip)
 const message=[...new Set(notes)].join(' ')
 if($('warning').textContent!==message)$('warning').textContent=message
 const hint=edit?T.draw:index&&!Object.keys(now().fx).length?T.newPart:index?label(index)+' · '+(parts[index].detach?T.cut:T.soft):$('size').selectedIndex?T.lineHint:''
 if($('hint').textContent!==hint)$('hint').textContent=hint
 if(cat.naturalWidth&&($('lite').getBoundingClientRect().top<innerHeight+150||paused))lite.frame(simple,clock,null,false)
}
requestAnimationFrame(animate)
const validName=x=>typeof x==='string'&&x.length<=24&&!/[<>:/\\\x00-\x1f]/.test(x)
function recipe(share=false){
 return {version:1,action:'replace',targets:ts.map((t,id)=>({id,...(id?{rect:t.rect,mode:t.mode,...(!share&&t.name?{name:t.name}:{})}:{}),mute:t.mute,fx:t.fx}))}
}
const example={version:1,action:'patch',targets:[{id:0,fx:{breath:{power:34},shine:{power:45}}}]}
let context=''
function assert(test,reason=T.bad){if(!test)throw new Error(context+' · '+reason)}
const expected=a=>T.need+' '+a
function keys(o,fields){assert(o&&typeof o==='object'&&!Array.isArray(o),expected('{ … }'));for(const k of Object.keys(o))assert(fields.includes(k),T.unknown+' '+k.slice(0,42))}
function parse(data,n){
 const variant=T.after+' '+((n||0)+1);context=variant
 keys(data,['version','action','targets'])
 const patch=data.action==='patch'
 assert(data.version===1,expected('version = 1'));assert(patch||data.action==='replace',expected('action = patch / replace'));assert(Array.isArray(data.targets)&&data.targets.length>0&&data.targets.length<=4,expected('targets [1–4]'))
 const out=patch?clone(ts):[],ids=new Set()
 for(const t of data.targets){
  context=variant+' · id '+(Number.isInteger(t?.id)?t.id:'?');keys(t,['id','rect','mode','mute','fx','name'])
  const i=t.id;assert(Number.isInteger(i)&&i>=0&&i<=3&&!ids.has(i)&&(patch?!!ts[i]:i===out.length),T.idErr);ids.add(i);context=variant+' · '+label(i)
  assert(i||!('rect'in t||'name'in t||'mode'in t),expected('id 0: fx, mute'))
  const obj=patch?out[i]:target()
  if(i){
   const r='rect'in t?t.rect:obj.rect
   assert(Array.isArray(r)&&r.length===4&&r.every(v=>typeof v==='number'&&v>=0&&v<=1)&&r[2]>=.02&&r[3]>=.02&&r[0]+r[2]<=1.000001&&r[1]+r[3]<=1.000001,T.rectErr)
   obj.rect=r
   if('mode'in t){assert(['cut','soft','auto'].includes(t.mode),expected('mode = auto / soft / cut'));obj.mode=t.mode}
   if('name'in t){assert(validName(t.name),expected(T.name+' ≤ 24'));obj.name=t.name}
  }
  if('mute'in t){assert(typeof t.mute==='boolean',expected('mute = true / false'));obj.mute=t.mute}
  context+=' · fx';keys(t.fx,E)
  if(!patch)obj.fx={}
  for(const [k,v] of Object.entries(t.fx)){
   if(patch&&v===null){delete obj.fx[k];continue}
   context=variant+' · '+label(i)+' · '+k;keys(v,['power','speed','color','dir','off'])
   const f={...(obj.fx[k]||field(E.indexOf(k))),...v}
   assert(Number.isInteger(f.power)&&f.power>=0&&f.power<=100,expected('power = 0–100 (integer)'));assert(typeof f.speed==='number'&&f.speed>=.25&&f.speed<=3&&Number.isInteger(f.speed*4),expected('speed = 0.25–3 (Δ 0.25)'));assert([1,-1].includes(f.dir),expected('dir = ±1'));assert(typeof f.color==='string'&&/^#[a-f0-9]{6}$/i.test(f.color),expected('color = #RRGGBB'));assert(typeof f.off==='boolean',expected('off = true / false'))
   obj.fx[k]=f
  }
  out[i]=obj
 }
 ts.forEach((o,i)=>{if(o.lock){context=variant+' · '+label(i);assert(out[i],T.locked);out[i].lock=true;assert(fmt(o)===fmt(out[i]),T.locked)}})
 return out
}
function description(t){
 if(!t)return '—'
 return [t.name,t.rect?.join(', '),t.rect?T[t.mode]:'',t.mute?T.mute:'',...Object.entries(t.fx).map(([k,e])=>names[E.indexOf(k)]+' '+e.power+'% '+e.speed+'× '+(e.dir===1?'→':'←')+' '+e.color+(e.off?' Ⅱ':''))].filter(Boolean).join(' · ')||'—'
}
function review(i){

 const wrap=$('diff'),after=variants[i];candidate=after
 wrap.replaceChildren()
 const bar=document.createElement('div');bar.className='tools'
 variants.forEach((v,j)=>bar.append(button(T.after+' '+(j+1),()=>review(j),i===j)))
 const pair=document.createElement('div');pair.className='proof'
 for(const [c,title] of [[before,T.before],[trial,T.after+' '+(i+1)]]){
  const f=document.createElement('figure'),caption=document.createElement('figcaption')
  caption.textContent=title;f.append(c,caption);pair.append(f)
 }
 wrap.append(bar,pair)
 for(let j=0;j<Math.max(ts.length,after.length);j++){
  if(fmt(ts[j])===fmt(after[j]))continue
  const line=document.createElement('div');line.dataset.i=j;line.className='delta'
  const title=document.createElement('strong');title.textContent=label(j);line.append(title)
  const summary=document.createElement('p');summary.textContent=changes(ts[j],after[j]);line.append(summary)
  const more=document.createElement('details'),head=document.createElement('summary');head.textContent=T.details;more.append(head);line.append(more)
  for(const [prefix,v] of [['− ',ts[j]],['+ ',after[j]]]){
   const row=document.createElement('div');row.textContent=prefix+description(v);more.append(row)
  }
  wrap.append(line)
 }
 if(!wrap.querySelector('.delta'))wrap.append(T.unchanged)
 wrap.append(button(T.apply,()=>{save();ts=clone(after);FanzoNav.save(replyKey,null);$('paste').value='';solo=null;edit='';select(0);emit('recipe_import');$('pad').scrollIntoView({block:'center'})},undefined,'accent'),button(T.cancel,resetDiff))
 edit='';solo=null;original=false;dirty=true;render();wrap.scrollIntoView({block:'nearest'})
}
function check(){
 resetDiff()
 try{
  let a=$('paste').value.trim().replace(/^```(?:json)?\s*|\s*```$/gi,'')
  context='JSON';assert(a.length<=32000,expected('≤ 32000'))
  if(a.includes('#r=')&&!/^[\[{]/.test(a))a=atob(a.split('#r=')[1].replaceAll('-','+').replaceAll('_','/'))
  const obj=JSON.parse(a),arr=Array.isArray(obj)?obj:[obj]
  assert(arr.length&&arr.length<=5,expected('1–5'));variants=arr.map(parse);review(0)
 }catch(e){
  const message=e instanceof SyntaxError||e instanceof DOMException?T.jsonErr:e.message
  const el=document.createElement('p');el.setAttribute('role','alert');el.textContent=message
  $('diff').replaceChildren(el,button(T.repair,()=>copy(T.fixMsg+'\n'+message,'ai_prompt_copy')))
 }
}
$('paste').oninput=resetDiff;$('check').onclick=check
$('sample').onclick=()=>{$('paste').value=fmt(example);check()}
async function copy(text,action='recipe_copy'){
 try{await navigator.clipboard.writeText(text);toast(T.copied)}catch{$('paste').value=text;$('paste').select();if(document.execCommand('copy'))toast(T.copied)}
 emit(action)
}
$('copy').onclick=()=>copy(fmt(recipe()))
$('share').onclick=()=>copy((location.protocol==='file:'?'':location.href.split(/[?#]/)[0])+'#r='+btoa(fmt(recipe(true))).replaceAll('+','-').replaceAll('/','_'))
$('formal').onclick=()=>copy(T.fullAsk+'\n'+$('size').selectedOptions[0].text+'\n'+fmt(recipe()),'ai_prompt_copy')
const promptText=()=>T.aiAsk+'\nFanzo Web v1. Return 1–5 objects as a JSON array. {version:1,action:"patch",targets:[{id:0,fx:{breath:{power:30}}}]} (use quoted keys). id 0 whole, 1..3 existing boxes. patch merges fx only, null removes an effect. replace needs all targets in ID order, normalized [x,y,w,h] rect for regions. Optional mode auto/soft/cut, mute boolean. No new keys. Effects: '+E.join(', ')+'. Each effect takes optional power integer 0..100, speed 0.25..3 step 0.25, dir 1 or -1, color #RRGGBB, off boolean. Keep locked IDs unchanged: '+fmt(ts.flatMap((t,i)=>t.lock?[i]:[]))+'. Current: '+fmt(recipe())
$('ask').onclick=()=>copy(promptText(),'ai_prompt_copy')

// Only this tab holds the working image. Its browser-sized copy never enters a share URL.
$('screen').addEventListener('pointerdown',()=>{if(!edit&&ready&&ts.length<4)toast('＋ '+T.add+' · '+T.draw)})
const draftKey='fanzo.play.v1'
let source=null,uri='',touched=false,restoring=false,unsaved=false,compact=0,mode='stack',savedKey='',file=null,encoding=false,started=false,prevSmall=false
const mobile=matchMedia('(max-width:850px)')
function persist(){
 if(!source||restoring||drag)return
 if(!touched)return
 const meta=JSON.stringify({list:ts,index,key,size:$('size').selectedIndex,mode,isCat,format:$('format').value,bg:$('paper').value})
 if(savedKey===meta)return
 $('result').hidden=true;if(!encoding)$('progress').textContent=''
 file=null
 try{
  sessionStorage.setItem(draftKey+'.data',meta)
  if(sessionStorage.getItem(draftKey+'.img')!==uri)sessionStorage.setItem(draftKey+'.img',uri)
  savedKey=meta;unsaved=false;$('storage').textContent=T.session
 }catch{try{sessionStorage.removeItem(draftKey+'.data')}catch{}unsaved=true;$('storage').textContent=T.noStore}
}
function touch(){touched=true}
function erase(){
 try{sessionStorage.removeItem(draftKey+'.data');sessionStorage.removeItem(draftKey+'.img')}catch{}
 savedKey='';touched=false;unsaved=false;file=null
}
function remember(img,demo){
 source=img;file=null;started=false;$('result').hidden=true;$('progress').textContent='';savedKey=''
 if(restoring)return
 erase()
 if(!demo){
  const a=document.createElement('canvas'),r=Math.min(1,768/Math.max(img.width,img.height))
  a.width=Math.max(1,Math.round(img.width*r));a.height=Math.max(1,Math.round(img.height*r))
  a.getContext('2d').drawImage(img,0,0,a.width,a.height);uri=a.toDataURL();touch()
 }else uri='cat'
}
function retrieve(){
 try{
  const state=JSON.parse(sessionStorage.getItem(draftKey+'.data')),raw=sessionStorage.getItem(draftKey+'.img')
  if(!state||!raw||(!raw.startsWith('data:image/png;base64,')&&raw!=='cat'))return
  const im=new Image(),ticket=++seq
  im.onload=()=>{
   if(ticket!==seq)return
   try{
    restoring=true
    const checked=parse({version:1,action:'replace',targets:state.list.map(({fx,mute,rect,name,mode},id)=>id?{id,rect,fx,mute,name,mode}:{id,fx,mute})})
    checked.forEach((x,i)=>x.lock=!!state.list[i].lock)
    $('size').selectedIndex=state.size
    load(im,state.isCat);ts=checked;uri=raw;index=Math.min(state.index,ts.length-1);key=state.key
    mode=state.mode;$('format').value=state.format;$('paper').value=state.bg;styleFormat()
    touched=true;restoring=false;render();toast(T.recover)
    if(location.hash.startsWith('#r=')){$('paste').value=location.hash;check()}
   }catch{restoring=false;erase();load(cat,true);toast(T.bad)}
  }
  im.onerror=()=>{erase();$('demo').click()}
  im.src=raw==='cat'?window.FanzoCat:raw
 }catch{}
}
const replyKey='pendingReply'
function keepReply(){
 const s=$('paste').value
 if(!s.trim()||s.length>65536||!FanzoNav.save(replyKey,s))FanzoNav.save(replyKey,null)
}
if(!location.hash.startsWith('#r='))$('paste').value=FanzoNav.read(replyKey)||''
$('paste').addEventListener('input',keepReply)
window.addEventListener('pagehide',()=>{persist();keepReply()})
window.addEventListener('beforeunload',e=>{persist();if(unsaved||encoding){e.preventDefault();e.returnValue=true}})
$('forget').onclick=()=>{if(confirm(T.confirmReset)){++seq;erase();FanzoNav.save(replyKey,null);$('paste').value='';$('brief').value='';$('result').hidden=true;if(location.protocol!=='file:')window.history.replaceState(null,'',location.pathname);load(cat,true)}}
function layout(){
 const v=document.querySelector('.viewer'),mini=mobile.matches&&!edit&&zoom===1
 const small=mini&&(compact===1||(!compact&&document.querySelector('.worktop').getBoundingClientRect().top< -45))
 v.classList.toggle('tiny',small);v.classList.toggle('fold',mini&&compact===2)
 v.classList.toggle('editing',!!edit)
 if(small!==prevSmall){prevSmall=small}
 $('fold').textContent=compact===2?'▾ '+T.expand:small?'− '+T.collapse:'▴ '+T.mini
}
$('fold').onclick=()=>{compact=compact===2?3:document.querySelector('.viewer').classList.contains('tiny')?2:1;layout()}
window.addEventListener('scroll',layout,{passive:true});window.addEventListener('resize',layout)
function refreshUI(){
 $('current').textContent=T.focusPart+' · '+label(index)+(now().name?' / '+now().name:'')
 for(const k of ['single','stack'])press(k,mode===k)
 layout();persist()
 if($('promptPanel').open)$('brief').value=promptText()
}
for(const k of ['single','stack'])$(k).onclick=()=>{mode=k;touch();refreshUI()}
function changes(a,b){
 if(!a||!b)return description(b||a)
 let lines=[]
 const delta=(title,x,y)=>{if(x!==y)lines.push(title+' '+x+' → '+y)}
 delta(T.name,a.name,b.name);delta(T.auto,T[a.mode],T[b.mode]);delta(T.mute,+a.mute,+b.mute)
 if(fmt(a.rect)!==fmt(b.rect))lines.push(T.edit)
 for(const k of E){
  const x=a.fx[k],y=b.fx[k],n=names[E.indexOf(k)]
  if(!x&&!y)continue
  if(!x||!y){lines.push((y?'+ ':'− ')+n+' '+(y||x).power+'%');continue}
  for(const [v,l,s] of [['power',T.power,'%'],['speed',T.speed,'×'],['dir',T.reverse,''],['off',T.mute,''],['color',T.color,'']])delta(n+' · '+l,x[v]+s,y[v]+s)
 }
 return lines.join('\n')||T.unchanged
}
function download(blob,name){
 const a=document.createElement('a'),url=URL.createObjectURL(blob)
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function saveText(text,name){download(new Blob([text],{type:'text/plain;charset=utf-8'}),name)}
function settings(){
 return ['Fanzo Motion Studio 1.2',T.fullAsk,T.handoff,$('size').selectedOptions[0].text,...ts.map((t,i)=>label(i)+' '+description(t)+(t.lock?' · '+T.lock:'')),'Web v1 · rect = [x,y,w,h] / original image (0–1)','glow ≈ pulse · flash ≈ blink · sparkle ≈ sparkle',fmt(recipe())].join('\n\n')
}
$('saveJson').onclick=()=>{saveText(JSON.stringify(recipe(),null,2),'Fanzo-web.json');emit('design_save')}
$('saveSheet').onclick=()=>saveText(settings(),'Fanzo-Studio.txt')
$('promptPanel').ontoggle=()=>$('brief').value=promptText()
$('brief').onclick=()=>$('brief').select()
$('saveAsk').onclick=()=>saveText(promptText(),'Fanzo-AI.txt')
$('loadJson').onclick=()=>$('recipeFile').click()
$('recipeFile').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return
 if(f.size>128000)return toast(T.bad)
 $('paste').value=await f.text();check()
}
function styleFormat(){touch();$('paper').hidden=$('format').value!=='custom';file=null;persist()}
$('format').onchange=styleFormat;$('paper').onchange=styleFormat
const previewCanvas=document.createElement('canvas')
previewCanvas.getContext('2d',{willReadFrequently:true})
const outputEngine=FanzoPreview(previewCanvas)
function signature(){return JSON.stringify([seq,ts,$('size').selectedIndex,$('format').value,$('paper').value])}
async function deliver(share){
 if(encoding||!ready)return
 const sig=signature(),format=$('format').value,isGif=format!=='apng',color=format==='dark'?'#14213d':format==='white'?'#ffffff':$('paper').value
 const status=$('progress')
 if(!file||file.signature!==sig){
  $('result').hidden=true
  const effects=ts.flatMap(t=>t.mute?[]:Object.values(t.fx).filter(e=>!e.off&&e.power))
  if(!effects.length)return toast(T.emptyFx)
  const count=[20,40,80].find(n=>effects.every(e=>Number.isInteger(e.speed*n/20)))
  const state=clone(ts)
  encoding=true;$('download').disabled=$('sendFile').disabled=true
  try{
   outputEngine.load(source);outputEngine.resize($('size').selectedIndex)
   const blob=await FanzoExport.encode(previewCanvas,t=>outputEngine.frame(state,t,null,false),format,color,count,(i,n)=>status.textContent=i+' / '+n)
   if(sig!==signature()){status.textContent=T.again;return}
   file={signature:sig,blob,name:'Fanzo-Motion.'+(isGif?'gif':'png')}
   status.textContent=previewCanvas.width+'×'+previewCanvas.height+' · '+count+' f · '+Math.ceil(blob.size/1024)+' KiB'
  }catch(e){status.textContent=e.message==='empty'?T.emptyFx:T.failSave;return}
  finally{encoding=false;$('download').disabled=$('sendFile').disabled=false}
 }
 const current=file
 $('result').hidden=false
 if(share){
  const payload={files:[new File([current.blob],current.name,{type:current.blob.type})]}
  if(navigator.canShare?.(payload)){
   if(navigator.userActivation&&!navigator.userActivation.isActive)return toast(T.shareAgain)
   try{await navigator.share(payload);emit('share_file');return}catch(e){if(e.name==='AbortError')return}
  }
  toast(T.fallback)
 }
 download(current.blob,current.name);emit(isGif?'download_gif':'download_apng');started=true
}
$('download').onclick=()=>deliver(false);$('sendFile').onclick=()=>deliver(true)
$('result').querySelector('a').onclick=()=>{if(started)emit('after_download')}
retrieve()

})()
