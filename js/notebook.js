/* Private notebook: every read/write is authenticated and subject to owner RLS. */
(()=>{
'use strict';
const BASE="https://gntmfiuqvjyfhgjrqxim.supabase.co",KEY="sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd";
const host=document.getElementById('noteHost'),refresh=document.getElementById('noteRefreshButton'),add=document.getElementById('noteAddButton');
const icons={"note":"<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M6 3h13a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM7 3v18M11 8h6M11 12h6M11 16h4\"/></svg>","plus":"<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 5v14M5 12h14\"/></svg>","refresh":"<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M20 11a8 8 0 1 0-2.3 6M20 4v7h-7\"/></svg>","close":"<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"m6 6 12 12M18 6 6 18\"/></svg>","photo":"<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><circle cx=\"8.5\" cy=\"8.5\" r=\"1.5\"/><path d=\"m21 15-5-5L5 21\"/></svg>"};
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);return e};
function button(label,cls,fn){const b=node('button',cls,label);b.type='button';b.onclick=fn;return b}
function icon(kind){const s=node('span','manual-icon');s.innerHTML=icons[kind];return s}
function message(title,detail){const box=node('div','parts-state');box.append(node('strong','',title));if(detail)box.append(node('p','',detail));return box}
let visible=false,identity='',epoch=0,requestId=0,aborter=null,editor=null,photoViewer=null,observer=null,masonryObserver=null,urls=new Set(),photoCache=new Map();
const active=()=>visible&&identity&&identity!=='checking'&&identity!=='signed-out';
const select='note_id,body,created_at,updated_at';
const listSelect=select+',notebook_photos(photo_id,created_at)';
const matte=on=>document.body.classList.toggle('notebook-loading',Boolean(on));
async function token(){return document.getElementById('gameFrame').contentWindow.gameManualToken()}
function headers(t){return{apikey:KEY,Authorization:'Bearer '+t}}
async function responseData(r){const data=await r.json().catch(()=>null);if(!r.ok)throw Error(data?.message||data?.error||'HTTP '+r.status);return data}
async function db(t,method,params={},body,signal){
 const h={...headers(t),Accept:'application/json'};if(body!==undefined)h['Content-Type']='application/json';if(method!=='GET')h.Prefer='return=representation';
 return responseData(await fetch(BASE+'/rest/v1/notebook_notes?'+new URLSearchParams(params),{method,headers:h,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal}))
}
async function photo(t,noteId,method='GET',options={}){
 const params={note_id:noteId};if(options.id)params.photo_id=options.id;if(options.all)params.all='1';
 const body=options.file?new FormData():undefined;if(body)body.set('file',options.file);
 const r=await fetch(BASE+'/functions/v1/swift-action?'+new URLSearchParams(params),{method,headers:headers(t),body,cache:'no-store',signal:options.signal});
 if(method==='GET'&&r.ok){if(!/^image\/(jpeg|png|webp)/i.test(r.headers.get('Content-Type')||''))throw Error('Некорректная фотография');return r.blob()}
 return responseData(r)
}
function blobUrl(blob){const url=URL.createObjectURL(blob);urls.add(url);return url}
function revoke(url){if(urls.has(url)){URL.revokeObjectURL(url);urls.delete(url)}}
function clearCache(){observer?.disconnect();observer=null;masonryObserver?.disconnect();masonryObserver=null;for(const x of photoCache.values())if(x.url)revoke(x.url);photoCache.clear()}
function forgetPhoto(id){const entry=photoCache.get(id);if(entry?.url)revoke(entry.url);photoCache.delete(id)}
async function imageUrl(noteId,photoId){
 let entry=photoCache.get(photoId);if(entry)return entry.promise;
 const current=epoch,signal=aborter?.signal;entry={url:null,promise:null};photoCache.set(photoId,entry);
 entry.promise=(async()=>{
  try{const t=await token();const blob=await photo(t,noteId,'GET',{id:photoId,signal});
   if(!active()||epoch!==current||photoCache.get(photoId)!==entry)throw Error('Запрос отменён');
   return entry.url=blobUrl(blob);
  }catch(e){if(photoCache.get(photoId)===entry)photoCache.delete(photoId);throw e}
 })();return entry.promise;
}
function closePhoto(){const dialog=photoViewer;if(!dialog)return;photoViewer=null;if(dialog.open)dialog.close();dialog.remove()}
function fullPhoto(url){closePhoto();const d=node('dialog','note-photo-viewer');photoViewer=d;
 const bar=node('div','note-dialog-head'),close=button('Закрыть','note-icon-button',closePhoto);close.innerHTML=icons.close;close.setAttribute('aria-label','Закрыть фото');bar.append(node('strong','','Фото'),close);
 const img=node('img');img.src=url;img.alt='Фотография записи';d.append(bar,img);
 d.addEventListener('cancel',e=>{e.preventDefault();closePhoto()});d.addEventListener('close',()=>{if(photoViewer===d)closePhoto()});document.body.append(d);d.showModal()
}
function photoTile(noteId,item,immediate=false){
 const b=node('button','note-photo-tile');b.type='button';b.setAttribute('aria-label','Открыть фото');b.append(icon('photo'));let url=null,started=false;
 async function start(){if(started)return;started=true;try{
  url=await imageUrl(noteId,item.photo_id);if(!b.isConnected)return;
  const img=node('img');img.alt='Фото записи';img.decoding='async';img.src=url;b.replaceChildren(img);b.classList.add('ready');
 }catch{if(b.isConnected){b.classList.add('failed');started=false;b.title='Фото недоступно. Нажмите для повтора.'}}}
 b.onclick=async()=>{if(url){fullPhoto(url);return}await start();if(url&&b.isConnected)fullPhoto(url)};
 if(immediate||!('IntersectionObserver' in window))start();else{if(!observer)observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);e.target._loadPhoto?.()}},{root:host,rootMargin:'200px'});b._loadPhoto=start;observer.observe(b)}
 return b;
}
function dateString(value){const d=new Date(value);return Number.isNaN(d.getTime())?'':new Intl.DateTimeFormat('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Europe/Kyiv'}).format(d)}
function card(row){
 const article=node('article','note-card'),top=node('button','note-card-top');top.type='button';top.setAttribute('aria-label','Открыть запись');top.onclick=()=>openEditor(row);
 const rail=node('span','note-rail'),badge=icon('note'),info=node('span','note-card-info'),text=node('span','note-body',row.body||'Фото'),date=node('span','note-date',dateString(row.created_at));rail.append(badge);info.append(date,text);top.append(rail,info);article.append(top);
 const photos=row.notebook_photos||[];if(photos.length){const gallery=node('div','note-gallery');if(photos.length===1)gallery.classList.add('single');for(const item of photos)gallery.append(photoTile(row.note_id,item));article.append(gallery)}
 return article
}
function closeEditor(force=false){
 if(!editor||editor.busy&&!force)return;
 if(!force&&editor.hasUnsaved?.()&&!window.confirm('Закрыть запись без сохранения изменений?'))return;
 closePhoto();const e=editor;editor=null;e.controller.abort();for(const x of e.pending)if(x.url)revoke(x.url);if(e.dialog.open)e.dialog.close();e.dialog.remove();if(!force&&e.changed&&e.epoch===epoch&&active())load()
}
function reset(){epoch++;requestId++;aborter?.abort();aborter=null;closeEditor(true);closePhoto();clearCache();for(const url of urls)URL.revokeObjectURL(url);urls.clear();host.replaceChildren();refresh.disabled=add.disabled=true;matte(false)}
function arrangeCards(list){
 if(!('ResizeObserver' in window)||!list.children.length)return;
 list.classList.add('note-masonry');
 const fit=card=>{if(!card.isConnected)return;const span='span '+Math.max(1,Math.ceil((card.getBoundingClientRect().height+8)/4));if(card.style.gridRowEnd!==span)card.style.gridRowEnd=span};
 masonryObserver=new ResizeObserver(entries=>{for(const entry of entries)fit(entry.target)});
 for(const card of list.children){fit(card);masonryObserver.observe(card)}
}
async function load(){
 if(!active())return;
 const current=epoch;aborter?.abort();aborter=new AbortController();const signal=aborter.signal,id=++requestId;refresh.disabled=add.disabled=true;matte(true);
 try{
  const t=await token();if(signal.aborted)return;
  const rows=await db(t,'GET',{select:listSelect,order:'created_at.desc','notebook_photos.order':'created_at.asc'},undefined,signal);
  if(!Array.isArray(rows))throw Error('Некорректный ответ базы данных');if(epoch!==current||id!==requestId)return;
  closePhoto();clearCache();const list=node('div','note-list');
  for(const row of rows)list.append(card(row));
  host.replaceChildren(rows.length?list:message('Блокнот пуст','Нажмите +, чтобы добавить первую запись.'));if(rows.length)arrangeCards(list);
 }catch(e){if(epoch===current&&id===requestId&&!signal.aborted){clearCache();host.replaceChildren(message('Не удалось открыть блокнот',e.message))}}
 finally{if(epoch===current&&id===requestId){refresh.disabled=add.disabled=false;matte(false)}}
}
function openEditor(row){
 if(!active()||editor)return;
 const d=node('dialog','note-dialog'),form=node('form','note-form'),bar=node('div','note-dialog-head note-editor-header'),label=node('strong','note-editor-title',row?'Запись':'Новая запись');
 form.id='smb-note-editor-form';
 const check='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
 const trash='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>';
 function control(aria,style,svg,fn){const b=button(aria,'note-editor-action '+style,fn);b.innerHTML=svg;b.title=aria;b.setAttribute('aria-label',aria);return b}
 const group=node('div','note-editor-actions');
 const del=control('Удалить запись','note-tone-danger',trash,deleteNote);del.hidden=!row;
 const save=node('button','note-save-button');save.type='submit';save.setAttribute('form',form.id);save.append(node('span','note-save-icon'));save.firstChild.innerHTML=check;save.append(node('span','','Сохранить'));
 const close=control('Закрыть','note-tone-neutral',icons.close,()=>closeEditor());
 group.append(del,close);bar.append(label,group);
 const area=node('textarea','note-textarea');area.placeholder='Текст записи';area.setAttribute('aria-label','Текст записи');area.maxLength=20000;area.value=row?.body||'';
 const gallery=node('div','note-edit-gallery'),input=node('input');input.type='file';input.accept='image/jpeg,image/png,image/webp,image/heic,image/heif';input.multiple=true;input.hidden=true;
 const fileButton=control('Добавить фото','note-tone-save',icons.plus,()=>input.click());
 const counter=node('span','note-photo-count'),photoHeader=node('div','note-image-actions'),photoGroup=node('div','note-editor-actions');
 photoGroup.append(counter,fileButton,input);photoHeader.append(node('strong','note-section-title','Фото'),photoGroup);
 const photoSection=node('section','note-photo-section');photoSection.append(photoHeader,gallery);
 const status=node('div','note-status');status.setAttribute('role','status');
 const footer=node('div','note-save-footer');footer.append(save);
 form.append(area,photoSection,status);d.append(bar,form,footer);document.body.append(d);
 const state={dialog:d,row:row||null,epoch,controller:new AbortController(),pending:[],photos:[...(row?.notebook_photos||[])],removed:new Set(),busy:false,id:row?.note_id||crypto.randomUUID(),created:Boolean(row),changed:false};state.hasUnsaved=()=>area.value.trim()!==String(state.row?.body||'').trim()||state.pending.length>0||state.removed.size>0;editor=state;
 const still=()=>editor===state&&state.epoch===epoch;
 const total=()=>state.photos.filter(x=>!state.removed.has(x.photo_id)).length+state.pending.length;
 function removeBtn(fn){const b=button('Убрать фото','note-photo-remove',fn);b.innerHTML=icons.close;b.setAttribute('aria-label','Убрать фото');b.disabled=state.busy;return b}
 function renderPhotos(){
  gallery.replaceChildren();for(const item of state.photos){if(state.removed.has(item.photo_id))continue;const box=node('div','note-edit-photo');box.append(photoTile(state.id,item,true),removeBtn(()=>{state.removed.add(item.photo_id);renderPhotos()}));gallery.append(box)}
  for(const item of state.pending){const box=node('div','note-edit-photo'),b=button('Открыть фото','note-photo-tile ready',()=>fullPhoto(item.url));const img=node('img');img.src=item.url;img.alt='Новое фото';b.replaceChildren(img);box.append(b,removeBtn(()=>{state.pending=state.pending.filter(x=>x!==item);revoke(item.url);renderPhotos()}));gallery.append(box)}
  counter.textContent=total()+'/10';fileButton.disabled=state.busy||total()>=10;gallery.hidden=total()===0;
 }
 function busy(on){state.busy=on;d.classList.toggle('note-dialog-busy',on);d.setAttribute('aria-busy',String(on));area.disabled=save.disabled=del.disabled=close.disabled=on;fileButton.disabled=on||total()>=10;for(const b of gallery.querySelectorAll('.note-photo-remove'))b.disabled=on}
 input.onchange=()=>{
  const files=Array.from(input.files||[]);input.value='';status.textContent='';let rejected=0;
  for(const file of files){if(total()>=10||file.size>8*1024*1024||!['image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(file.type)){rejected++;continue}state.pending.push({file,url:blobUrl(file)})}
  if(rejected)status.textContent='До 10 фото на запись, не более 8 МБ каждое (JPG, PNG, WEBP, HEIC).';renderPhotos();
 };
 form.onsubmit=async e=>{
  e.preventDefault();if(state.busy)return;const text=area.value.trim();if(!text&&!total()){status.textContent='Введите текст или добавьте фото.';return}
  busy(true);status.textContent='';
  try{
   const t=await token();if(!still())return;
   const rows=state.created?await db(t,'PATCH',{note_id:'eq.'+state.id,select},{body:text,updated_at:new Date().toISOString()}):await db(t,'POST',{select},{note_id:state.id,body:text});
   if(!Array.isArray(rows)||rows.length!==1)throw Error('База не подтвердила сохранение.');
   state.created=true;state.changed=true;state.row=rows[0];del.hidden=false;label.textContent='Запись';
   if(!still())return;
   // Remove explicitly selected photos first so replacements also work when the note already has 10.
   for(const photoId of [...state.removed]){await photo(t,state.id,'DELETE',{id:photoId});state.photos=state.photos.filter(x=>x.photo_id!==photoId);state.removed.delete(photoId);forgetPhoto(photoId);if(!still())return}
   for(const item of [...state.pending]){const result=await photo(t,state.id,'POST',{file:item.file});if(!result?.photo?.photo_id)throw Error('База не подтвердила добавление фото. Обновите запись.');state.pending=state.pending.filter(x=>x!==item);state.photos.push(result.photo);revoke(item.url);if(!still())return}
   if(still()){closeEditor(true);load()}
  }catch(e){if(still()){renderPhotos();status.textContent=(state.changed?'Текст сохранён в БД. ':'')+e.message}}
  finally{if(still())busy(false)}
 };
 async function deleteNote(){
  if(!state.created||state.busy||!window.confirm('Удалить запись и все прикреплённые фотографии?'))return;
  busy(true);status.textContent='';
  try{const t=await token();if(!still())return;if(state.photos.length){await photo(t,state.id,'DELETE',{all:true});for(const item of state.photos)forgetPhoto(item.photo_id);state.photos=[]}
   const rows=await db(t,'DELETE',{note_id:'eq.'+state.id,select});if(!Array.isArray(rows)||rows.length!==1)throw Error('База не подтвердила удаление.');
   if(still()){closeEditor(true);load()}
  }catch(e){if(still()){renderPhotos();status.textContent=e.message}}finally{if(still())busy(false)}
 }
 d.addEventListener('cancel',e=>{e.preventDefault();closeEditor()});d.addEventListener('close',()=>{if(editor===state)closeEditor(true)});d.showModal();renderPhotos();
}
function sync(account,auth,isVisible){
 if(!isVisible){if(visible){visible=false;identity='';reset()}return}visible=true;
 if(!auth||auth.checking){if(identity!=='checking'){identity='checking';reset();matte(true)}return}
 if(!account?.login){if(identity!=='signed-out'){identity='signed-out';reset();const box=message('Войдите в аккаунт','Для просмотра личного блокнота требуется вход.');box.append(button('Перейти в настройки','eq-button',()=>{location.hash='settings'}));host.replaceChildren(box)}return}
 const next=String(account.login);if(identity===next)return;identity=next;reset();load()
}
refresh.onclick=load;add.onclick=()=>openEditor(null);window.smbNotebook={sync};
})();