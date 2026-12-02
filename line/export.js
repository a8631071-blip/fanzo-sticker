const base='http://schemas.openxmlformats.org';
const ss=base+'/spreadsheetml/2006/main', rel=base+'/officeDocument/2006/relationships';
const pkg=base+'/package/2006/relationships',ct=base+'/package/2006/content-types';
const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const esc=x=>String(x??'').replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const headers=['項次','商品 ID','種類','中文名稱','英文名稱','連結','主圖網址','官方規格','內容形式','表情貼組別','組內張數','使用情境','風格','角色／系列','關鍵字 1','關鍵字 2','關鍵字 3','關鍵字 4','關鍵字 5'];
const product=(type,id)=>'https://store.line.me/'+(type==='emoji'?'emojishop':'stickershop')+'/product/'+id+'/zh-Hant';

export async function createWorkbook(rows,type,Zip=globalThis.JSZip){
 if(!Zip||!['sticker','emoji'].includes(type))throw Error('Excel module or product type unavailable');
 const zip=new Zip(), name=type==='emoji'?'表情貼':'貼圖';
 const products=rows.filter(r=>r.type===type);
 const values=products.map((r,i)=>[i+1,r.id,name,r.zh,r.en,product(type,r.id),r.cover,r.productSpec,r.verifiedVisual,r.emojiPack,r.emojiCount??r.previewCount,(r.purpose??[]).join('、'),(r.style??[]).join('、'),(r.series??[]).join('、'),...Array.from({length:5},(_,i)=>r.keywords?.[i]??'')]);
 const body=[headers,...values].map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>{
  const ref=String.fromCharCode(65+j)+(i+1);
  if(typeof v==='number')return '<c r="'+ref+'"><v>'+v+'</v></c>';
  const style=i===0?' s="1"':j===5?' s="2"':'';
  return '<c r="'+ref+'"'+style+' t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>';
 }).join('')+'</row>').join('');
 const links=values.map((_,i)=>'<hyperlink ref="F'+(i+2)+'" r:id="rId'+(i+1)+'"/>').join('');
 zip.file('[Content_Types].xml',xml+'<Types xmlns="'+ct+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>');
 const relationships=s=>xml+'<Relationships xmlns="'+pkg+'">'+s+'</Relationships>';
 const item=(id,kind,target,external=false)=>'<Relationship Id="rId'+id+'" Type="'+rel+'/'+kind+'" Target="'+esc(target)+'"'+(external?' TargetMode="External"':'')+'/>';
 zip.file('_rels/.rels',relationships(item(1,'officeDocument','xl/workbook.xml')));
 zip.file('xl/workbook.xml',xml+'<workbook xmlns="'+ss+'" xmlns:r="'+rel+'"><sheets><sheet name="作品清單" sheetId="1" r:id="rId1"/></sheets></workbook>');
 zip.file('xl/_rels/workbook.xml.rels',relationships(item(1,'worksheet','worksheets/sheet1.xml')+item(2,'styles','styles.xml')));
 zip.file('xl/worksheets/sheet1.xml',xml+'<worksheet xmlns="'+ss+'" xmlns:r="'+rel+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="9" customWidth="1"/><col min="2" max="2" width="31" customWidth="1"/><col min="4" max="5" width="36" customWidth="1"/><col min="6" max="7" width="42" customWidth="1"/><col min="8" max="19" width="20" customWidth="1"/></cols><sheetData>'+body+'</sheetData><autoFilter ref="A1:S'+(values.length+1)+'"/>'+(links?'<hyperlinks>'+links+'</hyperlinks>':'')+'</worksheet>');
 if(links)zip.file('xl/worksheets/_rels/sheet1.xml.rels',relationships(values.map((r,i)=>item(i+1,'hyperlink',r[5],true)).join('')));
 zip.file('xl/styles.xml',xml+'<styleSheet xmlns="'+ss+'"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><u/><color rgb="FF0563C1"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
 return zip.generateAsync({type:'uint8array',compression:'DEFLATE'});
}

export async function downloadWorkbook(rows,type,date){
 const bytes=await createWorkbook(rows,type);
 const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
 const a=document.createElement('a');
 a.href=url;a.download='LINE'+(type==='emoji'?'表情貼':'貼圖')+'_'+date+'.xlsx';
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
