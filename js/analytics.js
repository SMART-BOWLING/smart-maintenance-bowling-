/* SMB analytics: one visual grammar for all reports. See docs/analytics-design.md. */
(()=>{'use strict';
const NS='http://www.w3.org/2000/svg';
const C=Object.freeze({green:'#537f6c',blue:'#6684a1',amber:'#b18b55',purple:'#917ba6',rose:'#b5767c',teal:'#719b98',slate:'#8190a4',grid:'#dfe4e8',muted:'#74808d',text:'#35404d',selection:'#eef1f4',goodBg:'#eaf2ed',badBg:'#f7e9e9',good:'#4d8069',bad:'#b36368',norm:'#93784a',bar:'#80a596'});
const palette=['#16834a','#c53b55','#087f91','#a56b12','#b56a20','#8850b0','#2166b4'];
const months=['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'];
const yearColor=y=>palette[((Number(y)-2026)%palette.length+palette.length)%palette.length];
const svgNode=(tag,attrs={},txt)=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(txt!==undefined)e.textContent=String(txt);return e};
const html=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=String(txt);return e};
const fmt=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:1});
const exact=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:2});
const compact=n=>n>=1000000?fmt(n/1000000)+' млн':n>=1000?fmt(n/1000)+' тыс.':fmt(n);
function scale(max,min=1){const m=Math.max(min,max,1),raw=Math.max(1,m/5),power=10**Math.floor(Math.log10(raw)),step=([1,2,2.5,5,10].find(x=>x>=raw/power)||10)*power;return {step,upper:Math.ceil(m/step)*step}}
const value=p=>typeof p==='number'&&Number.isFinite(p)?p:p&&typeof p.value==='number'&&Number.isFinite(p.value)?p.value:null;
let activeTip=null;
document.addEventListener('pointerdown',e=>{if(activeTip&&(!activeTip.wrap.isConnected||!activeTip.wrap.contains(e.target)))activeTip.hide()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')activeTip?.hide()});
function makePlot(opts,max){
 const labels=opts.labels,length=Math.max(labels.length,1),desktop=(window.innerWidth||360)>=768;
 const W=desktop?Math.max(640,Math.min(1600,(opts.container?.clientWidth||window.innerWidth||800)-28)):360,H=desktop?Math.max(350,Math.min(440,Math.round((window.innerHeight||720)*.53))):266,L=desktop?67:50,R=desktop?22:13,T=18,B=34,pw=W-L-R,ph=H-T-B,dx=pw/length,x=i=>L+dx*(i+.5);
 const {step,upper}=scale(max,opts.minUpper||1),y=v=>T+ph*(1-v/upper),font=desktop?12:10.5;
 const svg=svgNode('svg',{class:'smb-analytics-svg',viewBox:'0 0 '+W+' '+H,role:opts.onSelect||opts.tooltipRows?'group':'img','aria-label':opts.aria||'График'});svg.style.aspectRatio=W+'/'+H;
 const threshold=opts.threshold;
 if(threshold&&threshold.zones){svg.append(svgNode('rect',{x:L,y:T,width:pw,height:Math.max(0,y(threshold.value)-T),fill:C.goodBg}),svgNode('rect',{x:L,y:y(threshold.value),width:pw,height:Math.max(0,y(0)-y(threshold.value)),fill:C.badBg}))}
 for(let k=0;k<Math.round(upper/step)+1;k++){const v=k*step,yy=y(v);svg.append(svgNode('line',{x1:L,y1:yy,x2:W-R,y2:yy,stroke:C.grid,'stroke-width':1}),svgNode('text',{x:L-6,y:yy+3,'text-anchor':'end',fill:C.muted,'font-size':font},(opts.axisFormat||compact)(v)))}
 if(Number.isInteger(opts.selected)&&opts.selected>=0&&opts.selected<length){svg.append(svgNode('rect',{x:x(opts.selected)-dx/2,y:T,width:dx,height:ph,fill:'#71879a','fill-opacity':'.09',rx:4}),svgNode('line',{x1:x(opts.selected),y1:T,x2:x(opts.selected),y2:T+ph,stroke:'#acb8c3','stroke-dasharray':'3 4'}))}
 function finish(){
  // Draw threshold after the data marks so neither bars nor points obscure it.
  if(threshold){const color=threshold.color||C.norm,yy=y(threshold.value);svg.append(svgNode('line',{x1:L,y1:yy,x2:W-R,y2:yy,stroke:color,'stroke-width':1.5,'stroke-dasharray':'5 4','pointer-events':'none'}));if(threshold.label)svg.append(svgNode('text',{x:W-R-5,y:yy-6,'text-anchor':'end',fill:color,stroke:'#fff','stroke-width':3.5,'stroke-linejoin':'round','paint-order':'stroke fill','font-weight':650,'font-size':font,'pointer-events':'none'},threshold.label))}
  const inspect=typeof opts.tooltipRows==='function',wrap=inspect?html('div','smb-analytics-interactive-plot'):null;
  let popup,guide;const hits=[];
  if(inspect){
   guide=svgNode('line',{x1:0,y1:T,x2:0,y2:T+ph,stroke:'#91a2b2','stroke-width':1.2,'stroke-dasharray':'3 4','pointer-events':'none',visibility:'hidden'});svg.append(guide);
   popup=html('div','smb-analytics-tooltip');popup.hidden=true;popup.setAttribute('role','group');popup.setAttribute('aria-live','polite');wrap.append(svg,popup);
  }
  function hide(){if(!inspect)return;popup.hidden=true;guide.setAttribute('visibility','hidden');hits.forEach(h=>h.setAttribute('aria-expanded','false'));if(activeTip?.wrap===wrap)activeTip=null}
  function show(i){
   if(activeTip?.wrap===wrap&&activeTip.index===i){hide();return}
   activeTip?.hide();const rows=opts.tooltipRows(i),period=opts.accessibleLabels?.[i]||labels[i]||String(i+1);
   const heading=html('strong','smb-analytics-tooltip-heading',period),body=html('div','smb-analytics-tooltip-rows');
   for(const item of rows){
    const row=html('div','smb-analytics-tooltip-row'),name=html('span','smb-analytics-tooltip-label'),dot=html('i','smb-analytics-tooltip-dot');
    dot.style.backgroundColor=item.color||C.green;name.append(dot,html('span','',item.label));const number=item.value==null?'—':(item.formatted??exact(item.value));row.append(name,html('strong','smb-analytics-tooltip-number',number+(item.partial&&item.value!=null?' *':'')));body.append(row);
   }
   popup.replaceChildren(heading,body);
   if(rows.some(r=>r.partial&&r.value!=null))popup.append(html('small','smb-analytics-tooltip-note','* Неполные или уточняемые данные'));
   if(typeof opts.onSelect==='function'){
    const action=html('button','smb-analytics-tooltip-action',opts.selectLabel||'Подробнее');action.type='button';action.addEventListener('click',()=>{hide();opts.onSelect(i)});popup.append(action);
   }
   popup.hidden=false;guide.setAttribute('x1',String(x(i)));guide.setAttribute('x2',String(x(i)));guide.setAttribute('visibility','visible');hits.forEach((h,j)=>h.setAttribute('aria-expanded',String(j===i)));
   const w=wrap.clientWidth||svg.getBoundingClientRect().width,px=x(i)/W*w,pw=popup.offsetWidth,maxLeft=Math.max(4,w-pw-4),preferred=px<w/2?px+8:px-pw-8;popup.style.left=Math.max(4,Math.min(maxLeft,preferred))+'px';
   activeTip={wrap,index:i,hide};
  }
  labels.forEach((label,i)=>{
   const selected=i===opts.selected;if(label)svg.append(svgNode('text',{x:x(i),y:H-13,'text-anchor':'middle','font-size':desktop?13:10,'font-weight':selected?700:400,fill:selected?C.text:(opts.labelColors?.[i]||C.muted)},label));
   if(inspect||opts.onSelect){
    const hit=svgNode('rect',{x:L+dx*i,y:0,width:dx,height:H,fill:'#fff','fill-opacity':0,'pointer-events':'all',class:'smb-analytics-hit',role:'button',tabindex:0,'aria-label':opts.accessibleLabels?.[i]||label||String(i+1)});
    if(inspect)hit.setAttribute('aria-expanded','false');if(Number.isInteger(opts.selected))hit.setAttribute('aria-pressed',String(selected));
    const pick=()=>inspect?show(i):opts.onSelect(i);hit.addEventListener('click',pick);hit.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}});hits.push(hit);svg.append(hit);
   }
  });return wrap||svg
 }
 return {svg,x,y,dx,desktop,font,finish};
}
function line(opts){
 const max=Math.max(1,...opts.series.flatMap(s=>s.values.map(value).filter(v=>v!==null)),opts.threshold?.value||0);
 const tooltipRows=opts.tooltipRows||((i)=>opts.series.map(s=>({label:s.label||'Значение',color:s.values[i]?.pointColor||s.color||C.green,value:value(s.values[i]),partial:s.values[i]?.partial})));
 const p=makePlot({...opts,tooltipRows},max),{svg,x,y}=p;
 for(const s of opts.series){const color=s.color||C.green,arr=s.values;
  for(let i=1;i<arr.length;i++){const a=value(arr[i-1]),b=value(arr[i]);if(a===null||b===null)continue;const path=svgNode('line',{x1:x(i-1),y1:y(a),x2:x(i),y2:y(b),stroke:color,'stroke-width':2.25,'stroke-linecap':'round'});if(arr[i-1]?.partial||arr[i]?.partial)path.setAttribute('stroke-dasharray','4 3');svg.append(path)}
  arr.forEach((point,i)=>{const v=value(point);if(v===null)return;const c=point?.pointColor||color,selected=i===opts.selected,r=selected?4.3:opts.labels.length>18?2.5:3.4;const dot=svgNode('circle',{cx:x(i),cy:y(v),r,fill:point?.partial?'#fff':c,stroke:c,'stroke-width':selected?2:1.4});dot.append(svgNode('title',{},point?.description||((opts.accessibleLabels?.[i]||opts.labels[i]||String(i+1))+' · '+s.label+' — '+fmt(v))));svg.append(dot)})
 }
 return p.finish();
}
function bar(opts){
 const max=Math.max(1,...opts.values.map(value).filter(v=>v!==null)),p=makePlot(opts.onSelect?opts:{...opts,tooltipRows:i=>[{label:opts.valueLabel||'Значение',value:value(opts.values[i]),color:opts.color||C.bar}]},max),{svg,x,y,dx,font}=p;
 opts.values.forEach((point,i)=>{const v=value(point);if(v===null)return;const w=Math.max(3,Math.min(dx*.58,44)),color=i===opts.selected&&opts.selectedColor?opts.selectedColor:(point?.pointColor||opts.color||C.bar),bar=svgNode('rect',{x:x(i)-w/2,y:y(v),width:w,height:Math.max(0,y(0)-y(v)),rx:3,fill:color});bar.append(svgNode('title',{},(opts.accessibleLabels?.[i]||opts.labels[i])+': '+fmt(v)));svg.append(bar);if(opts.showValues!==false)svg.append(svgNode('text',{x:x(i),y:y(v)-6,'text-anchor':'middle','font-size':font,'font-weight':600,fill:C.text},fmt(v)))});
 return p.finish();
}
const fullMonths=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const partialNote='Пунктир и пустая точка — неполный период.';
function section(title='',extra=''){const c=html('section',('smb-analytics-card '+extra).trim());if(title)c.append(html('h2','smb-analytics-title',title));return c}
function chips(items){const row=html('div','smb-analytics-series-controls');for(const item of items){const interactive=typeof item.onPick==='function',x=html(interactive?'button':'span','smb-analytics-series-chip'),d=html('i','smb-analytics-series-dot');x.style.setProperty('--series-color',item.color||C.green);if(interactive){x.type='button';x.setAttribute('aria-pressed',String(item.selected!==false));x.onclick=item.onPick}else x.setAttribute('data-static','true');x.append(d,html('span','',item.label));row.append(x)}return row}
function yearChoices(years,year,onYear){return chips(years.map(y=>({label:String(y),color:yearColor(y),selected:year==='all'||String(y)===String(year),onPick:()=>onYear(String(y)===String(year)?'all':String(y))})))}
function legend(series){return chips(series)}
function chartCard({title,extra='',controls,chart,note}){const c=section(title,('smb-analytics-chart-card '+extra).trim());if(controls)c.append(controls);if(chart)c.append(chart);if(note)c.append(html('p','smb-analytics-note',note));return c}
function periodFilters({years,year,month,onYear,onMonth,extra=''}){const c=section('',('smb-analytics-period '+extra).trim());function select(label,options,current,change){const box=html('label','smb-analytics-filter');box.append(html('span','',label));const s=html('select');s.setAttribute('aria-label',label);for(const [v,t] of options){const o=html('option','',t);o.value=v;s.append(o)}s.value=String(current);s.onchange=()=>change(s.value);box.append(s);return box}c.append(select('Год',[['all','Все годы'],...years.slice().reverse().map(y=>[String(y),String(y)])],year,onYear),select('Месяц',[['all','Все месяцы'],...fullMonths.map((m,i)=>[String(i+1).padStart(2,'0'),m])],month,onMonth));return c}
function metric(label,value,sub){const m=html('div','smb-analytics-kpi');m.append(html('small','',label),html('strong','',value));if(sub)m.append(html('span','',sub));return m}
function metrics(items){const g=html('div','smb-analytics-kpis');g.setAttribute('data-count',String(items.length));g.append(...items);return g}
function ranking({title,extra='',items=[],note,empty='Нет данных за выбранный период',entity='№',container}){
 const sorted=items.slice().sort((a,b)=>Number(a.label)-Number(b.label)),known=sorted.filter(t=>typeof t.value==='number'&&Number.isFinite(t.value));
 if(!known.length)return chartCard({title,extra,chart:html('div','smb-analytics-empty',empty),note});
 const leader=known.reduce((best,t)=>t.value>best.value?t:best,known[0]);let selected=sorted.indexOf(leader);
 const detail=html('div','smb-analytics-popularity-detail'),holder=html('div','smb-analytics-popularity-plot'),tone={blue:'#476784',green:'#50744e',rose:'#9a6257'};
 detail.setAttribute('aria-live','polite');
 function draw(){
  const t=sorted[selected],left=html('strong','smb-analytics-popularity-label',entity+' '+t.label),right=html('div','smb-analytics-popularity-value');right.append(html('strong','',t.primary??'—'));if(t.secondary)right.append(html('small','',t.secondary));detail.replaceChildren(left,right);
  holder.replaceChildren(bar({labels:sorted.map(x=>String(x.label)),labelColors:sorted.map(x=>x.value==null?'#a8afb6':tone[x.tone]||C.muted),values:sorted.map(x=>x.value),color:C.bar,selectedColor:C.green,selected,showValues:false,container,aria:title,accessibleLabels:sorted.map(x=>entity+' '+x.label+' · '+(x.primary??'Нет данных')+(x.secondary?' · '+x.secondary:'')),onSelect:i=>{selected=i;draw()}}));
 }
 draw();return chartCard({title,extra,controls:detail,chart:holder,note});
}
window.smbAnalytics=Object.freeze({colors:C,yearColor,months,fullMonths,partialNote,compact,scale,line,bar,legend,section,chips,yearChoices,chartCard,periodFilters,metric,metrics,ranking});
})();