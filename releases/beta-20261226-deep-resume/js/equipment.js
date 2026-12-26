/* Equipment and maintenance history, using the same signed-in session as GAME. */
(()=>{
'use strict';
const BASE="https://gntmfiuqvjyfhgjrqxim.supabase.co",KEY="sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd";
const host=document.getElementById('equipmentHost'),crumbs=document.getElementById('equipmentCrumbs'),topActions=document.getElementById('equipmentActions');
const icons={
 equipment:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18M10 13v3h4v-3"/>',
 arrow:'<path d="m9 18 6-6-6-6"/>',
 back:'<path d="m12 19-7-7 7-7"/><path d="M5 12h14"/>',
 refresh:'<path d="M20 11a8 8 0 1 0-2.3 6M20 4v7h-7"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 edit:'<path d="m14 5 5 5M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15z"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 maximize:'<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
 minimize:'<path d="M9 3v4a2 2 0 0 1-2 2H3M15 3v4a2 2 0 0 0 2 2h4M3 15h4a2 2 0 0 1 2 2v4M21 15h-4a2 2 0 0 0-2 2v4"/>',
 'phone-call':'<path d="M7 3H4a1 1 0 0 0-1 1c0 9.4 7.6 17 17 17a1 1 0 0 0 1-1v-3l-5-2-2 2a13 13 0 0 1-7-7l2-2-2-5z"/>',
 viber:'<path d="M5 19 3 22v-5a8 8 0 0 1-1-4V9a7 7 0 0 1 7-7h6a7 7 0 0 1 7 7v4a7 7 0 0 1-7 7H8z"/><path d="m8 7-2 1c0 4 4 8 8 8l1-2-3-2-1 1-3-3 1-1-1-2zM15 6a4 4 0 0 1 4 4M15 9a1 1 0 0 1 1 1"/>',
 telegram:'<path d="M22 3 2 11l7 2 3 7 3-4 4 3 3-16zM9 13 22 3M9 13l3 7"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
 phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 18.9 18.9 0 0 1-8.3-2.9 18.6 18.6 0 0 1-5.7-5.7 18.9 18.9 0 0 1-2.9-8.4A2 2 0 0 1 4.9 2h3a2 2 0 0 1 2 1.7l.5 2.5a2 2 0 0 1-.6 2.1L8.6 9.5a15 15 0 0 0 5.8 5.8l1.2-1.2a2 2 0 0 1 2.1-.6l2.5.5a2 2 0 0 1 1.8 1.9Z"/>'
};
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);return e};
function icon(name){const e=node('span','eq-icon');e.setAttribute('aria-hidden','true');e.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';return e}
function action(label,name,fn,cls='eq-button'){const b=node('button',cls);b.type='button';b.setAttribute('aria-label',label);b.title=label;if(name)b.append(icon(name));b.append(node('span','',label));b.onclick=fn;return b}
function stateCard(title,detail,button){const box=node('div','eq-state');box.append(node('strong','',title));if(detail)box.append(node('p','',detail));if(button)box.append(button);return box}
const amountFmt=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
function amountValue(v){return v===null||v===undefined||v===''?null:Number.isFinite(Number(v))?Number(v):null}
function amountText(v){const n=amountValue(v);return n===null?'Не указана':amountFmt.format(n)}
function dateText(value){if(!value)return 'Дата не указана';const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));return m?m[3]+'.'+m[2]+'.'+m[1]:String(value)}
let visible=false,signature='',state=null,club=null,items=[],aborter=null,serial=0,selected=null,searchText='',searchOpen=false,drawSearch=null,dialog=null,photoViewer=null,listLoading=false,newEquipment=null;
let equipmentPhotos=new Map(),equipmentPhotoEpoch=0;
function matte(on){document.body.classList.toggle('equipment-loading',Boolean(on))}
function cancelLoad(){serial++;aborter?.abort();aborter=null;matte(false)}
function disposeEquipmentForm(){if(!newEquipment)return;const f=newEquipment;newEquipment=null;f.controller.abort();if(f.objectUrl)URL.revokeObjectURL(f.objectUrl)}
function resetEquipmentPhotos(){equipmentPhotoEpoch++;for(const v of equipmentPhotos.values())if(v.url)URL.revokeObjectURL(v.url);equipmentPhotos.clear()}
async function privateEquipmentPhoto(item,size='thumb'){
 const key=item.bowling_center+'|'+item.equipment_id+'|'+item.photo_public_id+'|'+size;
 const existing=equipmentPhotos.get(key);if(existing)return existing.promise;
 const epoch=equipmentPhotoEpoch,entry={url:null,promise:null};equipmentPhotos.set(key,entry);
 entry.promise=(async()=>{try{const token=await document.getElementById('gameFrame').contentWindow.gameManualToken();if(!token)throw Error('Нет доступа');
 const p=new URLSearchParams({club:item.bowling_center,equipment_id:item.equipment_id,size,v:item.photo_public_id});
 const r=await fetch(BASE+'/functions/v1/equipment-entry?'+p,{headers:{apikey:KEY,Authorization:'Bearer '+token},cache:'default'});
 if(!r.ok||!/^image\/(jpeg|png|webp)/i.test(r.headers.get('Content-Type')||''))throw Error('Фото недоступно');
 const blob=await r.blob();if(epoch!==equipmentPhotoEpoch||equipmentPhotos.get(key)!==entry)throw Error('Запрос отменён');return entry.url=URL.createObjectURL(blob);
 }catch(e){if(equipmentPhotos.get(key)===entry)equipmentPhotos.delete(key);throw e}})();return entry.promise
}
function showPrivateEquipmentPhoto(item,thumb){showPhotoViewer(thumb,item.name||'Техника');const d=photoViewer;privateEquipmentPhoto(item,'full').then(url=>{if(photoViewer!==d)return;const image=d.querySelector('.eq-image-viewport img');if(image){const pre=new Image();pre.onload=()=>{if(photoViewer===d)image.src=url};pre.src=url}}).catch(()=>{})}
function closeEditor(){if(dialog){if(dialog.open)dialog.close();dialog.remove();dialog=null}}
function beginLoad(){cancelLoad();aborter=new AbortController();matte(true);return {id:serial,signal:aborter.signal}}
function current(req){return visible&&req.id===serial&&!req.signal.aborted}
async function readRows(table,params,signal){
 const api=document.getElementById('gameFrame').contentWindow;
 if(!api?.gameManualToken)throw Error('Войдите в аккаунт');
 const token=await api.gameManualToken();
 if(signal.aborted)throw new DOMException('Операция отменена','AbortError');
 const all=[];
 for(let offset=0;;offset+=500){
  const q=new URLSearchParams({...params,limit:'500',offset:String(offset)});
  const r=await fetch(BASE+'/rest/v1/'+table+'?'+q,{headers:{apikey:KEY,Authorization:'Bearer '+token,Accept:'application/json'},cache:'no-store',signal});
  const data=await r.json().catch(()=>null);
  if(!r.ok)throw Error(data?.message||data?.error_description||'HTTP '+r.status);
  if(!Array.isArray(data))throw Error('База вернула некорректный ответ');
  all.push(...data);if(data.length<500)return all;
 }
}
function closePhotoViewer(){const d=photoViewer;if(!d)return;photoViewer=null;if(d.open)d.close();d.remove()}
function showPhotoViewer(url,name){
 closePhotoViewer();const d=node('dialog','eq-image-dialog');photoViewer=d;d.setAttribute('aria-label','Фото техники: '+name);
 const bar=node('div','eq-image-toolbar'),title=node('strong','',name),group=node('div','eq-image-controls');bar.append(title,group);
 const area=node('div','eq-image-viewport'),image=node('img');image.alt=name;image.referrerPolicy='no-referrer';let natural=false;
 const zoom=action('Оригинальный размер','maximize',()=>setNatural(!natural),'eq-image-action'),close=action('Закрыть фото','close',closePhotoViewer,'eq-image-action');
 function setNatural(on){natural=Boolean(on);area.classList.toggle('eq-image-natural',natural);zoom.replaceChildren(icon(natural?'minimize':'maximize'));zoom.setAttribute('aria-pressed',String(natural));zoom.setAttribute('aria-label',natural?'Вписать в экран':'Оригинальный размер');zoom.title=natural?'Вписать в экран':'Оригинальный размер';area.scrollTop=0;area.scrollLeft=0}
 group.append(zoom,close);setNatural(false);area.append(image);d.append(bar,area);document.body.append(d);
 d.addEventListener('cancel',e=>{e.preventDefault();closePhotoViewer()});d.addEventListener('close',()=>{if(photoViewer===d){photoViewer=null;d.remove()}});d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePhotoViewer()});
 image.onclick=()=>setNatural(!natural);image.onerror=()=>{area.replaceChildren(stateCard('Не удалось загрузить фотографию',''));zoom.disabled=true};image.src=url;d.showModal()
}
function photo(item,large=false){
 const e=node('div','eq-photo'+(large?' eq-photo-large':''));e.append(icon('equipment'));
 if(item.photo_public_id){
  const b=node('button','eq-photo-open'),img=node('img');b.type='button';b.title='Открыть фото';b.setAttribute('aria-label','Открыть фото: '+(item.name||'Техника'));b.disabled=true;img.alt=item.name||'Техника';img.decoding='async';b.append(img);e.replaceChildren(b);e.classList.add('smb-photo-pending');
  const miss=()=>{e.classList.remove('smb-photo-pending');e.replaceChildren(icon('equipment'));e.title='Фото недоступно'};
  img.onload=()=>e.classList.remove('smb-photo-pending');img.onerror=miss;
  privateEquipmentPhoto(item).then(url=>{if(!e.isConnected)return;b.disabled=false;b.onclick=event=>{event.stopPropagation();showPrivateEquipmentPhoto(item,url)};img.src=url}).catch(()=>{if(e.isConnected)miss()});return e
 }
 try{
  const mapped=item.image_source_path===item.photo_path&&item.image_url;
  const url=new URL(String(mapped||item.photo_path||''));if(url.protocol!=='https:')return e;
  let thumb=url.href;
  if(url.hostname==='res.cloudinary.com'&&url.pathname.includes('/image/upload/'))thumb=thumb.replace('/image/upload/','/image/upload/c_limit,w_640,q_auto,f_auto/');
  else if(url.hostname==='drive.google.com'&&url.pathname==='/thumbnail'){const u=new URL(url.href);u.searchParams.set('sz','w640');thumb=u.href}
  const img=node('img'),b=node('button','eq-photo-open');img.alt=item.name||'Оборудование';img.referrerPolicy='no-referrer';img.loading='eager';img.decoding='async';b.type='button';b.setAttribute('aria-label','Открыть фото: '+img.alt);b.title='Открыть фото';b.onclick=event=>{event.stopPropagation();showPhotoViewer(url.href,img.alt)};
  // Insert before assigning src. A detached lazy image can wait forever in Safari.
  e.classList.add('smb-photo-pending');b.append(img);e.replaceChildren(b);
  let triedOriginal=thumb===url.href;
  img.onload=()=>e.classList.remove('smb-photo-pending');
  img.onerror=()=>{if(!triedOriginal){triedOriginal=true;img.src=url.href;return}e.classList.remove('smb-photo-pending');e.replaceChildren(icon('equipment'));e.title='Фото недоступно'};
  img.src=thumb;
 }catch{}
 return e;
}
function wrap(list=false){closeEditor();closePhotoViewer();host.classList.toggle('eq-listing',list);const w=node('div',list?'eq-wrap eq-list-wrap':'eq-wrap');host.replaceChildren(w);return w}
function backToList(){cancelLoad();selected=null;loadList();host.scrollTop=0}
function topAction(label,name,fn,tone,loading){const b=action(label,name,fn,'smb-header-action eq-top-action eq-tone-'+tone);b.disabled=loading;return b}
function closeSearch(){searchOpen=false;searchText='';setTopBar(null,listLoading);drawSearch?.()}
function openSearch(){searchOpen=true;setTopBar(null);crumbs.querySelector('input')?.focus();drawSearch?.()}
function setTopBar(item=null,loading=false,enabled=true){
 crumbs.replaceChildren();topActions.replaceChildren();if(newEquipment){document.body.classList.remove('eq-search-open');const f=newEquipment,back=node('button','eq-crumb-link','Техника');back.type='button';back.disabled=f.busy;back.onclick=()=>closeNewEquipment(true);const sep=()=>node('span','eq-crumb-sep','›');crumbs.append(back,sep());if(f.item){const part=node('button','eq-crumb-link',f.item.name||'Техника');part.type='button';part.disabled=f.busy;part.onclick=()=>closeNewEquipment(false);crumbs.append(part,sep())}const label=node('span','eq-crumb-current',f.item?'Редактирование':'Новая техника');label.setAttribute('aria-current','page');crumbs.append(label);return}const searching=!item&&enabled&&searchOpen;document.body.classList.toggle('eq-search-open',searching);
 if(item){const root=node('button','eq-crumb-link','Техника');root.type='button';root.onclick=backToList;const sep=node('span','eq-crumb-sep','›');sep.setAttribute('aria-hidden','true');const current=node('span','eq-crumb-current',item.name||'Без названия');current.setAttribute('aria-current','page');crumbs.append(root,sep,current)}
 else if(searching){const search=node('label','eq-top-search');const input=node('input');input.type='search';input.placeholder='Поиск по оборудованию';input.setAttribute('aria-label','Поиск по оборудованию');input.value=searchText;input.disabled=loading;input.oninput=()=>{searchText=input.value;drawSearch?.()};input.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();closeSearch()}};search.append(input);const root=node('span','eq-crumb-root eq-search-title','Техника');root.setAttribute('aria-current','page');crumbs.append(root,search)}
 else{const root=node('span','eq-crumb-root','Техника');root.setAttribute('aria-current','page');crumbs.append(root)}
 if(!enabled)return;
 if(item){topActions.append(topAction('Добавить работу','plus',()=>editWork(item,null),'add',loading),topAction('Редактировать технику','edit',()=>editEquipment(item,true),'edit',loading),topAction('Удалить технику','trash',()=>deleteEquipment(item),'delete',loading),topAction('Обновить','refresh',()=>openDetail(item),'refresh',loading))}
 else{const searchButton=topAction(searching?'Закрыть поиск':'Поиск по оборудованию',searching?'close':'search',searching?closeSearch:openSearch,'search',loading);searchButton.setAttribute('aria-expanded',String(searching));topActions.append(searchButton,topAction('Добавить технику','plus',()=>editEquipment(null),'add',loading),topAction('Обновить','refresh',loadList,'refresh',loading))}
}
function copyId(value){const id=String(value||''),row=node('div','eq-id-row');if(!id)return row;
 const button=action('Копировать ID','copy',async()=>{try{try{if(!navigator.clipboard?.writeText)throw Error('clipboard');await navigator.clipboard.writeText(id)}catch{const temp=node('textarea');temp.value=id;temp.readOnly=true;temp.style.cssText='position:fixed;left:0;top:0;opacity:0;font-size:16px';document.body.append(temp);try{temp.select();temp.setSelectionRange(0,temp.value.length);if(!document.execCommand('copy'))throw Error('copy')}finally{temp.remove()}}
 button.classList.add('copied');button.replaceChildren(icon('check'));button.setAttribute('aria-label','ID скопирован');button.title='Скопировано';setTimeout(()=>{button.classList.remove('copied');button.replaceChildren(icon('copy'));button.setAttribute('aria-label','Копировать ID');button.title='Копировать ID'},1400)
 }catch{button.title='Не удалось скопировать ID';button.setAttribute('aria-label','Не удалось скопировать ID');alert('Не удалось скопировать ID')}},'eq-copy-button');
 button.onclick=(()=>{const fn=button.onclick;return e=>{e?.stopPropagation();return fn()}})();
 row.append(button,node('span','eq-card-id',id));return row;
}
function listCard(item){
 const card=node('article','eq-card eq-copy-card'),info=node('div','eq-card-info');
 const name=node('button','eq-card-name',item.name||'Без названия');name.type='button';name.setAttribute('aria-label','История работ: '+item.name);name.onclick=()=>openDetail(item);
 info.append(name,copyId(item.equipment_id));
 card.append(photo(item),info,icon('arrow'));
 card.onclick=e=>{if(!e.target.closest('button'))openDetail(item)};return card
}
function renderList(){
 const w=wrap(true);setTopBar();const count=node('div','eq-count eq-search-count');w.append(count);const grid=node('div','eq-grid');w.append(grid);
 function draw(){grid.replaceChildren();const q=searchText.trim().toLocaleLowerCase();const filtered=items.filter(x=>String(x.name||'').toLocaleLowerCase().includes(q)||String(x.equipment_id||'').toLocaleLowerCase().includes(q));count.hidden=!searchOpen;count.textContent=filtered.length+' из '+items.length;if(!filtered.length){grid.append(stateCard(q?'Ничего не найдено':'Техника не добавлена',q?'Попробуйте другой запрос.':'В выбранном клубе пока нет оборудования.'));return}for(const item of filtered)grid.append(listCard(item))}
 drawSearch=draw;draw();
}
async function loadList(){
 if(!visible||!club||newEquipment)return;selected=null;listLoading=true;drawSearch=null;const req=beginLoad();setTopBar(null,true);
 try{const data=await readRows('equipment',{select:'equipment_id,bowling_center,name,photo_path,image_url,image_source_path,photo_public_id,photo_format',bowling_center:'eq.'+club.name,order:'name.asc,equipment_id.asc'},req.signal);if(!current(req))return;listLoading=false;items=data;renderList();host.scrollTop=0}
 catch(e){if(current(req)){listLoading=false;const w=wrap(true);setTopBar();w.append(stateCard('Не удалось загрузить оборудование',e.message))}}
 finally{if(current(req))matte(false)}
}
function detailHeader(w,item,loading=false){
 setTopBar(item,loading);const head=node('div','eq-detail-head'),info=node('div','eq-card-info');info.append(node('h1','',item.name||'Без названия'),copyId(item.equipment_id));head.append(info,photo(item,true));w.append(head)
}
function stat(label,value){const c=node('div','eq-stat');c.append(node('span','',label),node('strong','',value));return c}
function phoneTargets(value){
 const raw=String(value??'').trim();if(!raw||!/^\+?[\d\s().\-]+$/.test(raw))return {raw,dial:'',international:''};
 let digits=raw.replace(/\D/g,''),international='';
 if(/^00\d{7,15}$/.test(digits)){digits=digits.slice(2);international='+'+digits}
 else if(raw.startsWith('+')&&/^\d{7,15}$/.test(digits))international='+'+digits;
 else if(/^380\d{9}$/.test(digits))international='+'+digits;
 else if(/^0\d{9}$/.test(digits))international='+38'+digits;
 const dial=international||(/^\d{7,15}$/.test(digits)?digits:'');
 return {raw,dial,international};
}
async function copyWorkPhone(value,button){
 try{
  try{if(!navigator.clipboard?.writeText)throw Error('clipboard');await navigator.clipboard.writeText(value)}
  catch{const t=node('textarea');t.value=value;t.readOnly=true;t.style.cssText='position:fixed;left:0;top:0;opacity:0;font-size:16px';document.body.append(t);try{t.select();t.setSelectionRange(0,t.value.length);if(!document.execCommand('copy'))throw Error('copy')}finally{t.remove()}}
  button.replaceChildren(icon('check'));button.title='Скопировано';button.setAttribute('aria-label','Номер скопирован');setTimeout(()=>{button.replaceChildren(icon('copy'));button.title='Скопировать номер';button.setAttribute('aria-label','Скопировать номер')},1400);
 }catch{alert('Не удалось скопировать номер')}
}
async function deleteWork(item,work,button){
 if(button.disabled||!visible||!club||!selected||selected.equipment_id!==item.equipment_id||work.equipment_id!==item.equipment_id||work.bowling_center!==club.name||item.bowling_center!==club.name||!work.work_id)return;
 if(!window.confirm('Удалить запись о работе от '+dateText(work.work_date)+'? Восстановить её не получится.'))return;
 const origin=signature,targetClub=club.name;const still=()=>visible&&signature===origin&&selected?.equipment_id===item.equipment_id&&club?.name===targetClub;
 button.disabled=true;matte(true);
 try{
  const token=await document.getElementById('gameFrame').contentWindow.gameManualToken();if(!still())return;if(!token)throw Error('Войдите в аккаунт заново.');
  const q=new URLSearchParams({select:'work_id,equipment_id,bowling_center',work_id:'eq.'+work.work_id,equipment_id:'eq.'+item.equipment_id,bowling_center:'eq.'+targetClub});
  const r=await fetch(BASE+'/rest/v1/equipment_works?'+q,{method:'DELETE',headers:{apikey:KEY,Authorization:'Bearer '+token,Accept:'application/json',Prefer:'return=representation'}});
  const rows=await r.json().catch(()=>null);if(!r.ok)throw Error(rows?.message||'Не удалось удалить запись.');
  if(!Array.isArray(rows)||rows.length!==1||String(rows[0].work_id)!==String(work.work_id)||String(rows[0].equipment_id)!==String(item.equipment_id)||rows[0].bowling_center!==targetClub)throw Error('База не подтвердила удаление.');
  if(still())await openDetail(item);
 }catch(e){if(still())alert(e.message||'Не удалось удалить запись.')}
 finally{if(still()){button.disabled=false;matte(false)}}
}
function workCard(item,work){
 const article=node('article','eq-work-card');
 function cell(cls,label,value){const c=node('div',cls);c.append(node('span','eq-cell-label',label),node('span','eq-cell-value',value));return c}
 const tools=node('div','eq-work-actions'),edit=node('button','eq-work-edit-link');edit.type='button';edit.title='Редактировать работу';edit.setAttribute('aria-label','Редактировать работу: '+dateText(work.work_date));edit.append(icon('edit'));edit.onclick=e=>{e.stopPropagation();editWork(item,work)};const remove=node('button','eq-work-delete-link');remove.type='button';remove.title='Удалить работу';remove.setAttribute('aria-label','Удалить работу: '+dateText(work.work_date));remove.append(icon('trash'));remove.onclick=e=>{e.stopPropagation();deleteWork(item,work,remove)};tools.append(edit,remove);
 const phone=phoneTargets(work.phone),contact=node('div','eq-work-contact'),number=cell('eq-work-phone','Телефон',phone.raw||'—');contact.append(number);
 if(phone.raw&&phone.raw!=='—'&&phone.raw!=='-'){const controls=node('div','eq-phone-actions');
  function link(label,url,glyph,tone){const a=node('a','eq-phone-action '+tone);a.href=url;a.title=label;a.setAttribute('aria-label',label);a.append(icon(glyph));a.onclick=e=>e.stopPropagation();return a}
  if(phone.dial)controls.append(link('Позвонить','tel:'+phone.dial,'phone-call','eq-phone-call'));
  const copy=node('button','eq-phone-action eq-phone-copy');copy.type='button';copy.title='Скопировать номер';copy.setAttribute('aria-label','Скопировать номер');copy.append(icon('copy'));copy.onclick=e=>{e.stopPropagation();copyWorkPhone(phone.dial||phone.raw,copy)};controls.append(copy);
  if(phone.international){controls.append(link('Открыть чат Viber','viber://chat?number='+encodeURIComponent(phone.international),'viber','eq-phone-viber'));const telegram=link('Открыть чат Telegram','https://t.me/'+phone.international,'telegram','eq-phone-telegram');telegram.target='_blank';telegram.rel='noopener noreferrer';controls.append(telegram)}contact.append(controls)
 }
 article.append(cell('eq-work-date','Дата',dateText(work.work_date)),cell('eq-cost','Сумма',amountText(work.amount)),tools,cell('eq-work-text','Перечень работ',work.description||'Описание отсутствует'),contact);return article
}
function renderWorks(w,item,works){
 const sums=works.map(x=>amountValue(x.amount)).filter(x=>x!==null);const stats=node('div','eq-stats');
 stats.append(stat('Записей',works.length),stat('Общая сумма',sums.length?amountFmt.format(sums.reduce((a,b)=>a+b,0)):'—'),stat('Последняя работа',works.length?dateText(works[0].work_date):'—'));w.append(stats);
 
 if(!works.length){w.append(stateCard('Пока нет записей','Нажмите + в верхней панели, чтобы добавить первую работу.'));return}
 const list=node('div','eq-history');
 for(const work of works)list.append(workCard(item,work));w.append(list);
}
async function openDetail(item){
 if(!visible||!club||item.bowling_center!==club.name)return;
 selected=item;searchOpen=false;searchText='';drawSearch=null;const req=beginLoad(),w=wrap();detailHeader(w,item,true);host.scrollTop=0;
 try{const works=await readRows('equipment_works',{select:'work_id,equipment_id,bowling_center,description,phone,amount,work_date',equipment_id:'eq.'+item.equipment_id,bowling_center:'eq.'+club.name,order:'work_date.desc,work_id.asc'},req.signal);if(!current(req))return;w.replaceChildren();detailHeader(w,item);renderWorks(w,item,works)}
 catch(e){if(!current(req))return;w.replaceChildren();detailHeader(w,item);w.append(stateCard('Не удалось загрузить историю',e.message))}
 finally{if(current(req))matte(false)}
}
async function writeRow(table,method,id,values,clubName,equipmentId){
 if(!['equipment','equipment_works'].includes(table)||!['POST','PATCH'].includes(method)||!clubName)throw Error('Недопустимая операция');
 const isWork=table==='equipment_works',key=isWork?'work_id':'equipment_id',cols=isWork?'work_id,equipment_id,bowling_center,description,phone,amount,work_date':'equipment_id,bowling_center,name,photo_path,image_url,image_source_path,photo_public_id,photo_format';
 const q=new URLSearchParams({select:cols});
 let body={...values};
 if(method==='PATCH'){if(id==null||String(id)==='')throw Error('Запись не выбрана');q.set(key,'eq.'+id);q.set('bowling_center','eq.'+clubName);if(isWork)q.set('equipment_id','eq.'+equipmentId)}
 else {body.bowling_center=clubName;if(isWork)body.equipment_id=equipmentId}
 const token=await document.getElementById('gameFrame').contentWindow.gameManualToken();
 const r=await fetch(BASE+'/rest/v1/'+table+'?'+q,{method,headers:{apikey:KEY,Authorization:'Bearer '+token,'Content-Type':'application/json',Prefer:method==='POST'?'return=representation,missing=default':'return=representation'},body:JSON.stringify(body)});
 const data=await r.json().catch(()=>null);
 if(!r.ok)throw Error(data?.message||'HTTP '+r.status);
 if(!Array.isArray(data)||data.length!==1||data[0][key]==null||data[0].bowling_center!==clubName||(method==='PATCH'&&String(data[0][key])!==String(id))||(isWork&&String(data[0].equipment_id)!==String(equipmentId)))throw Error('База не подтвердила сохранение. Обновите данные перед повтором.');
 return data[0];
}
function today(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function editDialog(title,fields,save){
 if(!visible||!club)return;
 closeEditor();const origin=signature,modal=node('dialog','eq-dialog');dialog=modal;const box=node('form','eq-form'),head=node('div','eq-dialog-head');head.append(node('h2','',title));let pending=false;
 const close=action('Закрыть','close',()=>{if(!pending)closeEditor()},'eq-icon-button');head.append(close);box.append(head);
 const inputMap={};
 for(const f of fields){const label=node('label','eq-form-label');label.append(node('span','',f.label));const input=node(f.type==='textarea'?'textarea':'input');if(f.type!=='textarea')input.type=f.type||'text';if(f.required)input.required=true;if(f.step)input.step=f.step;if(f.max)input.maxLength=f.max;if(f.placeholder)input.placeholder=f.placeholder;input.value=String(f.value??'');inputMap[f.key]=input;label.append(input);box.append(label)}
 const msg=node('p','eq-form-status');msg.setAttribute('role','status');box.append(msg);const row=node('div','eq-dialog-actions');const cancel=action('Отмена',null,()=>{if(!pending)closeEditor()}),submit=node('button','eq-button eq-primary','Сохранить');submit.type='submit';row.append(cancel,submit);box.append(row);modal.append(box);host.append(modal);
 modal.addEventListener('cancel',e=>{e.preventDefault();if(!pending)closeEditor()});
 box.onsubmit=async e=>{e.preventDefault();if(pending||origin!==signature||dialog!==modal)return;const values=Object.fromEntries(Object.entries(inputMap).map(([k,v])=>[k,String(v.value??'').trim()]));pending=true;for(const el of box.querySelectorAll('button,input,textarea'))el.disabled=true;msg.textContent='';modal.setAttribute('aria-busy','true');
 try{const next=await save(values);if(dialog!==modal||signature!==origin||!visible)return;closeEditor();await next()}
 catch(err){if(dialog===modal&&signature===origin){msg.textContent=err.message;msg.classList.add('eq-form-error')}}
 finally{pending=false;if(dialog===modal){modal.removeAttribute('aria-busy');for(const el of box.querySelectorAll('button,input,textarea'))el.disabled=false}}
 };
 modal.showModal();
}
const maxPhoto=8*1024*1024,photoTypes=['image/jpeg','image/png','image/webp','image/heic','image/heif'];
async function preparePhoto(original){
 let type=String(original.type||'').toLowerCase();if(!type){const ext=String(original.name||'').split('.').pop().toLowerCase();type={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',heic:'image/heic',heif:'image/heif'}[ext]||''}
 if(!photoTypes.includes(type)||!original.size)throw Error('Выберите фото JPG, PNG, WEBP или HEIC.');
 const bytes=await original.arrayBuffer();if(!bytes.byteLength)throw Error('Не удалось прочитать фотографию.');
 let file=new File([bytes],original.name||'photo.jpg',{type});
 if(file.size<=maxPhoto)return file;
 const local=URL.createObjectURL(file);
 try{
  const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=local});
  const scale=Math.min(1,2000/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));const context=canvas.getContext('2d');if(!context)throw Error();context.fillStyle='white';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(img,0,0,canvas.width,canvas.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.85));if(!blob||blob.size>maxPhoto)throw Error();file=new File([blob],'photo.jpg',{type:'image/jpeg'});return file;
 }catch{throw Error('Фото слишком большое. Выберите снимок до 8 МБ.')}finally{URL.revokeObjectURL(local)}
}

function closeNewEquipment(toList=false){
 if(!newEquipment||newEquipment.busy)return;if(newEquipment.dirty&&!window.confirm('Закрыть форму без сохранения?'))return;
 const item=newEquipment.item;disposeEquipmentForm();if(item&&!toList)openDetail(item);else loadList()
}
async function deleteEquipment(item){
 if(!visible||!club||newEquipment||!selected||selected.equipment_id!==item.equipment_id||item.bowling_center!==club.name)return;
 if(!window.confirm('Удалить технику «'+item.name+'» и всю историю её работ? Восстановить данные не получится.'))return;
 const origin=signature,center=club.name,still=()=>visible&&signature===origin&&club?.name===center&&selected?.equipment_id===item.equipment_id&&!newEquipment;
 setTopBar(item,true);matte(true);
 try{const token=await document.getElementById('gameFrame').contentWindow.gameManualToken();if(!still())return;if(!token)throw Error('Войдите в аккаунт заново.');
  const p=new URLSearchParams({club:center,equipment_id:item.equipment_id});
  const r=await fetch(BASE+'/functions/v1/equipment-entry?'+p,{method:'DELETE',headers:{apikey:KEY,Authorization:'Bearer '+token}}),data=await r.json().catch(()=>null);
  if(!r.ok||!data?.ok||data.equipment_id!==item.equipment_id)throw Error(data?.message||'База не подтвердила удаление.');
  if(still()){resetEquipmentPhotos();selected=null;await loadList()}
 }catch(e){if(still())alert(e.message||'Не удалось удалить технику.')}
 finally{if(still()){setTopBar(item);matte(false)}}
}
function equipmentExistingUrl(item){try{if(!item)return null;const mapped=item.image_source_path===item.photo_path&&item.image_url,u=new URL(String(mapped||item.photo_path||''));return u.protocol==='https:'?u.href:null}catch{return null}}
function openNewEquipment(item=null){
 if(!visible||!club||newEquipment||(!item&&selected)||(item&&(!selected||selected.equipment_id!==item.equipment_id||item.bowling_center!==club.name)))return;
 cancelLoad();closeEditor();closePhotoViewer();searchOpen=false;searchText='';drawSearch=null;
 const initialUrl=equipmentExistingUrl(item),state={item,center:club.name,identity:signature,request:crypto.randomUUID(),controller:new AbortController(),file:null,objectUrl:null,existingUrl:initialUrl,hasExisting:Boolean(item?.photo_public_id||initialUrl),photoAction:item?'keep':'remove',busy:false,dirty:false,preparing:false};
 newEquipment=state;setTopBar();const wrap=node('div','stock-entry-wrap'),form=node('form','stock-entry-form');
 const field=node('label','stock-entry-field','Название оборудования'),name=node('input');name.type='text';name.maxLength=200;name.required=true;name.autocomplete='off';name.value=item?.name||'';name.setAttribute('aria-label','Название оборудования');field.append(name);
 const photoSection=node('section','stock-entry-photo'),frame=node('div','stock-entry-photo-frame'),preview=node('button','stock-entry-preview stock-entry-preview-interactive'),clear=node('button','stock-entry-clear-photo'),picker=node('input');
 preview.type=clear.type='button';preview.title='Выбрать фото';preview.setAttribute('aria-label','Выбрать или заменить фото');clear.title='Удалить фото';clear.setAttribute('aria-label','Удалить фото');clear.append(icon('close'));clear.hidden=true;picker.type='file';picker.accept='image/*';picker.hidden=true;
 frame.append(preview,clear);photoSection.append(frame,picker);const status=node('p','stock-entry-status');status.setAttribute('role','status');const footer=node('div','stock-entry-footer'),save=node('button','stock-entry-save','Сохранить');save.type='submit';footer.append(save);form.append(field,photoSection,status,footer);wrap.append(form);host.classList.remove('eq-listing');host.replaceChildren(wrap);host.scrollTop=0;
 const still=()=>newEquipment===state&&visible&&signature===state.identity&&club?.name===state.center&&!state.controller.signal.aborted;
 function showPhoto(){preview.replaceChildren();preview.classList.remove('smb-photo-pending');const url=state.objectUrl||(state.photoAction==='keep'?state.existingUrl:null);if(!url){const empty=node('span','stock-entry-empty');empty.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m3 17 6-6 4 4 3-3 5 5"/></svg>';preview.append(empty);return}const img=node('img');img.alt='Фото техники';preview.classList.add('smb-photo-pending');img.onload=()=>{if(img.isConnected)preview.classList.remove('smb-photo-pending')};img.onerror=()=>{if(img.isConnected){preview.classList.remove('smb-photo-pending');preview.replaceChildren(node('span','stock-entry-empty','Не удалось показать фото'))}};preview.append(img);img.src=url}
 function update(){if(!still())return;name.disabled=state.busy;preview.disabled=clear.disabled=state.busy||state.preparing;clear.hidden=!(state.file||state.photoAction==='keep'&&state.hasExisting);save.disabled=state.busy||state.preparing||!name.value.trim()}
 name.oninput=()=>{state.dirty=true;status.textContent='';update()};preview.onclick=()=>{if(!state.busy&&!state.preparing)picker.click()};
 clear.onclick=()=>{if(state.busy||state.preparing)return;if(state.objectUrl)URL.revokeObjectURL(state.objectUrl);state.objectUrl=null;state.file=null;state.photoAction='remove';state.request=crypto.randomUUID();picker.value='';state.dirty=true;status.textContent='';showPhoto();update()};
 picker.onchange=async()=>{const original=picker.files?.[0];picker.value='';if(!original||state.busy)return;state.preparing=true;status.textContent='';update();try{const file=await preparePhoto(original);if(!still())return;if(state.objectUrl)URL.revokeObjectURL(state.objectUrl);state.file=file;state.objectUrl=URL.createObjectURL(file);state.photoAction='replace';state.request=crypto.randomUUID();state.dirty=true;showPhoto()}catch(e){if(still())status.textContent=e.message}finally{if(still()){state.preparing=false;update()}}};
 form.onsubmit=async e=>{e.preventDefault();if(!still()||save.disabled)return;state.busy=true;status.textContent='';update();setTopBar();matte(true);
  try{const token=await document.getElementById('gameFrame').contentWindow.gameManualToken();if(!token)throw Error('Войдите в аккаунт заново.');if(!still())return;const body=new FormData();body.set('club',state.center);body.set('name',name.value.trim());body.set('request_id',state.request);if(state.item){body.set('equipment_id',state.item.equipment_id);body.set('photo_action',state.photoAction)}if(state.file)body.set('file',state.file,state.file.name||'photo.jpg');
   const r=await fetch(BASE+'/functions/v1/equipment-entry'+(state.item?'?action=edit':''),{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+token},body,signal:state.controller.signal,cache:'no-store'}),data=await r.json().catch(()=>null);
   if(!r.ok||!data?.ok||!data.equipment?.equipment_id||data.equipment.bowling_center!==state.center)throw Error(data?.message||'Сервер не подтвердил сохранение.');
   if(!still())return;const saved=data.equipment;disposeEquipmentForm();resetEquipmentPhotos();openDetail(saved);host.scrollTop=0
  }catch(e){if(still())status.textContent=e.message||'Не удалось сохранить технику.'}finally{if(still()){state.busy=false;setTopBar();matte(false);update()}}
 };
 showPhoto();update();
 if(item?.photo_public_id){preview.classList.add('smb-photo-pending');privateEquipmentPhoto(item).then(url=>{if(still()&&state.photoAction==='keep'){state.existingUrl=url;showPhoto()}}).catch(()=>{if(still()&&state.photoAction==='keep'){preview.classList.remove('smb-photo-pending');status.textContent='Не удалось загрузить текущее фото. Можно выбрать новое.'}})}
}
function editEquipment(item){openNewEquipment(item||null)}
function editWork(item,work){
 const targetClub=club.name;editDialog(work?'Редактировать работу':'Добавить работу',[
 {key:'work_date',label:'Дата',type:'date',required:true,value:work?.work_date||today()},
 {key:'description',label:'Перечень работ',type:'textarea',required:true,value:work?.description},
 {key:'phone',label:'Телефон мастера',type:'tel',value:work?.phone},
 {key:'amount',label:'Сумма',type:'number',step:'0.01',value:work?.amount}
 ],async values=>{
 if(!values.description||!values.work_date)throw Error('Заполните дату и перечень работ');
 const amount=values.amount===''?null:Number(values.amount);if(amount!==null&&!Number.isFinite(amount))throw Error('Введите корректную сумму');
 await writeRow('equipment_works',work?'PATCH':'POST',work?.work_id,{description:values.description,phone:values.phone||null,amount,work_date:values.work_date},targetClub,item.equipment_id);
 return ()=>openDetail(item);
 });
}
function sync(account,auth,isVisible){
 if(!isVisible){if(visible){visible=false;signature='';disposeEquipmentForm();resetEquipmentPhotos();cancelLoad();closeEditor();closePhotoViewer();selected=null;items=[];searchOpen=false;searchText='';drawSearch=null;document.body.classList.remove('eq-search-open');host.replaceChildren();crumbs.replaceChildren();topActions.replaceChildren()}return}
 visible=true;
 if(!auth||auth.checking){if(signature!=='checking'){signature='checking';disposeEquipmentForm();resetEquipmentPhotos();cancelLoad();items=[];selected=null;setTopBar(null,false,false);host.replaceChildren();matte(true)}return}
 if(!account?.login){if(signature!=='signed-out'){signature='signed-out';disposeEquipmentForm();resetEquipmentPhotos();cancelLoad();items=[];selected=null;setTopBar(null,false,false);wrap().append(stateCard('Войдите в аккаунт','Для просмотра техники требуется вход.',action('Перейти в настройки',null,()=>{location.hash='settings'})))}return}
 const chosen=account.clubs?.find(c=>c.id===account.active);
 const next=String(account.login)+'|'+String(chosen?.id||'');
 if(signature===next)return;
 disposeEquipmentForm();resetEquipmentPhotos();signature=next;state=account;club=chosen;items=[];selected=null;searchOpen=false;searchText='';drawSearch=null;cancelLoad();host.replaceChildren();
 if(!club){setTopBar(null,false,false);wrap().append(stateCard('Боулинг-центр не выбран','Выберите доступный клуб в настройках.',action('Перейти в настройки',null,()=>{location.hash='settings'})));return}
 loadList();
}
document.addEventListener('click',event=>{if(!visible||!searchOpen||crumbs.querySelector('.eq-top-search')?.contains(event.target)||topActions.contains(event.target))return;setTimeout(()=>{if(visible&&searchOpen)closeSearch()},0)},true);

function capturePage(){if(!visible||!club||(!drawSearch&&!selected))return null;return {id:selected?.equipment_id||null,query:searchText.slice(0,160),search:searchOpen,scroll:host.scrollTop}}
function restorePage(x){if(!visible||!club||listLoading||!drawSearch)return false;const item=items.find(r=>String(r.equipment_id)===String(x.id)&&r.bowling_center===club.name);if(item){openDetail(item).then(()=>{if(visible&&selected===item)host.scrollTop=Math.max(0,Number(x.scroll)||0)})}else{searchText=String(x.query||'').slice(0,160);searchOpen=!!x.search;renderList();host.scrollTop=Math.max(0,Number(x.scroll)||0)}return true}

window.smbEquipment={capturePage,restorePage,sync};
})();
