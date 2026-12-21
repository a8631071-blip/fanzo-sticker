import {matchRows, facets, classify, filterRows, tokens, parseQuery, specLabels, packOrder, packDisplay, configureFacets, speciesOrder, speciesDisplay, dedupeRows} from './search.js?v=20261221-dedupe612';

const source='https://store.line.me/stickershop/author/5965541/zh-Hant';
const labels={all:'全部',sticker:'貼圖',emoji:'表情貼',theme:'主題'};
const types=['sticker','emoji','theme'];
const wideGrid=matchMedia('(min-width:1200px)'), midGrid=matchMedia('(min-width:1051px)');
const pageSize=100;
const overviewSize=()=>wideGrid.matches?20:midGrid.matches?16:12;
const input=document.querySelector('#query'), form=document.querySelector('#search-form'), results=document.querySelector('#results');
const status=document.querySelector('#status'), tabs=[...document.querySelectorAll('#formats a')];
const fmt=new Intl.NumberFormat('zh-TW');
const node=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
const panel=document.querySelector('#filter-panel'), toggle=document.querySelector('#filter-toggle'), toggleLabel=document.querySelector('#filter-toggle-label');
toggle.addEventListener('click',()=>{
 const open=panel.toggleAttribute('data-expanded');
 toggle.setAttribute('aria-expanded',String(open));
});
let data, state, composing=false, timer;
const modes=Object.keys(labels);
const selects=Object.fromEntries(Object.keys(facets).map(k=>[k,document.getElementById(k)]));
const reset=document.querySelector('#reset-filters'), active=document.querySelector('#active-filters');
function searchScope(type,q){const typed=[...parseQuery(q).types];return type==='all'&&typed.length===1?typed[0]:type}
function cleanFilters(type,q,filters){
 const scoped=searchScope(type,q);
 const copy={...filters};
 if(scoped!=='emoji')delete copy.emojiPack;
 if(scoped==='theme')delete copy.visual;
 if(copy.productSpec&&!specLabels[scoped]?.includes(copy.productSpec))delete copy.productSpec;
 return copy;
}
function urlFor(type,q,page=1,filters=state.filters){
  filters=cleanFilters(type,q,filters);
  const u=new URL(location.href);
  u.search='';
  if(type!=='all')u.searchParams.set('type',type);
  if(q)u.searchParams.set('q',q);
  for(const k of Object.keys(facets))if(filters[k])u.searchParams.set(k,filters[k]);
  if(page>1)u.searchParams.set('page',String(page));
  return u.pathname+u.search;
}
function fromURL(){
  const p=new URLSearchParams(location.search);
  const type=p.get('type');
  const filters=Object.fromEntries(Object.entries(facets).map(([k,entries])=>[k, (k==='visual'&&p.get(k)==='圖文混合')?'圖＋字':Object.hasOwn(entries,p.get(k))?p.get(k):'']));
  if(!filters.ip&&p.get('series')&&Object.hasOwn(facets.ip,p.get('series')))filters.ip=p.get('series');
  const mode=modes.includes(type)?type:'all', q=(p.get('q')??'').slice(0,160).trim();
  return {filters:cleanFilters(mode,q,filters),type:mode,q,page:Math.max(1,Number.parseInt(p.get('page'),10)||1)};
}
function update(type,q,page,method,scroll=false,filters=state.filters){
  q=q.trim();
  filters=cleanFilters(type,q,filters);
  const next=urlFor(type,q,page,filters), current=location.pathname+location.search;
  if(next!==current)history[method+'State'](null,'',next);
  state={type,q,page,filters};render();
  if(scroll){document.querySelector('#page-title').focus({preventScroll:true});document.querySelector('.results-heading').scrollIntoView({block:'start'});}
}
function makeImage(src,cls='',high=false){
 const img=node('img',cls);
 img.alt='';img.decoding='async';img.loading=high?'eager':'lazy';if(src)img.src=src;
 return img;
}
function card(row,high=false){
  const el=node('li'), link=node('a','card');
  link.href='https://store.line.me/'+({emoji:'emojishop',sticker:'stickershop',theme:'themeshop'}[row.type])+'/product/'+row.id+'/zh-Hant';
  link.target='_blank';link.rel='noopener noreferrer';link.setAttribute('aria-label',row.zh+'，前往 LINE STORE（新分頁）');
  if(row.keywords?.length)link.title=row.zh+'｜'+row.keywords.join('、');
  const media=node('div','media'+(row.type==='theme'?' theme-media':''));
  const isFour=row.type==='emoji'&&row.tiles?.length===4;
  const cover=makeImage(isFour?null:row.cover,'cover',high&&row.type!=='emoji');
  cover.addEventListener('error',()=>{cover.hidden=true;media.classList.add('missing')},{once:true});
  if(isFour){
   media.classList.add('emoji-preview');
   const prefix='https://stickershop.line-scdn.net/sticonshop/v1/sticon/'+row.id+'/iPhone/';
   const fallback=()=>{media.classList.remove('emoji-preview');if(!cover.hasAttribute('src'))cover.src=row.cover;media.replaceChildren(cover);};
   for(const suffix of row.tiles){
    const img=makeImage(prefix+suffix,'tile');
    img.addEventListener('error',fallback,{once:true});
    media.append(img);
   }
  }else media.append(cover);
  link.append(media,node('span','title',row.zh));
  el.append(link);return el;
}
function setSection(type,rows,preview=false){
 const section=node('section','set'), head=node('div','set-head'), title=node('h2','',labels[type]);
 title.append(node('span','total',fmt.format(rows.length)+' 組'));
 head.append(title);section.append(head);
 const previewSize=overviewSize();
 if(preview&&rows.length>previewSize){
  const a=node('a','more','顯示更多');a.href=urlFor(type,state.q);
  a.setAttribute('aria-label','顯示更多'+labels[type]);a.addEventListener('click',e=>{
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();update(type,state.q,1,'push');
  });head.append(a);
 }
 if(!rows.length){section.append(node('p','empty','沒有同時符合這些關鍵字的'+labels[type]+'。'));return section}
 const pages=Math.max(1,Math.ceil(rows.length/pageSize)), page=preview?1:Math.min(state.page,pages);
 const start=preview?0:(page-1)*pageSize,end=preview?previewSize:start+pageSize,grid=node('ul','grid');
 rows.slice(start,end).forEach((r,i)=>grid.append(card(r,type==='sticker'&&i<(wideGrid.matches?10:midGrid.matches?8:6))));
 section.append(grid);
 if(!preview&&pages>1){
  const pager=node('nav','pager');pager.setAttribute('aria-label','結果分頁');
  const prev=node('button','page-button','上一頁'), next=node('button','page-button','下一頁');
  prev.disabled=page===1;next.disabled=page===pages;
  for(const [el,change] of [[prev,-1],[next,1]]){el.type='button';el.addEventListener('click',()=>update(type,state.q,page+change,'push',true))}
  pager.append(prev,node('span','',`第 ${page} / ${pages} 頁`),next);section.append(pager);
 }
 return section;
}
function render(){
 if(!data)return;
 const inferred=[...parseQuery(state.q).types];
 const scoped=searchScope(state.type,state.q);
 const activeSpecScope=scoped==='sticker'||scoped==='emoji';
 document.querySelector('#spec-field').hidden=!activeSpecScope;
 document.querySelector('#emoji-field').hidden=scoped!=='emoji';
 document.querySelector('#scope-guide').hidden=scoped!=='all';
 document.querySelector('#visual-field').hidden=scoped==='theme';
 const queried=matchRows(data.rows,state.q);
 const coverage=document.querySelector('#visual-coverage');
 const contextRows=filterRows(data.rows,{emojiPack:state.filters.emojiPack,productSpec:state.filters.productSpec}).filter(r=>r.type!=='theme'&&(scoped==='all'||r.type===scoped));
 const known=contextRows.filter(r=>r.labels.visual.length).length;
 coverage.hidden=scoped==='theme'||known===contextRows.length||!(state.filters.visual||parseQuery(state.q).forms.size);
 coverage.textContent='內容形式目前依已有標註篩選（'+fmt.format(known)+'／'+fmt.format(contextRows.length)+' 組）。取消這項條件可繼續搜尋全部作品。';
 if(state.filters.purpose||state.filters.ip||state.filters.species)document.querySelector('#extra-filters').open=true;
 const eligible=filterRows(queried,state.filters);
 for(const [k,select] of Object.entries(selects)){
   const candidates=filterRows(queried,{...state.filters,[k]:''}).filter(r=>['ip','species'].includes(k)||state.type==='all'||r.type===state.type);
   const base={purpose:'不限情境',visual:'不限形式',ip:'不限IP',species:'不限物種',style:'不限風格',productSpec:'不限規格',emojiPack:'不限組別'}[k];
   select.replaceChildren(new Option(base,''));
   const list=k==='productSpec'?(specLabels[scoped]??[]):k==='emojiPack'?packOrder:k==='visual'?['純字','純圖','圖＋字']:k==='species'?speciesOrder:Object.keys(facets[k]).sort((a,b)=>a.localeCompare(b,'zh-TW'));
   const counts=new Map();
   for(const row of candidates)for(const label of row.labels[k])counts.set(label,(counts.get(label)??0)+1);
   for(const label of list){
     const n=counts.get(label)??0;
     if(!n&&['purpose','style','ip'].includes(k)&&state.filters[k]!==label)continue;
     if(k==='ip'&&n<3&&state.filters[k]!==label)continue;
     if(k==='productSpec'&&!data.rows.some(r=>r.type===scoped&&r.productSpec===label)&&state.filters[k]!==label)continue;
     const option=new Option((k==='emojiPack'?packDisplay[label]:k==='species'?speciesDisplay[label]:label)+'（'+n+'）',label);option.disabled=n===0&&state.filters[k]!==label;
     select.add(option);
   }
   select.value=state.filters[k]??'';
 }
 reset.hidden=!Object.values(state.filters).some(Boolean);
 const buckets=Object.fromEntries(types.map(k=>[k,eligible.filter(x=>x.type===k)]));
 for(const a of tabs){
  const k=a.dataset.format; a.href=urlFor(k,state.q);
  if(state.type===k)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  a.replaceChildren(document.createTextNode(labels[k]),node('span','total',fmt.format(k==='all'?eligible.length:buckets[k].length)));
 }
 const n=state.type==='all'?eligible.length:buckets[state.type].length;
 const activeCount=Object.values(state.filters).filter(Boolean).length+Number(Boolean(state.q));
 toggleLabel.textContent=activeCount?'搜尋與篩選（'+activeCount+'）':'搜尋與篩選';
 const scopeNames=state.type!=='all'?[labels[state.type]]:inferred.map(t=>labels[t]);
 status.textContent=(scopeNames.length?scopeNames.join('、')+' · ':'')+(state.q||!reset.hidden?'找到 ':'共 ')+fmt.format(n)+' 組';
 active.replaceChildren();active.hidden=!activeCount;
 if(activeCount){
  function chip(label,action){
   const b=node('button','active-chip',label+' ×');b.type='button';b.setAttribute('aria-label','移除 '+label);b.addEventListener('click',action);active.append(b);
  }
  if(state.q)chip(state.q,()=>{input.value='';update(state.type,'',1,'push',true)});
  for(const [k,v] of Object.entries(state.filters))if(v)chip(k==='emojiPack'?packDisplay[v]:v,()=>update(state.type,state.q,1,'push',true,{...state.filters,[k]:''}));
  const all=node('button','active-clear','清除全部');all.type='button';all.addEventListener('click',()=>{input.value='';update(state.type,'',1,'push',true,{})});active.append(all);
 }
 results.replaceChildren();
 if(!n){
  results.append(node('p','empty','沒有商品同時符合目前條件。'));
  const suggestions=[], original=tokens(state.q);
  const count=(type,q,filters)=>filterRows(matchRows(data.rows,q),filters).filter(r=>type==='all'||r.type===type).length;
  function offer(label,type,q,filters){
   const n=count(type,q,filters);if(n)suggestions.push({label,type,q,filters,n});
  }
  if(state.type!=='all'){
   if(inferred.length===1&&inferred[0]!==state.type)offer('改搜'+labels[inferred[0]],inferred[0],state.q,state.filters);
   else offer('改搜全部類型','all',state.q,state.filters);
  }
  if(original.length>1&&original.length<=6)original.forEach((w,i)=>{
   const q=original.filter((_,j)=>i!==j).join(' ');
   offer('改搜「'+q+'」',state.type,q,state.filters);
  });
  for(const [k,v] of Object.entries(state.filters))if(v)offer('移除「'+v+'」',state.type,state.q,{...state.filters,[k]:''});
  const links=node('div','suggestions');
  for(const item of suggestions.slice(0,5)){
   const a=node('a','more',item.label+'（'+fmt.format(item.n)+'）');a.href=urlFor(item.type,item.q,1,item.filters);links.append(a);
  }
  if(suggestions.length)results.append(links);
  return;
 }
 if(state.type==='all'){for(const type of types)results.append(setSection(type,buckets[type],true))}
 else results.append(setSection(state.type,buckets[state.type]));
}
function writeQuery(method){clearTimeout(timer);const q=input.value.trim();if(q!==state.q)update(state.type,q,1,method)}
state=fromURL();input.value=state.q;
form.addEventListener('submit',e=>{e.preventDefault();writeQuery('push')});
input.addEventListener('compositionstart',()=>{composing=true;clearTimeout(timer)});
input.addEventListener('compositionend',()=>{composing=false;clearTimeout(timer);timer=setTimeout(()=>writeQuery('replace'),90)});
input.addEventListener('input',()=>{if(!composing){clearTimeout(timer);timer=setTimeout(()=>writeQuery('replace'),90)}});
window.addEventListener('popstate',()=>{clearTimeout(timer);state=fromURL();input.value=state.q;render()});
for(const a of tabs)a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();clearTimeout(timer);update(a.dataset.format,input.value,1,'push')});
for(const [k,select] of Object.entries(selects))select.addEventListener('change',()=>{clearTimeout(timer);update(state.type,input.value,1,'push',false,{...state.filters,[k]:select.value})});
reset.addEventListener('click',()=>{clearTimeout(timer);update(state.type,input.value,1,'push',false,{});input.focus()});
for(const media of [wideGrid,midGrid])media.addEventListener('change',()=>{if(state.type==='all')render()});
const readJSON=async path=>{
 const response=await fetch(path);
 if(!response.ok)throw Error('catalog');
 return response.json();
};
const excel=document.getElementById('excel-export');
const liveURL='https://raw.githubusercontent.com/a8631071-blip/fanzo-sticker/line-live/line-live.json';
function validLive(doc){
 return doc?.schema===1&&Array.isArray(doc.rows)&&doc.rows.every(r=>{
  if(typeof r?.id!=='string'||typeof r.zh!=='string'||!r.zh||
     typeof r.cover!=='string'||!Array.isArray(r.keywords))return false;
  if(r.type==='theme'){
   if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(r.id)||r.productSpec!=='LINE 主題')return false;
   const prefix='https://shop.line-scdn.net/themeshop/v1/products/'+
    [r.id.slice(0,2),r.id.slice(2,4),r.id.slice(4,6),r.id].join('/')+'/';
   return r.cover.startsWith(prefix)&&/^\d+\/WEBSTORE\/icon_198x278\.png$/.test(r.cover.slice(prefix.length));
  }
  return ((r.type==='sticker'&&/^\d+$/.test(r.id))||(r.type==='emoji'&&/^[a-f0-9]{24}$/.test(r.id)))&&
   r.cover.startsWith('https://stickershop.line-scdn.net/')&&specLabels[r.type]?.includes(r.productSpec)&&
   (r.type!=='emoji'||Array.isArray(r.tiles)&&r.tiles.length===4&&r.tiles.every(t=>/^\d+\.png\?v=\d+$/.test(t)));
 });
}
async function readLive(){
 const key='fanzo-line-live-v1';
 const fallback=readJSON('./line-live.json').catch(()=>null);
 let saved=null,current=null;
 try{saved=JSON.parse(localStorage.getItem(key));}catch{}
 try{
  const r=await fetch(liveURL,{cache:'no-store',signal:AbortSignal.timeout(4500)});
  if(r.ok)current=await r.json();
 }catch{}
 // The public GitHub CDN can briefly return an older branch snapshot after a release.
 // A valid, newer bundled copy must not be hidden by an old network or browser cache.
 const candidates=[current,saved,await fallback].filter(validLive);
 const best=candidates.reduce((newest,doc)=>
  newest===null||(doc.updated??'')>(newest.updated??'')?doc:newest,null);
 if(!best)return {rows:[],updated:null};
 try{localStorage.setItem(key,JSON.stringify(best));}catch{}
 return best;
}
function extend(base,extra){
 const known=new Set(base.map(r=>r.type+':'+r.id));
 const additions=[];
 for(const r of extra){
  const key=r.type+':'+r.id;
  if(known.has(key))continue;
  additions.push(r);known.add(key);
 }
 return [...additions,...base];
}
for(const button of excel.querySelectorAll('button')){
 button.addEventListener('click',async()=>{
  if(!data||!confirm('下載目前網站上的公開作品清單？不會覆蓋你電腦上的 Excel。'))return;
  const note=document.getElementById('export-status');
  button.disabled=true;
  try{
   const {downloadWorkbook}=await import('./export.js');
   await downloadWorkbook(data.rows,button.dataset.export,data.date);
   note.textContent='已產生 Excel。';
  }catch{note.textContent='無法匯出，請重新整理後再試。';}
  finally{button.disabled=false;}
 });
}
readJSON('./catalog.json').then(async manifest=>{
 const [parts,live]=await Promise.all([Promise.all(manifest.parts.map(part=>readJSON('./'+part))),readLive()]);
 const rows=dedupeRows(extend(parts.flat(),live.rows));
 configureFacets(rows);
 const date=[manifest.date,live.updated].filter(d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)).sort().at(-1);
 data={rows:rows.map(classify),date};
 excel.hidden=false;
 state=fromURL();
 input.value=state.q;
 document.querySelector('#snapshot').textContent='清單更新：'+date;
 render();
}).catch(()=>{
 status.textContent='清單未能載入';const p=node('p','empty','請重新整理，或直接瀏覽 ');
 const a=node('a','more','LINE STORE 創作者頁');a.href=source;p.append(a);results.replaceChildren(p);
});
