/* Club stock analytics from the existing inventory and operation ledger, without extra data. */
(()=>{'use strict';
const A=window.smbAnalytics,node=(t,c,v)=>{const e=document.createElement(t);if(c)e.className=c;if(v!==undefined)e.textContent=String(v);return e},fmt=n=>n==null?'—':Number(n).toLocaleString('ru-RU',{maximumFractionDigits:2});
const calendar=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}),key=d=>{const dt=new Date(d);if(!d||!Number.isFinite(dt.getTime()))return '';const p=Object.fromEntries(calendar.formatToParts(dt).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day},mm=n=>String(n).padStart(2,'0'),number=v=>v===null||v===undefined||v===''||!Number.isFinite(Number(v))?null:Number(v);
function destination(row,store){
 const raw=String(store?(String(row.buyer_display||row.buyer||'').trim()||row.equipment_id||''):row.equipment_id||'').trim().replace(/\s+/g,' ');
 if(!raw)return {key:'missing:',label:store?'Не указан':'Не указано',missing:true};
 if(store&&row.buyer_directory_id)return {key:'club:'+row.buyer_directory_id,label:raw};
 if(store){const digits=raw.replace(/[^0-9]/g,'');const phone=/^[+0-9(). -]+$/.test(raw)&&digits.length>=6;return {key:phone?'phone:'+(/^0[0-9]{9}$/.test(digits)?'38'+digits:digits):'name:'+raw.toLowerCase(),label:raw}}
 const m=raw.match(/^(?:lane|pinspotter|p\s*\.?\s*s\s*\.?)\s*[-–]?\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?$/i)||raw.match(/^(\d{1,3})\s*[-–]\s*(\d{1,3})$/);
 const label=m?'LANE '+Number(m[1])+(m[2]?'-'+Number(m[2]):''):raw.toLowerCase()==='натирочная машина'?'Натирочная машина':raw;
 return {key:'equipment:'+label.toLowerCase(),label};
}
const priceKey=v=>String(v??'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const money=cents=>cents==null?'—':'≈ $'+(cents/100).toLocaleString('ru-RU',{maximumFractionDigits:2});
function estimatedCost(label,qty,prices){
 const n=Number(qty),p=prices?.get(priceKey(label)),usd=p?.unit_usd;
 if(usd==null||!Number.isFinite(Number(usd))||Number(usd)<0)return {cost:0,priced:0,missing:Number.isFinite(n)?n:0,analog:0};
 return {cost:Math.round(Number(usd)*100)*n,priced:n,missing:0,analog:p.source_kind==='analog'?n:0};
}
const combine=(rows)=>rows.reduce((s,r)=>({cost:s.cost+r.cost,priced:s.priced+r.priced,missing:s.missing+r.missing,analog:s.analog+r.analog}),{cost:0,priced:0,missing:0,analog:0});
function estimateText(row){return row.priced?money(row.cost)+(row.missing?' + ?':''):row.missing?'Нет цены':money(0)}
function orderedEquipment(groups,equipment=[]){
 const configured=(equipment||[]).map(e=>destination({equipment_id:typeof e==='string'?e:e.equipment_id},false));
 const configuredKeys=new Set(configured.filter(e=>!e.missing).map(e=>e.key));
 const isInstalled=g=>configuredKeys.has(g.key)||/^(?:LANE \d+(?:-\d+)?|Ball Return \d+(?:-\d+)?|Ball Lift \d+(?:-\d+)?|натирочная машина)$/i.test(g.label);
 const installed=groups.filter(isInstalled),other=groups.filter(g=>!isInstalled(g)),map=new Map(installed.map(g=>[g.key,g]));
 const laneNo=g=>Number(g.label.match(/^LANE (\d+)$/i)?.[1]||0);
 const count=Math.min(200,Math.max(0,...configured.map(laneNo),...installed.map(laneNo)));
 const blank=label=>({...destination({equipment_id:label},false),qty:0,count:0,parts:[],cost:0,priced:0,missing:0,analog:0});
 const main=Array.from({length:count},(_,i)=>map.get('equipment:lane '+(i+1))||blank('LANE '+(i+1)));
 // Always show the club's lane machine at the end, even with no recorded расход.
 const machineKey='equipment:натирочная машина';
 if(count||configuredKeys.has(machineKey)||map.has(machineKey))main.push(map.get(machineKey)||blank('Натирочная машина'));
 const mainKeys=new Set(main.map(g=>g.key)),extra=installed.filter(g=>!mainKeys.has(g.key)).sort((a,b)=>a.label.localeCompare(b.label,'ru',{numeric:true}));
 return {main,extra,installed,other};
}
function aggregate(items,ledger,year='all',month='all',now=key(new Date()),{store=false,prices=null,equipment=[]}={}){
 const stock=new Map(items.map(r=>[r.part_id,r])),known=items.filter(r=>number(r.stock_quantity)!=null),inStock=known.filter(r=>number(r.stock_quantity)>0),empty=known.filter(r=>number(r.stock_quantity)<=0),total=inStock.reduce((n,r)=>n+number(r.stock_quantity),0),unknown=items.length-known.length;
 const valid=ledger.map(r=>({...r,day:key(r.occurred_at),qty:number(r.quantity)})).filter(r=>r.day&&r.day<=now&&r.qty!=null&&r.qty>0),start=valid.map(r=>r.day).sort()[0]||null;
 const inPeriod=r=>(year==='all'||r.day.slice(0,4)===String(year))&&(month==='all'||r.day.slice(5,7)===month);
 const selected=valid.filter(inPeriod),parts=new Map(),days=new Map(),months=new Map(),groups=new Map();
 let received=0,taken=0;for(const r of valid){if(r.operation_type==='Взято'){days.set(r.day,(days.get(r.day)||0)+r.qty);months.set(r.day.slice(0,7),(months.get(r.day.slice(0,7))||0)+r.qty)}}
 for(const r of selected){if(r.operation_type==='Надходження')received+=r.qty;else if(r.operation_type==='Взято'){taken+=r.qty;parts.set(r.part_id,(parts.get(r.part_id)||0)+r.qty);const d=destination(r,store);let g=groups.get(d.key);if(!g){g={...d,qty:0,count:0,parts:new Map()};groups.set(d.key,g)}g.label=d.label;g.qty+=r.qty;g.count++;const part=g.parts.get(r.part_id)||{id:r.part_id,qty:0,count:0};part.qty+=r.qty;part.count++;g.parts.set(r.part_id,part)}}
 const partLabel=id=>stock.get(id)?.part_number||String(id||'').split('|').slice(1).join('|')||'—',partResult=p=>({...p,label:partLabel(p.id),remaining:number(stock.get(p.id)?.stock_quantity)}),byQty=(a,b)=>b.qty-a.qty||a.label.localeCompare(b.label,'ru',{numeric:true});
 const popular=[...parts].map(([id,qty])=>partResult({id,qty})).sort(byQty);
 const breakdown=[...groups.values()].map(g=>({...g,parts:[...g.parts.values()].map(partResult).sort(byQty)})).sort((a,b)=>Number(!!a.missing)-Number(!!b.missing)||(store?b.count-a.count||b.qty-a.qty:b.qty-a.qty||b.count-a.count)||a.label.localeCompare(b.label,'ru',{numeric:true}));
 let valuation=null;
 if(prices){
  const values=inStock.map(r=>({id:r.part_id,label:r.part_number,remaining:number(r.stock_quantity),...estimatedCost(r.part_number,number(r.stock_quantity),prices)}));
  for(const g of breakdown){g.parts=g.parts.map(p=>({...p,...estimatedCost(p.label,p.qty,prices)}));Object.assign(g,combine(g.parts))}
  const stockValue=combine(values),periodValue=combine(breakdown),{installed,other}=orderedEquipment(breakdown,equipment),installedValue=combine(installed),otherValue=combine(other);
  valuation={...stockValue,periodValue,installed,other,installedValue,otherValue,values:values.sort((a,b)=>b.cost-a.cost||a.label.localeCompare(b.label,'ru',{numeric:true})),date:[...prices.values()].map(x=>x.quoted_on).filter(Boolean).sort().at(-1)||''};
 }
 return {inStock:inStock.length,empty:empty.length,total,unknown,received,taken,popular,breakdown,start,now,days,months,valuation,equipment:store?null:orderedEquipment(breakdown,equipment)};
}
function breakdownCard(groups,settings,onPart,store,takenLabel,showCost=false,title='',shareTotal=null){
 const card=A.section(title||(store?'Покупатели':'Расход по оборудованию'));
 if(!groups.length){card.append(node('div','smb-analytics-empty',store?'Нет продаж за выбранный период.':'Нет расхода за выбранный период.'));return card}
 const showShare=shareTotal!=null,shares=showShare?groups.map(g=>{const n=showCost?g.cost:g.qty;return showCost&&g.qty>0&&!g.priced?null:(shareTotal>0?n/shareTotal*100:0)}):[];
 const t=node('table','smb-analytics-table-common stock-stats-breakdown'+(showCost?' stock-cost-mode':'')+(showShare?' stock-share-mode':'')),head=node('thead'),h=node('tr');[store?'Покупатель':'Оборудование',store?'Продаж':'Операций',takenLabel+', шт.',...(showCost?['Оценка, $']:[])].forEach(v=>h.append(node('th','',v)));head.append(h);t.append(head);
 const body=node('tbody'),rows=[];
 function syncExpanded(){for(const entry of rows){const open=entry.key===settings.expandedGroup;entry.detail.hidden=!open;entry.button.setAttribute('aria-expanded',String(open));entry.button.classList.toggle('stock-group-open',open)}}
 for(const [i,g] of groups.entries()){
  const row=node('tr'),th=node('th','stock-stats-part-cell'),button=node('button','stock-stats-group-link');th.scope='row';button.type='button';button.append(node('span','stock-group-label',g.label));if(showShare){
   const share=shares[i];const label=node('span','stock-group-share-label',share==null?'—':(share>0&&share<0.1?'<0,1':share.toLocaleString('ru-RU',{maximumFractionDigits:1}))+'%');label.title=(showCost?'Доля известной стоимости':'Доля установленных запчастей')+(share==null?' · цена неизвестна':'');button.append(label);
  }const arrow=node('span','stock-group-chevron');arrow.setAttribute('aria-hidden','true');arrow.innerHTML='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>';button.append(arrow);th.append(button);
  row.append(th,node('td','',fmt(g.count)),node('td','smb-analytics-total',fmt(g.qty)));if(showCost){const cost=node('td','stock-cost-value',estimateText(g));if(g.missing)cost.title='Без цены: '+fmt(g.missing)+' шт.';row.append(cost)}
  const detail=node('tr','stock-stats-breakdown-detail'),cell=node('td','stock-stats-breakdown-cell');cell.colSpan=showCost?4:3;
  const list=node('table','stock-stats-group-parts'),lh=node('thead'),lr=node('tr');lr.append(node('th','','Запчасть'),node('th','',takenLabel+', шт.'));if(showCost)lr.append(node('th','','Оценка, $'));lh.append(lr);list.append(lh);const lb=node('tbody');
  for(const p of g.parts){const pr=node('tr'),name=node('th','stock-stats-part-cell');name.scope='row';if(onPart&&p.id){const link=node('button','stock-stats-part-link',p.label);link.type='button';link.setAttribute('aria-label','Открыть запчасть '+p.label);link.onclick=()=>onPart(p);name.append(link)}else name.textContent=p.label;pr.append(name,node('td','',fmt(p.qty)));if(showCost)pr.append(node('td','stock-cost-value',estimateText(p)));lb.append(pr)}
  list.append(lb);if(g.parts.length)cell.append(list);else cell.append(node('div','smb-analytics-empty','Нет установленных запчастей за выбранный период.'));detail.append(cell);rows.push({key:g.key,detail,button});button.onclick=()=>{settings.expandedGroup=settings.expandedGroup===g.key?null:g.key;syncExpanded()};body.append(row,detail);
 }
 if(!groups.some(g=>g.key===settings.expandedGroup))settings.expandedGroup=null;syncExpanded();t.append(body);card.append(t);if(showShare)card.append(node('p','smb-analytics-note',showCost?'% — доля известной стоимости установленных запчастей. Детали без цены не входят в расчёт долей.':'% — доля установленного количества.'));return card;
}
function valueBars(rows,{onPick=null,showQuantity=false}={}){
 const box=node('div','stock-value-bars'),max=Math.max(1,...rows.map(r=>r.cost));
 for(const r of rows){const el=node(onPick?'button':'div','stock-value-row');if(onPick){el.type='button';el.onclick=()=>onPick(r)}
  const info=node('span','stock-value-row-info'),label=node('strong','',r.label),value=node('span','stock-cost-value',estimateText(r));info.append(label);if(showQuantity){const amounts=node('span','stock-value-amounts'),qty=node('span','stock-value-quantity',fmt(r.remaining)+' шт. × '+money(r.cost/r.priced));amounts.append(qty,value);info.append(amounts)}else info.append(value);
  const track=node('span','stock-value-track'),bar=node('span','stock-value-fill');bar.style.width=(100*r.cost/max)+'%';track.append(bar);
  if(r.missing)el.setAttribute('aria-label',r.label+', '+estimateText(r)+', без цены '+fmt(r.missing)+' шт.');el.append(info,track);
  if(r.missing)el.append(node('small','stock-value-missing','Без цены: '+fmt(r.missing)+' шт.'));
  box.append(el);
 }return box
}
function stockValuationCard(s,onPart){
 const v=s.valuation,c=A.section('Стоимость склада');
 c.append(A.metrics([A.metric('Оценка остатков',estimateText(v),fmt(v.priced)+' из '+fmt(s.total)+' шт. оценены'),A.metric('Без цены',fmt(v.missing)+' шт.',v.analog?'По аналогам: '+fmt(v.analog)+' шт.':'')]));
 const top=v.values.filter(x=>x.priced&&x.cost>0).slice(0,8);
 if(top.length)c.append(node('h3','stock-value-subtitle','Самые дорогие остатки · '+fmt(top.length)+' поз.'),valueBars(top,{onPick:onPart,showQuantity:true}));
 c.append(node('p','smb-analytics-note','Bowling Vision'+(v.date?' · '+v.date.split('-').reverse().join('.'):'')+'. Текущие оценочные цены за штуку, без доставки. Неизвестные цены не включены.'));
 return c
}
function equipmentParts(g,onPart,showCost){
 const detail=node('div','stock-equipment-detail');detail.append(node('h3','stock-value-subtitle',g.label));
 const info=[A.metric('Установлено',fmt(g.qty)+' шт.',fmt(g.count)+' операций')];
 if(showCost)info.push(A.metric('Стоимость',estimateText(g),g.missing?'Без цены: '+fmt(g.missing)+' шт.':''));
 detail.append(A.metrics(info));
 if(!g.parts.length){detail.append(node('div','smb-analytics-empty','Нет установленных запчастей за выбранный период.'));return detail}
 const t=node('table','smb-analytics-table-common stock-stats-group-parts'),thead=node('thead'),head=node('tr');
 ['Запчасть','Установлено, шт.',...(showCost?['Оценка, $']:[])].forEach(x=>head.append(node('th','',x)));thead.append(head);t.append(thead);const body=node('tbody');
 for(const p of g.parts){const row=node('tr'),name=node('th','stock-stats-part-cell');name.scope='row';if(onPart&&p.id){const link=node('button','stock-stats-part-link',p.label);link.type='button';link.onclick=()=>onPart(p);name.append(link)}else name.textContent=p.label;row.append(name,node('td','',fmt(p.qty)));if(showCost)row.append(node('td','stock-cost-value',estimateText(p)));body.append(row)}t.append(body);detail.append(t);return detail
}
function equipmentHistory(items,ledger,installedKeys,selectedKey,prices,now){
 const labels=new Map(items.map(r=>[r.part_id,r.part_number])),days=new Map(),months=new Map();
 const add=(map,k,qty,price)=>{const r=map.get(k)||{qty:0,cost:0,priced:0,missing:0,analog:0};r.qty+=qty;for(const f of ['cost','priced','missing','analog'])r[f]+=price[f];map.set(k,r)};
 for(const r of ledger){const day=key(r.occurred_at),qty=number(r.quantity);if(r.operation_type!=='Взято'||!day||day>now||qty==null||qty<=0)continue;
  const d=destination(r,false);if(selectedKey!=='issues'&&(!installedKeys.has(d.key)||(selectedKey!=='all'&&d.key!==selectedKey)))continue;
  const label=labels.get(r.part_id)||String(r.part_id||'').split('|').slice(1).join('|')||'—',price=prices?estimatedCost(label,qty,prices):{cost:0,priced:0,missing:0,analog:0};
  add(days,day,qty,price);add(months,day.slice(0,7),qty,price);
 }return {days,months}
}
function equipmentChartCard(s,settings,onPart,container,{items,ledger,base,equipment,prices,years,year,month,setYear,setMonth}){
 const v=s.valuation,c=A.section('Расход запчастей','smb-analytics-chart-card');
 const all=orderedEquipment(base.breakdown,equipment),rows=[...all.main.filter(g=>g.label!=='Натирочная машина'),...all.extra,...all.main.filter(g=>g.label==='Натирочная машина')],keys=new Set(rows.map(g=>g.key));
 const picker=node('label','smb-analytics-filter stock-equipment-filter'),sel=node('select');sel.setAttribute('aria-label','Оборудование');picker.append(node('span','','Оборудование'),sel);
 for(const [value,label] of [['all','Всё оборудование'],...(all.other.length?[['issues','Все выдачи со склада']]:[]),...rows.map(g=>[g.key,g.label])]){const o=node('option','',label);o.value=value;sel.append(o)}
 sel.value=keys.has(settings.equipmentSelectedKey)||settings.equipmentSelectedKey==='issues'&&all.other.length?settings.equipmentSelectedKey:'all';
 const summary=node('div','stock-equipment-summary'),holder=node('div','stock-equipment-plot'),detail=node('div','stock-equipment-selection');detail.setAttribute('aria-live','polite');
 const controls=node('div','stock-equipment-controls');controls.append(picker);
 let mode=v&&settings.equipmentMetric==='cost'?'cost':'qty';
 const buttons=[];
 if(v){const group=node('div','stock-metric-switch');group.setAttribute('role','group');group.setAttribute('aria-label','Единицы графика');
  for(const [value,label] of [['qty','Шт.'],['cost','$']]){const button=node('button','stock-metric-option',label);button.type='button';button.setAttribute('aria-label',value==='qty'?'Количество, шт.':'Стоимость, доллары');button.onclick=()=>{mode=value;settings.equipmentMetric=value;draw()};group.append(button);buttons.push([value,button])}controls.append(group)}
 c.append(controls,A.yearChoices(years,year,setYear),summary,holder,detail);
 function draw(){
  const selectedKey=sel.value,showCost=!!v&&mode==='cost',h=equipmentHistory(items,ledger,keys,selectedKey,showCost?prices:null,s.now),allY=year==='all',allM=month==='all';for(const [value,button] of buttons)button.setAttribute('aria-pressed',String(mode===value));
  const makePoint=(k,monthly)=>{
   const first=monthly?base.start?.slice(0,7):base.start,last=monthly?s.now.slice(0,7):s.now;
   if(!first||k<first||k>last)return null;
   const r=(monthly?h.months:h.days).get(k)||{qty:0,cost:0,priced:0,missing:0,analog:0},partial=monthly&&(k===last||k===first&&base.start.slice(8)!=='01');
   return {value:showCost?(r.qty>0&&!r.priced?null:r.cost/100):r.qty,partial:partial||!!(showCost&&r.missing),qty:r.qty,missing:r.missing,formatted:showCost?(r.priced?money(r.cost)+(r.missing?' + ?':''):r.missing?'Нет цены':money(0)):fmt(r.qty)+' шт.'};
  };
  const monthPoint=(y,i)=>makePoint(y+'-'+mm(i+1),true);
  let labels,series,access,choose,selectLabel;
  if(allM){labels=A.months;access=A.fullMonths;series=(allY?years:[Number(year)]).map(y=>({label:String(y),color:A.yearColor(y),values:labels.map((_,i)=>monthPoint(y,i))}));choose=i=>setMonth(mm(i+1));selectLabel='Показать месяц'}
  else if(allY){labels=years.map(String);access=labels;series=[{label:A.fullMonths[Number(month)-1],color:A.colors.green,values:years.map(y=>{const p=monthPoint(y,Number(month)-1);return p?{...p,pointColor:A.yearColor(y)}:null})}];choose=i=>setYear(String(years[i]));selectLabel='Показать год'}
  else{const n=new Date(Date.UTC(Number(year),Number(month),0)).getUTCDate();labels=Array.from({length:n},(_,i)=>i===0||(i+1)%5===0||i===n-1?String(i+1):'');access=labels.map((_,i)=>mm(i+1)+'.'+month+'.'+year);series=[{label:String(year),color:A.yearColor(year),values:labels.map((_,i)=>makePoint(year+'-'+month+'-'+mm(i+1),false))}]}
  const tooltipRows=i=>series.map(line=>{const p=line.values[i];return {label:line.label+(p&&showCost&&p.missing?' · без цены: '+fmt(p.missing)+' шт.':''),color:p?.pointColor||line.color,value:p?.value??null,partial:p?.partial,formatted:p?.formatted}});
  const any=series.some(line=>line.values.some(p=>p!=null));
  holder.replaceChildren(any?A.line({labels,series,container,accessibleLabels:access,aria:showCost?'Оценочная стоимость запчастей по периодам':'Количество запчастей по периодам',axisFormat:showCost?(x=>'$'+A.compact(x)):undefined,tooltipRows,onSelect:choose,selectLabel}):node('div','smb-analytics-empty','Нет данных за выбранный период.'));
  const notes=[];if(series.some(line=>line.values.some(p=>p?.partial)))notes.push(showCost?'Пунктир и пустая точка — неполный период или есть детали без цены.':A.partialNote);
  if(showCost)notes.push('Оценка по текущим ценам. Детали без цены не считаются бесплатными.');
  if(notes.length)holder.append(node('p','smb-analytics-note',notes.join(' ')));
  const periodRows=[...s.equipment.main,...s.equipment.extra],selected=periodRows.find(g=>g.key===selectedKey)||rows.find(g=>g.key===selectedKey);
  if(selectedKey!=='all'&&selectedKey!=='issues'){
   const g=periodRows.find(g=>g.key===selectedKey)||{...selected,qty:0,count:0,parts:[],cost:0,priced:0,missing:0,analog:0};
   summary.replaceChildren();detail.replaceChildren(equipmentParts(g,onPart,!!v));
  }else{
   const issues=selectedKey==='issues',p=issues?v?.periodValue:v?.installedValue,groups=issues?s.breakdown:s.equipment.installed,qty=groups.reduce((n,g)=>n+g.qty,0),ops=groups.reduce((n,g)=>n+g.count,0);
   summary.replaceChildren(showCost?A.metrics([A.metric('Оценка за период',estimateText(p),fmt(p.priced)+' из '+fmt(p.priced+p.missing)+' шт. оценены'),A.metric('Без цены',fmt(p.missing)+' шт.',p.analog?'По аналогам: '+fmt(p.analog)+' шт.':'')]):A.metrics([A.metric(issues?'Взято':'Установлено',fmt(qty)+' шт.'),A.metric('Операций',fmt(ops))]));
   detail.replaceChildren();
  }
 }
 sel.onchange=()=>{settings.equipmentSelectedKey=sel.value;draw()};draw();return c
}
function otherValuationCard(s){
 const v=s.valuation,p=v.otherValue,c=A.section('Передачи и другие списания');
 c.append(A.metrics([A.metric('Оценка за период',estimateText(p),fmt(p.priced+p.missing)+' шт.'),A.metric('Без цены',fmt(p.missing)+' шт.')]));
 c.append(valueBars(v.other.slice().sort((a,b)=>b.cost-a.cost||a.label.localeCompare(b.label,'ru',{numeric:true}))));
 return c
}
function render(container,items,ledger,settings,onChange,onPart,{store=false,prices=null,equipment=[]}={}){
 const takenLabel=store?'Продано':'Взято',chartLabel=store?'Продажи':'Расход';
 const base=aggregate(items,ledger),current=base.now.slice(0,4);const years=base.start?Array.from({length:Math.max(1,Number(current)-Number(base.start.slice(0,4))+1)},(_,i)=>Number(base.start.slice(0,4))+i):[Number(current)];
 let year=String(settings.year??(store?current:'all')),month=String(settings.month??'all');if(year!=='all'&&!years.map(String).includes(year))year='all';if(month!=='all'&&!/^(0[1-9]|1[0-2])$/.test(month))month='all';settings.year=year;settings.month=month;
 const setYear=y=>{settings.year=y;onChange()},setMonth=m=>{settings.month=m;onChange()},s=aggregate(items,ledger,year,month,base.now,{store,prices:store?null:prices,equipment}),m=A.metric;
 container.append(A.periodFilters({years,year,month,onYear:setYear,onMonth:setMonth}));
 const stock=A.section('Остатки сейчас');stock.append(A.metrics([m('В наличии',fmt(s.total)+' шт.',fmt(s.inStock)+' позиций'),m('Без остатка',fmt(s.empty)+' поз.',s.unknown?'Неизвестный остаток: '+fmt(s.unknown):'')]));container.append(stock);if(s.valuation)container.append(stockValuationCard(s,onPart));
 const movement=A.section('Движение за период');movement.append(A.metrics([m('Поступило',fmt(s.received)+' шт.'),m(takenLabel,fmt(s.taken)+' шт.')]));container.append(movement);
 if(store){
 const allY=year==='all',allM=month==='all',point=(y,i)=>{const k=y+'-'+mm(i+1),start=s.start?.slice(0,7);if(!start||k<start||k>s.now.slice(0,7))return null;return {value:s.months.get(k)||0,partial:k===s.now.slice(0,7)||k===start&&s.start.slice(8)!=='01'}};
 let labels,series,title,access,choose,selectLabel;
 if(allM){title=chartLabel+' запчастей по месяцам';labels=A.months;access=A.fullMonths;series=(allY?years:[Number(year)]).map(y=>({label:String(y),color:A.yearColor(y),values:labels.map((_,i)=>point(y,i))}));choose=i=>setMonth(mm(i+1));selectLabel='Показать месяц'}
 else if(allY){title=chartLabel+' · '+A.fullMonths[Number(month)-1];labels=years.map(String);access=labels;series=[{label:takenLabel,color:A.colors.green,values:years.map(y=>{const v=point(y,Number(month)-1);return v?{...v,pointColor:A.yearColor(y)}:null})}];choose=i=>setYear(String(years[i]));selectLabel='Показать год'}
 else {title=chartLabel+' запчастей по дням';const n=new Date(Date.UTC(Number(year),Number(month),0)).getUTCDate();labels=Array.from({length:n},(_,i)=>i===0||(i+1)%5===0||i===n-1?String(i+1):'');access=labels.map((_,i)=>mm(i+1)+'.'+month+'.'+year);series=[{label:takenLabel,color:A.yearColor(year),values:labels.map((_,i)=>{const k=year+'-'+month+'-'+mm(i+1);return !s.start||k<s.start||k>s.now?null:s.days.get(k)||0})}]}
 const any=series.some(x=>x.values.some(v=>v!=null));const chart=any?A.line({labels,series,container,accessibleLabels:access,aria:title,onSelect:choose,selectLabel}):node('div','smb-analytics-empty','Нет данных за выбранный период');
 container.append(A.chartCard({title,controls:A.yearChoices(years,year,setYear),chart,note:series.some(x=>x.values.some(v=>v?.partial))?A.partialNote:undefined}));
 container.append(breakdownCard(s.breakdown,settings,onPart,true,takenLabel,false));}
 else{container.append(equipmentChartCard(s,settings,onPart,container,{items,ledger,base,equipment,prices,years,year,month,setYear,setMonth}));const shareTotal=s.valuation?s.valuation.installedValue.cost:s.equipment.installed.reduce((n,g)=>n+g.qty,0);container.append(breakdownCard(s.equipment.main,settings,onPart,false,'Установлено',!!s.valuation,'Расход по оборудованию',shareTotal));if(s.equipment.extra.length)container.append(breakdownCard(s.equipment.extra,settings,onPart,false,'Установлено',!!s.valuation,'Прочее оборудование',shareTotal));}

 const rank=A.section(store?'Продажи по запчастям':'Расход по запчастям');if(!s.popular.length)rank.append(node('div','smb-analytics-empty',store?'Нет продаж за выбранный период.':'Нет расхода за выбранный период.'));else{const t=node('table','smb-analytics-table-common stock-stats-popular'),thead=node('thead'),h=node('tr');['Запчасть',takenLabel+', шт.','Остаток'].forEach(v=>h.append(node('th','',v)));thead.append(h);t.append(thead);const body=node('tbody');for(const r of s.popular){const tr=node('tr');const th=node('th');th.scope='row';if(onPart&&r.id){const link=node('button','stock-stats-part-link',r.label);link.type='button';link.setAttribute('aria-label','Открыть запчасть '+r.label);link.onclick=()=>onPart(r);th.className='stock-stats-part-cell';th.append(link)}else th.textContent=r.label;tr.append(th,node('td','smb-analytics-total',fmt(r.qty)),node('td',r.remaining!=null&&r.remaining<=0?'smb-analytics-down':'',fmt(r.remaining)));body.append(tr)}t.append(body);rank.append(t)}
 container.append(rank);if(!store&&s.valuation?.other.length)container.append(otherValuationCard(s));
}
window.smbStockStats={aggregate,render};
})();