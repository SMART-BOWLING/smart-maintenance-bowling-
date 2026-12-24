/* Club FPE: monthly frames divided by errors for the same recorded lane/dates. */
(()=>{'use strict';
const A=window.smbAnalytics,NORM=1500,months=A.months;
const node=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=String(txt);return e};
const fmt=n=>n==null?'—':Number(n).toLocaleString('ru-RU',{maximumFractionDigits:2});
function aggregate(frames,errors){
 const data=new Map(),years=new Set(),firstError=errors.filter(e=>e.error_date&&['daily','monthly'].includes(e.entry_kind)).map(e=>e.error_date.slice(0,7)).sort()[0];
 const get=key=>{if(!data.has(key))data.set(key,{archiveFrames:null,archiveErrors:0,dailyFrames:0,dailyErrors:0,pendingErrors:0,lanesByDate:new Map()});return data.get(key)};
 for(const f of frames){if(!f.frame_date||!Array.isArray(f.lane_values))continue;const key=f.frame_date.slice(0,7),v=get(key);
  if(f.entry_kind==='monthly'){v.archiveFrames=f.lane_values.reduce((s,n)=>s+Math.round(Number(n)*100),0);continue}
  if(!['daily','daily_total'].includes(f.entry_kind))continue;if(!firstError||key>=firstError)years.add(Number(key.slice(0,4)));if(f.entry_kind==='daily_total'){v.dailyFrames+=f.lane_values.reduce((s,n)=>s+Math.round(Number(n)*100),0);v.lanesByDate.set(f.frame_date,null);continue;}const lanes=new Set();for(let i=0;i<f.lane_values.length;i++){const n=f.lane_values[i];if(n==null||!Number.isFinite(Number(n)))continue;lanes.add(i+1);v.dailyFrames+=Math.round(Number(n)*100)}if(lanes.size)v.lanesByDate.set(f.frame_date,lanes);
 }
 for(const e of errors){if(!e.error_date||!['daily','monthly'].includes(e.entry_kind))continue;const key=e.error_date.slice(0,7),v=get(key);years.add(Number(key.slice(0,4)));if(e.entry_kind==='monthly'){v.archiveErrors++;continue}if(v.lanesByDate.has(e.error_date)&&(v.lanesByDate.get(e.error_date)===null||v.lanesByDate.get(e.error_date)?.has(e.lane_number)))v.dailyErrors++;else v.pendingErrors++}
 const values={};for(const [key,v] of data){if(!years.has(Number(key.slice(0,4))))continue;const archive=v.archiveFrames!==null,dayCount=v.lanesByDate.size,[year,month]=key.split('-').map(Number),daysInMonth=new Date(Date.UTC(year,month,0)).getUTCDate(),frameCount=archive?v.archiveFrames/100:dayCount?v.dailyFrames/100:null,errorCount=archive?(v.archiveErrors||null):v.dailyErrors;values[key]={frames:frameCount,errors:errorCount,pending:v.pendingErrors,archive,days:dayCount,totalDays:daysInMonth,partial:!archive&&dayCount<daysInMonth,ratio:frameCount!==null&&errorCount>0?frameCount/errorCount:null}}
 return {years:[...years].sort((a,b)=>a-b),values};
}

const mm=i=>String(i).padStart(2,'0'),match=(key,year,month)=>!!key&&(year==='all'||key.slice(0,4)===String(year))&&(month==='all'||key.slice(5,7)===month);
function summary(records){
 const valid=records.filter(v=>v&&v.frames!=null&&v.errors!=null);
 const frames=valid.length?valid.reduce((s,v)=>s+v.frames,0):null,errors=valid.length?valid.reduce((s,v)=>s+v.errors,0):null;
 return {frames,errors,ratio:frames!=null&&errors>0?frames/errors:null,pending:records.reduce((s,v)=>s+(v?.pending||0),0),partial:records.some(v=>v?.partial),days:valid.reduce((s,v)=>s+(v.archive?0:v.days),0),full:valid.filter(v=>!v.partial).length,known:valid.length};
}
function daily(frames,errors,year,month){
 const data=new Map(),prefix=year+'-'+month+'-';
 for(const f of frames){if(!f.frame_date?.startsWith(prefix)||!['daily','daily_total'].includes(f.entry_kind)||!Array.isArray(f.lane_values)||data.has(f.frame_date))continue;
 const lanes=new Set(),cents=f.lane_values.reduce((s,n,i)=>{if(n==null||!Number.isFinite(Number(n)))return s;lanes.add(i+1);return s+Math.round(Number(n)*100)},0);
 if(lanes.size)data.set(f.frame_date,{frames:cents/100,errors:0,pending:0,lanes:f.entry_kind==='daily_total'?null:lanes})}
 for(const e of errors){if(e.entry_kind!=='daily'||!e.error_date?.startsWith(prefix))continue;const v=data.get(e.error_date);if(v&&(v.lanes===null||v.lanes.has(e.lane_number)))v.errors++;else if(v)v.pending++}
 return Array.from({length:new Date(Date.UTC(Number(year),Number(month),0)).getUTCDate()},(_,i)=>{const v=data.get(prefix+mm(i+1));return v?{...v,ratio:v.errors>0?v.frames/v.errors:null}:null});
}
function render(container,frames,errors,settings,onChange){
 const {years,values}=aggregate(frames,errors),firstError=errors.filter(e=>e.error_date&&['daily','monthly'].includes(e.entry_kind)).map(e=>e.error_date.slice(0,7)).sort()[0];
 const available=Object.entries(values).filter(([k])=>!firstError||k>=firstError);
 const lookup=Object.fromEntries(available),list=years.length?years:[Number(new Date().getFullYear())];
 let year=settings.year??'all',month=settings.month??'all';if(year!=='all'&&!list.map(String).includes(String(year)))year='all';year=String(year);if(month!=='all'&&!/^(0[1-9]|1[0-2])$/.test(month))month='all';settings.year=year;settings.month=month;
 const setYear=y=>{settings.year=y;onChange()},setMonth=m=>{settings.month=m;onChange()},allY=year==='all',allM=month==='all';
 const records=available.filter(([k])=>match(k,year,month)).map(([,v])=>v),s=summary(records),metric=A.metric;
 container.append(A.periodFilters({years:list,year,month,onYear:setYear,onMonth:setMonth}));
 const kpi=A.section('Основные показатели'),ratio=metric('На одну ошибку',fmt(s.ratio),s.ratio!=null?(s.ratio>=NORM?'В норме':'Ниже нормы'):s.frames!=null&&s.errors===0&&!s.pending?'Без ошибок':'Нет данных');ratio.querySelector('strong').className=s.ratio==null?'':s.ratio>=NORM?'fpe-good':'fpe-bad';
 kpi.append(A.metrics([metric('Фреймы',fmt(s.frames)),metric('Учтённые ошибки',fmt(s.errors)),ratio,metric('Ошибки без фреймов',fmt(s.pending)),metric('Учтено дней',fmt(s.days),'без месячного архива'),metric('Полные месяцы',s.full+' / '+s.known)]));container.append(kpi);
 let title,labels,access,groups,choose;
 if(allM){title='Фреймы на ошибку по месяцам';labels=months;access=A.fullMonths;groups=(allY?list:[Number(year)]).map(y=>({label:String(y),color:A.yearColor(y),records:Array.from({length:12},(_,i)=>lookup[y+'-'+mm(i+1)]||null)}));choose=i=>setMonth(mm(i+1))}
 else if(allY){title='Фреймы на ошибку · '+A.fullMonths[Number(month)-1];labels=list.map(String);access=labels;groups=[{label:'На ошибку',color:A.colors.green,records:list.map(y=>lookup[y+'-'+month]||null),pointColors:list.map(A.yearColor)}];choose=i=>setYear(String(list[i]))}
 else{title='Фреймы на ошибку по дням';const rec=lookup[year+'-'+month],days=rec&&!rec.archive?daily(frames,errors,year,month):[];labels=days.map((_,i)=>i===0||(i+1)%5===0||i===days.length-1?String(i+1):'');access=days.map((_,i)=>mm(i+1)+'.'+month+'.'+year);groups=[{label:year,color:A.yearColor(year),records:days}]}
 const series=groups.map(g=>({label:g.label,color:g.color,values:g.records.map((v,i)=>v?.ratio==null?null:{value:v.ratio,partial:v.partial,pointColor:g.pointColors?.[i]||g.color})}));
 const tooltipRows=i=>groups.length===1?[
 {label:'Фреймы',value:groups[0].records[i]?.frames,color:A.colors.blue},
 {label:'Ошибки',value:groups[0].records[i]?.errors,color:A.colors.rose},
 {label:'На ошибку',value:groups[0].records[i]?.ratio,color:groups[0].pointColors?.[i]||groups[0].color,partial:groups[0].records[i]?.partial}
 ]:groups.map(g=>({label:g.label,value:g.records[i]?.ratio,color:g.color,partial:g.records[i]?.partial}));
 const chart=!labels.length?node('div','smb-analytics-empty',lookup[year+'-'+month]?.archive?'Доступен только месячный итог.':'Нет ежедневных данных за этот месяц.'):A.line({labels,accessibleLabels:access,series,container,aria:title,minUpper:NORM+500,threshold:{value:NORM,label:'Норма 1 500',zones:true},tooltipRows,onSelect:choose,selectLabel:allM?'Показать месяц':'Показать год'});
 container.append(A.chartCard({title,controls:A.yearChoices(list,year,setYear),chart,note:series.some(x=>x.values.some(v=>v?.partial))?A.partialNote:undefined}));
 const tableCard=A.section(allY?'Показатели по годам':allM?'Показатели по месяцам':'Показатели за месяц'),table=node('table','smb-analytics-table-common'),head=node('thead'),hr=node('tr');
 for(const label of [allY?'Год':'Месяц','Фреймы','Ошибки','На ошибку'])hr.append(node('th','',label));head.append(hr);table.append(head);const body=node('tbody');
 const rows=allY?list.slice().reverse().map(y=>({label:String(y),color:A.yearColor(y),records:available.filter(([key])=>match(key,String(y),month)).map(([,v])=>v),action:()=>setYear(String(y))})):
 (allM?Array.from({length:12},(_,i)=>mm(i+1)):[month]).map(m=>({label:A.fullMonths[Number(m)-1],records:[lookup[year+'-'+m]].filter(Boolean),action:allM?()=>setMonth(m):null}));
 for(const row of rows){const z=summary(row.records),tr=node('tr'),th=node('th');th.scope='row';if(row.color){const dot=node('i','smb-year-dot');dot.style.setProperty('--series-color',row.color);th.append(dot)}th.append(node('span','',row.label));tr.append(th,node('td','',fmt(z.frames)),node('td','',fmt(z.errors)),node('td',z.ratio==null?'':z.ratio>=NORM?'smb-analytics-up':'smb-analytics-down',fmt(z.ratio)));if(row.action&&row.records.length){tr.dataset.drill='true';tr.tabIndex=0;tr.setAttribute('role','button');tr.onclick=row.action;tr.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();row.action()}}}body.append(tr)}
 table.append(body);tableCard.append(table,node('p','smb-analytics-note','На ошибку = сумма фреймов ÷ сумма учтённых ошибок. Ошибки за даты без фреймов исключены.'));container.append(tableCard);
 return {year,month,match:key=>match(key,year,month)&&(!firstError||key.slice(0,7)>=firstError),recordCount:records.length};
}
window.smbFpeChart={aggregate,render,NORM,summary,daily,match};
})();