(()=>{
'use strict'
const end=document.querySelector('.fanzo-end');if(!end)return
const area=end.dataset.area,settings=window.FanzoServices, local=['localhost','127.0.0.1'].includes(location.hostname)&&location.port==='18786'
const prod=location.protocol==='https:'&&location.hostname==='a8631071-blip.github.io'
const ga=prod&&/^G-[A-Z0-9]+$/.test(settings.ga4),langs=window.FanzoWords
const hits=prod&&settings.hits&&!ga
const ping=key=>fetch('https://hits.sh/'+settings.hits+'/'+key+'.svg',{mode:'no-cors',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{})
function visitor(){
 const day=new Date(Date.now()+28800000).toISOString().slice(0,10)
 if(get('countDay')!==day){set('countDay',day);if(get('countDay')===day)ping('daily')}
 if(!get('counted')){set('counted','1');if(get('counted'))ping('browsers')}
}
let lang,T,allowed=false,loaded=false,uid,box,notice
const events='page_view view_effect effect_feedback video_start video_progress video_complete play_start image_ready effect_apply effect_combo region_add region_preview line_preview recipe_import recipe_copy ai_prompt_copy view_full_version feedback_open purchase_info store_click download_apng download_gif share_file design_save after_download'.split(' ')
const get=k=>{try{return localStorage.getItem('fanzo.studio.'+k)}catch{}}
const set=(k,v)=>{try{localStorage.setItem('fanzo.studio.'+k,v)}catch{}}
const post=async(path,obj)=>{
 const res=await fetch('/__fanzo/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(obj),referrerPolicy:'no-referrer',keepalive:true})
 return res.ok
}
function tag(){window.dataLayer.push(arguments)}
function emit(name,v=0){
 if(!allowed||!events.includes(name)||!Number.isInteger(v)||v<0||v>999)return
 const meta={area,lang,choice:v}
 if(hits){
  if(name==='page_view'){visitor();ping('views');ping('page-'+area);ping('lang-'+lang)}
  else{ping(name);if(['view_effect','effect_feedback','effect_apply','video_progress'].includes(name))ping(name+'-'+v)}
 }
 if(local)post('event',{...meta,name,uid}).catch(()=>{})
 if(ga)tag('event',name,{...meta,send_to:settings.ga4,page_location:location.origin+location.pathname,page_referrer:'',page_title:area})
}
window.fanzoEvent=emit
function consent(ok){
 allowed=ok&&(ga||local||hits)
 if(ga)window['ga-disable-'+settings.ga4]=!ok
 if(!allowed){set('visitor','');set('countDay','');set('counted','');return}
 if(local){uid=get('visitor')||crypto.randomUUID();set('visitor',uid)}
 if(ga&&!loaded){
  window.dataLayer=window.dataLayer||[]
  tag('js',new Date())
  tag('config',settings.ga4,{send_page_view:false,page_location:location.origin+location.pathname,page_referrer:'',page_title:area,allow_google_signals:false,allow_ad_personalization_signals:false,cookie_path:'/fanzo-sticker/',cookie_prefix:'fmstudio'})
  const s=document.createElement('script');s.async=true;s.referrerPolicy='no-referrer';s.src='https://www.googletagmanager.com/gtag/js?id='+settings.ga4;document.head.append(s);loaded=true
 }
 emit('page_view')
}
const btn=(txt,fn)=>{let b=document.createElement('button');b.type='button';b.textContent=txt;b.onclick=fn;return b}
function choice(){
 notice?.remove();notice=document.createElement('div');notice.className='fanzo-notice'
 const p=document.createElement('span');p.textContent=(local?T.local:hits?T.statNote:ga?'Google Analytics · ':T.offline)+' '+T.consent
 const d=document.createElement('details'),q=document.createElement('summary')
 q.textContent=T.shortAsk;p.textContent+=' '+(hits?T.privacyLong:'');d.append(q,p);notice.append(d)
 for(const ok of [true,false])notice.append(btn(ok?T.yes:T.no,()=>{notice.remove();set('consent',ok?'yes':'no');consent(ok);init()}))
 const top=document.querySelector('header')
 if(top)top.after(notice);else document.body.prepend(notice)
}
function feedback(id=0,vote=''){
 emit('feedback_open',id)
 const link=settings.forms[lang]
 if(prod&&link&&/^https:\/\/docs\.google\.com\/forms\//.test(link.url)){
  const u=new URL(link.url)
  if(id)u.searchParams.set('entry.'+link.effect,'#'+id+' '+vote)
  window.open(u.href,'_blank','noopener,noreferrer');return
 }
 box?.remove();box=document.createElement('dialog');box.className='fanzo-box';box.setAttribute('aria-label',T.feedback)
 box.innerHTML='<form><strong></strong><small></small><select name="topic"></select><input name="useCase" maxlength="80"><textarea required maxlength="1200" name="message"></textarea><select name="price"><option value=""></option><option>NT$199</option><option>NT$299</option></select><div></div><p role="status"></p></form>'
 const form=box.querySelector('form'),inputs=form.elements,msg=form.querySelector('p')
 form.querySelector('strong').textContent=T.feedback+(id?' · #'+id+' '+vote:'')
 form.querySelector('small').textContent=local?T.local:T.publicNote
 T.topics.split(',').forEach((t,i)=>inputs.topic.add(new Option(t,i)))
 inputs.topic.setAttribute('aria-label',T.feedback);inputs.price.options[0].textContent=T.optional;inputs.price.setAttribute('aria-label',T.optional)
 inputs.useCase.placeholder=T.using;inputs.useCase.setAttribute('aria-label',T.using);inputs.message.placeholder=T.what;inputs.message.setAttribute('aria-label',T.what)
 const row=form.querySelector('div')
 if(local){let send=btn(T.send);send.type='submit';row.append(send)}
 else{
  const text=()=>['Fanzo Studio 1.2 · '+lang+' · '+area+(id?' #'+id+' '+vote:''),inputs.topic.selectedOptions[0].text,inputs.useCase.value,inputs.message.value.trim(),inputs.price.value].filter(Boolean).join('\n')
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
 row.append(btn(T.close,()=>box.close()))
 form.onsubmit=async e=>{
  e.preventDefault();if(!local||!inputs.message.value.trim())return
  const b=row.firstChild;b.disabled=true
  try{if(!await post('feedback',{area,lang,id,vote,topic:+inputs.topic.value,message:[inputs.useCase.value,inputs.message.value.trim()].filter(Boolean).join(' · '),price:inputs.price.value}))throw Error()
   msg.textContent=T.thanks;inputs.message.value=''
  }catch{msg.textContent=T.offline;b.disabled=false}
 }
 document.body.append(box);box.showModal()
}
window.fanzoVotes=()=>{
 const panel=document.querySelector('.fanzo-votes');if(!panel)return
 const id=+panel.dataset.id
 T.vote.split(',').forEach((s,i)=>panel.append(btn(s,()=>{
  if(i===2||!allowed)return feedback(id,s)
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
 if(local||ga||hits)end.append(btn(T.privacy+' · '+(get('consent')==='yes'?T.yes:get('consent')==='no'?T.no:T.pending),()=>{choice();notice.scrollIntoView({block:'center'})}))
 if(notice?.isConnected)choice()
}
init();document.addEventListener('fanzo:languagechange',init)
if(local||ga||hits){if(get('consent')==='yes')consent(true);else if(!get('consent'))choice()}
document.addEventListener('click',e=>{
 const a=e.target.closest('a');if(!a)return
 if(a.hash==='#buy')emit(area==='play'?'view_full_version':'purchase_info')
 if(a.hasAttribute('data-store'))emit('store_click')
})
const vid=document.querySelector('video[src="intro.mp4"]')
if(vid){let last=0;vid.addEventListener('play',()=>{if(!last){emit('video_start');last=1}})
 vid.addEventListener('timeupdate',()=>{for(const n of [25,50,75])if(last<n&&vid.currentTime/vid.duration>=n/100){emit('video_progress',n);last=n}})
 vid.addEventListener('ended',()=>{emit('video_complete');last=0})}
})()
