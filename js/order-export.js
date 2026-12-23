/* Small native .xlsx export; the workbook stays on the user's device. */
(()=>{
'use strict';
const MIMETYPE='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG='http://schemas.openxmlformats.org/package/2006/relationships';
const prolog='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const symbols={USD:'$',EUR:'€',UAH:'грн'};
const xml=v=>String(v??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const finite=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))?Number(v):null;
const serial=v=>{if(!v)return null;const m=String(v).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?)?/);if(!m)return null;const ms=Date.UTC(+m[1],+m[2]-1,+m[3],+(m[4]||0),+(m[5]||0),+(m[6]||0));return Number.isFinite(ms)?ms/86400000+25569:null};
function cell(ref,value,style=0,formula=null){
 const a='<c r="'+ref+'" s="'+style+'"';
 if(formula!==null)return a+'><f>'+xml(formula)+'</f><v>'+xml(value)+'</v></c>';
 if(value===null||value===undefined)return a+'/>';
 if(typeof value==='number'&&Number.isFinite(value))return a+'><v>'+value+'</v></c>';
 return a+' t="inlineStr"><is><t xml:space="preserve">'+xml(value)+'</t></is></c>';
}
const row=(n,cells,height)=>'<row r="'+n+'" ht="'+height+'" customHeight="1">'+cells.join('')+'</row>';
const col=(i)=>String.fromCharCode(65+i);
function makeStyles(){
 const formats=[[164,'dd.mm.yyyy'],[165,'"$"#,##0.00##'],[166,'"$"#,##0.00'],[167,'"€"#,##0.00##'],[168,'"€"#,##0.00'],[169,'#,##0.00##" грн"'],[170,'#,##0.00" грн"'],[171,'0" (заявка)"']];
 const fmt=Object.fromEntries(formats.map(([i,a])=>[i,a]));
 const font=(size,bold=false,white=false)=>'<font><sz val="'+size+'"/><name val="Arial"/><family val="2"/>'+(bold?'<b/>':'')+(white?'<color rgb="FFFFFFFF"/>':'<color rgb="FF202020"/>')+'</font>';
 const colors=['FFFFFF','1F4E78','D9EAF7','20364B','F5F8FA'];
 const fill=c=>'<fill><patternFill patternType="solid"><fgColor rgb="FF'+c+'"/><bgColor indexed="64"/></patternFill></fill>';
 const edge=style=>['left','right','top','bottom'].map(x=>'<'+x+' style="'+style+'"><color rgb="FFA6A6A6"/></'+x+'>').join('')+'<diagonal/>';
 const fonts=[font(10),font(16,true,true),font(10,true),font(10,true,true),font(11,true)];
 const fills=['<fill><patternFill patternType="none"/></fill>','<fill><patternFill patternType="gray125"/></fill>',...colors.map(fill)];
 const borders=['<border><left/><right/><top/><bottom/><diagonal/></border>','<border>'+edge('thin')+'</border>','<border>'+edge('medium')+'</border>'];
 const xfs=[],ids={};function xf(name,fontId,fillId,borderId,numFmtId=0,wrap=false){ids[name]=xfs.length;xfs.push('<xf numFmtId="'+numFmtId+'" fontId="'+fontId+'" fillId="'+fillId+'" borderId="'+borderId+'" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="center"'+(wrap?' wrapText="1"':'')+'/></xf>')}
 xf('base',0,0,0);xf('title',1,3,0);xf('info',2,4,0);xf('head',3,5,1,0,true);
 for(const [key,fillId] of [['white',2],['zebra',6]]){xf(key+'Text',0,fillId,1);xf(key+'Qty',0,fillId,1,1);xf(key+'RequestQty',0,fillId,1,171);xf(key+'Date',0,fillId,1,164);
 for(const [code,u,t] of [['USD',165,166],['EUR',167,168],['UAH',169,170]]){xf(key+code+'Unit',0,fillId,1,u);xf(key+code+'Total',0,fillId,1,t)}}
 xf('totalLabel',4,4,2);for(const [c,t] of [['USD',166],['EUR',168],['UAH',170]])xf('total'+c,4,4,2,t);
 const styles=prolog+'<styleSheet xmlns="'+NS+'"><numFmts count="'+formats.length+'">'+Object.entries(fmt).map(([id,code])=>'<numFmt numFmtId="'+id+'" formatCode="'+xml(code)+'"/>').join('')+'</numFmts><fonts count="'+fonts.length+'">'+fonts.join('')+'</fonts><fills count="'+fills.length+'">'+fills.join('')+'</fills><borders count="'+borders.length+'">'+borders.join('')+'</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="'+xfs.length+'">'+xfs.join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
 return {styles,ids};
}
function isRequest(r){return !(finite(r.ordered_quantity)>0)}
function currencyOf(r){return Object.hasOwn(symbols,r.currency)?r.currency:'USD'}
function makeSheet(group,club,ids){
 const items=group.rows,allRequests=items.every(isRequest),allOrders=items.every(r=>!isRequest(r)),mixed=!allRequests&&!allOrders;
 const priced=items.filter(r=>finite(r.unit_price)!==null||(!isRequest(r)&&finite(r.total_amount)!==null));
 const codes=[...new Set((priced.length?priced:items).map(currencyOf))],multiCurrency=codes.length>1;
 const symbol=multiCurrency?'':symbols[codes[0]||'USD'];
 const headers=['НОМЕР ЗАПЧАСТИНИ',mixed?'КІЛЬКІСТЬ, ШТ.':allRequests?'ЗАЯВЛЕНО, ШТ.':'ЗАМОВЛЕНО, ШТ.',mixed?'ДАТА ЗАЯВКИ / ЗАМОВЛЕННЯ':allRequests?'ДАТА ЗАЯВКИ':'ДАТА ЗАМОВЛЕННЯ','ОТРИМАНО, ШТ.','ДАТА ОТРИМАННЯ','ЦІНА ЗА ШТ.'+(symbol?', '+symbol:''),'СУМА'+(symbol?', '+symbol:'')];
 const rs=[];
 rs.push(row(1,Array.from({length:7},(_,i)=>cell(col(i)+'1',i===0?'ЗАМОВЛЕННЯ ЗАПЧАСТИН':null,ids.title)),29));
 rs.push(row(2,Array.from({length:7},(_,i)=>cell(col(i)+'2',i===0?'Клуб: '+club:i===4?'Кількість позицій: '+items.length:null,ids.info)),22));
 rs.push(row(3,[],10));rs.push(row(4,headers.map((h,i)=>cell(col(i)+'4',h,ids.head)),mixed?40:32));
 const totals=new Map();
 items.forEach((r,i)=>{const n=i+5,k=i%2?'zebra':'white',request=isRequest(r),currency=currencyOf(r);const unit=finite(r.unit_price),total=request?null:finite(r.total_amount);
  if(total!==null){if(!totals.has(currency))totals.set(currency,{sum:0,refs:[]});const bucket=totals.get(currency);bucket.sum+=Math.round(total*100);bucket.refs.push(n)}
  const values=[String(r.part_number||''),finite(request?r.requested_quantity:r.ordered_quantity),serial(request?r.requested_at:r.ordered_at),request?null:finite(r.received_quantity),request?null:serial(r.received_at),unit,total];
  const style=[ids[k+'Text'],ids[k+(mixed&&request?'RequestQty':'Qty')],ids[k+'Date'],ids[k+'Qty'],ids[k+'Date'],ids[k+currency+'Unit'],ids[k+currency+'Total']];
  rs.push(row(n,values.map((x,j)=>cell(col(j)+n,x,style[j])),21));
 });
 const last=items.length+4;let n=last;
 function sumFormula(refs){const ranges=[];let a=refs[0],b=a;for(const x of refs.slice(1)){if(x===b+1)b=x;else{ranges.push(a===b?'G'+a:'G'+a+':G'+b);a=b=x}}if(a!==undefined)ranges.push(a===b?'G'+a:'G'+a+':G'+b);const formula='SUM('+ranges.join(',')+')';return ranges.length<=255&&formula.length<8000?formula:null}
 const entries=totals.size?[...totals.entries()]:[[codes[0]||'USD',null]];
 for(const [currency,bucket] of entries){n++;const label=multiCurrency?'ВСЬОГО, '+symbols[currency]+':':'ВСЬОГО:';const formula=bucket?(multiCurrency?sumFormula(bucket.refs):'SUM(G5:G'+last+')'):null;
 rs.push(row(n,[...Array.from({length:5},(_,i)=>cell(col(i)+n,null,ids.whiteText)),cell('F'+n,label,ids.totalLabel),cell('G'+n,bucket?bucket.sum/100:null,ids['total'+currency],formula)],24))}
 const widths=[25,mixed?22:17,mixed?26:22,17,22,20,18];
 return prolog+'<worksheet xmlns="'+NS+'"><dimension ref="A1:G'+n+'"/><sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+rs.join('')+'</sheetData><mergeCells count="3"><mergeCell ref="A1:G1"/><mergeCell ref="A2:D2"/><mergeCell ref="E2:G2"/></mergeCells><pageMargins left="0.3" right="0.3" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
}
function groupRows(rows,club){const selected=rows.filter(r=>r?.bowling_center===club);return selected.length?[{name:'ЗАМОВЛЕННЯ',rows:selected}]:[]}
function zip(files){
 const enc=new TextEncoder(),table=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;table[n]=c>>>0}
 function crc(b){let c=0xffffffff;for(const x of b)c=table[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0}
 const local=[],central=[];let offset=0,centralSize=0;
 for(const [fname,content] of Object.entries(files)){const name=enc.encode(fname),data=enc.encode(content),checksum=crc(data);const h=new Uint8Array(30),v=new DataView(h.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);v.setUint32(14,checksum,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);
  local.push(h,name,data);const c=new Uint8Array(46),cv=new DataView(c.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint16(14,33,true);cv.setUint32(16,checksum,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);central.push(c,name);centralSize+=c.length+name.length;offset+=h.length+name.length+data.length;
 }
 const end=new Uint8Array(22),ev=new DataView(end.buffer),count=Object.keys(files).length;ev.setUint32(0,0x06054b50,true);ev.setUint16(8,count,true);ev.setUint16(10,count,true);ev.setUint32(12,centralSize,true);ev.setUint32(16,offset,true);const out=new Uint8Array(offset+centralSize+end.length);let p=0;for(const b of [...local,...central,end]){out.set(b,p);p+=b.length}return out;
}
function build(rows,club){
 const groups=groupRows(rows,club);if(!groups.length)throw Error('Выберите заказы');
 const {styles,ids}=makeStyles(),files={};const ct='http://schemas.openxmlformats.org/package/2006/content-types';
 files['[Content_Types].xml']=prolog+'<Types xmlns="'+ct+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+groups.map((g,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>';
 files['_rels/.rels']=prolog+'<Relationships xmlns="'+PKG+'"><Relationship Id="rId1" Type="'+REL+'/officeDocument" Target="xl/workbook.xml"/></Relationships>';
 files['xl/workbook.xml']=prolog+'<workbook xmlns="'+NS+'" xmlns:r="'+REL+'"><bookViews><workbookView activeTab="0"/></bookViews><sheets>'+groups.map((g,i)=>'<sheet name="'+xml(g.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets><calcPr calcMode="auto" fullCalcOnLoad="1"/></workbook>';
 files['xl/_rels/workbook.xml.rels']=prolog+'<Relationships xmlns="'+PKG+'">'+groups.map((g,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+REL+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId'+(groups.length+1)+'" Type="'+REL+'/styles" Target="styles.xml"/></Relationships>';
 files['xl/styles.xml']=styles;groups.forEach((g,i)=>{files['xl/worksheets/sheet'+(i+1)+'.xml']=makeSheet(g,club,ids)});return zip(files)
}
function download(rows,club){const data=build(rows,club),blob=new Blob([data],{type:MIMETYPE}),url=URL.createObjectURL(blob),a=document.createElement('a');const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));a.href=url;a.download='ЗАМОВЛЕННЯ_ЗАПЧАСТИН_'+club.replace(/[^A-Za-zА-Яа-яІіЇїЄє0-9]+/g,'_')+'_'+p.day+'.'+p.month+'.'+p.year+'.xlsx';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
window.smbOrderExport={build,download};
})();