/* Club FPE: monthly frames divided by errors for the same recorded lane/dates. */
(()=>{'use strict';
const NORM=1500,months=['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'];
const node=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=String(txt);return e};
const svg=(tag,attrs={},txt)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(txt!==undefined)e.textContent=String(txt);return e};
const fmt=n=>n==null?'—':Number(n).toLocaleString('ru-RU',{maximumFractionDigits:2});
function aggregate(frames,errors){
 const data=new Map(),years=new Set();
 const get=key=>{if(!data.has(key))data.set(key,{archiveFrames:null,archiveErrors:0,dailyFrames:0,dailyErrors:0,pendingErrors:0,lanesByDate:new Map()});return data.get(key)};
 for(const f of frames){if(!f.frame_date||!Array.isArray(f.lane_values))continue;const key=f.frame_date.slice(0,7),v=get(key);
  if(f.entry_kind==='monthly'){v.archiveFrames=f.lane_values.reduce((s,n)=>s+Math.round(Number(n)*100),0);continue}
  if(f.entry_kind!=='daily')continue;years.add(Number(key.slice(0,4)));const lanes=new Set();for(let i=0;i<f.lane_values.length;i++){const n=f.lane_values[i];if(n==null||!Number.isFinite(Number(n)))continue;lanes.add(i+1);v.dailyFrames+=Math.round(Number(n)*100)}if(lanes.size)v.lanesByDate.set(f.frame_date,lanes);
 }
 for(const e of errors){if(!e.error_date||!['daily','monthly'].includes(e.entry_kind))continue;const key=e.error_date.slice(0,7),v=get(key);years.add(Number(key.slice(0,4)));if(e.entry_kind==='monthly'){v.archiveErrors++;continue}if(v.lanesByDate.get(e.error_date)?.has(e.lane_number))v.dailyErrors++;else v.pendingErrors++}
 const values={};for(const [key,v] of data){if(!years.has(Number(key.slice(0,4))))continue;const archive=v.archiveFrames!==null,dayCount=v.lanesByDate.size,[year,month]=key.split('-').map(Number),daysInMonth=new Date(Date.UTC(year,month,0)).getUTCDate(),frameCount=archive?v.archiveFrames/100:dayCount?v.dailyFrames/100:null,errorCount=archive?(v.archiveErrors||null):v.dailyErrors;values[key]={frames:frameCount,errors:errorCount,pending:v.pendingErrors,archive,days:dayCount,totalDays:daysInMonth,partial:!archive&&dayCount<daysInMonth,ratio:frameCount!==null&&errorCount>0?frameCount/errorCount:null}}
 return {years:[...years].sort((a,b)=>a-b),values};
}
/* Lane archives only contain club-wide totals; use recorded daily lane values. */
function aggregateLane(frames,errors,lane){
 const map=new Map(),years=new Set();
 const get=key=>{if(!map.has(key))map.set(key,{frames:0,errors:0,pending:0,dates:new Set()});return map.get(key)};
 for(const f of frames){if(f.entry_kind!=='daily'||!f.frame_date||!Array.isArray(f.lane_values))continue;
  const value=f.lane_values[lane-1];if(value==null||!Number.isFinite(Number(value)))continue;
  const key=f.frame_date.slice(0,7),v=get(key);years.add(Number(key.slice(0,4)));
  if(v.dates.has(f.frame_date))continue;v.dates.add(f.frame_date);v.frames+=Math.round(Number(value)*100)
 }
 for(const e of errors){if(e.entry_kind!=='daily'||Number(e.lane_number)!==lane||!e.error_date)continue;const key=e.error_date.slice(0,7),v=get(key);years.add(Number(key.slice(0,4)));if(v.dates.has(e.error_date))v.errors++;else v.pending++}
 const values={};for(const [key,v] of map){const [year,month]=key.split('-').map(Number),totalDays=new Date(Date.UTC(year,month,0)).getUTCDate(),days=v.dates.size,frameCount=days?v.frames/100:null;values[key]={frames:frameCount,errors:v.errors,pending:v.pending,archive:false,days,totalDays,partial:days<totalDays,ratio:days&&v.errors>0?frameCount/v.errors:null}}
 return {years:[...years].sort((a,b)=>a-b),values};
}
function yearButtons(years,period,onPick){
 const header=node('div','fpe-year-row'),year=Number(period.slice(0,4)),month=period.slice(5,7);
 for(const y of [...new Set([...years,year])].sort((a,b)=>a-b)){const b=node('button','fpe-year'+(y===year?' selected':''),y);b.type='button';b.setAttribute('aria-pressed',String(y===year));b.onclick=()=>onPick(y+'-'+month);header.append(b)}
 return header
}
function render(container,frames,errors,period,onPick,opts={}){
 const {years,values}=opts.data||aggregate(frames,errors),year=Number(period.slice(0,4)),selectedMonth=Number(period.slice(5,7))-1;
 const card=node('section','lanes-chart-card fpe-chart-card'+(opts.compact?' fpe-lane-card':''));
 if(opts.lane){const head=node('div','fpe-lane-heading');head.append(node('strong','','LANE '+opts.lane));if(opts.onHistory){const b=node('button','lanes-icon fpe-lane-history');b.type='button';b.title='История ошибок LANE '+opts.lane;b.setAttribute('aria-label',b.title);b.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4m0 4h.01"/></svg>';b.onclick=opts.onHistory;head.append(b)}card.append(head)}
 if(opts.showYears!==false)card.append(yearButtons(years,period,onPick));
 const arr=Array.from({length:12},(_,i)=>values[year+'-'+String(i+1).padStart(2,'0')]||null),max=Math.max(NORM+500,opts.maxRatio??0,...arr.map(v=>v?.ratio??0)),scale=max/5,power=10**Math.floor(Math.log10(scale)),step=([1,2,2.5,5,10].find(x=>x>=scale/power)||10)*power,upper=Math.ceil(max/step)*step;
 const desktop=(window.innerWidth||0)>=768,W=opts.compact?(desktop?480:360):(desktop?Math.max(600,(container.clientWidth||window.innerWidth)-70):360),H=opts.compact?(desktop?268:235):(desktop?Math.max(350,Math.min(500,Math.round((window.innerHeight||720)*.56))):286),L=desktop?66:42,R=desktop?22:12,T=16,B=34,pw=W-L-R,ph=H-T-B,dx=pw/12,x=m=>L+dx*(m+.5),y=v=>T+ph*(1-v/upper);
 const chart=svg('svg',{class:'fpe-svg',viewBox:'0 0 '+W+' '+H,role:'group','aria-label':(opts.lane?'LANE '+opts.lane+', ':'')+'Фреймов на одну ошибку, норма 1500'});chart.style.aspectRatio=W+'/'+H;
 chart.append(svg('rect',{x:L,y:T,width:pw,height:y(NORM)-T,fill:'#e9f4ed'}),svg('rect',{x:L,y:y(NORM),width:pw,height:y(0)-y(NORM),fill:'#fae9e9'}));
 for(let v=0;v<=upper+step/100;v+=step){chart.append(svg('line',{x1:L,y1:y(v),x2:W-R,y2:y(v),stroke:'#dfe5e9','stroke-width':1}),svg('text',{x:L-6,y:y(v)+3,'text-anchor':'end','font-size':desktop?12:9,fill:'#78828d'},v>=1000?fmt(v/1000)+' тыс.':fmt(v)))}
 chart.append(svg('rect',{x:x(selectedMonth)-dx/2,y:T,width:dx,height:ph,fill:'#74899a','fill-opacity':'.09',rx:3}),svg('line',{x1:L,y1:y(NORM),x2:W-R,y2:y(NORM),stroke:'#8b6f40','stroke-width':1.5,'stroke-dasharray':'5 4'}));
 const normLabel=svg('text',{x:W-R-5,y:y(NORM)-6,'text-anchor':'end','font-size':desktop?12:10,'font-weight':650,fill:'#896a3c'},'Норма 1 500');chart.append(normLabel);
 for(let m=1;m<12;m++){const p=arr[m-1],v=arr[m];if(p?.ratio==null||v?.ratio==null)continue;chart.append(svg('line',{x1:x(m-1),y1:y(p.ratio),x2:x(m),y2:y(v.ratio),stroke:'#617e9a','stroke-width':2.3,'stroke-linecap':'round'}))}
 for(let i=0;i<12;i++){const v=arr[i];if(v?.ratio!=null){const color=v.ratio>=NORM?'#43816b':'#ba6569';chart.append(svg('circle',{cx:x(i),cy:y(v.ratio),r:i===selectedMonth?4.5:3.3,fill:v.partial?'#fff':color,stroke:color,'stroke-width':i===selectedMonth?2.2:1.6}))}
 chart.append(svg('text',{x:x(i),y:H-13,'text-anchor':'middle','font-size':desktop?13:9.5,'font-weight':i===selectedMonth?'700':'400',fill:i===selectedMonth?'#344353':'#78828d'},months[i]));const hit=svg('rect',{x:L+dx*i,y:0,width:dx,height:H,fill:'transparent',class:'fpe-hit',role:'button',tabindex:0,'aria-label':months[i]+' '+year,'aria-pressed':String(i===selectedMonth)});const choose=()=>onPick(year+'-'+String(i+1).padStart(2,'0'));hit.addEventListener('click',choose);hit.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}});chart.append(hit)}
 card.append(chart);const v=arr[selectedMonth],summary=node('div','fpe-summary'),metrics=node('div','fpe-summary-metrics');
 const tone=v?.ratio!=null?(v.ratio>=NORM?'fpe-good':'fpe-bad'):'',label=v?.ratio!=null?(v.ratio>=NORM?'В норме':'Ниже нормы'):v?.frames!=null&&v.errors===0&&!v.pending?'Без ошибок':'Нет данных';
 for(const [name,n,cls] of [['Фреймы',v?.frames,''],['Ошибки',v?.errors,''],['На ошибку',v?.ratio,tone]]){const item=node('div','fpe-summary-metric');item.append(node('small','',name),node('strong',cls,fmt(n)));if(name==='На ошибку')item.title='Фреймов на одну ошибку';metrics.append(item)}
 const footer=node('div','fpe-summary-footer'),status=node('span','fpe-summary-status '+tone,label),pending=node('span',v?.pending?'fpe-summary-pending':'',v?.pending?'Без фреймов: '+v.pending:''),coverage=node('span','fpe-summary-coverage',v?.archive?'Месячный итог':v?.days?v.days+'/'+v.totalDays+' дн.':'');footer.append(status,pending,coverage);summary.append(metrics,footer);card.append(summary);
 container.append(card);return v||null
}
window.smbFpeChart={aggregate,aggregateLane,yearButtons,render,NORM};
})();
