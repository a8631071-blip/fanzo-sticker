const normalize = text=>String(text??'').normalize('NFKC').toLocaleLowerCase('zh-TW').trim();
const family=[
 ['職場','工作','上班','辦公室','辦公','社畜'],
 ['單字回覆','單字','一字','一字回覆','一個字'],
 ['英文','英語','english','英文短句','英文單詞','英文縮寫','中英雙語'],
 ['繁中','繁體中文','繁中文詞','中英雙語'],
];
const aliases=new Map(family.flatMap(group=>group.map(word=>[word,group])));
const vocabulary=new Set();
const typeWords={'表情貼':'emoji','貼圖':'sticker','主題':'theme','emoji':'emoji','sticker':'sticker','theme':'theme'};
export const specLabels={sticker:['靜態貼圖','動態貼圖','大貼圖','全螢幕貼圖','特效貼圖','隨你填貼圖','訊息貼圖','有聲貼圖','有聲動態貼圖','有聲全螢幕貼圖','有聲特效貼圖'],emoji:['靜態表情貼','動態表情貼'],theme:[]};
export const emojiPackLabels=['全部字母表情貼','一般表情貼','日文假名','英文字母數字','日文假名＋英文字母數字','日文假名＋一般表情','英文字母數字＋一般表情','日文假名＋英文字母數字＋一般表情'];
export const packDisplay={
 '全部字母表情貼':'全部字母表情貼',
 '一般表情貼':'自由製作｜8–40 張',
 '英文字母數字':'英數符號｜104 張',
 '日文假名':'日文假名｜161 張',
 '日文假名＋英文字母數字':'假名＋英數｜265 張',
 '英文字母數字＋一般表情':'英數＋自由製作｜112–144 張',
 '日文假名＋一般表情':'假名＋自由製作｜169–201 張',
 '日文假名＋英文字母數字＋一般表情':'假名＋英數＋自由製作｜273–305 張',
};
export const packOrder=Object.keys(packDisplay);
const fixedQueries={'104':'英文字母數字','161':'日文假名','265':'日文假名＋英文字母數字'};
const specsToType=Object.fromEntries(['sticker','emoji'].flatMap(k=>specLabels[k].map(v=>[v,k])));
const specWords=Object.keys(specsToType).sort((a,b)=>b.length-a.length);
const typeEnd=/(表情貼|貼圖|主題)$/u;
const typeStart=/^(表情貼|貼圖|主題)/u;
const punctuation=/[，、,。；;！？!?]$/gu;
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh-Hant',{granularity:'word'}):null;
const ignore=new Set(['我','我要','我想','想','要','想要','找','找找','可以','用','用來','用的','適合','適用','在','給','和','的','一組','一套','一些','有關','相關','想找','請找','類型']);
const aliasPattern=new RegExp([...aliases.keys()].filter(x=>/^\p{Script=Han}{2,}$/u.test(x)).sort((a,b)=>b.length-a.length).join('|'),'gu');
// Match recognized plus-bearing labels before treating a plus as an AND separator.
const plusLabels=['圖+字','圖+字貼圖','圖+字表情貼',...emojiPackLabels.map(normalize).filter(label=>label.includes('+'))];
const plusLabelPattern=plusLabels.sort((a,b)=>b.length-a.length).map(label=>label.replace(/\+/gu,'\\+')).join('|');
const queryPattern=new RegExp(String.raw`"([^"]+)"|「([^」]+)」|“([^”]+)”|((?:${plusLabelPattern})(?=$|[\s+,，、；;。！？!?])|[^\s+,，、；;]+)`,'gu');
export function parseQuery(query){
 const types=new Set(), specs=new Set(), packs=new Set(), forms=new Set(), terms=[];
 const raw=normalize(query).replace(/^(?:我想找|我要找|幫我找|請幫我找|我想要|想找|請找)\s*/u,'');
 for(const m of raw.matchAll(queryPattern)){
  const exact=Boolean(m[1]||m[2]||m[3]);
  let word=(m[1]??m[2]??m[3]??m[4]).replace(punctuation,'');
  if(!exact&&Object.hasOwn(typeWords,word)){types.add(typeWords[word]);continue}
  if(!exact){
   const number=word.match(/^(104|161|265)(?:張|組)?(表情貼)?$/u);
   if(number){types.add('emoji');packs.add(fixedQueries[number[1]]);continue}
   const free=word.match(/^(?:(靜態|動態))?自由製作(?:表情貼)?$/u);
   if(free){types.add('emoji');packs.add('general');if(free[1])specs.add(free[1]+'表情貼');continue}
   const content=word.match(/^(純字|純圖|圖\+字|圖文|圖文混合)(貼圖|表情貼)?$/u);
   if(content){forms.add(content[1].startsWith('圖')?'圖＋字':content[1]);if(content[2])types.add(typeWords[content[2]]);continue}
  }
  if(!exact&&!vocabulary.has(word)&&/^\p{Script=Han}+$/u.test(word)){
   const packed=word.match(/(字母假名|假名字母|日文假名|假名|英文字母數字|英文字母|英數|字母|一般)表情貼$/u);
   if(packed){
    const clue=packed[1];
    packs.add(clue.includes('假名')?'kana':clue==='一般'?'general':clue==='字母'?'letters':'latin');
    types.add('emoji');
    word=word.slice(0,-packed[0].length);
    const mode=word.match(/(靜態|動態)$/u);
    if(mode){specs.add(mode[0]+'表情貼');word=word.slice(0,-mode[0].length)}
   }
   const spec=packed?null:specWords.find(f=>word.endsWith(f));
   if(spec){
    types.add(specsToType[spec]);specs.add(spec);
    word=word.slice(0,-spec.length);
   }
   const end=spec||packed?null:word.match(typeEnd);
   if(end&&word!==end[0]){types.add(typeWords[end[0]]);word=word.slice(0,-end[0].length)}
   else if(!end&&!spec&&!packed){
    const start=word.match(typeStart);
    if(start&&word!==start[0]){types.add(typeWords[start[0]]);word=word.slice(start[0].length)}
   }
   word=word.replace(/^(?:適合|用來)/u,'').replace(/(?:時用的|時用|好用的|可以用的|用的|用來的|用)$/u,'');
  }
  if(word&&(exact||!ignore.has(word))&&!terms.some(x=>x.word===word&&x.exact===exact))terms.push({word,exact});
 }
 return {types,specs,packs,forms,terms};
}
export function tokens(query){return parseQuery(query).terms.map(t=>t.word)}
function breakdown(word){
 if(!segmenter||!/^\p{Script=Han}{4,}$/u.test(word))return [];
 const marked=word.replace(aliasPattern,' $& ');
 let pieces=marked.trim().split(/\s+/u).filter(Boolean).flatMap(chunk=>{
  if(aliases.has(chunk))return [chunk];
  return [...segmenter.segment(chunk)].filter(x=>x.isWordLike).map(x=>x.segment);
 }).filter(w=>!ignore.has(w));
 if(pieces.length<2||pieces.some(w=>w.length<2))return [];
 return pieces;
}
const index=new WeakMap();
function record(row){
 if(!index.has(row))index.set(row,{
  names:[row.zh,row.en].map(normalize),
  tags:(row.tags??[]).map(normalize),
  keywords:(row.keywords??[]).map(normalize),
  desc:normalize(row.searchText)
 });
 return index.get(row);
}
function scoreTerm(row,record,word,exact,multi){
 const {names,tags,keywords,desc}=record;
 if(/^\d{6,}$|^[a-f0-9-]{16,}$/u.test(word))return row.id===word?200:row.id.includes(word)?28:0;
 if(names.includes(word))return 40;
 if(keywords.includes(word))return 32;
 const verified=row.type!=='theme'&&row.verifiedVisual;
 if(verified&&multi&&!exact&&vocabulary.has(word))return 0;
 const alias=exact||vocabulary.has(word)?[]:(aliases.get(word)??[]);
 if(alias.some(w=>keywords.includes(w)))return 24;
 if(verified&&multi&&!exact&&alias.length)return 0;
 if(names.some(s=>s.includes(word)))return 20;
 if(tags.includes(word))return 16;
 if(exact)return 0;
 if(tags.some(s=>s.includes(word)))return 9;
 if(!verified&&desc.includes(word))return 7;
 return 0;
}
function specsForType(wanted,type,value){const allowed=[...wanted].filter(f=>specsToType[f]===type);return !allowed.length||allowed.includes(value)}
export function matchRows(rows,query){
 const {types,specs,packs,forms,terms}=parseQuery(query);
 if(!types.size&&!forms.size&&!terms.length)return rows;
 const prepared=terms.map(t=>({...t,parts:t.exact?[]:breakdown(t.word)}));
 const phrase=normalize(query);
 return rows.flatMap(row=>{
   if(types.size&&!types.has(row.type))return [];
   if(specs.size&&!specsForType(specs,row.type,row.productSpec))return [];
   if(packs.size){
    if(row.type!=='emoji')return [];
    const pack=row.emojiPack??'';
    const ok={general:pack==='一般表情貼',letters:!!pack&&pack!=='一般表情貼',kana:pack.includes('日文假名'),latin:pack.includes('英文字母數字')};
    if(![...packs].some(k=>ok[k]||pack===k))return [];
   }
   if(forms.size&&![...forms].some(f=>row.labels?.visual.includes(f)))return [];
   const entry=record(row);
   const scores=prepared.map(t=>{
    const s=scoreTerm(row,entry,t.word,t.exact,prepared.length>1);
    if(s||!t.parts.length||vocabulary.has(t.word)||aliases.has(t.word))return s;
    const pieces=t.parts.map(w=>scoreTerm(row,entry,w,false,true));
    return pieces.every(Boolean)?Math.min(...pieces)*0.6:0;
   });
   return scores.every(Boolean)?[{row,score:scores.reduce((a,b)=>a+b,0)+(entry.names.includes(phrase)?100:0)}]:[];
 }).sort((a,b)=>b.score-a.score).map(x=>x.row);
}

export const facets={
 purpose:{
  '職場':/職場|上班|上工|辦公|公文|社畜|加班|工作(?!室)|房仲/u,
  '日常回覆':/回覆|回訊|即答|秒回|萬用語|常用語/u,
  '一字回覆':/一字|單字/u,
  '問候':/問候|招呼|早安|晚安/u,
  '吐槽搞笑':/吐槽|敷衍|厭世|搞笑|幹話|嘴砲|嗆/u,
  '節慶祝福':/節慶|賀歲|過年|新年|聖誕|中秋|端午|羊年|(?<!反)祝福/u
 },
 visual:{
  '純圖':/無字|純圖|不加字|文字なし/u,
  '純字':/純字|純文字/u,
  '圖＋字':/圖文混合|圖文並用|圖[+＋]字/u
 },
 style:{'手寫':/手寫/u,'印章':/印章|紋章/u,'像素':/像素|馬賽克|點陣/u,'黏土':/黏土/u,'蠟筆':/蠟筆/u,'果凍':/果凍|液態/u,'霓虹':/霓虹|螢光/u,'復古':/復古|懷舊/u,'水彩':/水彩/u,'毛筆書法':/毛筆|書法|行書|草書/u},
 productSpec:Object.fromEntries([...specLabels.sticker,...specLabels.emoji].map(v=>[v,/$a/u])),
 emojiPack:Object.fromEntries(emojiPackLabels.map(v=>[v,/$a/u])),
 series:Object.fromEntries(['咬字獸電台','小白飄','三角Q仔','懶教人','福福達摩'].map(v=>[v,new RegExp(v,'u')]))
};
export function configureFacets(rows){
 for(const row of rows)if(row.type!=='theme'){
  for(const keyword of row.keywords)vocabulary.add(normalize(keyword));
  for(const key of ['purpose','style','series'])for(const label of row[key]??[]){
   if(!Object.hasOwn(facets[key],label))facets[key][label]=/$a/u;
  }
 }
}
export function classify(row){
 const labels=Object.fromEntries(Object.entries(facets).map(([k,patterns])=>{
 const values=k==='visual'?[row.zh]:[row.zh,...(row.keywords??[])];
 return [k,Object.entries(patterns).filter(([,rule])=>(k!=='visual'||row.type!=='theme')&&values.some(v=>rule.test(v))).map(([label])=>label)];
 }));
 if(row.type!=='theme'){
  labels.visual=Object.hasOwn(facets.visual,row.verifiedVisual)?[row.verifiedVisual]:[];
  labels.productSpec=specLabels[row.type]?.includes(row.productSpec)?[row.productSpec]:[];
  labels.emojiPack=row.type==='emoji'&&Object.hasOwn(facets.emojiPack,row.emojiPack)?[row.emojiPack,...(row.emojiPack==='一般表情貼'?[]:['全部字母表情貼'])]:[];
  for(const key of ['purpose','style','series'])labels[key]=row[key]??[];
 }
 const packTags=[];
 if(row.emojiPack&&row.emojiPack!=='一般表情貼'){
  packTags.push('字母表情貼','字母');
  if(row.emojiPack.includes('日文假名'))packTags.push('假名','日文假名');
  if(row.emojiPack.includes('英文字母數字'))packTags.push('英文字母','英數','英文字母數字');
 }
 return {...row,labels,tags:[...new Set([...(row.tags??[]),...(row.keywords??[]),...Object.values(labels).flat(),...packTags])]};
}
export function filterRows(rows,filters){
 return rows.filter(row=>Object.entries(filters).every(([k,v])=>!v||row.labels[k]?.includes(v)));
}
