/* Club stock analytics from the existing inventory and operation ledger, without extra data. */
(()=>{'use strict';
const A=window.smbAnalytics,node=(t,c,v)=>{const e=document.createElement(t);if(c)e.className=c;if(v!==undefined)e.textContent=String(v);return e},fmt=n=>n==null?'—':Number(n).toLocaleString('ru-RU',{maximumFractionDigits:2});
const calendar=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}),key=d=>{const dt=new Date(d);if(!d||!Number.isFinite(dt.getTime()))return '';const p=Object.fromEntries(calendar.formatToParts(dt).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day},mm=n=>String(n).padStart(2,'0'),number=v=>v===null||v===undefined||v===''||!Number.isFinite(Number(v))?null:Number(v);
function aggregate(items,ledger,year='all',month='all',now=key(new Date())){
 const stock=new Map(items.map(r=>[r.part_id,r])),known=items.filter(r=>number(r.stock_quantity)!=null),inStock=known.filter(r=>number(r.stock_quantity)>0),empty=known.filter(r=>number(r.stock_quantity)<=0),total=inStock.reduce((n,r)=>n+number(r.stock_quantity),0),unknown=items.length-known.length;
 const valid=ledger.map(r=>({...r,day:key(r.occurred_at),qty:number(r.quantity)})).filter(r=>r.day&&r.day<=now&&r.qty!=null&&r.qty>0),start=valid.map(r=>r.day).sort()[0]||null;
 const inPeriod=r=>(year==='all'||r.day.slice(0,4)===String(year))&&(month==='all'||r.day.slice(5,7)===month);
 const selected=valid.filter(inPeriod),parts=new Map(),days=new Map(),months=new Map();
 let received=0,taken=0;for(const r of valid){if(r.operation_type==='Взято'){days.set(r.day,(days.get(r.day)||0)+r.qty);months.set(r.day.slice(0,7),(months.get(r.day.slice(0,7))||0)+r.qty)}}
 for(const r of selected){if(r.operation_type==='Надходження')received+=r.qty;else if(r.operation_type==='Взято'){taken+=r.qty;parts.set(r.part_id,(parts.get(r.part_id)||0)+r.qty)}}
 const popular=[...parts].map(([id,qty])=>({id,qty,label:stock.get(id)?.part_number||String(id||'').split('|').slice(1).join('|')||'—',remaining:number(stock.get(id)?.stock_quantity)})).sort((a,b)=>b.qty-a.qty||a.label.localeCompare(b.label,'ru',{numeric:true}));
 return {inStock:inStock.length,empty:empty.length,total,unknown,received,taken,popular,start,now,days,months};
}
function render(container,items,ledger,settings,onChange,onPart,{store=false}={}){
 const takenLabel=store?'Продано':'Взято',chartLabel=store?'Продажи':'Расход';
 const base=aggregate(items,ledger),current=base.now.slice(0,4);const years=base.start?Array.from({length:Math.max(1,Number(current)-Number(base.start.slice(0,4))+1)},(_,i)=>Number(base.start.slice(0,4))+i):[Number(current)];
 let year=String(settings.year??current),month=String(settings.month??'all');if(year!=='all'&&!years.map(String).includes(year))year='all';if(month!=='all'&&!/^(0[1-9]|1[0-2])$/.test(month))month='all';settings.year=year;settings.month=month;
 const setYear=y=>{settings.year=y;onChange()},setMonth=m=>{settings.month=m;onChange()},s=aggregate(items,ledger,year,month,base.now),m=A.metric;
 container.append(A.periodFilters({years,year,month,onYear:setYear,onMonth:setMonth}));
 const stock=A.section('Остатки сейчас');stock.append(A.metrics([m('В наличии',fmt(s.total)+' шт.',fmt(s.inStock)+' позиций'),m('Без остатка',fmt(s.empty)+' поз.',s.unknown?'Неизвестный остаток: '+fmt(s.unknown):'')]));container.append(stock);
 const movement=A.section('Движение за период');movement.append(A.metrics([m('Поступило',fmt(s.received)+' шт.'),m(takenLabel,fmt(s.taken)+' шт.')]));container.append(movement);
 const allY=year==='all',allM=month==='all',point=(y,i)=>{const k=y+'-'+mm(i+1),start=s.start?.slice(0,7);if(!start||k<start||k>s.now.slice(0,7))return null;return {value:s.months.get(k)||0,partial:k===s.now.slice(0,7)||k===start&&s.start.slice(8)!=='01'}};
 let labels,series,title,access,choose,selectLabel;
 if(allM){title=chartLabel+' запчастей по месяцам';labels=A.months;access=A.fullMonths;series=(allY?years:[Number(year)]).map(y=>({label:String(y),color:A.yearColor(y),values:labels.map((_,i)=>point(y,i))}));choose=i=>setMonth(mm(i+1));selectLabel='Показать месяц'}
 else if(allY){title=chartLabel+' · '+A.fullMonths[Number(month)-1];labels=years.map(String);access=labels;series=[{label:takenLabel,color:A.colors.green,values:years.map(y=>{const v=point(y,Number(month)-1);return v?{...v,pointColor:A.yearColor(y)}:null})}];choose=i=>setYear(String(years[i]));selectLabel='Показать год'}
 else {title=chartLabel+' запчастей по дням';const n=new Date(Date.UTC(Number(year),Number(month),0)).getUTCDate();labels=Array.from({length:n},(_,i)=>i===0||(i+1)%5===0||i===n-1?String(i+1):'');access=labels.map((_,i)=>mm(i+1)+'.'+month+'.'+year);series=[{label:takenLabel,color:A.yearColor(year),values:labels.map((_,i)=>{const k=year+'-'+month+'-'+mm(i+1);return !s.start||k<s.start||k>s.now?null:s.days.get(k)||0})}]}
 const any=series.some(x=>x.values.some(v=>v!=null));const chart=any?A.line({labels,series,container,accessibleLabels:access,aria:title,onSelect:choose,selectLabel}):node('div','smb-analytics-empty','Нет данных за выбранный период');
 container.append(A.chartCard({title,controls:A.yearChoices(years,year,setYear),chart,note:series.some(x=>x.values.some(v=>v?.partial))?A.partialNote:undefined}));
 const rank=A.section(store?'Продажи по запчастям':'Расход по запчастям');if(!s.popular.length)rank.append(node('div','smb-analytics-empty',store?'Нет продаж за выбранный период.':'Нет расхода за выбранный период.'));else{const t=node('table','smb-analytics-table-common stock-stats-popular'),thead=node('thead'),h=node('tr');['Запчасть',takenLabel+', шт.','Остаток'].forEach(v=>h.append(node('th','',v)));thead.append(h);t.append(thead);const body=node('tbody');for(const r of s.popular){const tr=node('tr');const th=node('th');th.scope='row';if(onPart&&r.id){const link=node('button','stock-stats-part-link',r.label);link.type='button';link.setAttribute('aria-label','Открыть запчасть '+r.label);link.onclick=()=>onPart(r);th.className='stock-stats-part-cell';th.append(link)}else th.textContent=r.label;tr.append(th,node('td','smb-analytics-total',fmt(r.qty)),node('td',r.remaining!=null&&r.remaining<=0?'smb-analytics-down':'',fmt(r.remaining)));body.append(tr)}t.append(body);rank.append(t)}
 container.append(rank);
}
window.smbStockStats={aggregate,render};
})();