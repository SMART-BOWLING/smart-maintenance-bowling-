/* Recurring club maintenance tasks. Only due dates are shown. */
(()=>{'use strict';
const BASE='https://gntmfiuqvjyfhgjrqxim.supabase.co',KEY='sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd';
const $=id=>document.getElementById(id),host=$('tasksHost'),crumbs=$('tasksCrumbs'),actions=$('tasksActions');
const allowed={skymall:'SKYMALL',blockbuster:'BLOCKBUSTER',ls_kh:'LUCKY STRIKE KH'},node=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=String(txt);return e};
const glyph={table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 15h18M9 4v16"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',refresh:'<path d="M20 11a8 8 0 1 0-2.3 6M20 4v7h-7"/>',book:'<path d="M12 6C9 4 5 4 3 5v14c3-1 6-1 9 1 3-2 6-1 9-1V5c-3-1-6-1-9 1zM12 6v14"/>',check:'<path d="m5 12 4 4L19 6"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>'};
const icon=k=>'<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+glyph[k]+'</svg>';
const today=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day};
const date=d=>String(d||'').split('-').reverse().join('.');
const button=(cls,label,fn,k,showText=false)=>{const b=node('button',cls,k?undefined:label);b.type='button';b.onclick=fn;if(k){b.innerHTML=icon(k);b.setAttribute('aria-label',label);b.title=label;if(showText)b.append(node('span','',label))}return b};
let visible=false,identity='',center='',epoch=0,aborter=null,loading=false,loaded=false,rows=[],instructionIDs=new Set(),searchOpen=false,query='',searchField=null,searchInput=null,grid=null,lastDay='',returnState=null,confirmation=null,earlyMode=false,earlyEquipment='';
let checklistByTask=new Map(),returnCache=null;
const pending=new Map(),attempts=new Map(),failures=new Map();
/* Place cards in the currently shortest desktop column without changing their DOM order. */
const masonryGap=12,masonryMin=360;
let masonryFrame=0,masonryObserver=null;
function taskMasonry(){
 const target=grid;if(!target||!target.isConnected)return;
 const cards=Array.from(target.children).filter(el=>el.classList.contains('tasks-card')),width=target.clientWidth;
 const columns=Math.floor((width+masonryGap)/(masonryMin+masonryGap));
 if(width<=0||columns<2||window.innerWidth<=650||cards.length===0){
  target.classList.remove('tasks-masonry');target.style.removeProperty('height');
  for(const card of cards){for(const prop of ['width','left','top'])card.style.removeProperty(prop)}
  return;
 }
 const cw=(width-(columns-1)*masonryGap)/columns,heights=Array(columns).fill(0);
 target.classList.add('tasks-masonry');
 for(const card of cards)card.style.width=cw+'px';
 const sizes=cards.map(card=>card.getBoundingClientRect().height);
 cards.forEach((card,i)=>{let col=0;for(let j=1;j<columns;j++)if(heights[j]<heights[col])col=j;
  card.style.left=(col*(cw+masonryGap))+'px';card.style.top=heights[col]+'px';heights[col]+=sizes[i]+masonryGap;
 });
 target.style.height=Math.max(0,...heights)-masonryGap+'px';
}
function scheduleTaskMasonry(){if(!masonryFrame)masonryFrame=requestAnimationFrame(()=>{masonryFrame=0;taskMasonry()})}
function stopTaskMasonry(){masonryObserver?.disconnect();if(masonryFrame)cancelAnimationFrame(masonryFrame);masonryFrame=0}
function watchTaskMasonry(){stopTaskMasonry();taskMasonry();if(typeof ResizeObserver==='function'&&grid){masonryObserver??=new ResizeObserver(scheduleTaskMasonry);masonryObserver.observe(grid);for(const card of grid.children)masonryObserver.observe(card)}}
window.addEventListener('resize',scheduleTaskMasonry,{passive:true});
const canComplete=()=>!window.siteCan||window.siteCan('tasks.complete');
const nextDate=(d,days)=>{const t=new Date(d+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+Number(days));return t.toISOString().slice(0,10)};
const token=async()=>{const t=await window.siteDataToken();if(!t)throw Error('Войдите повторно.');return t},headers=t=>({apikey:KEY,Authorization:'Bearer '+t,Accept:'application/json'});
function box(title,text){const b=node('div','parts-state');b.append(node('strong','',title));if(text)b.append(node('p','',text));return b}
function matte(on){loading=!!on;document.body.classList.toggle('tasks-loading',loading);host.setAttribute('aria-busy',String(loading))}
function header(){searchField=searchInput=null;crumbs.replaceChildren();actions.replaceChildren();if(!visible)return;if(earlyMode&&!searchOpen){crumbs.append(button('eq-crumb-link','Задачи',()=>setEarly(false)),node('span','eq-crumb-sep','›'),node('span','eq-crumb-current','Досрочно'))}else{const label=node('span',searchOpen?'eq-crumb-root eq-search-title':'eq-crumb-root',earlyMode?'Досрочно':'Задачи');crumbs.append(label)}
 if(searchOpen){searchField=node('label','eq-top-search');searchInput=node('input');searchInput.type='search';searchInput.placeholder='Поиск задач';searchInput.value=query;searchInput.setAttribute('aria-label','Поиск задач');searchInput.oninput=()=>{query=searchInput.value;draw()};searchInput.onkeydown=e=>{if(e.key==='Escape')toggleSearch(false)};searchField.append(searchInput);crumbs.append(searchField)}
 const s=button('smb-header-action eq-tone-search',searchOpen?'Закрыть поиск':'Поиск',()=>toggleSearch(!searchOpen),searchOpen?'close':'search');s.disabled=!loaded||loading;s.setAttribute('aria-expanded',String(searchOpen));actions.append(s);
 if(!searchOpen){if(canComplete()){const early=button('smb-header-action '+(earlyMode?'eq-tone-add':'eq-tone-history'),earlyMode?'Текущие задачи':'Досрочно',()=>setEarly(!earlyMode),'calendar');early.disabled=!loaded||loading||pending.size>0;early.setAttribute('aria-pressed',String(earlyMode));actions.append(early)}if(!earlyMode){const all=button('smb-header-action eq-tone-history','Все задачи',()=>{if(!window.siteOpenAllTasksFromTasks?.({identity,query,searchOpen,scroll:host.scrollTop}))location.hash='all-tasks'},'table');all.disabled=loading||pending.size>0;actions.append(all);if(!window.siteCan||window.siteCan('instructions.read')){const instructions=button('smb-header-action eq-tone-history','Инструкции',()=>window.siteOpenInstructionListFromTasks?.({identity,query,searchOpen,scroll:host.scrollTop,earlyMode,earlyEquipment}),'book');instructions.disabled=loading||pending.size>0;actions.append(instructions)}}const r=button('smb-header-action eq-tone-refresh','Обновить',load,'refresh');r.disabled=loading||pending.size>0;actions.append(r)}
}
function toggleSearch(on){if(!loaded||loading||confirmation)return;searchOpen=on;if(!on)query='';header();draw();if(on)searchInput?.focus()}
function equipmentName(v){if(!v)return '';const key=String(v).trim().toLowerCase().replace(/\s+/g,' ');if(key==='натирочная машина')return 'Натирочная машина';return ['клуб','весь клуб','боулинг центр','боулинг-центр'].includes(key)?'Боулинг-центр':String(v).trim()}
function dueText(row,day){return row.next_due_date===day?'Сегодня':date(row.next_due_date)}
// Only group genuine individual-lane records sharing the same recurring task and instruction.
// Preserve each task ID and its due date; an all-lane/range task remains one independent card.
const laneNumber=v=>{const m=String(v||'').trim().match(/^(?:lane|pinspotter|p\s*\.?\s*s\s*\.?)\s*[-–]?\s*(\d{1,3})$/i);return m?Number(m[1]):null};
const groupsKey=v=>String(v||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('ru');
function groupedTasks(list){
 const by=new Map();for(const row of list){const lane=laneNumber(row.equipment);if(lane===null)continue;const key=JSON.stringify([groupsKey(row.task_group||row.title),groupsKey(row.title),row.instruction_id||null,groupsKey(row.assignee)]);if(!by.has(key))by.set(key,[]);by.get(key).push(row)}
 const map=new Map();for(const group of by.values()){if(group.length<2||new Set(group.map(r=>laneNumber(r.equipment))).size!==group.length)continue;const sorted=group.slice().sort((a,b)=>laneNumber(a.equipment)-laneNumber(b.equipment));for(const row of group)map.set(row.task_id,sorted)}
 const seen=new Set(),out=[];for(const row of list){const group=map.get(row.task_id);if(group){if(seen.has(group))continue;seen.add(group);out.push(group)}else out.push([row])}return out
}
function hasInstruction(row){return !!row.instruction_id&&instructionIDs.has(row.instruction_id)}
function instructionButton(row,cls='tasks-action tasks-instruction tasks-open-instruction'){const b=button(cls,'Инструкция',()=>openInstruction(row),'book');b.setAttribute('aria-label','Открыть инструкцию · '+equipmentName(row.equipment));b.disabled=pending.has(row.task_id);return b}
function checklist(row){const x=checklistByTask.get(row.task_id);return x&&x.due===row.next_due_date&&x.instruction_id===row.instruction_id?x:null}
function progressRing(row){return createProgressRing(checklist(row),equipmentName(row.equipment))}
function createProgressRing(x,equipment){
 if(!x?.steps?.length)return null;
 const basic=x.basic_steps?.length?x.basic_steps:x.steps,deep=x.advanced_steps||[],checked=new Set(x.checked);
 const pct=Math.round(100*basic.filter(k=>checked.has(k)).length/basic.length),dp=deep.length?Math.round(100*deep.filter(k=>checked.has(k)).length/deep.length):0;
 const ring=node('div','tasks-progress-ring'+(deep.length?' tasks-progress-split':''));
 ring.setAttribute('role','progressbar');ring.setAttribute('aria-label','Прогресс · '+equipment);ring.setAttribute('aria-valuemin','0');ring.setAttribute('aria-valuemax','100');ring.setAttribute('aria-valuenow',String(pct));
 ring.setAttribute('aria-valuetext',deep.length?'Плановое ТО '+pct+'%, расширенное ТО '+dp+'%':pct+'%');ring.title=ring.getAttribute('aria-valuetext');
 const arc=(cls,len,start=0)=>'<circle class="'+cls+'" cx="24" cy="24" r="20" pathLength="100" stroke-dasharray="'+len+' '+(100-len)+'" stroke-dashoffset="'+(-start)+'" transform="rotate(-90 24 24)"/>';
 if(deep.length){ring.innerHTML='<svg aria-hidden="true" viewBox="0 0 48 48">'+arc('tasks-ring-track',58)+arc('tasks-ring-track tasks-ring-deep-track',36,62)+(pct?arc('tasks-ring-fill',58*pct/100):'')+(dp?arc('tasks-ring-deep-fill',36*dp/100,62):'')+'<line class="tasks-ring-stop" x1="14.4" y1="37.2" x2="10.4" y2="42.7"/></svg>'}
 else {ring.innerHTML='<svg aria-hidden="true" viewBox="0 0 48 48"><circle class="tasks-ring-track" cx="24" cy="24" r="20"/>'+(pct?arc('tasks-ring-fill',pct):'')+'</svg>'}
 ring.append(node('strong','tasks-ring-percent',pct+'%'));return ring
}
function doneButton(row,cls='tasks-action tasks-complete tasks-finish-task'){const eq=equipmentName(row.equipment),future=row.next_due_date>today(),label=(future?'Выполнить досрочно':'Выполнить всю задачу')+(eq?' · '+eq:''),done=button(cls,label,()=>confirmCompletion(row),'check');done.setAttribute('aria-haspopup','dialog');done.disabled=pending.has(row.task_id)||!canComplete();return done}
function dueBadge(row,day){const due=node('span','tasks-due'+(row.next_due_date<day?' overdue':row.next_due_date===day?' today':''));due.innerHTML=icon('calendar');due.append(node('span','',dueText(row,day)));return due}
function card(row,day){const c=node('article','tasks-card tasks-compact-card'),name=node('strong','tasks-title',row.title),bottom=node('div','tasks-compact-bottom'),meta=node('div','tasks-meta'),eq=equipmentName(row.equipment),actions=node('div','tasks-compact-actions');meta.append(dueBadge(row,day));if(eq)meta.append(node('span','tasks-equipment',eq));bottom.append(meta);const prog=progressRing(row);if(prog)actions.append(prog);if(hasInstruction(row))actions.append(instructionButton(row));if(canComplete())actions.append(doneButton(row));if(actions.children.length)bottom.append(actions);c.append(name,bottom);
 const failure=failures.get(row.task_id);if(failure)c.append(node('p','tasks-error',failure));return c
}
function laneCountText(n){return n+' '+(n%100>=11&&n%100<=14?'дорожек':n%10===1?'дорожка':n%10>=2&&n%10<=4?'дорожки':'дорожек')}
function groupCard(group,day){
 const row=group[0],c=node('article','tasks-card tasks-group-card'),head=node('div','tasks-group-head'),body=node('div','tasks-group-heading'),tiles=node('div','tasks-lane-grid');
 body.append(node('strong','tasks-title',row.title),node('span','tasks-lane-count',laneCountText(group.length)));head.append(body);

 for(const r of group){const tile=node('div','tasks-lane-tile'),header=node('div','tasks-lane-head'),info=node('div','tasks-lane-info'),due=node('div','tasks-lane-date'+(r.next_due_date<day?' overdue':' today')),controls=node('div','tasks-lane-actions');const d=date(r.next_due_date).split('.');due.title=date(r.next_due_date);
 info.append(node('strong','tasks-lane-number','LANE '+laneNumber(r.equipment)));
 due.append(node('small','',d[0]+'.'+d[1]+'.'+d[2].slice(-2)));info.append(due);header.append(info);
 const prog=progressRing(r);if(prog)header.append(prog);tile.append(header);if(hasInstruction(r))controls.append(instructionButton(r));if(canComplete())controls.append(doneButton(r));if(controls.children.length)tile.append(controls);const failure=failures.get(r.task_id);if(failure)tile.append(node('p','tasks-error',failure));tiles.append(tile)}
 c.append(head,tiles);return c
}
function equipmentChoice(r){const name=equipmentName(r.equipment),lane=laneNumber(name);if(lane!==null)return {key:'lane:'+lane,label:'LANE '+lane,lane,rank:0};const label=name||'Общие задачи',range=label.match(/^lane\s+(\d+)\s*[-–]\s*(\d+)$/i);return {key:'other:'+groupsKey(label),label,lane:null,rank:range?1:2,first:range?Number(range[1]):0,last:range?Number(range[2]):0}}
function equipmentOptions(list){const map=new Map();for(const r of list){const option=equipmentChoice(r);if(!map.has(option.key))map.set(option.key,option)}return [...map.values()].sort((a,b)=>a.rank-b.rank||(a.rank===0?a.lane-b.lane:a.rank===1?(b.last-b.first)-(a.last-a.first)||a.first-b.first||a.last-b.last:a.label.localeCompare(b.label,'ru')))}
function setEarly(on){if(loading||confirmation||pending.size||on&&!canComplete())return;earlyMode=!!on;earlyEquipment='';query='';searchOpen=false;render();host.scrollTop=0}
function draw(){if(!grid||!loaded)return;stopTaskMasonry();grid.classList.remove('tasks-masonry');grid.style.removeProperty('height');grid.replaceChildren();const day=today(),q=query.trim().toLowerCase();lastDay=day;
 if(earlyMode&&!earlyEquipment){grid.append(box('Выберите дорожку или оборудование',''));return}
 const all=rows.filter(r=>r.next_due_date&&(earlyMode?equipmentChoice(r).key===earlyEquipment&&r.last_completed_date!==day:r.next_due_date<=day)).sort((a,b)=>earlyMode?a.title.localeCompare(b.title,'ru')||a.next_due_date.localeCompare(b.next_due_date):a.next_due_date.localeCompare(b.next_due_date)||(a.source_order??999999)-(b.source_order??999999)||a.title.localeCompare(b.title,'ru'));
 const list=all.filter(r=>!q||[r.title,r.equipment,equipmentName(r.equipment),r.assignee,date(r.next_due_date)].some(v=>String(v||'').toLowerCase().includes(q)));
 if(!list.length){grid.append(box(q?'Ничего не найдено':earlyMode?'Нет задач для выполнения':'Все задачи выполнены',q?'':earlyMode?'Выполненные сегодня задачи не показываются.':'Новые задачи появятся, когда наступит срок.'));return}
 for(const group of groupedTasks(list))grid.append(group.length>1?groupCard(group,day):card(group[0],day));watchTaskMasonry()
}
function render(){header();const wrap=node('div','tasks-wrap');if(canComplete()){
 if(earlyMode){const filter=node('label','tasks-early-filter'),select=node('select');filter.append(node('span','','Дорожка / оборудование'));select.setAttribute('aria-label','Дорожка или оборудование');const empty=node('option','','Выберите дорожку');empty.value='';select.append(empty);for(const option of equipmentOptions(rows)){const opt=node('option','',option.label);opt.value=option.key;select.append(opt)}select.value=earlyEquipment;select.onchange=()=>{earlyEquipment=select.value;query='';if(searchInput)searchInput.value='';draw()};filter.append(select);wrap.append(filter)}

 }grid=node('div','tasks-grid');wrap.append(grid);host.replaceChildren(wrap);draw()}
function openInstruction(row){if(!visible||!loaded||pending.has(row.task_id)||!instructionIDs.has(row.instruction_id))return;returnCache={identity,at:Date.now(),rows:rows.slice(),refs:new Set(instructionIDs),progress:new Map(checklistByTask)};if(!window.siteOpenInstructionFromTask?.({identity,taskId:row.task_id,instructionId:row.instruction_id,query,searchOpen,scroll:host.scrollTop,earlyMode,earlyEquipment}))returnCache=null}
function getCachedChecklist(origin){const c=returnCache;if(!c||origin?.identity!==c.identity||Date.now()-c.at>300000)return null;const x=c.progress.get(origin.taskId);return x?.instruction_id===origin.instructionId?x:null}
function updateCachedChecklist(origin,x){const c=returnCache;if(!c||origin?.identity!==c.identity||x?.task_id!==origin.taskId||x.instruction_id!==origin.instructionId)return;const prior=c.progress.get(x.task_id);if(prior?.due===x.due)c.progress.set(x.task_id,x)}
function restoreCachedList(){const c=returnCache,restore=returnState;if(!c||!restore||c.identity!==identity||restore.identity!==identity||Date.now()-c.at>300000)return false;returnCache=null;returnState=null;rows=c.rows;instructionIDs=c.refs;checklistByTask=c.progress;loaded=true;query=String(restore.query||'');searchOpen=!!restore.searchOpen;earlyMode=!!restore.earlyMode&&canComplete();earlyEquipment=earlyMode?String(restore.earlyEquipment||''):'';matte(false);render();host.scrollTop=Math.max(0,Number(restore.scroll)||0);return true}

function closeConfirmation(restoreFocus=true){const m=confirmation;if(!m)return;confirmation=null;clearTimeout(m.timer);if(m.d.open)m.d.close();m.d.remove();if(restoreFocus&&m.opener?.isConnected)m.opener.focus({preventScroll:true})}
function confirmCompletion(row){if(!canComplete())return;
 const early=row.next_due_date>today();if(!visible||!loaded||loading||confirmation||pending.has(row.task_id)||(early&&(!earlyMode||row.last_completed_date>=today())))return;
 const d=node('dialog','tasks-confirm-dialog'),m={d,identity,epoch,opener:document.activeElement,timer:null};confirmation=m;d.setAttribute('aria-labelledby','tasksConfirmTitle');d.setAttribute('aria-describedby','tasksConfirmSummary');
 const title=node('h2','',early?'Выполнить досрочно?':'Подтвердить выполнение?');title.id='tasksConfirmTitle';
 const heading=node('div','tasks-confirm-heading'),summary=node('div','tasks-confirm-summary'),eq=equipmentName(row.equipment);heading.append(title);summary.id='tasksConfirmSummary';if(eq){const badge=node('span','tasks-equipment',eq);badge.id='tasksConfirmEquipment';heading.append(badge);d.setAttribute('aria-describedby','tasksConfirmEquipment tasksConfirmSummary')}summary.append(node('strong','tasks-title',row.title));if(early){summary.append(node('div','tasks-confirm-dates','Срок: '+date(row.next_due_date)),node('div','tasks-confirm-dates','Следующий срок: '+date(nextDate(today(),row.period_days))))}
 const buttons=node('div','tasks-confirm-buttons'),cancel=button('tasks-action tasks-confirm-cancel','Отмена',()=>closeConfirmation()),approve=button('tasks-action tasks-complete','Подтвердить',()=>{if(confirmation!==m||approve.disabled)return;const valid=visible&&loaded&&!loading&&m.identity===identity&&m.epoch===epoch;closeConfirmation(false);if(valid)complete(row,early)},'check',true);
 cancel.autofocus=true;approve.disabled=true;buttons.append(cancel,approve);d.append(heading,summary,buttons);document.body.append(d);
 d.addEventListener('cancel',e=>{e.preventDefault();closeConfirmation()});d.addEventListener('close',()=>{if(confirmation===m)closeConfirmation()});d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeConfirmation()}});
 d.showModal();cancel.focus({preventScroll:true});m.timer=setTimeout(()=>{if(confirmation===m)approve.disabled=false},350);
}
async function complete(row,early=false){if(!visible||!loaded||loading||!canComplete()||pending.has(row.task_id)||(early?(!earlyMode||row.last_completed_date>=today()||row.next_due_date<=today()):row.next_due_date>today()))return;
 aborter?.abort();epoch++;const task=row.task_id,gen=epoch,club=center;let request=attempts.get(task);if(!request||request.due!==row.next_due_date){request={due:row.next_due_date,id:crypto.randomUUID()};attempts.set(task,request)}
 pending.set(task,request.id);failures.delete(task);header();draw();
 try{const t=await token();if(!visible||gen!==epoch||club!==center)return;const r=await fetch(BASE+'/rest/v1/rpc/'+(early?'complete_maintenance_task_early':'complete_maintenance_task'),{method:'POST',headers:{...headers(t),'Content-Type':'application/json'},body:JSON.stringify({p_center:club,p_task:task,p_due:request.due,p_request:request.id})}),res=await r.json().catch(()=>null);if(!r.ok)throw Error(res?.message||'Не удалось выполнить задачу');const item=Array.isArray(res)?res[0]:res;if(!item||item.task_id!==task||item.bowling_center!==club||!/^\d{4}-\d{2}-\d{2}$/.test(item.last_completed_date||'')||item.last_completed_date<=String(row.last_completed_date||'')||item.next_due_date!==nextDate(item.last_completed_date,item.period_days))throw Error('Сохранение не подтверждено. Обновите задачи.');
 if(!visible||gen!==epoch||club!==center)return;rows=rows.map(x=>x.task_id===task?item:x);checklistByTask.delete(task);attempts.delete(task);failures.delete(task);
 }catch(e){if(visible&&gen===epoch)failures.set(task,e.message||'Не удалось выполнить задачу')}finally{if(gen===epoch&&club===center){pending.delete(task);header();draw()}}
}
function reset(){stopTaskMasonry();closeConfirmation(false);epoch++;aborter?.abort();aborter=null;rows=[];checklistByTask=new Map();instructionIDs=new Set();searchOpen=false;query='';earlyMode=false;earlyEquipment='';grid=null;loaded=false;pending.clear();attempts.clear();failures.clear();lastDay='';matte(false);host.replaceChildren();header()}
async function load(background=false){const quiet=background===true&&loaded;if(!visible||!center||pending.size||confirmation)return;epoch++;aborter?.abort();aborter=new AbortController();const signal=aborter.signal,gen=epoch,club=center;if(!quiet){matte(true);header()}try{const t=await token();async function get(table,select,order){const all=[];for(let offset=0;;offset+=500){const p=new URLSearchParams({select,bowling_center:'eq.'+club,order,limit:'500',offset:String(offset)}),r=await fetch(BASE+'/rest/v1/'+table+'?'+p,{headers:headers(t),signal,cache:'no-store'}),list=await r.json().catch(()=>null);if(!r.ok||!Array.isArray(list))throw Error('Не удалось загрузить задачи');all.push(...list.filter(x=>x.bowling_center===club));if(list.length<500)return all}}
 const getChecklists=async()=>{const r=await fetch(BASE+'/rest/v1/rpc/maintenance_task_checklist',{method:'POST',headers:{...headers(t),'Content-Type':'application/json'},signal,body:JSON.stringify({p_center:club,p_task:null,p_split:true})});const data=await r.json();if(!r.ok||!Array.isArray(data))throw Error(data?.message||'Не удалось загрузить прогресс');return data};
 const [tasks,refs,progress]=await Promise.all([get('maintenance_tasks','task_id,bowling_center,title,task_group,equipment,assignee,instruction_id,period_days,last_completed_date,next_due_date,source_order','next_due_date.asc,task_id.asc'),get('maintenance_instructions','bowling_center,instruction_id','instruction_id.asc'),getChecklists()]);
 if(gen!==epoch||!visible||club!==center||quiet&&(pending.size||confirmation))return;const same=quiet&&JSON.stringify(rows)===JSON.stringify(tasks)&&JSON.stringify([...checklistByTask.values()])===JSON.stringify(progress)&&JSON.stringify([...instructionIDs])===JSON.stringify(refs.map(x=>x.instruction_id));const scroll=host.scrollTop;rows=tasks;checklistByTask=new Map(progress.map(x=>[x.task_id,x]));instructionIDs=new Set(refs.map(x=>x.instruction_id));loaded=true;failures.clear();attempts.clear();matte(false);const restore=returnState?.identity===identity?returnState:null;returnState=null;if(restore){query=String(restore.query||'');searchOpen=!!restore.searchOpen;earlyMode=!!restore.earlyMode&&canComplete();earlyEquipment=earlyMode?String(restore.earlyEquipment||''):''}if(!same){render();host.scrollTop=restore?Math.max(0,Number(restore.scroll)||0):quiet?scroll:0}
 }catch(e){if(gen===epoch&&visible&&!signal.aborted&&!quiet){loaded=false;host.replaceChildren(box('Не удалось загрузить задачи',e.message))}}finally{if(gen===epoch&&visible){matte(false);header()}}}
function sync(account,auth,on){if(!on){if(visible){visible=false;identity='';center='';reset()}return}visible=true;if(!auth||auth.checking){if(identity!=='checking'){identity='checking';center='';reset();matte(true)}return}const club=account?.login?account?.clubs?.find(c=>c.id===account.active)?.name:null,next=club?String(account.login)+'|'+club:'signed-out';if(next===identity){if(loaded&&lastDay!==today())draw();return}identity=next;center=club||'';reset();if(!club){const b=box('Войдите в аккаунт');b.append(button('eq-button','Перейти в настройки',()=>location.hash='settings'));host.append(b);return}if(restoreCachedList())load(true);else{if(returnCache?.identity!==identity)returnCache=null;load()}}
document.addEventListener('click',e=>{if(visible&&searchOpen&&!confirmation&&!e.target.closest?.('.tasks-confirm-dialog')&&!searchField?.contains(e.target)&&!actions.contains(e.target)&&!e.target.closest?.('.tasks-instruction,.tasks-complete'))setTimeout(()=>{if(visible&&searchOpen)toggleSearch(false)},0)},true);

function capturePage(){if(!visible||!loaded)return null;return {earlyMode,earlyEquipment,query:query.slice(0,160),search:searchOpen,scroll:host.scrollTop}}
function restorePage(x){if(!visible||!loaded||loading)return false;earlyMode=!!x.earlyMode&&canComplete();earlyEquipment=earlyMode&&equipmentOptions(rows).some(o=>o.key===x.earlyEquipment)?x.earlyEquipment:'';searchOpen=!!x.search;query=searchOpen?String(x.query||'').slice(0,160):'';render();host.scrollTop=Math.max(0,Number(x.scroll)||0);return true}

window.smbTasks={capturePage,restorePage,sync,createProgressRing,getCachedChecklist,updateCachedChecklist,restore:origin=>{returnState=origin},clearNavigation:()=>{returnState=null;returnCache=null}};
})();