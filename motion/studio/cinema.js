(()=>{
 const N=FanzoNav,L=document.documentElement.lang
 const t={'zh-TW':['重播','下一支影片','返回展示頁','查看 48 張貼圖','看 LINE 動態貼圖','看商業插畫','免費試玩'],
 en:['Replay','Next video','Back to gallery','See all 48 stickers','See LINE stickers','See commercial art','Try it free'],
 ja:['もう一度見る','次の動画','一覧に戻る','スタンプ全48点','LINEスタンプを見る','広告イラストを見る','無料で試す'],
 th:['เล่นซ้ำ','วิดีโอถัดไป','กลับไปที่แกลเลอรี','ดูสติกเกอร์ทั้ง 48 ภาพ','ดูสติกเกอร์ LINE','ดูภาพโฆษณา','ทดลองใช้ฟรี']}[L]
 const end=document.createElement('div')
 end.id='filmEnd';end.hidden=true;v.append(end)
 let i=0
 function button(label,fn){const b=document.createElement('button');b.textContent=label;b.className='btn';b.onclick=fn;end.append(b);return b}
 const go=button('',()=>N.leave(v,()=>{
  if(i===3){location.href=$('header nav a[href^="play"]').href;return}
  $('#worksBody').open=true;document.querySelector('[data-volume="'+(3-i)+'"]').click()
  $(i===0?'#words':'#stickers').scrollIntoView()
 }))
 button('↻ '+t[0],()=>{end.hidden=true;vid.currentTime=0;vid.play().catch(()=>{})})
 button(t[1]+' →',()=>movie((i+1)%films.length))
 button(t[2],()=>v.close())
 N.share(end)
 N.share($('#video .row'));$('#video .row').append($('#video .close'));N.share($('#detail .controls')||$('#detail .row'));N.share($('#bigboard div'))
 vid.addEventListener('ended',()=>{end.hidden=false;if(document.fullscreenElement===vid)document.exitFullscreen().catch(()=>{})})
 vid.addEventListener('play',()=>end.hidden=true)
 window.movie=n=>{
  i=n;go.textContent=t[3+i]+' →';end.hidden=true
  v.querySelector('strong').textContent=films[i][0];setupCaptions(i);vid.src=films[i][3]
  N.open(v,()=>movie(n),N.route('film',n+1))
  if(!N.replay)vid.play().catch(()=>{})
 }
 v.onclose=()=>{vid.pause();vid.removeAttribute('src');vid.load();end.hidden=true}
 const state=N.translate('showcase',()=>({volume,page,stop,tab,term:$('#query').value,filter:$('#filter').selectedIndex,sort:$('#sort').selectedIndex,size:$('#size').selectedIndex,bg:$('#bg').selectedIndex,tools:!$('.tools').hidden,ids:rows.map(a=>a.id)}))
 if(state){
  selectVolume(state.volume);page=state.page;tab=state.tab;stop=state.stop
  for(const k of ['filter','sort','size','bg'])$('#'+k).selectedIndex=state[k]
  $('#bg').onchange();if(state.tools)$('#filters').click()
  $('#query').value=state.term;render()
  if(state.term&&!rows.length&&state.ids.length){
   window.artMatches={term:state.term,ids:state.ids};render()
   const hint=document.createElement('small');hint.textContent=N.labels[3]
   $('#query').after(hint);$('.tools').addEventListener('input',()=>{hint.remove();window.artMatches=null},{capture:true,once:true})
  }
 }
 const match=/^(film|art|board)-(\d+)$/.exec(new URL(location.href).searchParams.get('view'))
 if(match){
  const n=Number(match[2])-1
  N.replace(N.route())
  if(match[1]==='film'&&films[n])movie(n)
  if(match[1]==='board'&&all('.board')[n]){selectVolume(3);all('.board')[n].click()}
  if(match[1]==='art'&&data.some(a=>a.id===match[2])){
   if(!rows.some(a=>a.id===match[2]))$('#reset').click()
   openArt(rows.findIndex(a=>a.id===match[2]))
  }
 }
})()
