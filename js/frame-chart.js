/* Monthly comparison for daily frames and imported monthly archive. */
(()=>{'use strict';
const A=window.smbAnalytics;
const monthNames=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const shortMonths=A.months;
const node=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=String(text);return x};
const svgNode=(tag,attrs={},content)=>{const x=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,String(v));if(content!==undefined)x.textContent=String(content);return x};
const format=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:2});
function aggregate(rows){const by=new Map();for(const row of rows){if(!/^\d{4}-\d{2}-\d{2}$/.test(row.frame_date)||!Array.isArray(row.lane_values))continue;const [y,m,d]=row.frame_date.split('-').map(Number),key=y+'-'+String(m).padStart(2,'0');let rec=by.get(key);if(!rec){rec={year:y,month:m-1,days:new Set(),daily:0,archive:null};by.set(key,rec)}const cents=row.lane_values.reduce((s,v)=>s+Math.round(Number(v)*100),0);if(row.entry_kind==='monthly')rec.archive=cents;else{if(!rec.days.has(d)){rec.days.add(d);rec.daily+=cents}}}
 const years=[...new Set([...by.values()].map(x=>x.year))].sort((a,b)=>a-b);
 const data=Object.fromEntries(years.map(y=>[y,Array(12).fill(null)]));for(const rec of by.values()){const expected=new Date(Date.UTC(rec.year,rec.month+1,0)).getUTCDate(),archive=rec.archive!==null;data[rec.year][rec.month]={total:(archive?rec.archive:rec.daily)/100,archive,days:rec.days.size,expected,partial:!archive&&rec.days.size<expected}}
 return {years,data}}
const cardClass='frames-chart-card',fmt=n=>n==null?'—':format(n),mm=i=>String(i+1).padStart(2,'0'),monthLabel=m=>monthNames[Number(m)-1];
const point=v=>v?{value:v.total,partial:v.partial}:null;
const dayText=d=>d.slice(8,10)+'.'+d.slice(5,7)+'.'+d.slice(0,4);
function dailyRows(rows,data){const by=new Map();for(const r of rows){if(r.entry_kind!=='daily'||!/^\d{4}-\d{2}-\d{2}$/.test(r.frame_date)||!Array.isArray(r.lane_values))continue;const y=Number(r.frame_date.slice(0,4)),m=Number(r.frame_date.slice(5,7))-1;if(data[y]?.[m]?.archive||by.has(r.frame_date))continue;if(!r.lane_values.some(v=>v!=null&&Number.isFinite(Number(v))))continue;const n=r.lane_values.reduce((s,v)=>s+(v!=null&&Number.isFinite(Number(v))?Math.round(Number(v)*100):0),0)/100;by.set(r.frame_date,n)}return by}
function groupsFor(ys,month,data){return ys.flatMap(y=>(month==='all'?Array.from({length:12},(_,i)=>i):[Number(month)-1]).map(i=>({year:y,month:i,record:data[y]?.[i]??null,key:y+'-'+mm(i)})))}
function summary(groups,days){const known=groups.filter(g=>g.record),total=known.reduce((a,g)=>a+g.record.total,0),daily=days.filter(([d])=>groups.some(g=>g.key===d.slice(0,7))),peak=daily.slice().sort((a,b)=>b[1]-a[1])[0],peakMonth=known.slice().sort((a,b)=>b.record.total-a.record.total)[0],archived=known.filter(g=>g.record.archive).length,full=known.filter(g=>!g.record.partial).length;return {total:known.length?total:null,daily,average:daily.length?daily.reduce((s,[,v])=>s+v,0)/daily.length:null,peak,peakMonth,archived,full,known:known.length}}
function matchedDelta(data,year,indices){let a=0,b=0,n=0;for(const i of indices){const cur=data[year]?.[i],prev=data[Number(year)-1]?.[i];if(!cur||!prev||cur.partial||prev.partial)continue;a+=cur.total;b+=prev.total;n++}return n&&b>0?{value:(a-b)/b*100,months:n}:null}
function deltaText(d){return d?((d.value>0?'+':'')+fmt(d.value)+'%'):'—'}
function table(headers,rows){const t=node('table','smb-analytics-table-common'),head=node('thead'),hr=node('tr');for(const h of headers){const c=node('th','',h);c.scope='col';hr.append(c)}head.append(hr);t.append(head);const body=node('tbody');for(const row of rows){const tr=node('tr');let th=node('th','');th.scope='row';if(row.year){let dot=node('i','smb-year-dot');dot.style.setProperty('--series-color',A.yearColor(row.year));th.append(dot)}th.append(node('span','',row.label));tr.append(th);row.cells.forEach((v,i)=>{const td=node('td',i===0?'smb-analytics-total':i===2&&row.delta?'smb-analytics-'+(row.delta.value>=0?'up':'down'):'',v);tr.append(td)});if(row.action){tr.dataset.drill='true';tr.tabIndex=0;tr.setAttribute('role','button');tr.setAttribute('aria-label',row.aria||row.label);tr.onclick=row.action;tr.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();row.action()}}}body.append(tr)}t.append(body);return t}
const LANE_START='2026-07-01';
function lanePopularity(rows,year='all',month='all',laneCount=0){
 const eligible=rows.filter(r=>r.entry_kind==='daily'&&/^\d{4}-\d{2}-\d{2}$/.test(r.frame_date)&&r.frame_date>=LANE_START&&Array.isArray(r.lane_values)),n=Math.max(Number(laneCount)||0,0,...eligible.map(r=>r.lane_values.length)),totals=Array.from({length:n},(_,i)=>({lane:i+1,cents:0,days:0})),dates=new Set();
 for(const r of eligible){const d=r.frame_date;if((year!=='all'&&d.slice(0,4)!==String(year))||(month!=='all'&&d.slice(5,7)!==month)||dates.has(d))continue;let any=false;
  for(let i=0;i<r.lane_values.length;i++){const v=r.lane_values[i];if(v==null||String(v).trim()===''||!Number.isFinite(Number(v)))continue;totals[i].cents+=Math.round(Number(v)*100);totals[i].days++;any=true}
  if(any)dates.add(d);
 }
 const all=totals.reduce((sum,t)=>sum+t.cents,0);
 return {days:dates.size,items:totals.map(t=>({lane:t.lane,total:t.days?t.cents/100:null,share:t.days&&all>0?t.cents/all*100:null,days:t.days})).sort((a,b)=>(b.total??-Infinity)-(a.total??-Infinity)||a.lane-b.lane)};
}
function render(container,rows,settings,onDrill){
 const {years,data}=aggregate(rows);container.replaceChildren();if(!years.length){container.append(node('div','parts-state','Пока нет данных для статистики'));return}
 let year=settings.year??'all',month=settings.selectedMonth??'all';if(year!=='all'&&!years.map(String).includes(String(year)))year='all';year=String(year);if(month!=='all'&&!/^(0[1-9]|1[0-2])$/.test(month))month='all';settings.year=year;settings.selectedMonth=month;
 const selectedYears=year==='all'?years:[Number(year)],allY=year==='all',allM=month==='all',groups=groupsFor(selectedYears,month,data),daily=[...dailyRows(rows,data)],s=summary(groups,daily);
 const redraw=()=>render(container,rows,settings,onDrill),onYear=y=>{settings.year=y;container.scrollTop=0;redraw()},onMonth=m=>{settings.selectedMonth=m;container.scrollTop=0;redraw()};
 container.append(A.periodFilters({years,year,month,onYear,onMonth,extra:cardClass}));
 const card=A.section('Основные показатели',cardClass,[
 ['Фреймы','Сумма учтённых фреймов выбранных месяцев. Если есть итог из месячного архива, используется он, без повторного сложения ежедневных записей.'],
 ['Среднее за день','Сумма фреймов по ежедневным записям ÷ количество учтённых дней. Месячный архив в эту формулу не входит.'],
 ['Максимум за день','Наибольшее число фреймов в одной ежедневной записи.'],
 ['Учтено дней','Количество дат с ежедневными данными, за исключением месяцев с архивным итогом.'],
 ['Максимум за месяц','Наибольшая учтённая сумма фреймов за месяц (может включать неполный месяц).'],
 ['Полные месяцы','Число месяцев с ежедневными данными за все календарные дни или с сохранённым полным месячным итогом / число месяцев с данными. Без данных не означает ноль.']
 ]),m=A.metric;
 card.append(A.metrics([m('Фреймы',fmt(s.total)),m('Среднее за день',fmt(s.average),'по ежедневным записям'),m('Максимум за день',fmt(s.peak?.[1]),s.peak?dayText(s.peak[0]):'нет ежедневных данных'),m('Учтено дней',fmt(s.daily.length),'без месячного архива'),m('Максимум за месяц',fmt(s.peakMonth?.record.total),s.peakMonth?monthNames[s.peakMonth.month]+' '+s.peakMonth.year:''),m('Полные месяцы',s.full+' / '+s.known,s.archived?s.archived+' из архива':'по записям')]));container.append(card);
 let labels,series,title,choose,chart,access;
 if(allM){title='Фреймы по месяцам';labels=shortMonths;access=monthNames;series=selectedYears.map(y=>({label:String(y),color:A.yearColor(y),values:data[y].map(point)}));choose=i=>onMonth(mm(i))}
 else if(allY){title='Фреймы · '+monthLabel(month)+' по годам';labels=years.map(String);series=[{label:'Фреймы',color:A.colors.green,values:years.map(y=>{const p=point(data[y][Number(month)-1]);return p?{...p,pointColor:A.yearColor(y)}:null})}];choose=i=>onYear(String(years[i]))}
 else{title='Фреймы по дням';const n=new Date(Date.UTC(Number(year),Number(month),0)).getUTCDate(),dmap=new Map(s.daily);labels=Array.from({length:n},(_,i)=>i===0||(i+1)%5===0||i===n-1?String(i+1):'');access=Array.from({length:n},(_,i)=>String(i+1).padStart(2,'0')+'.'+month+'.'+year);series=[{label:'Фреймы',color:A.yearColor(year),values:labels.map((_,i)=>dmap.get(year+'-'+month+'-'+String(i+1).padStart(2,'0'))??null)}];if(!s.daily.length)chart=node('div','smb-analytics-empty',s.known?'Доступен только месячный итог. Ежедневных данных нет.':'За этот месяц данных нет.')}
 if(!chart)chart=A.line({labels,accessibleLabels:access,series,container,aria:title,onSelect:choose});
 container.append(A.chartCard({title,help:[
 ['Что показывает график','Сумма учтённых фреймов по месяцам, годам или дням в зависимости от верхних фильтров. Месячный итог считается один раз.'],
 ['Пунктир и пустая точка','Месяц ещё не полностью учтён по ежедневным записям. Отсутствие точки означает отсутствие данных, а не ноль.'],
 ['Как пользоваться','Нажмите год или месяц на графике, чтобы изменить выборку. При выборе месяца с архивным итогом дневной график не восстанавливается из месячной суммы.']
 ],extra:cardClass,controls:A.yearChoices(years,year,onYear),chart,note:series?.some(x=>x.values.some(v=>v?.partial))?A.partialNote:undefined}));
 // Compare only overlapping complete months for change vs previous year.
 const indices=allM?Array.from({length:12},(_,i)=>i):[Number(month)-1],comparison=A.section(allY?'Показатели по годам':allM?'Показатели по месяцам':'Показатели за месяц',cardClass,[
 ['Фреймы','Итог учтённых фреймов за строку таблицы. Месячный архив не складывается повторно с дневными данными.'],
 ['В день','Среднее только по ежедневным записям. Архивный месячный итог по дням не распределяется.'],
 ['К пр. году','(Фреймы текущего года − фреймы прошлого года) ÷ фреймы прошлого года × 100%. Сравниваются только совпадающие полные месяцы; при отсутствии сопоставимых данных или нулевой базе — прочерк.'],
 ['Подробности','Нажмите строку, чтобы открыть выбранный период.']
 ]),tabRows=[];
 if(allY){for(const y of years.slice().reverse()){const g=groupsFor([y],month,data),z=summary(g,daily),d=matchedDelta(data,y,indices);tabRows.push({label:String(y),year:y,cells:[fmt(z.total),fmt(z.average),deltaText(d)],delta:d,action:z.known?(allM?()=>onYear(String(y)):()=>onDrill(y+'-'+month)):null,aria:allM?'Показать '+y:'Открыть '+monthLabel(month)+' '+y})}}
 else{for(const g of groups){const z=summary([g],daily),d=matchedDelta(data,g.year,[g.month]);tabRows.push({label:monthNames[g.month],cells:[fmt(z.total),fmt(z.average),deltaText(d)],delta:d,action:g.record?()=>onDrill(g.key):null,aria:'Открыть записи за '+monthNames[g.month]+' '+g.year})}}
 comparison.append(table([allY?'Год':'Месяц','Фреймы','В день','К пр. году'],tabRows),node('p','smb-analytics-note','Изменение к предыдущему году рассчитано только по совпадающим полным месяцам. «В день» — по ежедневным записям. Нажмите строку для подробностей.'));container.append(comparison);
 // Daily source has no time of day; compare weekdays only, never invent hourly data.
 const weekdays=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'],w=Array.from({length:7},()=>({sum:0,n:0}));for(const [date,n] of s.daily){const i=(new Date(date+'T00:00:00Z').getUTCDay()+6)%7;w[i].sum+=n;w[i].n++}
 if(s.daily.length){const values=w.map(v=>v.n?Math.round(v.sum/v.n*10)/10:null);container.append(A.chartCard({title:'Среднее по дням недели',help:[
 ['Среднее','Сумма фреймов за все учтённые понедельники ÷ количество учтённых понедельников; для других дней недели аналогично.'],
 ['Ограничения','Только ежедневные записи. Неучтённые дни и месячный архив не подставляются как нулевые или вымышленные значения.']
 ],extra:cardClass,chart:A.bar({labels:weekdays,values,color:A.colors.green,container,aria:'Фреймы в среднем за учтённый день недели'}),note:'Только даты с ежедневным учётом. Месячный архив не распределяется по дням.'}))}
 const ranking=lanePopularity(rows,year,month,settings.laneCount);container.append(A.ranking({title:'Популярность дорожек',help:[
 ['Фреймы','Сумма ежедневных фреймов по каждой дорожке выбранного боулинг-центра и периода, начиная с 01.07.2026.'],
 ['Доля','Фреймы дорожки ÷ сумма фреймов всех учтённых дорожек × 100%.'],
 ['Как читать','Номера дорожек снизу в физическом порядке, высота столбца — число фреймов. Нажмите столбец для точного значения. Если ежедневных данных нет, значение не считается нулём.']
 ],extra:cardClass,entity:'Дорожка №',container,items:ranking.items.map(t=>({label:t.lane,value:t.total,primary:t.total==null?'—':fmt(t.total)+' фр.',secondary:t.total==null?'Нет данных':t.share==null?'—':t.share.toLocaleString('ru-RU',{maximumFractionDigits:1})+'% от всех'})),empty:'Нет ежедневных данных по дорожкам за выбранный период.',note:'Фреймы по ежедневным записям с 01.07.2026.'}));
}
window.smbFrameChart={render,aggregate,dailyRows,summary,matchedDelta,lanePopularity};
})();
