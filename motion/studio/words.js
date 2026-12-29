(()=>{
 const {lang,cc}=document.currentScript.dataset,select=document.querySelector('#cc'),video=document.querySelector('#video video')
 const send=(name,id)=>window.fanzoEvent?.(name,id)
 let duration=0,started=false,done=false,preference
 select.addEventListener('change',()=>preference=select.value)
 window.setupCaptions=i=>{
  duration=[30,15,40,90][i];started=false;done=false;video.replaceChildren();select.replaceChildren();select.hidden=i>1
  if(i>1)return
  select.add(new Option(cc+' —','off'))
  for(const [key,label] of Object.entries({'zh-TW':'繁中',en:'English',ja:'日本語',th:'ไทย'})){
   const track=document.createElement('track')
   Object.assign(track,{kind:'subtitles',srclang:key,label,src:'showcase/words/vol'+(3-i)+'-'+key+'.vtt'})
   video.append(track);select.add(new Option(label,key))
  }
  select.value=preference??(lang==='zh-TW'?'off':lang)
  select.onchange=()=>{for(const t of video.textTracks)t.mode=t.language===select.value?'showing':'disabled'}
  select.onchange()
  video.addEventListener('loadedmetadata',select.onchange,{once:true})
  video.addEventListener('playing',select.onchange,{once:true})
 }
 video.addEventListener('playing',()=>{if(!started){started=true;send('video_start',duration)}})
 video.addEventListener('ended',()=>{if(!done)send('video_complete',duration);done=true})
 const dialog=document.querySelector('#bigboard'),stage=dialog.querySelector('figure'),buttons=dialog.querySelectorAll('button')
 let zoom=1,img
 function size(step){zoom=Math.max(1,Math.min(4,zoom+step));img.style.width='calc(min(86vw, 48vh, 540px) * '+zoom+')'}
 const seen=new Set()
 const watcher=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.intersectionRatio>=.35&&e.target.querySelector('img').naturalWidth){
  const n=Number(e.target.dataset.board)
  if(!seen.has(n)){seen.add(n);send('board_view',n)}
  watcher.unobserve(e.target)
 }}),{threshold:[0,.35]})
 document.querySelectorAll('.board').forEach(b=>{
  const pic=b.querySelector('img')
  if(pic.naturalWidth)watcher.observe(b);else pic.onload=()=>watcher.observe(b)
  b.onclick=()=>{img=pic.cloneNode();img.loading='eager';stage.replaceChildren(img);zoom=1;size(0);FanzoNav.open(dialog,()=>b.click(),FanzoNav.route('board',b.dataset.board));stage.scrollTo(0,0)}
 })
 buttons[0].onclick=()=>dialog.close()
 buttons[1].onclick=()=>{img.src=img.src.split('?')[0]+'?r='+Date.now()}
 buttons[2].onclick=()=>size(.5);buttons[3].onclick=()=>size(-.5)
 dialog.onclose=()=>stage.replaceChildren()
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 document.querySelectorAll('#words .routes a').forEach((a,i)=>a.addEventListener('click',()=>send('showcase_link',i)))
 const works=document.querySelector('#worksBody')
 document.querySelectorAll('.locale a').forEach(a=>a.addEventListener('click',()=>{if(works.classList.contains('wordsOnly'))a.hash='words'}))
})()
