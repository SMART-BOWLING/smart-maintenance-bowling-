/* Billiards statistics: aggregate-only data returned by the live Google Sheets bridge. */
(()=>{'use strict';
const API='https://gntmfiuqvjyfhgjrqxim.supabase.co/functions/v1/smb-billiards-analytics',KEY='sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd';
const node=(t,c,v)=>{const n=document.createElement(t);if(c)n.className=c;if(v!==undefined)n.textContent=String(v);return n};
const fmt=n=>n==null?'—':Number(n).toLocaleString('ru-RU',{maximumFractionDigits:1}),pct=n=>n==null?'—':fmt(n)+'%',hours=n=>fmt(n)+' ч';
const names=['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'],full=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'],days=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const monthsOfYear=y=>Array.from({length:12},(_,i)=>`${y}-${String(i+1).padStart(2,'0')}`),years=()=>data.calendarYears.map(String).sort(),monthLabel=m=>full[Number(m)-1],known=k=>data.report[k]?.system!=null,activeCount=k=>known(k)?(data.monthly[k]?.count||0):null;
const keyFor=(y,m)=>y==='all'?(m==='all'?'all':'calendar:'+m):(m==='all'?'year:'+y:'month:'+y+'-'+m);
let host=null,refresh=null,active=false,data=null,selectedYear='all',selectedMonth='all',loading=false,notice='',generation=0,aborter=null;
function section(title){const c=node('section','reserve-card billiard-stat-card');if(title)c.append(node('h2','billiard-stat-title',title));return c}
function metric(label,value,sub=''){const m=node('div','billiard-stat-metric');m.append(node('small','',label),node('strong','',value));if(sub)m.append(node('span','',sub));return m}
function select(label,options,current,fn){const box=node('label','billiard-stat-select');box.append(node('span','',label));const s=node('select');s.setAttribute('aria-label',label);for(const [value,text] of options){const o=node('option','',text);o.value=value;s.append(o)}s.value=String(current);s.onchange=()=>fn(s.value);box.append(s);return box}
function cardGrid(items){const g=node('div','billiard-stat-metrics');g.append(...items);return g}
function open(el,button){close();host=el;refresh=button;active=true;data=null;selectedYear='all';selectedMonth='all';load()}
function close(){generation++;aborter?.abort();aborter=null;active=false;loading=false;data=null;if(refresh)refresh.disabled=false;host=null;refresh=null}
async function load(){if(!active||!host)return;generation++;aborter?.abort();aborter=new AbortController();const id=generation,signal=aborter.signal;loading=true;notice='';draw(true);try{const token=await window.smbProfiles.personalToken();const r=await fetch(API,{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:'{}',signal,cache:'no-store'});const j=await r.json().catch(()=>null);if(!r.ok||!j?.stats?.all||!j?.report||!Array.isArray(j?.calendarYears))throw Error(j?.error||'Не удалось получить статистику.');if(!active||id!==generation)return;data=j;if(selectedYear!=='all'&&!years().includes(selectedYear))selectedYear='all';}catch(e){if(id!==generation||signal.aborted)return;notice=e.message||'Не удалось получить статистику.'}finally{if(active&&id===generation){loading=false;draw(true)}}}
const colors=['#527f6d','#718ca9','#b68e57','#a17caa','#a46668','#76999a'];
function lineGraph(labels,series,aria,{showLegend=true}={}){
 const nums=series.flatMap(s=>s.values).filter(n=>typeof n==='number'&&Number.isFinite(n)),largest=Math.max(1,...nums),raw=Math.max(1,largest/4),mag=10**Math.floor(Math.log10(raw)),step=([1,2,2.5,5,10].find(n=>n*mag>=raw)||10)*mag,max=step*4;
 const W=360,H=208,L=36,R=14,T=10,B=30,pw=W-L-R,ph=H-T-B,x=i=>labels.length===1?L+pw/2:L+pw*i/(labels.length-1),y=v=>T+ph*(1-v/max);
 const box=node('div','billiard-year-graph'),legend=node('div','billiard-year-legend');
 const svgEl=(tag,attrs={},value)=>{const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(value!==undefined)el.textContent=String(value);return el};
 const svg=svgEl('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':aria});
 for(let i=0;i<=4;i++){const v=i*step,yy=y(v);svg.append(svgEl('line',{x1:L,y1:yy,x2:W-R,y2:yy,stroke:'#dfe4e8','stroke-width':1}),svgEl('text',{x:L-5,y:yy+4,'text-anchor':'end',fill:'#77828d','font-size':10},Number.isInteger(v)?v:Number(v.toFixed(2))))}
 labels.forEach((label,i)=>{if(label)svg.append(svgEl('text',{x:x(i),y:H-10,'text-anchor':'middle',fill:'#77828d','font-size':9.8},label))});
 series.forEach(({label,color,values})=>{
  const item=node('span','billiard-year-legend-item'),dot=node('i');dot.style.background=color;item.append(dot,node('span','',label));legend.append(item);
  let d='',started=false;const points=[];
  values.forEach((v,i)=>{if(typeof v!=='number'||!Number.isFinite(v)){started=false;return}const px=x(i),py=y(v);d+=(started?' L':' M')+px+' '+py;started=true;const point=svgEl('circle',{cx:px,cy:py,r:labels.length>16?2:3,fill:color,stroke:'#fff','stroke-width':1});point.append(svgEl('title',{},(labels[i]||String(i+1))+': '+label+' — '+fmt(v)));points.push(point)});
  if(d)svg.append(svgEl('path',{d,fill:'none',stroke:color,'stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round'}),...points);
 });
 box.append(svg);if(showLegend)box.append(legend);return box;
}
function dynamics(){
 const allY=selectedYear==='all',allM=selectedMonth==='all',ys=years();let labels=[],series=[],title;
 if(allM){title=allY?'Сравнение по годам':'Динамика по месяцам';labels=names;series=(allY?ys:[selectedYear]).map((y,i)=>({label:y,color:colors[i%colors.length],values:monthsOfYear(y).map(activeCount)}))}
 else if(allY){title=monthLabel(selectedMonth)+' по годам';labels=ys;series=[{label:'Брони',color:colors[0],values:ys.map(y=>activeCount(y+'-'+selectedMonth))}]}
 else{title='Динамика по дням';const n=new Date(Date.UTC(Number(selectedYear),Number(selectedMonth),0)).getUTCDate(),keys=Array.from({length:n},(_,i)=>selectedYear+'-'+selectedMonth+'-'+String(i+1).padStart(2,'0'));labels=keys.map((k,i)=>i===0||((i+1)%5===0)||i===n-1?String(i+1):'');series=[{label:'Брони',color:colors[0],values:keys.map(k=>data.daily[k]??((k>=data.first&&k<=data.today&&known(k.slice(0,7)))?0:null))}]}
 const c=section(title);c.append(lineGraph(labels,series,title,{showLegend:allY&&allM}));return c;
}
function statsTable(headers,rows,highlight=-1){const t=node('table','billiard-report'),head=node('thead'),tr=node('tr');headers.forEach(h=>tr.append(node('th','',h)));head.append(tr);t.append(head);const body=node('tbody');for(const row of rows){const r=node('tr');row.forEach((v,i)=>r.append(node(i?'td':'th',i===highlight?'billiard-system-count':'',v)));body.append(r)}t.append(body);return t}
function comparison(){
 const c=section('Показатели по годам'),rs=years().map(y=>{const s=data.stats[keyFor(y,selectedMonth)],ks=selectedMonth==='all'?monthsOfYear(y):[y+'-'+selectedMonth],has=ks.some(known);return [y,has?fmt(s.bookings):'—',has?fmt(s.hours):'—',has?pct(s.utilization):'—',has?pct(s.attendance):'—']});
 c.append(statsTable(['Год','Брони','Часы','Загрузка','Явка'],rs));if(selectedMonth==='all')c.append(node('p','billiard-stat-muted','Суммы за доступные месяцы; неполные годы не пересчитываются на 12 месяцев.'));return c;
}
function sourceRows(){
 const allY=selectedYear==='all',allM=selectedMonth==='all',groups=allY?years().map(y=>({label:y,keys:allM?monthsOfYear(y):[y+'-'+selectedMonth]})):(allM?monthsOfYear(selectedYear):[selectedYear+'-'+selectedMonth]).map(k=>({label:monthLabel(k.slice(5)),keys:[k]}));
 return groups.map(({label,keys})=>{const row={label,partial:{}};for(const f of ['website','system','hall']){const values=keys.map(k=>data.report[k]?.[f]).filter(v=>typeof v==='number'&&Number.isFinite(v));row[f]=values.length?values.reduce((a,b)=>a+b,0):null;row.partial[f]=keys.length>1&&values.length>0&&values.length<keys.filter(known).length}return row})
}
function report(){
 const c=section('Бронирование бильярда'),rows=sourceRows(),series=[['website','С сайта','#718ca9'],['system','В системе','#4c816d'],['hall','В зале','#b68e57']];let partial=false;
 if(rows.length>1)c.append(lineGraph(rows.map(r=>selectedYear==='all'?r.label:names[full.indexOf(r.label)]),series.map(([key,label,color])=>({label,color,values:rows.map(r=>r[key])})),'Источники бронирования'));
 c.append(statsTable([selectedYear==='all'?'Год':'Месяц','С сайта','В системе','В зале'],rows.map(r=>[r.label,...series.map(([key])=>{if(r.partial[key]){partial=true;return fmt(r[key])+'*'}return fmt(r[key])})]),2));
 c.append(node('p','billiard-stat-muted','В системе — все записи, включая удалённые. С сайта и в зале — исходный отчёт.'+(partial?' * Неполные данные за год.':'')+(selectedYear==='all'&&selectedMonth==='all'?' Итоги за доступные месяцы.':'')));return c;
}
function heatmap(s){const c=section('Часы пик'),map=node('div','billiard-heatmap');if(s.peak)c.append(node('div','billiard-peak',days[s.peak.weekday]+' · '+String(s.peak.hour).padStart(2,'0')+':00 · '+pct(s.peak.percent)));map.append(node('span',''));for(let h=11;h<22;h++)map.append(node('span','billiard-heat-axis',String(h)));for(let d=0;d<7;d++){map.append(node('span','billiard-heat-axis',days[d]));for(let h=0;h<11;h++){const n=s.heat[d][h],cell=node('span','billiard-heat-cell',n==null?'—':Math.round(n));cell.style.background=n==null?'#f1f3f5':'rgba(66,127,99,'+(n?0.10+.73*n/100:.035)+')';if(n>57)cell.style.color='#fff';cell.title=days[d]+' · '+(h+11)+':00 · '+pct(n);map.append(cell)}}c.append(map,node('p','billiard-stat-muted','Загрузка по броням, % от 12 столов в каждом часе. Только прошедшие дни.'));return c}
function ranking(s){const c=section('Популярность столов'),max=Math.max(1,...s.table.map(t=>t.hours));for(const t of [...s.table].sort((a,b)=>b.hours-a.hours||a.table-b.table)){const r=node('div','billiard-rank-row'),label=node('strong','billiard-rank-label '+(t.table===4?'green':t.table<=6?'blue':'rose'),t.table),track=node('div','billiard-rank-track'),bar=node('span','billiard-rank-bar');bar.style.width=(t.hours/max*100)+'%';track.append(bar);const info=node('div','billiard-rank-value');info.append(node('strong','',hours(t.hours)),node('small','',fmt(t.count)+' броней'));r.append(label,track,info);c.append(r)}return c}
function attendance(s){const c=section('Посещаемость'),total=s.visited+s.missed+s.unknown,bar=node('div','billiard-attendance-bar');for(const [key,count] of [['visited',s.visited],['missed',s.missed],['unknown',s.unknown]]){const b=node('span',key);b.style.width=(total?count/total*100:0)+'%';bar.append(b)}
 c.append(cardGrid([metric('Явка',pct(s.attendance),'среди отмеченных'),metric('Статус указан',pct(s.coverage),'прошедшие брони')]),bar);const list=node('div','billiard-status-list');for(const [key,label,count] of [['visited','Пришли',s.visited],['missed','Не пришли',s.missed],['unknown','Не отмечены',s.unknown]]){const row=node('div','billiard-status-row');row.append(node('i','billiard-status-dot '+key),node('span','',label),node('strong','',fmt(count)));list.append(row)}c.append(list);return c}
function draw(keepScroll=false){if(!active||!host)return;const old=host.querySelector('.reserve-page-scroll'),top=old?.scrollTop||0;host.replaceChildren();host.classList.toggle('reserve-loading',loading);refresh.disabled=loading;const scroll=node('div','reserve-page-scroll'),wrap=node('div','reserve-wrap billiard-stats-wrap');scroll.append(wrap);host.append(scroll);if(notice)wrap.append(node('div','reserve-card billiard-stat-error',notice));if(!data){if(loading){for(let i=0;i<3;i++)wrap.append(node('div','reserve-card billiard-stat-placeholder'))}return}
 const controls=section('');controls.classList.add('billiard-filter-grid');controls.append(select('Год',[['all','Все годы'],...years().slice().reverse().map(y=>[y,y])],selectedYear,v=>{selectedYear=v;draw(false)}),select('Месяц',[['all','Все месяцы'],...full.map((m,i)=>[String(i+1).padStart(2,'0'),m])],selectedMonth,v=>{selectedMonth=v;draw(false)}));wrap.append(controls);
 const s=data.stats[keyFor(selectedYear,selectedMonth)];
 const summary=section('Основные показатели');summary.append(cardGrid([metric('Брони',fmt(s.bookings)),metric('Часы брони',hours(s.hours)),metric('Средняя бронь',s.average==null?'—':hours(s.average)),metric('Загрузка',pct(s.utilization),'прошедшие дни')]));
 wrap.append(summary);
 wrap.append(dynamics());if(selectedYear==='all')wrap.append(comparison());wrap.append(report(),heatmap(s),ranking(s),attendance(s));
 const guests=section('Гости');guests.append(cardGrid([metric('Уникальные гости',fmt(s.uniqueGuests)),metric('Повторные гости',fmt(s.repeatGuests)),metric('Брони с телефоном',fmt(s.phoneBookings)),metric('Доля повторных гостей',pct(s.uniqueGuests?s.repeatGuests/s.uniqueGuests*100:null))]),node('p','billiard-stat-muted','Гостей считаем по уникальным номерам телефонов. Повторные — бронировали в разные дни.'));wrap.append(guests);
 scroll.scrollTop=keepScroll?top:0
}
window.smbReserveStats={open,close,refresh:load};
})();