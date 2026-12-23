/* Interactive billiards demonstration; deliberately no network, database, or persistence. */
(()=>{'use strict';
const $=id=>document.getElementById(id),host=$('reserveHost'),add=$('reserveAddButton'),plan=$('reservePlanButton'),N=12,OPEN=660,CLOSE=1320,STEP=30;
const ICON={close:'<path d="m6 6 12 12M18 6 6 18"/>',left:'<path d="m15 18-6-6 6-6"/>',right:'<path d="m9 18 6-6-6-6"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7"/>',check:'<path d="m5 12 4 4L19 6"/>'};
const node=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=String(txt);return el};
const btn=(cls,label,fn,icon)=>{const b=node('button',cls,icon?undefined:label);b.type='button';b.onclick=fn;if(icon){b.setAttribute('aria-label',label);b.title=label;b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICON[icon]+'</svg>'}return b};
const today=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day};
const fmt=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const isoDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d),dayLabel=d=>d.split('-').reverse().join('.');
const statusLabels={pending:'Ожидает',visited:'Посетил',missed:'Не пришёл'};
function validRange(r){return isoDate(r.date)&&Number.isInteger(r.table)&&r.table>=1&&r.table<=N&&Number.isInteger(r.start)&&Number.isInteger(r.end)&&r.start>=OPEN&&r.end<=CLOSE&&r.start<r.end&&r.start%STEP===0&&r.end%STEP===0}
function overlaps(a,b){return a.date===b.date&&a.table===b.table&&a.start<b.end&&b.start<a.end}
function conflict(r,items,ignore=null){return items.some(x=>x.id!==ignore&&overlaps(r,x))}
function seed(d){return [
 {table:1,start:720,end:810,status:'visited'}, {table:3,start:900,end:990,status:'pending'}, {table:4,start:690,end:750,status:'missed'}, {table:6,start:1020,end:1140,status:'pending'}, {table:8,start:870,end:990,status:'visited'}, {table:12,start:1080,end:1200,status:'pending'}
].map((x,i)=>({...x,date:d,id:'demo-'+i,name:'Гость '+(i+1),phone:'',comment:i===1?'Тестовая бронь':''}))}
let visible=false,identity='',date=today(),bookings=[],drafts=[],activeTable=null,start=null,modal=null,notice='',uid=0;
function reset(){date=today();bookings=seed(date);drafts=[];activeTable=start=null;notice='';uid=0}
function say(text){notice=text;const el=$('reserveNotice');if(el){el.textContent=text;el.classList.toggle('reserve-alert',!!text)}}
function selectTable(tableNumber){activeTable=tableNumber;start=null;notice='';draw(true)}
function selectTime(time,tableNumber=activeTable){
 if(!tableNumber){say('Сначала выберите стол.');return}
 if(activeTable!==tableNumber){activeTable=tableNumber;start=null}
 if(start==null){if(time>=CLOSE){say('22:00 — время окончания бронирования.');return}const occupied=bookings.find(b=>b.date===date&&b.table===tableNumber&&b.start<=time&&time<b.end);if(occupied){openForm(occupied);return}start=time;notice='';draw(true);return}
 if(time<=start){say('Выберите время окончания позже начала.');return}
 const range={date,table:tableNumber,start,end:time,id:'draft-'+(++uid)};
 if(!validRange(range)||conflict(range,bookings)||conflict(range,drafts)){say('Этот интервал пересекается с другой бронью.');return}
 drafts.push(range);activeTable=start=null;notice='';draw(true)
}
function selectCell(tableNumber,time){const saved=bookings.find(b=>b.date===date&&b.table===tableNumber&&b.start<=time&&time<b.end);if(saved&&(start===null||activeTable!==tableNumber)){openForm(saved);return}const d=drafts.find(b=>b.date===date&&b.table===tableNumber&&b.start<=time&&time<b.end);if(d&&start===null){drafts=drafts.filter(x=>x!==d);draw(true);return}selectTime(time,tableNumber)}
function dateChange(next){if(!isoDate(next))return;date=next;drafts=[];activeTable=start=null;notice='';draw()}
function dayShift(delta){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+delta);dateChange(d.toISOString().slice(0,10))}
function draw(keepScroll=false){
 if(!visible)return;const page=host.querySelector('.reserve-page-scroll')?.scrollTop||0;host.replaceChildren();const scroll=node('div','reserve-page-scroll'),wrap=node('div','reserve-wrap');scroll.append(wrap);
 const controls=node('section','reserve-card reserve-toolbar'),dateRow=node('div','reserve-date-row'),input=node('input','reserve-date');input.type='date';input.value=date;input.setAttribute('aria-label','Дата бронирования');input.onchange=()=>dateChange(input.value);
 const dateField=node('label','reserve-date-field');dateField.append(node('span','reserve-date-text',dayLabel(date)),input);dateRow.append(btn('reserve-icon','Предыдущий день',()=>dayShift(-1),'left'),dateField,btn('reserve-icon','Следующий день',()=>dayShift(1),'right'));controls.append(dateRow);
 const legend=node('div','reserve-legend');for(const [status,label] of Object.entries(statusLabels)){const e=node('span','reserve-legend-item');e.append(node('i','reserve-swatch '+status),node('span','',label));legend.append(e)}legend.append(node('span','reserve-demo-badge','Демо'));controls.append(legend);wrap.append(controls);
 const schedule=node('section','reserve-card reserve-schedule'),header=node('div','reserve-schedule-head'),hint=node('span','reserve-hint',start!=null?'Стол '+activeTable+' · '+fmt(start)+' → выберите окончание':activeTable?'Стол '+activeTable+' · выберите начало':'Стол → начало → окончание');header.append(hint);if(activeTable!=null)header.append(btn('reserve-icon reserve-clear','Отменить выбор',()=>{activeTable=start=null;notice='';draw(true)},'close'));schedule.append(header);
 const alert=node('div','reserve-notice'+(notice?' reserve-alert':''),notice);alert.id='reserveNotice';alert.setAttribute('role','status');schedule.append(alert);
 const scroller=node('div','reserve-grid-scroll'),table=node('table','reserve-grid');table.setAttribute('aria-label','Брони 12 бильярдных столов');const colgroup=node('colgroup');for(let i=1;i<=N;i++)colgroup.append(node('col'));colgroup.append(node('col','reserve-time-width'));table.append(colgroup);
 const thead=node('thead'),heading=node('tr');for(let i=1;i<=N;i++){const th=node('th','');th.scope='col';const b=btn('reserve-table-head'+(i===activeTable?' active':''),String(i),()=>selectTable(i));b.setAttribute('aria-label','Выбрать стол '+i);b.setAttribute('aria-pressed',String(i===activeTable));th.append(b);heading.append(th)}const timeHead=node('th','reserve-time-col','Время');timeHead.scope='col';heading.append(timeHead);thead.append(heading);table.append(thead);
 const tbody=node('tbody'),daily=bookings.filter(b=>b.date===date);
 for(let time=OPEN;time<=CLOSE;time+=STEP){const tr=node('tr',time%60===0?'reserve-hour':'');
  for(let t=1;t<=N;t++){
   const booking=daily.find(b=>b.table===t&&b.start<=time&&time<b.end),draft=drafts.find(b=>b.table===t&&b.start<=time&&time<b.end),occupied=booking||draft,chosen=t===activeTable&&time===start;
   if(occupied&&time!==occupied.start)continue; // One continuous cell spans the booked half-hours.
   const td=node('td','reserve-slot'+(t===activeTable?' active-column':'')+(time===CLOSE?' reserve-end':'')+(occupied?' reserve-occupied':''));
   if(occupied)td.rowSpan=(occupied.end-occupied.start)/STEP;
   const cls=draft?' draft':booking?' '+booking.status:chosen?' start':'';
   const b=btn('reserve-slot-btn'+cls,'',()=>selectCell(t,time));
   const interval=occupied?fmt(occupied.start)+'–'+fmt(occupied.end):fmt(time);
   b.setAttribute('aria-label','Стол '+t+', '+interval+(booking?', '+statusLabels[booking.status]:draft?', выбран':' свободен'));
   if(booking)b.title=booking.name+' · '+interval;else if(draft)b.title='Выбрано · '+interval;
   if(chosen)b.append(node('span','reserve-slot-dot'));
   td.append(b);tr.append(td)
  }const th=node('th','reserve-time-col');th.scope='row';th.append(btn('reserve-time-btn',fmt(time),()=>selectTime(time)));tr.append(th);tbody.append(tr)
 }table.append(tbody);scroller.append(table);schedule.append(scroller);wrap.append(schedule);
 const selected=node('section','reserve-card reserve-selection');const sHead=node('div','reserve-selection-head');sHead.append(node('strong','',drafts.length?'Выбрано: '+drafts.length:'Бронирование'),node('span','reserve-muted',dayLabel(date)));selected.append(sHead);
 if(drafts.length){for(const d of drafts){const row=node('div','reserve-selection-row');row.append(node('strong','','Стол '+d.table),node('span','',fmt(d.start)+' – '+fmt(d.end)),btn('reserve-icon reserve-remove','Убрать интервал',()=>{drafts=drafts.filter(x=>x!==d);draw(true)},'close'));selected.append(row)}}else selected.append(node('p','reserve-muted','Выберите интервал в таблице или нажмите +, чтобы создать бронь.'));
 wrap.append(selected);
 const note=node('p','reserve-demo-note','Тестовый режим: все изменения только в этой сессии, без сохранения в базу.');wrap.append(note);const footer=node('div','reserve-bottom-bar');footer.append(btn('reserve-primary',drafts.length?'Забронировать ('+drafts.length+')':'Забронировать',()=>openForm(null)));host.append(scroll,footer);scroll.scrollTop=keepScroll?page:0
}
function field(label,el){const l=node('label','reserve-field',label);l.append(el);return l}
function timeSelect(value){const el=node('select');for(let n=OPEN;n<=CLOSE;n+=STEP){const o=node('option','',fmt(n));o.value=String(n);el.append(o)}el.value=String(value);return el}
function closeModal(){if(!modal)return;const d=modal;modal=null;if(d.open)d.close();d.remove()}
function dialog(title,build){closeModal();const d=node('dialog','reserve-dialog');d.setAttribute('aria-label',title);const h=node('header','reserve-dialog-head');h.append(btn('reserve-icon','Закрыть',closeModal,'close'),node('strong','',title));const body=node('div','reserve-dialog-body');d.append(h,body);d.addEventListener('cancel',e=>{e.preventDefault();closeModal()});document.body.append(d);modal=d;build(h,body);d.showModal();return d}
function openForm(existing){
 if(!visible)return;const batch=!existing&&drafts.length>0,chosen=batch?[...drafts]:[],initial=existing||{date,table:activeTable||1,start:start??OPEN,end:(start??OPEN)+STEP*2,status:'pending',name:'',phone:'',comment:''};if(initial.end>CLOSE)initial.end=CLOSE;
 dialog(existing?'Бронирование':'Новая бронь',(head,body)=>{
 const form=node('form','reserve-form'),error=node('p','reserve-form-error');error.setAttribute('role','status');let status=initial.status;
 let tableSelect,dateInput,startInput,endInput;
 if(batch){const list=node('div','reserve-form-batch');for(const d of chosen)list.append(node('p','','Стол '+d.table+' · '+fmt(d.start)+' – '+fmt(d.end)));form.append(list)}else{
  tableSelect=node('select');for(let i=1;i<=N;i++){const op=node('option','','Стол '+i);op.value=String(i);tableSelect.append(op)}tableSelect.value=String(initial.table);
  dateInput=node('input');dateInput.type='date';dateInput.value=initial.date;dateInput.required=true;
  startInput=timeSelect(initial.start);endInput=timeSelect(initial.end);
  const pair=node('div','reserve-field-pair');pair.append(field('Начало',startInput),field('Окончание',endInput));form.append(field('Стол',tableSelect),field('Дата',dateInput),pair)
 }
 const name=node('input'),phone=node('input'),comment=node('textarea');name.placeholder='Имя гостя';name.value=initial.name;name.maxLength=80;name.required=true;phone.type='tel';phone.placeholder='Телефон';phone.value=initial.phone||'';phone.maxLength=30;phone.autocomplete='off';comment.placeholder='Комментарий';comment.value=initial.comment||'';comment.maxLength=500;form.append(field('Имя',name),field('Телефон (необязательно)',phone),field('Комментарий',comment));
 if(existing){const row=node('div','reserve-status-switch');for(const [k,label] of Object.entries(statusLabels)){const b=btn('reserve-status-btn '+k+(status===k?' selected':''),label,()=>{status=k;for(const x of row.children){const on=x.dataset.status===status;x.classList.toggle('selected',on);x.setAttribute('aria-pressed',String(on))}});b.dataset.status=k;b.setAttribute('aria-pressed',String(status===k));row.append(b)}form.append(field('Статус посещения',row));const trash=btn('reserve-icon reserve-delete','Удалить бронь',async()=>{const current=modal;const confirm=typeof window.smbConfirmDelete==='function'?await window.smbConfirmDelete({title:'Удалить бронь?',detail:'Стол '+existing.table+' · '+fmt(existing.start)+'–'+fmt(existing.end),subtext:'Изменится только тестовая запись.'}):window.confirm('Удалить тестовую бронь?');if(!confirm||modal!==current)return;bookings=bookings.filter(b=>b.id!==existing.id);closeModal();draw(true)},'trash');head.append(trash)}
 const save=node('button','reserve-primary',existing?'Сохранить':'Забронировать');save.type='submit';form.append(error,save);
 form.onsubmit=e=>{e.preventDefault();const items=batch?chosen:[{date:dateInput.value,table:Number(tableSelect.value),start:Number(startInput.value),end:Number(endInput.value)}];if(!name.value.trim()){error.textContent='Введите имя.';return}
 if(items.some(x=>!validRange(x))){error.textContent='Проверьте дату, стол и время.';return}
 if(items.some((x,i)=>conflict(x,bookings,existing?.id??null)||items.some((y,j)=>i!==j&&overlaps(x,y)))){error.textContent='В выбранное время стол уже забронирован.';return}
 const replacements=items.map(x=>({...x,id:existing?.id||'demo-user-'+(++uid),name:name.value.trim(),phone:phone.value.trim(),comment:comment.value.trim(),status}));
 bookings=bookings.filter(x=>!existing||x.id!==existing.id).concat(replacements);date=items[0].date;drafts=[];activeTable=start=null;notice='';closeModal();draw(true)
 };body.append(form)
 })
}
function openPlan(){if(!visible)return;dialog('Схема столов',(head,body)=>{const panel=node('div','reserve-plan'),note=node('p','reserve-muted','Демонстрационная схема. Нажмите на стол, чтобы выбрать его для брони.');body.append(note,panel);for(let i=1;i<=N;i++){const b=btn('reserve-plan-table','',()=>{closeModal();selectTable(i)});b.setAttribute('aria-label','Стол '+i);b.append(node('span','reserve-plan-num',String(i)));panel.append(b)}})}
function sync(account,on){const owner=!!account?.login&&!!account.profile?.owner&&account.profile.enabled,who=owner?String(account.login):'';if(who!==identity){identity=who;closeModal();reset();visible=false}if(!owner||!on){if(visible)closeModal();visible=false;return}if(!visible){visible=true;draw()}}
add.onclick=()=>openForm(null);plan.onclick=openPlan;
window.smbReserveDemo={sync,validRange,overlaps,conflict};
})();