// One entry per visible layer. Native fullscreen never adds a layer.
window.FanzoNav=(()=>{
 const H=window.history, stack=[], records=new Map(), lang=document.documentElement.lang
 const labels={'zh-TW':['分享','已複製','清除草稿','已保留原語言搜尋結果'],en:['Share','Copied','Clear draft','Showing matches from the original language'],ja:['共有','コピーしました','下書きを消去','元の言語の検索結果を表示中'],th:['แชร์','คัดลอกแล้ว','ล้างฉบับร่าง','แสดงผลการค้นหาจากภาษาเดิม']}[lang]||['分享','已複製','清除草稿','已保留原語言搜尋結果']
 const read=k=>{try{return JSON.parse(sessionStorage.getItem('fanzo.nav.'+k))}catch{return null}}
 const save=(k,x)=>{try{if(x==null)sessionStorage.removeItem('fanzo.nav.'+k);else sessionStorage.setItem('fanzo.nav.'+k,JSON.stringify(x));return true}catch{return false}}
 const replace=url=>H.replaceState(H.state,'',url)
 const ids=()=>stack.map(x=>x.id)
 let lastPop="",restoring=null, moving=false, after=null,serial=0
 const stamp=Date.now()+'-'
 function finish(item){
  if(stack.at(-1)!==item||item.el.open)return
  stack.pop()
  if(H.state?.fanzo?.at(-1)===item.id){moving=true;H.back()}
 }
 function open(el,redo,url){
  let item=stack.at(-1)
  if(!el.open){
   if(moving){after=redo;return}
   if(!restoring)for(const id of records.keys())if(!ids().includes(id))records.delete(id)
   el.showModal()
   item=restoring||{id:stamp+(++serial),x:scrollX,y:scrollY}
   item.el=el
   stack.push(item);records.set(item.id,item)
   el.addEventListener('close',()=>finish(item),{once:true})
   if(!restoring)H.pushState({...H.state,fanzo:ids()},'',url||location.href)
  }
  if(item?.el===el){item.redo=redo;if(url&&!restoring)replace(url)}
 }
 function leave(el,fn){after=fn;el.close()}
 addEventListener('popstate',e=>{
  lastPop=location.href
  setTimeout(()=>lastPop='',100)
  const target=e.state?.fanzo||[]
  moving=false
  let point
  while(stack.length&&stack.at(-1).id!==target[stack.length-1]){
   point=stack.pop()
   if(point.el.open)point.el.close()
  }
  for(const id of target.slice(stack.length)){
   restoring=records.get(id)
   if(!restoring)break
   try{restoring.redo()}finally{restoring=null}
  }
  if(point&&!after)requestAnimationFrame(()=>{if(!stack.length)scrollTo(point.x,point.y)})
  const cb=after;after=null;if(cb)setTimeout(cb,0)
 })
 function share(parent){
  const b=document.createElement('button');b.type='button';b.className='btn tool-btn fanzo-share';b.textContent=labels[0]
  b.onclick=async()=>{const link=location.href;try{await navigator.clipboard.writeText(link);b.textContent=labels[1];setTimeout(()=>b.textContent=labels[0],1400)}catch{prompt(labels[0],link)}}
  parent.append(b)
 }
 function translate(key,get){
  document.querySelectorAll('a.lang').forEach(a=>a.addEventListener('click',()=>{
   save('switch-'+key,{path:new URL(a.href).pathname,state:get(),t:Date.now()})
   const view=new URL(location.href).searchParams.get('view')
   if(view){const next=new URL(a.href);next.searchParams.set('view',view);a.href=next.href}
   a.hash=location.hash.startsWith('#r=')?'':location.hash
  }))
  const k='switch-'+key,s=read(k);save(k,null)
  return s&&s.path===location.pathname&&Date.now()-s.t<60000?s.state:null
 }
 function route(key,val){
  const u=new URL(location.href);u.searchParams.delete('view')
  if(key)u.searchParams.set('view',key+'-'+val)
  return u.href
 }
 return {open,leave,save,read,replace,share,translate,route,labels,get returning(){return lastPop===location.href},get replay(){return !!restoring}}
})()
