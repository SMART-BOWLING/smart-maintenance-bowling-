/* Daily lane frames: independent from live game monitoring. */
(()=>{'use strict';
const BASE='https://gntmfiuqvjyfhgjrqxim.supabase.co',KEY='sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd';
const $=id=>document.getElementById(id),host=$('framesHost'),crumbs=$('framesCrumbs'),add=$('framesAddButton'),refresh=$('framesRefreshButton'),search=$('framesSearchButton');
const allowed={skymall:'SKYMALL',blockbuster:'BLOCKBUSTER',ls_kh:'LS KH'},node=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=String(txt);return x};
const icon=path=>'<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';
const searchIcon=icon('<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>'),closeIcon=icon('<path d="m6 6 12 12M18 6 6 18"/>'),calendarIcon=icon('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>');
let visible=false,identity='',center='',rows=[],laneCount=null,epoch=0,aborter=null,loading=false,entry=null,searchOpen=false,q='',searchField=null,searchInput=null,tableArea=null,sortDesc=true;
const today=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day};
const fmtDate=d=>String(d||'').split('-').reverse().join('.');
const fmtNum=n=>n==null?'—':Number(n).toLocaleString('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2});
const sum=xs=>xs.reduce((s,v)=>s+Math.round(Number(v)*100),0)/100;
// The form takes games; historical storage and tables use frames. Work in integer hundredths to avoid rounding drift.
const gamesToFrames=v=>{const s=String(v).trim().replace(',','.');if(!s)return 0;if(!/^\d{1,11}(\.\d{1,4})?$/.test(s))return null;const [whole,frac='']=s.split('.'),scaled=BigInt(whole)*10000n+BigInt(frac.padEnd(4,'0')),cents=(scaled*11n+50n)/100n;return cents<=99999999999999n?Number(cents)/100:null};
const framesToGames=v=>String(Number((Number(v)/11).toFixed(4))).replace('.',',');
const button=(cls,label,fn)=>{const b=node('button',cls,label);b.type='button';b.onclick=fn;return b};
function state(text,detail){const b=node('div','parts-state');b.append(node('strong','',text));if(detail)b.append(node('p','',detail));return b}
function headers(token){return {apikey:KEY,Authorization:'Bearer '+token,Accept:'application/json'}}
function matte(on){loading=!!on;document.body.classList.toggle('frames-loading',loading);add.disabled=search.disabled=loading;refresh.disabled=loading}
function header(){searchField=searchInput=null;if(!visible){crumbs.hidden=search.hidden=add.hidden=refresh.hidden=true;return}
 crumbs.hidden=false;search.hidden=!!entry;add.hidden=refresh.hidden=!!entry||searchOpen;search.innerHTML=searchOpen?closeIcon:searchIcon;search.setAttribute('aria-label',searchOpen?'Закрыть поиск':'Поиск по дате');
 if(entry){const root=button('eq-crumb-link','Фреймы',closeEntry);root.disabled=entry.busy;crumbs.replaceChildren(root,node('span','eq-crumb-sep','›'),node('span','eq-crumb-current',entry.existing?'Редактирование':'Ввод'));return}
 const title=node('span',searchOpen?'eq-crumb-root eq-search-title':'eq-crumb-root','Фреймы');if(!searchOpen){crumbs.replaceChildren(title);return}
 searchField=node('label','eq-top-search');searchInput=node('input');searchInput.type='search';searchInput.placeholder='Дата';searchInput.value=q;searchInput.setAttribute('aria-label','Поиск по дате');searchInput.oninput=()=>{q=searchInput.value;draw()};searchInput.onkeydown=e=>{if(e.key==='Escape')toggleSearch(false)};searchField.append(searchInput);crumbs.replaceChildren(title,searchField);
}
function toggleSearch(on){if(entry||!tableArea||loading)return;searchOpen=on;if(!on)q='';header();draw();if(on)searchInput?.focus()}
function addCell(tr,tag,text,cls){const el=node(tag,cls,text);tr.append(el);return el}
function draw(){if(!tableArea||entry)return;tableArea.replaceChildren();const n=Math.max(laneCount||0,0,...rows.filter(x=>x.entry_kind==='daily').map(x=>x.lane_values.length));
 const table=node('table','frames-table'),thead=node('thead'),hr=node('tr'),dateHead=addCell(hr,'th','', 'frames-date-col');dateHead.scope='col';dateHead.append(button('frames-sort','Дата '+(sortDesc?'↓':'↑'),()=>{sortDesc=!sortDesc;draw()}));for(let i=1;i<=n;i++){const h=addCell(hr,'th','P.S.-'+i);h.scope='col'}const totalH=addCell(hr,'th','Всего');totalH.scope='col';thead.append(hr);table.append(thead);
 const tbody=node('tbody'),query=q.trim().toLowerCase(),list=rows.filter(x=>!query||fmtDate(x.frame_date).includes(query)||x.frame_date.includes(query)).sort((a,b)=>sortDesc?b.frame_date.localeCompare(a.frame_date):a.frame_date.localeCompare(b.frame_date));
 for(const item of list){const tr=node('tr',item.entry_kind==='daily'?'frames-edit-row':'frames-archive-row');const cell=addCell(tr,'td','', 'frames-date-col');if(item.entry_kind==='daily'){const b=button('frames-date-link',fmtDate(item.frame_date),()=>openEntry(item.frame_date));cell.append(b);tr.onclick=e=>{if(e.target!==b)openEntry(item.frame_date)}}else{cell.append(node('span','',fmtDate(item.frame_date)),node('small','','Месяц'))}
 if(item.entry_kind==='monthly'){if(n){const detail=addCell(tr,'td','Месячный итог','frames-archive-cell');detail.colSpan=n}addCell(tr,'td',fmtNum(item.lane_values[0]),'frames-total-cell')}else{for(let i=0;i<n;i++)addCell(tr,'td',fmtNum(item.lane_values[i]));addCell(tr,'td',fmtNum(sum(item.lane_values)),'frames-total-cell')}tbody.append(tr)}
 table.append(tbody);tableArea.append(table);if(!list.length)tableArea.append(state(query?'Ничего не найдено':'Фреймов пока нет'));
}
function render(){entry=null;header();const area=node('div','frames-wrap');tableArea=node('div','frames-scroll');area.append(tableArea);host.replaceChildren(area);draw()}
function closeEntry(){if(!entry||entry.busy)return;const scroll=entry.scroll;render();host.scrollTop=scroll}
function openEntry(day=today()){if(!visible||!center||loading||!tableArea||entry)return;searchOpen=false;q='';entry={identity,center,day,existing:null,busy:false,scroll:host.scrollTop};showEntry(day)}
function showEntry(day){const st=entry;if(!st)return;st.day=day;st.existing=rows.find(x=>x.frame_date===day)||null;header();
 const wrap=node('div','stock-entry-wrap frames-entry-wrap'),form=node('form','stock-entry-form frames-form'),dateLabel=node('label','stock-entry-field','Дата'),calendar=node('span','shopping-calendar'),dateValue=node('span','',fmtDate(day)),dateIcon=node('span','shopping-calendar-icon');dateIcon.innerHTML=calendarIcon;
 const date=node('input');date.type='date';date.value=day;date.max=today();date.min='2000-01-01';date.required=true;date.setAttribute('aria-label','Дата фреймов');calendar.append(dateValue,dateIcon,date);dateLabel.append(calendar);form.append(dateLabel);
 date.onchange=()=>{if(date.value&&!st.busy)showEntry(date.value)};
 const grid=node('div','frames-input-grid'),inputs=[],previews=[],existing=st.existing,n=existing?.entry_kind==='daily'?existing.lane_values.length:laneCount;
 const issue=node('p','frames-error','');form.append(node('span','stock-entry-field','Количество игр'),grid);
 if(existing?.entry_kind==='monthly'){grid.append(state('За эту дату есть месячный итог',fmtNum(existing.lane_values[0])))}else if(!n){const box=state('Укажите количество дорожек в настройках');box.append(button('eq-button','Настройки',()=>{location.hash='settings'}));grid.append(box)}else for(let i=0;i<n;i++){const label=node('label','frames-input-row'),name=node('span','','P.S.-'+(i+1)),input=node('input');input.type='text';input.inputMode='decimal';input.autocomplete='off';input.setAttribute('aria-label','Игры P.S.-'+(i+1));input.value=existing?framesToGames(existing.lane_values[i]):'';input.placeholder='';input.maxLength=16;const preview=node('output','frames-live-preview'),value=node('strong','','0,00');preview.setAttribute('aria-label','Фреймы P.S.-'+(i+1));preview.append(value,node('small','','фр.'));label.append(name,input,preview);inputs.push(input);previews.push(value);grid.append(label)}
 const total=node('div','shopping-total');total.append(node('span','','Всего фреймов'),node('strong','','—'));const save=node('button','stock-entry-save','Сохранить');save.type='submit';form.append(total,issue,save);wrap.append(form);host.replaceChildren(wrap);
 function values(){const parsed=inputs.map(x=>gamesToFrames(x.value));return inputs.length>0&&parsed.every(x=>x!==null)?parsed:null}
 function update(){const converted=inputs.map(x=>gamesToFrames(x.value));converted.forEach((v,i)=>{previews[i].textContent=fmtNum(v)});const filled=converted.filter(x=>x!==null);total.children[1].textContent=filled.length?fmtNum(sum(filled)):'—';save.disabled=st.busy||!values()||!date.value||date.value>today()||date.value<'2000-01-01'}
 inputs.forEach((x,i)=>{x.oninput=update;x.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(i+1<inputs.length)inputs[i+1].focus();else x.blur()}}});update();
 form.onsubmit=async e=>{e.preventDefault();const val=values();if(st.busy||!val||save.disabled||!form.checkValidity())return;st.busy=true;issue.textContent='';header();date.disabled=true;inputs.forEach(x=>x.disabled=true);save.disabled=true;matte(true);
 try{const token=await $('gameFrame').contentWindow.gameManualToken();if(!token)throw Error('Войдите повторно');if(entry!==st||identity!==st.identity)return;
 const r=await fetch(BASE+'/rest/v1/rpc/save_daily_frames',{method:'POST',headers:{...headers(token),'Content-Type':'application/json'},body:JSON.stringify({p_center:st.center,p_date:st.day,p_values:val,p_expected:existing?.lane_values||null})});let answer=await r.json().catch(()=>null);if(!r.ok)throw Error(answer?.message||'Не удалось сохранить фреймы');const item=Array.isArray(answer)?answer[0]:answer;if(!item||item.frame_date!==st.day||item.bowling_center!==st.center||item.entry_kind!=='daily')throw Error('Сохранение не подтверждено. Обновите историю.');
 if(entry!==st||identity!==st.identity)return;rows=[item,...rows.filter(x=>x.frame_date!==item.frame_date)];matte(false);render();host.scrollTop=0;
 }catch(err){if(entry===st){issue.textContent=err.message||'Не удалось сохранить';}}finally{if(entry===st){st.busy=false;date.disabled=false;inputs.forEach(x=>x.disabled=false);matte(false);header();update()}}
 };
}
function reset(){epoch++;aborter?.abort();aborter=null;rows=[];laneCount=null;entry=null;searchOpen=false;q='';tableArea=null;matte(false);host.replaceChildren();header()}
async function load(){if(!visible||!center||entry)return;epoch++;aborter?.abort();aborter=new AbortController();const signal=aborter.signal,id=epoch,club=center;matte(true);
 try{const token=await $('gameFrame').contentWindow.gameManualToken();if(!token||signal.aborted)throw Error('Войдите повторно');const h=headers(token),p=new URLSearchParams({select:'lane_count',bowling_center:'eq.'+club});const config=await fetch(BASE+'/rest/v1/club_lane_settings?'+p,{headers:h,signal,cache:'no-store'});const cfg=await config.json().catch(()=>null);if(!config.ok||!Array.isArray(cfg))throw Error('Не удалось получить настройки дорожек');
 const records=[];for(let offset=0;;offset+=500){const params=new URLSearchParams({select:'bowling_center,frame_date,entry_kind,lane_values',bowling_center:'eq.'+club,order:'frame_date.desc',limit:'500',offset:String(offset)});const r=await fetch(BASE+'/rest/v1/lane_frame_history?'+params,{headers:h,signal,cache:'no-store'});const batch=await r.json().catch(()=>null);if(!r.ok||!Array.isArray(batch))throw Error('Не удалось загрузить историю');records.push(...batch.filter(x=>x.bowling_center===club&&Array.isArray(x.lane_values)));if(batch.length<500)break}
 if(id!==epoch||!visible||club!==center)return;rows=records;laneCount=Number(cfg[0]?.lane_count)|| (club==='LS KH'?14:null);render();host.scrollTop=0;
 }catch(err){if(id===epoch&&visible&&!signal.aborted){tableArea=null;host.replaceChildren(state('Не удалось загрузить фреймы',err.message))}}finally{if(id===epoch&&visible){matte(false);add.disabled=search.disabled=!tableArea}}
}
function sync(account,auth,on){if(!on){if(visible){visible=false;identity='';center='';reset()}return}visible=true;if(!auth||auth.checking){if(identity!=='checking'){identity='checking';center='';reset();matte(true)}return}const club=account?.login?allowed[account.active]:null,next=club?String(account.login)+'|'+club:'signed-out';if(next===identity)return;identity=next;center=club||'';reset();if(!club){const b=state('Войдите в аккаунт');b.append(button('eq-button','Перейти в настройки',()=>location.hash='settings'));host.append(b);add.disabled=search.disabled=refresh.disabled=true;return}load()}
document.addEventListener('click',e=>{if(visible&&searchOpen&&!entry&&!searchField?.contains(e.target)&&!search.contains(e.target))setTimeout(()=>{if(searchOpen&&!entry)toggleSearch(false)},0)},true);
add.onclick=()=>openEntry();refresh.onclick=load;search.onclick=()=>toggleSearch(!searchOpen);
window.smbFrames={sync,isEntry:()=>!!entry,isSearchOpen:()=>searchOpen&&!entry};
})();