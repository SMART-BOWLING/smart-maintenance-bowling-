/* Temporary read-only live view. No reservation database writes or local persistence. */
(()=>{'use strict';
const $=id=>document.getElementById(id),host=$('reserveHost'),refresh=$('reserveRefreshButton'),statsButton=$('reserveStatsButton'),crumbs=$('reserveCrumbs'),title=$('pageTitle'),N=12,OPEN=660,CLOSE=1320,STEP=15;
const ICON={close:'<path d="m6 6 12 12M18 6 6 18"/>',left:'<path d="m15 18-6-6 6-6"/>',right:'<path d="m9 18 6-6-6-6"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7"/>',check:'<path d="m5 12 4 4L19 6"/>'};
const node=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=String(txt);return el};
const btn=(cls,label,fn,icon)=>{const b=node('button',cls,icon?undefined:label);b.type='button';b.onclick=fn;if(icon){b.setAttribute('aria-label',label);b.title=label;b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICON[icon]+'</svg>'}return b};
const today=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day};
const fmt=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const isoDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d),dayLabel=d=>d.split('-').reverse().join('.');
const statusLabels={pending:'Ждём гостя',visited:'Пришёл',missed:'Не пришёл'};

const API='https://gntmfiuqvjyfhgjrqxim.supabase.co/functions/v1/smb-billiards-bookings',KEY='sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd';
let visible=false,view='bookings',identity='',date=today(),bookings=[],activeTable=null,start=null,modal=null,notice='',loading=false,generation=0,aborter=null;
function stop(){generation++;aborter?.abort();aborter=null;loading=false}
function reset(){stop();date=today();bookings=[];activeTable=start=null;notice='';refresh.disabled=false}
function selectTable(tableNumber){if(loading)return;activeTable=tableNumber;start=null;draw(true)}
function selectTime(time){if(loading)return;start=time;draw(true)}
function chooseCell(t,time,items){if(loading)return;if(items.length){openDetails(items);return}activeTable=t;start=time;draw(true)}
function dateChange(next){if(!isoDate(next)||next===date)return;date=next;activeTable=start=null;bookings=[];loadDate(false)}
function dayShift(delta){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+delta);dateChange(d.toISOString().slice(0,10))}
async function loadDate(keepScroll=false){
 if(!visible||!identity)return;stop();const id=generation,requested=date,who=identity;aborter=new AbortController();const signal=aborter.signal;loading=true;notice='';draw(keepScroll);
 try{const token=await window.smbProfiles.personalToken();if(signal.aborted||id!==generation)return;const res=await fetch(API,{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action:'get',date:requested}),signal,cache:'no-store'});const data=await res.json().catch(()=>null);
 if(!res.ok||!Array.isArray(data?.bookings))throw Error(data?.error||'Не удалось получить брони.');
 if(!visible||id!==generation||date!==requested||identity!==who)return;
 bookings=data.bookings.filter(b=>b.date===requested).sort((a,b)=>a.table-b.table||a.start-b.start||a.id-b.id);if(data.ignored)notice='Есть записи вне интервала расписания: '+data.ignored+'.';
 }catch(e){if(signal.aborted||id!==generation)return;notice=e.message||'Не удалось получить брони.'}
 finally{if(visible&&id===generation&&identity===who){loading=false;draw(keepScroll)}}
}
function draw(keepScroll=false){
 if(!visible)return;const page=host.querySelector('.reserve-page-scroll')?.scrollTop||0;host.replaceChildren();refresh.disabled=loading;host.classList.toggle('reserve-loading',loading);const scroll=node('div','reserve-page-scroll'),wrap=node('div','reserve-wrap');scroll.append(wrap);
 const controls=node('section','reserve-card reserve-toolbar'),dateRow=node('div','reserve-date-row'),input=node('input','reserve-date');input.type='date';input.value=date;input.setAttribute('aria-label','Дата бронирования');input.onchange=()=>dateChange(input.value);
 const dateField=node('label','reserve-date-field');dateField.append(node('span','reserve-date-text',dayLabel(date)),input);dateRow.append(btn('reserve-icon','Предыдущий день',()=>dayShift(-1),'left'),dateField,btn('reserve-icon','Следующий день',()=>dayShift(1),'right'));controls.append(dateRow);wrap.append(controls);
 const schedule=node('section','reserve-card reserve-schedule');schedule.setAttribute('aria-busy',String(loading));const alert=node('div','reserve-notice'+(notice?' reserve-alert':''),notice);alert.setAttribute('role','status');schedule.append(alert);
 const scroller=node('div','reserve-grid-scroll'),table=node('table','reserve-grid');table.setAttribute('aria-label','Брони 12 бильярдных столов, только просмотр');const colgroup=node('colgroup');colgroup.append(node('col','reserve-time-width'));for(let i=1;i<=N;i++)colgroup.append(node('col'));table.append(colgroup);
 const thead=node('thead'),heading=node('tr'),timeHead=node('th','reserve-time-col','Время');timeHead.scope='col';heading.append(timeHead);for(let i=1;i<=N;i++){const th=node('th','reserve-group-'+(i===4?'green':i<=6?'blue':'rose'));th.scope='col';const b=btn('reserve-table-head'+(i===activeTable?' active':''),String(i),()=>selectTable(i));b.setAttribute('aria-label','Выбрать стол '+i);b.setAttribute('aria-pressed',String(i===activeTable));th.append(b);heading.append(th)}thead.append(heading);table.append(thead);
 const times=Array.from({length:(CLOSE-OPEN)/STEP+1},(_,i)=>OPEN+i*STEP),daily=bookings.filter(b=>b.date===date),byLane=Array.from({length:N},(_,i)=>times.map(time=>daily.filter(b=>b.table===i+1&&b.start<=time&&time<b.end))),key=items=>items.map(b=>b.id).join(','),tbody=node('tbody');
 for(let i=0;i<times.length;i++){const time=times[i],tr=node('tr',(time%60===0?'reserve-hour ':'')+(start===time?'reserve-active-time':'')),th=node('th','reserve-time-col');th.scope='row';th.append(btn('reserve-time-btn',fmt(time),()=>selectTime(time)));tr.append(th);
  for(let t=1;t<=N;t++){
   const lane=byLane[t-1],items=lane[i],occupied=items.length>0,chosen=t===activeTable&&time===start;
   if(occupied&&i>0&&key(items)===key(lane[i-1]))continue;
   const td=node('td','reserve-slot'+(t===activeTable?' active-column':'')+(time===CLOSE?' reserve-end':'')+(occupied?' reserve-occupied':''));
   if(occupied){let n=i+1;while(n<times.length&&key(items)===key(lane[n]))n++;td.rowSpan=n-i}
   const cls=occupied?(items.length>1?' overlap':' '+items[0].status):chosen?' start':'',b=btn('reserve-slot-btn'+cls,'',()=>chooseCell(t,time,items));
   const detail=items.length>1?' · '+items.length+' пересекающихся броней':occupied?' · '+statusLabels[items[0].status]:' · свободен';
   b.setAttribute('aria-label','Стол '+t+' · '+fmt(time)+detail);
   if(occupied)b.title=items.length>1?'Пересечение броней':fmt(items[0].start)+'–'+fmt(items[0].end);
   if(items.length>1)b.append(node('span','reserve-overlap-count',items.length));else if(chosen)b.append(node('span','reserve-slot-dot'));
   td.append(b);tr.append(td)
  }tbody.append(tr)
 }table.append(tbody);scroller.append(table);schedule.append(scroller);wrap.append(schedule);host.append(scroll);scroll.scrollTop=keepScroll?page:0
}
function closeModal(){if(!modal)return;const d=modal;modal=null;if(d.open)d.close();d.remove()}
function openDetails(items){
 closeModal();const d=node('dialog','reserve-dialog'),head=node('header','reserve-dialog-head'),body=node('div','reserve-dialog-body');d.setAttribute('aria-label','Бронирование');head.append(btn('reserve-icon','Закрыть',closeModal,'close'),node('strong','',items.length>1?'Пересечение броней':'Бронирование'));d.append(head,body);
 const form=node('div','reserve-form');function info(label,text){const field=node('div','reserve-field',label);field.append(node('div','reserve-read-value',text||'—'));return field}
 for(const b of items){const card=node('section','reserve-read-card');card.append(info('Стол','Стол '+b.table),info('Дата',dayLabel(b.date)));const pair=node('div','reserve-field-pair');pair.append(info('Начало',fmt(b.start)),info('Окончание',fmt(b.end)));card.append(pair,info('Имя',b.name),info('Телефон',b.phone),info('Комментарий',b.comment));const status=node('div','reserve-field','Статус посещения');status.append(node('div','reserve-read-status '+b.status,statusLabels[b.status]||'Ждём гостя'));card.append(status);form.append(card)}
 body.append(form);document.body.append(d);modal=d;d.addEventListener('cancel',e=>{e.preventDefault();closeModal()});d.showModal()
}
function header(){const stats=visible&&view==='stats';crumbs.hidden=!stats;if(visible)title.hidden=stats;const label=stats?'Брони':'Статистика';if(statsButton.title!==label){statsButton.title=label;statsButton.setAttribute('aria-label',label);statsButton.innerHTML=stats?"<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 9h18M3 15h18\"/></svg>":"<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M3 19V5m0 14h18M6 14l5-5 4 4 5-7\"/></svg>"}refresh.title=stats?'Обновить статистику':'Обновить брони';refresh.setAttribute('aria-label',refresh.title)}
function goStats(){if(!visible||view==='stats')return;stop();closeModal();view='stats';header();window.smbReserveStats.open(host,refresh)}
function goBookings(){if(!visible||view!=='stats')return;window.smbReserveStats.close();view='bookings';header();loadDate(false)}
function sync(account,on){const owner=!!account?.login&&!!account.profile?.owner&&account.profile.enabled,who=owner?String(account.login):'';if(who!==identity){identity=who;closeModal();window.smbReserveStats.close();reset();visible=false;view='bookings'}if(!owner||!on){if(visible){closeModal();stop();window.smbReserveStats.close();bookings=[]}visible=false;view='bookings';crumbs.hidden=true;return}if(!visible){visible=true;view='bookings';header();loadDate(false)}else{if(view==='stats'&&crumbs.hidden)header();else if(view==='bookings'&&title.hidden)header();if(view==='stats'&&!title.hidden)title.hidden=true}}
statsButton.onclick=()=>view==='stats'?goBookings():goStats();$('reserveBackToBookings').onclick=goBookings;refresh.onclick=()=>view==='stats'?window.smbReserveStats.refresh():loadDate(true);
window.smbReserveDemo={sync};
})();