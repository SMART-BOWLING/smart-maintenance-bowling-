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
const listSelect=select+',notebook_photos(photo_id,created_at),notebook_uploads(upload_id,status,error_message,created_at)';
const matte=on=>document.body.classList.toggle('notebook-loading',Boolean(on));
async function token(){return document.getElementById('gameFrame').contentWindow.gameManualToken()}
function headers(t){return{apikey:KEY,Authorization:'Bearer '+t}}
async function responseData(r){const data=await r.json().catch(()=>null);if(!r.ok){const e=Error(data?.message||data?.error||'HTTP '+r.status);e.httpStatus=r.status;throw e}return data}
async function db(t,method,params={},body,signal){
 const h={...headers(t),Accept:'application/json'};if(body!==undefined)h['Content-Type']='application/json';if(method!=='GET')h.Prefer='return=representation';
 return responseData(await fetch(BASE+'/rest/v1/notebook_notes?'+new URLSearchParams(params),{method,headers:h,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal}))
}
async function photo(t,noteId,method='GET',options={}){
 const params={note_id:noteId};if(options.id)params.photo_id=options.id;if(options.all)params.all='1';if(options.uploadId)params.upload_id=options.uploadId;if(options.retry)params.retry='1';
 const body=options.file?new FormData():undefined;if(body)body.set('file',options.file,options.filename||options.file.name||'photo.jpg');
 const r=await fetch(BASE+'/functions/v1/swift-action?'+new URLSearchParams(params),{method,headers:headers(t),body,cache:'no-store',signal:options.signal});
 if(method==='GET'&&r.ok){if(!/^image\/(jpeg|png|webp)/i.test(r.headers.get('Content-Type')||''))throw Error('Некорректная фотография');return r.blob()}
 return responseData(r)
}

/* IndexedDB holds only files awaiting confirmed receipt by the server; notes and media stay in Supabase/Cloudinary. */
let queueDB=null,queueOwner='',queueVersion=0,queueBusy=false,localJobs=[],acceptedJobs=new Map(),queueAbort=null,queueNote=null,retryOverrides=new Map(),received=new Set(),lastRows=[],lastSignature='',polling=false,listLoading=false;
function openQueue(){
 if(queueDB)return queueDB;queueDB=new Promise((resolve,reject)=>{
  if(!window.indexedDB){reject(Error('Браузер не поддерживает сохранение очереди фото.'));return}
  const req=indexedDB.open(window.smbBeta?'smb-notebook-pending-beta-v1':'smb-notebook-pending-v1',1);
  req.onupgradeneeded=()=>{const store=req.result.createObjectStore('uploads',{keyPath:'upload_id'});store.createIndex('owner','owner')};
  req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();queueDB=null};resolve(db)};req.onerror=()=>reject(req.error||Error('Не удалось открыть временное хранилище фото'));
 });queueDB.catch(()=>{queueDB=null});return queueDB;
}
async function queueRead(owner){
 const db=await openQueue();return new Promise((resolve,reject)=>{const tx=db.transaction('uploads','readonly'),r=tx.objectStore('uploads').index('owner').getAll(owner);r.onsuccess=()=>resolve(r.result||[]);r.onerror=()=>reject(r.error)})
}
async function queueWrite(puts=[],deletes=[]){
 const db=await openQueue();return new Promise((resolve,reject)=>{
  const tx=db.transaction('uploads','readwrite'),store=tx.objectStore('uploads');
  tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Не удалось сохранить очередь фото.'));
  try{for(const x of puts)store.put(x);for(const x of deletes)store.delete(x)}catch(e){try{tx.abort()}catch{}reject(e)}
 })
}
function pendingFor(row){
 const ready=new Set((row.notebook_photos||[]).map(x=>x.photo_id)),out=new Map();
 for(const x of row.notebook_uploads||[]){if(x.status!=='complete'&&!ready.has(x.upload_id))out.set(x.upload_id,{...x,local:false})}
 for(const x of [...localJobs,...acceptedJobs.values()])if(x.note_id===row.note_id&&!ready.has(x.upload_id)&&!out.has(x.upload_id)&&!(row.notebook_uploads||[]).some(j=>j.upload_id===x.upload_id&&j.status==='complete'))out.set(x.upload_id,{...x,local:true});
 return [...out.values()];
}
function signatureRows(rows){return JSON.stringify(rows.map(r=>[r.note_id,r.body,r.updated_at,(r.notebook_photos||[]).map(x=>x.photo_id),pendingFor(r).map(x=>[x.upload_id,x.status,x.error_message])]))}
function redrawLocal(){if(active()&&!listLoading&&!editor&&lastRows.length)paintRows(lastRows,true)}
async function jobBytes(job){
 const bytes=job.bytes instanceof ArrayBuffer?job.bytes:await job.file?.arrayBuffer();
 if(!bytes?.byteLength)throw Error('Фото не удалось прочитать. Выберите исходный снимок заново.');
 return bytes;
}
function mergedJobs(stored,owner){
 const jobs=new Map();
 for(const job of [...localJobs,...stored])if(job.owner===owner&&!received.has(job.upload_id))jobs.set(job.upload_id,job);
 for(const [id,job] of retryOverrides)if(job.owner===owner&&!received.has(id))jobs.set(id,job);
 return [...jobs.values()];
}
async function readJobs(owner){
 let stored=[];try{stored=await queueRead(owner)}catch{}
 return mergedJobs(stored,owner);
}
async function sendJob(t,job,signal){
 const bytes=await jobBytes(job);
 const file=new Blob([bytes],{type:job.fileType||job.file?.type||'image/jpeg'});
 const result=await photo(t,job.note_id,'POST',{file,filename:job.filename||job.file?.name||'photo.jpg',uploadId:job.upload_id,signal});
 if(!(result?.accepted&&result.upload_id===job.upload_id)&&result?.photo?.photo_id!==job.upload_id)throw Error('Сервер не подтвердил приём файла.');
 return result;
}
async function confirmReceived(job,result,version){
 if(queueOwner!==job.owner||queueVersion!==version)return;
 received.add(job.upload_id);retryOverrides.delete(job.upload_id);
 if(result?.accepted&&!result?.photo?.photo_id){const {bytes,file,...meta}=job;acceptedJobs.set(job.upload_id,{...meta,status:'queued'})}
 localJobs=localJobs.filter(x=>x.upload_id!==job.upload_id);
 // A deletion failure must never turn a successful server receipt into an upload failure.
 try{await queueWrite([],[job.upload_id])}catch{}
}
async function refreshQueue(){
 const owner=queueOwner,version=queueVersion;if(!owner)return;
 try{const jobs=await readJobs(owner);if(owner!==queueOwner||version!==queueVersion)return;localJobs=jobs;redrawLocal()}catch{/* Saving a new file reports storage failures without silently discarding it. */}
}
async function enqueueFile(noteId,item,t){
 const owner=queueOwner,version=queueVersion;if(!owner||owner!==identity)throw Error('Войдите в аккаунт заново.');
 if(!item.job){const bytes=await item.file.arrayBuffer();if(!bytes.byteLength)throw Error('Фото не удалось прочитать. Выберите его заново.');
  item.job={upload_id:crypto.randomUUID(),note_id:noteId,owner,bytes,fileType:item.file.type,filename:item.file.name||'photo.jpg',status:'queued',attempts:0,nextAt:Date.now(),created_at:new Date().toISOString()}}
 const job=item.job;
 try{await queueWrite([job])}
 catch{
  // Safari may refuse local storage. Keep the editor open until server receipt;
  // never silently discard the selected image or require storage cleanup.
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),45000);
  try{const result=await sendJob(t,job,controller.signal);await confirmReceived(job,result,version);return}
  catch(e){throw Error('Фото пока не принято сервером. Не закрывайте запись и повторите сохранение. '+(e.name==='AbortError'?'Превышено время ожидания.':e.message))}
  finally{clearTimeout(timeout)}
 }
 if(queueOwner!==owner||queueVersion!==version)throw Error('Аккаунт изменился. Фото осталось в вашей очереди.');
 localJobs=mergedJobs([job],owner);
}
async function drainQueue(){
 if(queueBusy||!queueOwner||navigator.onLine===false)return;
 queueBusy=true;const owner=queueOwner,version=queueVersion;
 try{
  const jobs=await readJobs(owner);
  for(const job of jobs){
   if(queueOwner!==owner||queueVersion!==version)return;
   if(job.status==='failed'||Number(job.nextAt||0)>Date.now())continue;
   queueAbort=new AbortController();queueNote=job.note_id;let timedOut=false;const timeout=setTimeout(()=>{timedOut=true;queueAbort?.abort()},45000);
   try{
    const t=await token();if(queueOwner!==owner||queueVersion!==version)return;
    const result=await sendJob(t,job,queueAbort.signal);
    await confirmReceived(job,result,version);
   }catch(e){
    if((queueAbort.signal.aborted&&!timedOut)||queueOwner!==owner||queueVersion!==version)return;
    const attempts=(job.attempts||0)+1;
    const permanent=[400,404,409,413].includes(e.httpStatus);
    const updated={...job,attempts,status:permanent||attempts>=10?'failed':'retry',nextAt:Date.now()+Math.min(300000,1500*2**attempts),error_message:timedOut?'Сервер не ответил за 45 секунд.':e.message};
    retryOverrides.set(job.upload_id,updated);
    // Store bytes rather than Safari's IndexedDB-backed Blob, and keep retry state in memory if storage rejects it.
    try{const bytes=await jobBytes(job);const {file,...meta}=updated;await queueWrite([{...meta,bytes,fileType:job.fileType||file?.type||'image/jpeg'}])}catch{}
   }finally{clearTimeout(timeout);queueAbort=null;queueNote=null}
   await refreshQueue();if(active())await pollQuiet();
  }
 }catch{/* An interrupted request remains in IndexedDB for the next session. */}
 finally{queueBusy=false;queueAbort=null;queueNote=null}
}
async function cancelLocal(noteId){
 if(queueNote===noteId)queueAbort?.abort();const owner=queueOwner;if(!owner)return;
 const jobs=await readJobs(owner);await queueWrite([],jobs.filter(x=>x.note_id===noteId).map(x=>x.upload_id));for(const job of jobs)if(job.note_id===noteId)retryOverrides.delete(job.upload_id);
 localJobs=localJobs.filter(x=>x.note_id!==noteId);for(const [id,j] of acceptedJobs)if(j.note_id===noteId)acceptedJobs.delete(id)
}
async function retryPending(noteId,job){
 try{
  if(job.local){const owner=queueOwner,version=queueVersion,jobs=await readJobs(owner),found=jobs.find(x=>x.upload_id===job.upload_id);
   if(!found||owner!==queueOwner||version!==queueVersion)return;
   // Retry immediately without first rewriting the saved photo on the phone.
   retryOverrides.set(found.upload_id,{...found,status:'queued',attempts:0,nextAt:Date.now(),error_message:null});
   await refreshQueue();drainQueue()}
  else{const t=await token();await photo(t,noteId,'POST',{uploadId:job.upload_id,retry:true});await pollQuiet()}
 }catch(e){window.alert(e.message)}
}
function pendingTile(noteId,job){
 const failed=job.status==='failed',retrying=job.status==='retry',clickable=job.local||failed||retrying;
 const b=button(clickable?'Проверить загрузку':'Фото отправляется','note-photo-tile '+(failed?'failed note-upload-failed':'smb-photo-pending'),()=>{
  if(!clickable)return;
  const detail=job.error_message||'Фото ожидает приёма сервером.';
  if(window.confirm(detail+'\n\nПовторить сейчас?'))retryPending(noteId,job)
 });b.setAttribute('aria-label',clickable?'Проверить загрузку':'Фото отправляется');b.title=job.error_message||'Фото отправляется в фоне';
 b.replaceChildren();if(failed||retrying)b.append(node('span','note-upload-symbol','!'));b.disabled=!clickable;return b;
}
function syncQueue(account,auth){
 const next=auth&&!auth.checking&&account?.login?String(account.login):'';
 if(next===queueOwner)return;
 queueVersion++;queueAbort?.abort();queueOwner=next;localJobs=[];acceptedJobs.clear();retryOverrides.clear();received.clear();
 if(next){refreshQueue().then(drainQueue)}
}
window.addEventListener('online',()=>{refreshQueue().then(drainQueue);if(active())pollQuiet()});
setInterval(()=>{if(queueOwner){drainQueue();if(active()&&!editor&&(localJobs.length||acceptedJobs.size||lastRows.some(r=>pendingFor(r).length)))pollQuiet()}},5000);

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
 const b=node('button','note-photo-tile smb-photo-pending');b.type='button';b.setAttribute('aria-label','Открыть фото');let url=null,started=false;
 async function start(){if(started)return;started=true;b.classList.add('smb-photo-pending');try{
  url=await imageUrl(noteId,item.photo_id);if(!b.isConnected)return;
  const img=node('img');img.alt='Фото записи';img.decoding='async';img.src=url;b.replaceChildren(img);b.classList.add('ready');b.classList.remove('smb-photo-pending','failed');
 }catch{if(b.isConnected){b.classList.remove('smb-photo-pending');b.classList.add('failed');b.replaceChildren(icon('photo'));started=false;b.title='Фото недоступно. Нажмите для повтора.'}}}
 b.onclick=async()=>{if(url){fullPhoto(url);return}await start();if(url&&b.isConnected)fullPhoto(url)};
 if(immediate||!('IntersectionObserver' in window))start();else{if(!observer)observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);e.target._loadPhoto?.()}},{root:host,rootMargin:'200px'});b._loadPhoto=start;observer.observe(b)}
 return b;
}
function dateString(value){const d=new Date(value);return Number.isNaN(d.getTime())?'':new Intl.DateTimeFormat('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Europe/Kyiv'}).format(d)}
function card(row){
 const article=node('article','note-card'),top=node('button','note-card-top');top.type='button';top.setAttribute('aria-label','Открыть запись');top.onclick=()=>openEditor(row);
 const rail=node('span','note-rail'),badge=icon('note'),info=node('span','note-card-info'),text=node('span','note-body',row.body||'Фото'),date=node('span','note-date',dateString(row.created_at));rail.append(badge);info.append(date,text);top.append(rail,info);article.append(top);
 const photos=row.notebook_photos||[],pending=pendingFor(row);if(photos.length||pending.length){const gallery=node('div','note-gallery');if(photos.length+pending.length===1)gallery.classList.add('single');for(const item of photos)gallery.append(photoTile(row.note_id,item));for(const j of pending)gallery.append(pendingTile(row.note_id,j));article.append(gallery)}
 return article
}
function closeEditor(force=false){
 if(!editor||editor.busy&&!force)return;
 if(!force&&editor.hasUnsaved?.()&&!window.confirm('Закрыть запись без сохранения изменений?'))return;
 closePhoto();const e=editor;editor=null;e.controller.abort();for(const x of e.pending)if(x.url)revoke(x.url);if(e.dialog.open)e.dialog.close();e.dialog.remove();if(!force&&e.changed&&e.epoch===epoch&&active())load()
}
function reset(){epoch++;requestId++;aborter?.abort();aborter=null;closeEditor(true);closePhoto();clearCache();for(const url of urls)URL.revokeObjectURL(url);urls.clear();host.replaceChildren();lastRows=[];lastSignature='';listLoading=false;refresh.disabled=add.disabled=true;matte(false)}
function arrangeCards(list){
 if(!('ResizeObserver' in window)||!list.children.length)return;
 list.classList.add('note-masonry');
 const fit=card=>{if(!card.isConnected)return;const span='span '+Math.max(1,Math.ceil((card.getBoundingClientRect().height+8)/4));if(card.style.gridRowEnd!==span)card.style.gridRowEnd=span};
 masonryObserver=new ResizeObserver(entries=>{for(const entry of entries)fit(entry.target)});
 for(const card of list.children){fit(card);masonryObserver.observe(card)}
}
function paintRows(rows,quiet=false){
 lastRows=rows;for(const row of rows)for(const j of row.notebook_uploads||[])acceptedJobs.delete(j.upload_id);
 const sig=signatureRows(rows);if(quiet&&sig===lastSignature)return;lastSignature=sig;
 observer?.disconnect();observer=null;masonryObserver?.disconnect();masonryObserver=null;
 const list=node('div','note-list');for(const row of rows)list.append(card(row));
 host.replaceChildren(rows.length?list:message('Блокнот пуст','Нажмите +, чтобы добавить первую запись.'));if(rows.length)arrangeCards(list);
}
async function pollQuiet(force=false){
 if(!active()||polling||listLoading||editor&&!force)return;polling=true;const current=epoch;
 try{const t=await token();const rows=await db(t,'GET',{select:listSelect,order:'created_at.desc','notebook_photos.order':'created_at.asc','notebook_uploads.order':'created_at.asc'});if(epoch===current&&Array.isArray(rows)&&active()&&!listLoading)paintRows(rows,true)}catch{}finally{polling=false}
}
async function load(){
 if(!active())return;listLoading=true;
 const current=epoch;aborter?.abort();aborter=new AbortController();const signal=aborter.signal,id=++requestId;refresh.disabled=add.disabled=true;matte(true);
 try{
  const t=await token();if(signal.aborted)return;
  const rows=await db(t,'GET',{select:listSelect,order:'created_at.desc','notebook_photos.order':'created_at.asc','notebook_uploads.order':'created_at.asc'},undefined,signal);
  if(!Array.isArray(rows))throw Error('Некорректный ответ базы данных');if(epoch!==current||id!==requestId)return;
  closePhoto();clearCache();paintRows(rows);
 }catch(e){if(epoch===current&&id===requestId&&!signal.aborted){clearCache();host.replaceChildren(message('Не удалось открыть блокнот',e.message))}}
 finally{if(epoch===current&&id===requestId){listLoading=false;refresh.disabled=add.disabled=false;matte(false)}}
}
function openEditor(row){const editable=!window.siteCan||window.siteCan(row?'notebook.edit':'notebook.create');if(!row&&!editable)return;
 if(!active()||editor)return;
 const d=node('dialog','note-dialog'),form=node('form','note-form'),bar=node('div','note-dialog-head note-editor-header'),label=node('strong','note-editor-title',row?'Запись':'Новая запись');
 form.id='smb-note-editor-form';
 const check='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
 const trash='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>';
 function control(aria,style,svg,fn){const b=button(aria,'note-editor-action '+style,fn);b.innerHTML=svg;b.title=aria;b.setAttribute('aria-label',aria);return b}
 const group=node('div','note-editor-actions');
 const del=control('Удалить запись','note-tone-danger',trash,deleteNote);del.hidden=!row||!!window.siteCan&&!window.siteCan('notebook.delete');
 const save=node('button','note-save-button');save.type='submit';save.setAttribute('form',form.id);save.append(node('span','note-save-icon'));save.firstChild.innerHTML=check;save.append(node('span','','Сохранить'));
 const close=control('Закрыть','note-tone-neutral',icons.close,()=>closeEditor());
 group.append(del,close);bar.append(label,group);
 const area=node('textarea','note-textarea');area.placeholder='Текст записи';area.setAttribute('aria-label','Текст записи');area.maxLength=20000;area.value=row?.body||'';area.readOnly=!editable;
 const gallery=node('div','note-edit-gallery'),input=node('input');input.type='file';input.accept='image/jpeg,image/png,image/webp,image/heic,image/heif';input.multiple=true;input.hidden=true;
 const fileButton=control('Добавить фото','note-tone-save',icons.plus,()=>input.click());
 const counter=node('span','note-photo-count'),photoHeader=node('div','note-image-actions'),photoGroup=node('div','note-editor-actions');
 photoGroup.append(counter,fileButton,input);photoHeader.append(node('strong','note-section-title','Фото'),photoGroup);
 const photoSection=node('section','note-photo-section');photoSection.append(photoHeader,gallery);
 const status=node('div','note-status');status.setAttribute('role','status');
 const footer=node('div','note-save-footer');footer.append(save);
 form.append(area,photoSection,status);d.append(bar,form,footer);document.body.append(d);
 const state={dialog:d,row:row||null,epoch,controller:new AbortController(),pending:[],photos:[...(row?.notebook_photos||[])],queued:row?pendingFor(row):[],removed:new Set(),busy:false,id:row?.note_id||crypto.randomUUID(),created:Boolean(row),changed:false};state.hasUnsaved=()=>area.value.trim()!==String(state.row?.body||'').trim()||state.pending.length>0||state.removed.size>0;editor=state;
 const still=()=>editor===state&&state.epoch===epoch;
 const total=()=>state.photos.filter(x=>!state.removed.has(x.photo_id)).length+state.queued.length+state.pending.length;
 function removeBtn(fn){const b=button('Убрать фото','note-photo-remove',fn);b.innerHTML=icons.close;b.setAttribute('aria-label','Убрать фото');b.disabled=!editable||state.busy;b.hidden=!editable;return b}
 function renderPhotos(){
  gallery.replaceChildren();for(const item of state.photos){if(state.removed.has(item.photo_id))continue;const box=node('div','note-edit-photo');box.append(photoTile(state.id,item,true),removeBtn(()=>{state.removed.add(item.photo_id);renderPhotos()}));gallery.append(box)}
  for(const job of state.queued){const box=node('div','note-edit-photo');box.append(pendingTile(state.id,job));gallery.append(box)}
  for(const item of state.pending){const box=node('div','note-edit-photo'),b=button('Открыть фото','note-photo-tile ready',()=>fullPhoto(item.url));const img=node('img');img.src=item.url;img.alt='Новое фото';b.replaceChildren(img);box.append(b,removeBtn(()=>{state.pending=state.pending.filter(x=>x!==item);revoke(item.url);renderPhotos()}));gallery.append(box)}
  counter.textContent=total()+'/10';fileButton.disabled=!editable||state.busy||total()>=10;fileButton.hidden=!editable;footer.hidden=!editable;gallery.hidden=total()===0;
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
   while(state.pending.length){const item=state.pending[0];await enqueueFile(state.id,item,t);revoke(item.url);state.pending.shift();const queued=localJobs.find(j=>j.upload_id===item.job.upload_id)||acceptedJobs.get(item.job.upload_id);if(queued&&!state.queued.some(j=>j.upload_id===queued.upload_id))state.queued.push({...queued,local:localJobs.some(j=>j.upload_id===queued.upload_id)});if(!still())return}
   if(still()){
    const existing=lastRows.find(x=>x.note_id===state.id),updated={...state.row,notebook_photos:state.photos,notebook_uploads:existing?.notebook_uploads||[]};
    const next=existing?lastRows.map(x=>x.note_id===state.id?updated:x):[updated,...lastRows];
    closeEditor(true);paintRows(next,true);drainQueue();pollQuiet();
   }
  }catch(e){if(still()){renderPhotos();status.textContent=(state.changed?'Текст сохранён в БД. ':'')+e.message}}
  finally{if(still())busy(false)}
 };
 async function deleteNote(){
  if(!state.created||state.busy||!window.confirm('Удалить запись и все прикреплённые фотографии?'))return;
  busy(true);status.textContent='';
  try{const t=await token();if(!still())return;await cancelLocal(state.id);if(state.photos.length||state.queued.length){await photo(t,state.id,'DELETE',{all:true});for(const item of state.photos)forgetPhoto(item.photo_id);state.photos=[]}
   const rows=await db(t,'DELETE',{note_id:'eq.'+state.id,select});if(!Array.isArray(rows)||rows.length!==1)throw Error('База не подтвердила удаление.');
   if(still()){closeEditor(true);load()}
  }catch(e){if(still()){renderPhotos();status.textContent=e.message}}finally{if(still())busy(false)}
 }
 d.addEventListener('cancel',e=>{e.preventDefault();closeEditor()});d.addEventListener('close',()=>{if(editor===state)closeEditor(true)});d.showModal();renderPhotos();
}
function sync(account,auth,isVisible){
 syncQueue(account,auth);
 if(!isVisible){if(visible){visible=false;identity='';reset()}return}visible=true;
 if(!auth||auth.checking){if(identity!=='checking'){identity='checking';reset();matte(true)}return}
 if(!account?.login){if(identity!=='signed-out'){identity='signed-out';reset();const box=message('Войдите в аккаунт','Для просмотра личного блокнота требуется вход.');box.append(button('Перейти в настройки','eq-button',()=>{location.hash='settings'}));host.replaceChildren(box)}return}
 const next=String(account.login);if(identity===next)return;identity=next;reset();load()
}
refresh.onclick=load;add.onclick=()=>openEditor(null);window.smbNotebook={sync};
})();