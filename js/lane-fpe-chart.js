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
function render(container,frames,errors,period,onPick){
 const {years,values}=aggregate(frames,errors),year=Number(period.slice(0,4)),selectedMonth=Number(period.slice(5,7))-1;const list=[...new Set([...years,year])].sort((a,b)=>a-b),controls=A.chips(list.map(y=>({label:String(y),color:A.yearColor(y),selected:y===year,onPick:()=>onPick(y+'-'+String(selectedMonth+1).padStart(2,'0'))})));
 const arr=Array.from({length:12},(_,i)=>values[year+'-'+String(i+1).padStart(2,'0')]||null);
 const chart=A.line({labels:months,accessibleLabels:A.fullMonths.map(m=>m+' '+year),selected:selectedMonth,container,aria:'Фреймов на одну ошибку, норма 1500',minUpper:NORM+500,threshold:{value:NORM,label:'Норма 1 500',zones:true},series:[{label:'Фреймов на ошибку',color:A.colors.blue,values:arr.map(v=>v?.ratio==null?null:{value:v.ratio,partial:v.partial,pointColor:v.ratio>=NORM?A.colors.good:A.colors.bad})}],selectLabel:'Показать месяц',tooltipRows:i=>{const v=arr[i];return [{label:'Фреймы',value:v?.frames,color:A.colors.blue},{label:'Ошибки',value:v?.errors,color:A.colors.rose},{label:'На ошибку',value:v?.ratio,partial:v?.partial,color:v?.ratio==null?A.colors.slate:v.ratio>=NORM?A.colors.good:A.colors.bad}]},onSelect:i=>onPick(year+'-'+String(i+1).padStart(2,'0'))});
 const card=A.chartCard({title:'Фреймы на одну ошибку',extra:'lanes-chart-card fpe-chart-card',controls,chart,note:arr.some(v=>v?.partial&&v.ratio!=null)?A.partialNote:undefined});const v=arr[selectedMonth],summary=node('div','fpe-summary'),metrics=node('div','fpe-summary-metrics smb-analytics-kpis');
 const tone=v?.ratio!=null?(v.ratio>=NORM?'fpe-good':'fpe-bad'):'',label=v?.ratio!=null?(v.ratio>=NORM?'В норме':'Ниже нормы'):v?.frames!=null&&v.errors===0&&!v.pending?'Без ошибок':'Нет данных';
 for(const [name,n,cls] of [['Фреймы',v?.frames,''],['Ошибки',v?.errors,''],['На ошибку',v?.ratio,tone]]){const item=node('div','fpe-summary-metric smb-analytics-kpi');item.append(node('small','',name),node('strong',cls,fmt(n)));if(name==='На ошибку')item.title='Фреймов на одну ошибку';metrics.append(item)}
 const footer=node('div','fpe-summary-footer'),status=node('span','fpe-summary-status '+tone,label),pending=node('span',v?.pending?'fpe-summary-pending':'',v?.pending?'Без фреймов: '+v.pending:''),coverage=node('span','fpe-summary-coverage',v?.archive?'Месячный итог':v?.days?v.days+'/'+v.totalDays+' дн.':'');footer.append(status,pending,coverage);summary.append(metrics,footer);card.append(summary);
 container.append(card);return v||null
}
window.smbFpeChart={aggregate,render,NORM};
})();
