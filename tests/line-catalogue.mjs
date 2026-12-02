import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classify,configureFacets,filterRows,matchRows} from '../line/search.js';

const read=name=>JSON.parse(readFileSync(new URL('../line/'+name,import.meta.url),'utf8'));
const raw=read('catalog.json').parts.flatMap(read);
configureFacets(raw);
const rows=raw.map(classify);
const verified=rows.filter(r=>r.type!=='theme');
assert.equal(new Set(rows.map(r=>r.type+':'+r.id)).size,1196);
assert.equal(new Set(verified.flatMap(r=>r.keywords)).size,195);
for(const r of verified){
 assert.ok(r.keywords.length>=3&&r.keywords.length<=5&&r.keywords.length===new Set(r.keywords).size,r.id);
 assert.equal(r.labels.productSpec.length,1,r.id);
 assert.equal(r.labels.visual.length,1,r.id);
 assert.ok(r.keywords.every(k=>matchRows([r],'「'+k+'」').length===1),r.id);
 assert.ok(r.cover.startsWith('https://stickershop.line-scdn.net/'));
 if(r.type==='emoji'){
  assert.equal(r.tiles.length,4);
  assert.equal(new Set(r.tiles).size,4);
  assert.ok(r.tiles.every(t=>/^\d+\.png\?v=\d+$/.test(t)));
 }
}
for(const [name,size] of [
 ['貼圖',575],['靜態貼圖',506],['動態貼圖',59],['大貼圖',4],['全螢幕貼圖',5],['特效貼圖',1],
 ['表情貼',569],['靜態表情貼',534],['動態表情貼',35],['主題',52],
 ['純字',412],['純圖',191],['圖+字',541],
 ['104',66],['161',33],['265',65],['假名表情貼',106],['自由製作表情貼',384],['動態表情貼 104',8],
 ['基督 教會',13],['職場 單字回覆',0],['工作 單字',0],['職場 兩字回覆',1],['注音 擬人化',2]
])assert.equal(matchRows(rows,name).length,size,name);
assert.deepEqual(matchRows(rows,'股票 水豚').map(r=>r.id),['37880413']);
assert.deepEqual(matchRows(rows,'紫糯捏捏貼圖').map(r=>r.id),['38353912']);
assert.deepEqual(matchRows(rows,'紫糯捏捏表情貼').map(r=>r.id),['6b0e3b82b3dfb500341a8524']);
assert.deepEqual([...new Set(matchRows(rows,'注音 擬人化').map(r=>r.type))].sort(),['emoji','sticker']);
assert.ok(filterRows(rows,{style:'紅印章'}).every(r=>r.type==='theme'||r.keywords.includes('紅印章')));
console.log('LINE catalogue search, counts, labels and previews passed.');
