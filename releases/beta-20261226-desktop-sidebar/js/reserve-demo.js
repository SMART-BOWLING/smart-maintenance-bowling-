/* Owner-only billiard reservations stored in Supabase. */
(()=>{'use strict';
const $=id=>document.getElementById(id),host=$('reserveHost'),refresh=$('reserveRefreshButton'),statsButton=$('reserveStatsButton'),crumbs=$('reserveCrumbs'),title=$('pageTitle'),dateControl=$('reserveDateControl'),dateInput=$('reserveHeaderDateInput'),dateText=$('reserveHeaderDateText'),N=12,OPEN=660,CLOSE=1320,STEP=15;
const ICON={close:'<path d="m6 6 12 12M18 6 6 18"/>',left:'<path d="m15 18-6-6 6-6"/>',right:'<path d="m9 18 6-6-6-6"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7"/>',check:'<path d="m5 12 4 4L19 6"/>'};
const node=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=String(txt);return el};
const btn=(cls,label,fn,icon)=>{const b=node('button',cls,icon?undefined:label);b.type='button';b.onclick=fn;if(icon){b.setAttribute('aria-label',label);b.title=label;b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICON[icon]+'</svg>'}return b};
const today=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day};
const fmt=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const isoDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d),dayLabel=d=>d.split('-').reverse().join('.');
const can=k=>!!window.siteCan?.('reserve.'+k);
const statusLabels={pending:'Ждём гостя',visited:'Пришёл',missed:'Не пришёл'};
const desktopBoard=window.matchMedia('(min-width: 1100px), (min-width: 768px) and (hover: hover) and (pointer: fine)');

const API='https://gntmfiuqvjyfhgjrqxim.supabase.co/functions/v1/smb-billiards-bookings',KEY='sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd';
let visible=false,view='bookings',identity='',date=today(),bookings=[],drafts=[],draftId=0,activeTable=null,start=null,modal=null,notice='',loading=false,generation=0,aborter=null,saving=false;
function stop(){generation++;aborter?.abort();aborter=null;loading=false}
function reset(){stop();date=today();bookings=[];drafts=[];draftId=0;activeTable=start=null;notice='';refresh.disabled=false}
const overlaps=(a,b)=>a.date===b.date&&a.table===b.table&&a.start<b.end&&b.start<a.end;
function say(message){notice=message;const el=$('reserveNotice');if(el){el.textContent=message;el.classList.toggle('reserve-alert',!!message)}}
function selectTable(tableNumber){if(loading||saving||!can('create'))return;activeTable=tableNumber;start=null;notice='';draw(true)}
function selectTime(time,tableNumber=activeTable){
 if(loading||saving||!can('create'))return;if(!tableNumber){say('Сначала выберите стол.');return}
 if(activeTable!==tableNumber){activeTable=tableNumber;start=null}
 if(start===null){if(time>=CLOSE){say('Выберите время начала до 22:00.');return}
  const saved=bookings.filter(b=>b.date===date&&b.table===tableNumber&&b.start<=time&&time<b.end);if(saved.length){openDetails(saved);return}
  const draft=drafts.find(b=>b.date===date&&b.table===tableNumber&&b.start<=time&&time<b.end);if(draft){removeDraft(draft.id);return}
  start=time;notice='';draw(true);return
 }
 if(time<=start){say('Выберите время окончания позже начала.');return}
 const range={date,table:tableNumber,start,end:time,id:'draft-'+(++draftId),draft:true};
 if(bookings.some(b=>overlaps(range,b))||drafts.some(b=>overlaps(range,b))){say('Этот интервал пересекается с другой бронью.');return}
 if(drafts.length>=128){say('Сохраните выбранные интервалы, чтобы добавить следующие.');return}
 drafts.push(range);activeTable=start=null;notice='';draw(true)
}
function removeDraft(id){drafts=drafts.filter(d=>d.id!==id);notice='';draw(true)}
function chooseCell(t,time,items){if(loading||saving)return;if(start!==null&&activeTable===t){selectTime(time,t);return}const saved=items.filter(b=>!b.draft);if(saved.length){openDetails(saved);return}if(items.length){removeDraft(items[0].id);return}selectTime(time,t)}
function newBooking(){if(loading||saving||!visible||view!=='bookings'||!can('create'))return;if(drafts.length){openBatch();return}const s=start!==null&&start<CLOSE?start:OPEN;openForm({table:activeTable||1,date,start:s,end:Math.min(s+60,CLOSE)})}
function dateChange(next){if(!isoDate(next)||next===date)return;date=next;activeTable=start=null;drafts=[];bookings=[];loadDate(false)}
function updateDateControl(){dateControl.hidden=!visible||view!=='bookings';if(dateControl.hidden)return;dateInput.value=date;dateText.textContent=dayLabel(date);dateInput.disabled=saving;}
dateInput.addEventListener('click',()=>{try{dateInput.showPicker?.()}catch{}});
dateInput.onchange=()=>{if(visible&&view==='bookings'&&!saving)dateChange(dateInput.value);updateDateControl()};
async function loadDate(keepScroll=false){
 if(!visible||!identity)return;stop();const id=generation,requested=date,who=identity;aborter=new AbortController();const signal=aborter.signal;loading=true;notice='';draw(keepScroll);
 try{const token=await window.smbProfiles.personalToken();if(signal.aborted||id!==generation)return;const res=await fetch(API,{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action:'get',date:requested}),signal,cache:'no-store'});const data=await res.json().catch(()=>null);
 if(!res.ok||!Array.isArray(data?.bookings))throw Error(data?.error||'Не удалось получить брони.');
 if(!visible||id!==generation||date!==requested||identity!==who)return;
 bookings=data.bookings.filter(b=>b.date===requested).sort((a,b)=>a.table-b.table||a.start-b.start||String(a.id).localeCompare(String(b.id)));if(data.ignored)notice='Есть записи вне интервала расписания: '+data.ignored+'.';if(drafts.some(d=>bookings.some(b=>overlaps(d,b))))notice='Один из выбранных интервалов уже занят. Уберите его из списка.';
 }catch(e){if(signal.aborted||id!==generation)return;notice=e.message||'Не удалось получить брони.'}
 finally{if(visible&&id===generation&&identity===who){loading=false;draw(keepScroll)}}
}
function draw(keepScroll=false){
 if(!visible)return;updateDateControl();const page=host.querySelector('.reserve-page-scroll')?.scrollTop||0,gridX=host.querySelector('.reserve-grid-scroll')?.scrollLeft||0,horizontal=desktopBoard.matches;host.replaceChildren();refresh.disabled=loading;host.classList.toggle('reserve-loading',loading);const scroll=node('div','reserve-page-scroll'),wrap=node('div','reserve-wrap'+(horizontal?' reserve-desktop-board':''));scroll.append(wrap);
 const schedule=node('section','reserve-card reserve-schedule');schedule.setAttribute('aria-busy',String(loading));const alert=node('div','reserve-notice'+(notice?' reserve-alert':''),notice);alert.id='reserveNotice';alert.setAttribute('role','status');schedule.append(alert);
 const scroller=node('div','reserve-grid-scroll'),table=node('table','reserve-grid'+(horizontal?' reserve-grid-horizontal':''));table.setAttribute('aria-label','Брони 12 бильярдных столов');const colgroup=node('colgroup');
 const times=Array.from({length:(CLOSE-OPEN)/STEP+1},(_,i)=>OPEN+i*STEP),daily=bookings.filter(b=>b.date===date),byLane=Array.from({length:N},(_,i)=>times.map(time=>{const saved=daily.filter(b=>b.table===i+1&&b.start<=time&&time<b.end);return saved.length?saved:drafts.filter(b=>b.date===date&&b.table===i+1&&b.start<=time&&time<b.end)})),key=items=>items.map(b=>b.id).join(','),tbody=node('tbody'),thead=node('thead');
 function tableHead(t,axis){const th=node('th','reserve-group-'+(t===4?'green':t<=6?'blue':'rose')+(axis?' reserve-table-col':''));th.scope=axis?'row':'col';const b=btn('reserve-table-head'+(t===activeTable?' active':''),String(t),()=>selectTable(t));b.setAttribute('aria-label','Выбрать стол '+t);b.setAttribute('aria-pressed',String(t===activeTable));th.append(b);return th}
 function slot(t,i){
  const time=times[i],lane=byLane[t-1],items=lane[i],occupied=items.length>0,chosen=t===activeTable&&time===start;
  if(occupied&&i>0&&key(items)===key(lane[i-1]))return null;
  const td=node('td','reserve-slot'+(t===activeTable?(horizontal?' active-table':' active-column'):'')+(horizontal&&time===start?' active-time':'')+(horizontal&&time%60===0?' reserve-hour-col':'')+(time===CLOSE?' reserve-end':'')+(occupied?' reserve-occupied':''));
  if(occupied){let n=i+1;while(n<times.length&&key(items)===key(lane[n]))n++;if(horizontal)td.colSpan=n-i;else td.rowSpan=n-i}
  const cls=occupied?(items.length>1?' overlap':items[0].draft?' draft':' '+items[0].status):chosen?' start':'',b=btn('reserve-slot-btn'+cls,'',()=>chooseCell(t,time,items));
  const detail=items.length>1?' · '+items.length+' пересекающихся броней':occupied?(items[0].draft?' · выбранный интервал':' · '+statusLabels[items[0].status]):' · свободен';
  b.setAttribute('aria-label','Стол '+t+' · '+fmt(time)+detail);
  if(occupied)b.title=items.length>1?'Пересечение броней':(items[0].draft?'Выбрано · ':'')+fmt(items[0].start)+'–'+fmt(items[0].end);else b.title='Стол '+t+' · '+fmt(time);
  if(items.length>1)b.append(node('span','reserve-overlap-count',items.length));else if(chosen)b.append(node('span','reserve-slot-dot'));
  td.append(b);return td
 }
 if(horizontal){
  colgroup.append(node('col','reserve-table-width'));for(const time of times)colgroup.append(node('col',time===CLOSE?'reserve-close-width':''));table.append(colgroup);
  const hours=node('tr','reserve-hour-header'),quarters=node('tr','reserve-quarter-header'),corner=node('th','reserve-table-col','Стол');corner.scope='col';corner.rowSpan=2;hours.append(corner);
  for(let time=OPEN;time<=CLOSE;time+=60){const th=node('th','reserve-hour-col',fmt(time));th.colSpan=time===CLOSE?1:60/STEP;th.scope='colgroup';if(start!==null&&Math.floor(start/60)===Math.floor(time/60))th.classList.add('reserve-active-hour');hours.append(th)}
  for(const time of times){const th=node('th','reserve-quarter-col'+(time%60===0?' reserve-hour-col':'')+(time===start?' reserve-active-quarter':''));th.scope='col';const b=btn('reserve-time-btn',String(time%60).padStart(2,'0'),()=>selectTime(time));b.title=fmt(time);b.setAttribute('aria-label',fmt(time));th.append(b);quarters.append(th)}
  thead.append(hours,quarters);table.append(thead);
  for(let t=1;t<=N;t++){const tr=node('tr',t===activeTable?'reserve-active-table':'');tr.append(tableHead(t,true));for(let i=0;i<times.length;i++){const td=slot(t,i);if(td)tr.append(td)}tbody.append(tr)}
 }else{
  colgroup.append(node('col','reserve-time-width'));for(let i=1;i<=N;i++)colgroup.append(node('col'));table.append(colgroup);
  const heading=node('tr'),timeHead=node('th','reserve-time-col','Время');timeHead.scope='col';heading.append(timeHead);for(let t=1;t<=N;t++)heading.append(tableHead(t,false));thead.append(heading);table.append(thead);
  for(let i=0;i<times.length;i++){const time=times[i],tr=node('tr',(time%60===0?'reserve-hour ':'')+(start===time?'reserve-active-time':'')),th=node('th','reserve-time-col');th.scope='row';th.append(btn('reserve-time-btn',fmt(time),()=>selectTime(time)));tr.append(th);for(let t=1;t<=N;t++){const td=slot(t,i);if(td)tr.append(td)}tbody.append(tr)}
 }
 table.append(tbody);scroller.append(table);
 // The horizontal grid must never capture vertical mouse-wheel scrolling.
 if(horizontal)scroller.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY)||scroll.scrollHeight<=scroll.clientHeight)return;
  const scale=e.deltaMode===1?16:e.deltaMode===2?scroll.clientHeight:1;
  if(!e.cancelable)return;e.preventDefault();scroll.scrollTop+=e.deltaY*scale;
 },{passive:false});
 schedule.append(scroller);wrap.append(schedule);if(drafts.length){const selected=node('section','reserve-card reserve-selection');for(const d of drafts){const row=node('div','reserve-selection-row'+(bookings.some(b=>overlaps(d,b))?' reserve-selection-conflict':''));row.append(node('strong','','Стол '+d.table),node('span','',fmt(d.start)+' – '+fmt(d.end)),btn('reserve-icon reserve-remove','Убрать интервал',()=>removeDraft(d.id),'close'));selected.append(row)}wrap.append(selected)}
 host.append(scroll);if(!loading&&can('create')){const bar=node('div','reserve-bottom-bar');if(activeTable!==null)bar.append(btn('reserve-icon reserve-clear','Сбросить выбор',()=>{activeTable=start=null;notice='';draw(true)},'close'));bar.append(btn('reserve-primary',drafts.length?'Забронировать ('+drafts.length+')':'Забронировать',newBooking));host.append(bar)}scroll.scrollTop=keepScroll?page:0;if(horizontal)scroller.scrollLeft=keepScroll?gridX:0
}
function closeModal(force=false){if(!modal||saving&&!force)return;const d=modal;modal=null;if(d.open)d.close();d.remove()}
function dialog(label){closeModal();const d=node('dialog','reserve-dialog'),head=node('header','reserve-dialog-head'),body=node('div','reserve-dialog-body');d.setAttribute('aria-label',label);head.append(btn('reserve-icon','Закрыть',()=>closeModal(),'close'),node('strong','',label));d.append(head,body);document.body.append(d);modal=d;d.addEventListener('cancel',e=>{e.preventDefault();closeModal()});return{d,head,body}}
function openDetails(items){if(saving)return;if(items.length===1){openForm(items[0]);return}const {d,body}=dialog('Пересечение броней'),form=node('div','reserve-form');for(const b of items){const label='Стол '+b.table+' · '+fmt(b.start)+'–'+fmt(b.end)+' · '+(b.name||'Гость');form.append(btn('reserve-primary',label,()=>openForm(b)))}body.append(form);d.showModal()}
async function mutate(payload,origin,error,form){const right=payload.action==='cancel'?'delete':payload.action==='update'?'edit':'create';if(saving||!visible||modal!==origin||!can(right))return;const who=identity;saving=true;error.textContent='';const fields=[...form.querySelectorAll('button,input,select,textarea'),...origin.querySelectorAll('.reserve-dialog-head button')];const disabled=fields.map(x=>x.disabled);fields.forEach(x=>x.disabled=true);try{const token=await window.smbProfiles.personalToken();if(!visible||identity!==who||modal!==origin)return;const r=await fetch(API,{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store'}),j=await r.json().catch(()=>null);if(!r.ok||!(j?.booking||(Array.isArray(j?.bookings)&&j.bookings.length)))throw Error(j?.error||'Не удалось сохранить бронь.');if(visible&&identity===who&&modal===origin){date=(j.booking||j.bookings[0]).date;if(payload.action==='create_batch')drafts=[];activeTable=start=null;bookings=[];closeModal(true);loadDate(true)}}catch(e){if(modal===origin)error.textContent=e.message||'Не удалось сохранить бронь.'}finally{saving=false;if(modal===origin){fields.forEach((x,i)=>x.disabled=disabled[i])}}}
function openBatch(){if(saving||!drafts.length||!can('create'))return;const chosen=drafts.map(({date,table,start,end})=>({date,table,start,end}));const {d,body}=dialog('Новое бронирование'),form=node('form','reserve-form'),error=node('p','reserve-form-error'),list=node('div','reserve-form-batch');error.setAttribute('role','alert');for(const r of chosen)list.append(node('p','','Стол '+r.table+' · '+fmt(r.start)+' – '+fmt(r.end)));function field(label,control){const f=node('label','reserve-field');f.append(node('span','',label),control);return f}const name=node('input'),phone=node('input'),comment=node('textarea');name.type='text';name.placeholder='Имя гостя';name.required=true;name.maxLength=200;phone.type='tel';phone.placeholder='Телефон';phone.maxLength=80;comment.placeholder='Комментарий';comment.maxLength=4000;const save=node('button','reserve-primary','Забронировать ('+chosen.length+')');save.type='submit';form.append(list,field('Имя',name),field('Телефон (необязательно)',phone),field('Комментарий',comment),error,save);form.onsubmit=e=>{e.preventDefault();if(!name.value.trim()){error.textContent='Укажите имя гостя.';return}if(chosen.some(r=>bookings.some(b=>overlaps(r,b)))){error.textContent='Один из выбранных интервалов уже занят.';return}mutate({action:'create_batch',ranges:chosen,name:name.value,phone:phone.value,comment:comment.value,status:'pending'},d,error,form)};body.append(form);d.showModal()}
function openForm(b){if(saving||!b.id&&!can('create'))return;const editing=!!b.id,write=can(editing?'edit':'create'),{d,head,body}=dialog(editing?'Бронирование':'Новое бронирование'),form=node('form','reserve-form');let status=b.status||'pending';const error=node('p','reserve-form-error');error.setAttribute('role','alert');
 function field(label,control){const f=node('label','reserve-field');f.append(node('span','',label),control);return f}
 function select(values,val){const s=node('select');for(const [v,l] of values){const o=node('option','',l);o.value=String(v);s.append(o)}s.value=String(val);return s}
 function input(type,val,placeholder,max){const i=node('input');i.type=type;i.value=val||'';i.placeholder=placeholder;i.maxLength=max;return i}
 const table=select(Array.from({length:N},(_,i)=>[i+1,'Стол '+(i+1)]),b.table),day=node('input','reserve-date');day.type='date';day.value=b.date;day.required=true;day.setAttribute('aria-label','Дата');const dayField=node('div','reserve-date-field reserve-form-date'),dayText=node('span','reserve-date-text',dayLabel(b.date));dayField.append(dayText,day);day.onchange=()=>{if(isoDate(day.value))dayText.textContent=dayLabel(day.value)};
 const times=Array.from({length:(CLOSE-OPEN)/STEP+1},(_,i)=>[OPEN+i*STEP,fmt(OPEN+i*STEP)]),from=select(times.slice(0,-1),b.start),to=select(times.slice(1),b.end),pair=node('div','reserve-field-pair');pair.append(field('Начало',from),field('Окончание',to));from.onchange=()=>{if(+to.value<=+from.value)to.value=String(Math.min(+from.value+60,CLOSE))};
 const name=input('text',b.name,'Имя гостя',200);name.required=true;const phone=input('tel',b.phone,'Телефон',80),comment=node('textarea');comment.value=b.comment||'';comment.placeholder='Комментарий';comment.maxLength=4000;
 const statuses=node('div','reserve-status-switch');for(const [k,label] of Object.entries(statusLabels)){const button=btn('reserve-status-btn '+k+(status===k?' selected':''),label,()=>{status=k;for(const child of statuses.children){child.classList.toggle('selected',child.dataset.status===k);child.setAttribute('aria-pressed',String(child.dataset.status===k))}});button.dataset.status=k;button.setAttribute('aria-pressed',String(status===k));statuses.append(button)}
 const statusField=node('div','reserve-field');statusField.append(node('span','','Статус посещения'),statuses);
 const save=node('button','reserve-primary','Сохранить');save.type='submit';form.append(field('Стол',table),field('Дата',dayField),pair,field('Имя',name),field('Телефон (необязательно)',phone),field('Комментарий',comment),statusField,error);if(write)form.append(save);else for(const f of form.querySelectorAll('input,select,textarea,button'))f.disabled=true;
 form.onsubmit=e=>{e.preventDefault();if(!write)return;if(!name.value.trim()){error.textContent='Укажите имя гостя.';return}if(!isoDate(day.value)||+from.value>=+to.value){error.textContent='Окончание должно быть позже начала.';return}mutate({action:editing?'update':'create',...(editing?{id:b.id,updated_at:b.updated_at}:{}),table:+table.value,date:day.value,start:+from.value,end:+to.value,name:name.value,phone:phone.value,comment:comment.value,status},d,error,form)};
 if(editing&&can('delete'))head.append(btn('reserve-icon reserve-delete','Отменить бронь',()=>{if(!saving&&confirm('Отменить эту бронь? Стол станет свободным.'))mutate({action:'cancel',id:b.id,updated_at:b.updated_at},d,error,form)},'trash'));
 body.append(form);d.showModal()
}
function header(){updateDateControl();const stats=visible&&view==='stats';statsButton.hidden=!visible||!can('analytics');crumbs.hidden=!stats;if(visible)title.hidden=stats;const label=stats?'Брони':'Статистика';if(statsButton.title!==label){statsButton.title=label;statsButton.setAttribute('aria-label',label);statsButton.innerHTML=stats?"<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 9h18M3 15h18\"/></svg>":"<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M3 19V5m0 14h18M6 14l5-5 4 4 5-7\"/></svg>"}refresh.title=stats?'Обновить статистику':'Обновить брони';refresh.setAttribute('aria-label',refresh.title)}
function goStats(){if(!visible||view==='stats'||saving||!can('analytics'))return;stop();closeModal();view='stats';header();window.smbReserveStats.open(host,refresh)}
function goBookings(){if(!visible||view!=='stats')return;window.smbReserveStats.close();view='bookings';header();loadDate(false)}
function sync(account,on){const owner=!!account?.login&&account.profile?.enabled===true&&(account.profile.owner||account.profile.permissions.includes('reserve.read')&&account.clubs?.find(c=>c.id===account.active)?.name==='LUCKY STRIKE KH'),who=owner?String(account.login)+'|'+['create','edit','delete','analytics'].map(k=>Number(can(k))).join(''):'';if(who!==identity){pendingStatsMemory=null;identity=who;closeModal(true);window.smbReserveStats.close();reset();visible=false;view='bookings'}if(!owner||!on){pendingStatsMemory=null;if(visible){closeModal(true);stop();window.smbReserveStats.close();bookings=[];drafts=[];activeTable=start=null;notice=''}visible=false;view='bookings';updateDateControl();crumbs.hidden=true;statsButton.hidden=true;return}if(!visible){visible=true;view='bookings';header();loadDate(false)}else{if(view==='stats'&&crumbs.hidden)header();else if(view==='bookings'&&title.hidden)header();if(view==='stats'&&!title.hidden)title.hidden=true}}
statsButton.onclick=()=>view==='stats'?goBookings():goStats();$('reserveBackToBookings').onclick=goBookings;refresh.onclick=()=>view==='stats'?window.smbReserveStats.refresh():loadDate(true);
desktopBoard.addEventListener('change',()=>{if(visible&&view==='bookings')draw(true)});

let pendingStatsMemory=null;
function capturePage(){if(!visible)return null;if(view==='stats'){if(pendingStatsMemory&&window.smbReserveStats.restorePage(pendingStatsMemory))pendingStatsMemory=null;return {view:'stats',stats:pendingStatsMemory||window.smbReserveStats.capturePage()}}return {view:'bookings',date,scroll:host.querySelector('.reserve-page-scroll')?.scrollTop||0}}
function restorePage(x){if(!visible)return false;if(x.view==='stats'&&can('analytics')){pendingStatsMemory=x.stats||null;goStats();return true}if(isoDate(x.date))dateChange(x.date);return true}

window.smbReserveDemo={capturePage,restorePage,sync};
})();