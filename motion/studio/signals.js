(()=>{
'use strict'
const end=document.querySelector('.fanzo-end');if(!end)return
const area=end.dataset.area,settings=window.FanzoServices, local=['localhost','127.0.0.1'].includes(location.hostname)&&location.port==='18786'
const prod=location.protocol==='https:'&&location.hostname==='a8631071-blip.github.io'
const langs=window.FanzoWords
const cloud=prod&&['home','guide','features','examples','play','showcase'].includes(area)&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(settings.umami)
let lang,T,allowed=false,uid,box
const events='page_view view_effect effect_feedback video_start video_progress video_complete play_start image_ready effect_apply effect_combo region_add region_preview line_preview recipe_import recipe_copy ai_prompt_copy view_full_version feedback_open purchase_info store_click download_apng download_gif share_file design_save after_download'.split(' ')
const get=k=>{try{return localStorage.getItem('fanzo.studio.'+k)}catch{}}
const set=(k,v)=>{try{localStorage.setItem('fanzo.studio.'+k,v)}catch{}}
const post=async(path,obj)=>{
 const res=await fetch('/__fanzo/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(obj),referrerPolicy:'no-referrer',keepalive:true})
 return res.ok
}
// Only report the product sections. Never pass a raw URL, fragment, title or user input.
const sessionBlocked=()=>navigator.globalPrivacyControl===true||['1','yes'].includes(navigator.doNotTrack)
let script,trial=false,viewed=false
const pending=[]
function flush(){
 if(!allowed||sessionBlocked()){pending.length=0;return}
 if(!window.umami)return
 while(pending.length){
  const {name,data}=pending.shift()
  window.umami.track({website:settings.umami,hostname:location.hostname,url:'/fanzo-sticker/motion/studio/'+area,title:area,...(name?{name}:{}),...(data?{data}:{})})
 }
}
function track(name,data){
 if(!cloud||!allowed||sessionBlocked())return
 if(pending.length<40)pending.push({name,data})
 if(!script){
  script=document.createElement('script')
  script.src='https://cloud.umami.is/script.js'
  script.async=true;script.crossOrigin='anonymous';script.referrerPolicy='no-referrer'
  Object.assign(script.dataset,{websiteId:settings.umami,autoTrack:'false',excludeSearch:'true',excludeHash:'true',doNotTrack:'true',fetchCredentials:'omit',performance:'false',errors:'false'})
  script.onload=flush
  script.onerror=()=>{pending.length=0;script.remove();script=null}
  document.head.append(script)
 }
 flush()
}
function emit(name,v=0){
 if(FanzoNav.replay)return
 if(!allowed)return
 if(local&&events.includes(name)&&Number.isInteger(v)&&v>=0&&v<=999)post('event',{area,lang,choice:v,name,uid}).catch(()=>{})
 if(cloud&&area==='showcase'){
  if(['video_start','video_complete'].includes(name)&&[15,30,40,90].includes(v)) track(name,{seconds:v})
  if(name==='board_view'&&Number.isInteger(v)&&v>=1&&v<=6)track(name,{board:v})
  if(name==='showcase_link'&&[0,1,2].includes(v))track(name,{destination:['trial','effects','purchase'][v]})
  return
 }
 if(!cloud||area!=='play')return
 if(name==='download_apng'||name==='download_gif')track('download',{source:'play',format:name.slice(9)})
 else if(!trial&&['image_ready','effect_apply','effect_combo','region_add','recipe_import','adjust'].includes(name)){
  trial=true;track('trial')
 }
}
window.fanzoEvent=emit
function startStats(){
 allowed=local||cloud&&!sessionBlocked()
 if(!allowed){pending.length=0;return}
 if(local&&!uid){uid=get('visitor')||crypto.randomUUID();set('visitor',uid);emit('page_view')}
 if(cloud&&!viewed){viewed=true;track('')}
}
const btn=(txt,fn)=>{let b=document.createElement('button');b.type='button';b.textContent=txt;b.onclick=fn;return b}
function feedback(id=0,vote=''){
 emit('feedback_open',id)
 const link=settings.forms[lang]
 if(prod&&link&&/^https:\/\/docs\.google\.com\/forms\//.test(link.url)){
  const u=new URL(link.url)
  if(id)u.searchParams.set('entry.'+link.effect,'#'+id+' '+vote)
  window.open(u.href,'_blank','noopener,noreferrer');return
 }
 box?.remove();box=document.createElement('dialog');box.className='fanzo-box';box.setAttribute('aria-label',T.feedback)
 box.innerHTML='<form><strong></strong><small></small><select name="topic"></select><input name="useCase" maxlength="80"><textarea required maxlength="1200" name="message"></textarea><div></div><p role="status"></p></form>'
 const form=box.querySelector('form'),inputs=form.elements,msg=form.querySelector('p')
 form.querySelector('strong').textContent=T.feedback+(id?' · #'+id+' '+vote:'')
 form.querySelector('small').textContent=local?T.local:T.publicNote
 T.topics.split(',').forEach((t,i)=>inputs.topic.add(new Option(t,i)))
 inputs.topic.setAttribute('aria-label',T.feedback)
 inputs.useCase.placeholder=T.using;inputs.useCase.setAttribute('aria-label',T.using);inputs.message.placeholder=T.what;inputs.message.setAttribute('aria-label',T.what)
 const draft='feedback.'+area+'.'+id
 const draftData=FanzoNav.read(draft)
 if(draftData)for(const k of ['topic','useCase','message'])inputs[k].value=draftData[k]
 form.oninput=()=>{
  const value={topic:inputs.topic.value,useCase:inputs.useCase.value,message:inputs.message.value}
  if(!FanzoNav.save(draft,value))FanzoNav.save(draft,null)
 }
 const row=form.querySelector('div')
 if(local){let send=btn(T.send);send.type='submit';row.append(send)}
 else{
  const text=()=>['Fanzo Studio 1.2 · '+lang+' · '+area+(id?' #'+id+' '+vote:''),inputs.topic.selectedOptions[0].text,inputs.useCase.value,inputs.message.value.trim()].filter(Boolean).join('\n')
  const a=document.createElement('a');a.href='https://www.facebook.com/profile.php?id=61592913950425';a.target='_blank';a.rel='noreferrer';a.textContent='Facebook ↗'
  row.append(btn(T.copyMsg+' ⧉',async()=>{
   if(!form.reportValidity())return
   try{await navigator.clipboard.writeText(text());msg.textContent=T.copied}
   catch{const temp=document.createElement('textarea');temp.value=text();form.append(temp);temp.select();if(document.execCommand('copy')){temp.remove();msg.textContent=T.copied}}
  }),a,btn('GitHub · '+T.publicBtn+' ↗',()=>{
   if(!form.reportValidity())return
   const u=new URL(settings.issues);u.searchParams.set('title','Fanzo Studio · '+area+(id?' #'+id:''));u.searchParams.set('body',text())
   window.open(u.href,'_blank','noopener,noreferrer')
  }))
 }
 row.append(btn(FanzoNav.labels[2],()=>{form.reset();FanzoNav.save(draft,null)}))
 row.append(btn(T.close,()=>box.close()))
 form.onsubmit=async e=>{
  e.preventDefault();if(!local||!inputs.message.value.trim())return
  const b=row.firstChild;b.disabled=true
  try{if(!await post('feedback',{area,lang,id,vote,topic:+inputs.topic.value,message:[inputs.useCase.value,inputs.message.value.trim()].filter(Boolean).join(' · '),price:''}))throw Error()
   FanzoNav.save(draft,null);msg.textContent=T.thanks;inputs.message.value=''
  }catch{msg.textContent=T.offline;b.disabled=false}
 }
 document.body.append(box);FanzoNav.open(box,()=>feedback(id,vote))
}
window.fanzoVotes=()=>{
 const panel=document.querySelector('.fanzo-votes');if(!panel)return
 const id=+panel.dataset.id
 T.vote.split(',').forEach((s,i)=>panel.append(btn(s,()=>{
  if(!local||i===2||!allowed)return feedback(id,s)
  emit('effect_feedback',id*10+i);panel.replaceChildren('✓ '+s)
 })))
}
function init(){
 lang=document.documentElement.lang;T=langs[lang]||langs['zh-TW'];if(!langs[lang])lang='zh-TW'
 if(area==='personal'){
  const en=lang==='en'
  document.querySelectorAll('a[href^="./motion/studio/"]').forEach(a=>a.href='./motion/studio/'+(en?'en.html':''))
  const font=document.querySelector('a[href*="/fzpz-fonts/"]')
  if(font){font.textContent=en?'Original fonts ↗':'原創字型 ↗';font.href=font.href.split('?')[0]+'?lang='+(en?'en':'zh')}
 }
 end.replaceChildren(btn(T.feedback+' / '+T.question,()=>feedback()))
}
startStats()
init()
document.addEventListener('fanzo:languagechange',init)
window.addEventListener('pageshow',e=>{if(e.persisted){startStats();init()}})
document.addEventListener('click',e=>{
 const a=e.target.closest('a');if(!a)return
 if((area==='home'||area==='showcase')&&/^[0-4]$/.test(a.dataset.fanzoYt)){
  const clip=['web_tour','web_short','studio_tour','studio_short','playlist'][Number(a.dataset.fanzoYt)]
  track('youtube_click',{source:area,clip,lang})
 }
 if(area==='showcase'&&a.hasAttribute('download')&&/^\d{3}$/.test(a.dataset.art)&&['still','animated','line'].includes(a.dataset.kind))track('download',{source:'showcase',format:a.dataset.kind==='line'?'apng':'webp',kind:a.dataset.kind,artwork:a.dataset.art})
 if(a.hash==='#buy')emit(area==='play'?'view_full_version':'purchase_info')
 if(a.hasAttribute('data-store'))emit('store_click')
})
const vid=document.querySelector('video[src="intro.mp4"]')
if(vid){let last=0;vid.addEventListener('play',()=>{if(!last){emit('video_start');last=1}})
 vid.addEventListener('timeupdate',()=>{for(const n of [25,50,75])if(last<n&&vid.currentTime/vid.duration>=n/100){emit('video_progress',n);last=n}})
 vid.addEventListener('ended',()=>{emit('video_complete');last=0})}
})()
