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
let visible=false,identity='',epoch=0,requestId=0,aborter=null,editor=null,photoViewer=null,urls=new Set();
const active=()=>visible&&identity&&identity!=='checking'&&identity!=='signed-out';
async function token(){return document.getElementById('gameFrame').contentWindow.gameManualToken()}
function headers(t){return{apikey:KEY,Authorization:'Bearer '+t}}
async function responseData(r){const result=await r.json().catch(()=>null);if(!r.ok)throw Error(result?.message||result?.error||'HTTP '+r.status);return result}
async function db(t,method,params={},body,signal){
 const h={...headers(t),Accept:'application/json'};if(body!==undefined)h['Content-Type']='application/json';
 if(method!=='GET')h.Prefer='return=representation';
 const r=await fetch(BASE+'/rest/v1/notebook_notes?'+new URLSearchParams(params),{method,headers:h,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal});
 return responseData(r)
}
const select='note_id,body,photo_public_id,created_at,updated_at';
async function photo(t,id,method='GET',file,signal){
 const body=file?new FormData():undefined;if(file)body.set('file',file);
 const r=await fetch(BASE+'/functions/v1/notebook-photo?'+new URLSearchParams({note_id:id}),{method,headers:headers(t),body,cache:'no-store',signal});
 if(method==='GET'&&r.ok){if(!/^image\/(jpeg|png|webp)/i.test(r.headers.get('Content-Type')||''))throw Error('Некорректная фотография');return r.blob()}
 return responseData(r)
}
function blobUrl(blob){const url=URL.createObjectURL(blob);urls.add(url);return url}
function revoke(url){if(urls.has(url)){URL.revokeObjectURL(url);urls.delete(url)}}
function closePhoto(){const dialog=photoViewer;if(!dialog)return;photoViewer=null;if(dialog.open)dialog.close();dialog.remove()}
function fullPhoto(url){closePhoto();const d=node('dialog','note-photo-viewer');photoViewer=d;const bar=node('div','note-dialog-head');bar.append(node('strong','','Фото'),button('Закрыть','note-secondary',closePhoto));const img=node('img');img.src=url;img.alt='Фотография записи';d.append(bar,img);d.addEventListener('cancel',e=>{e.preventDefault();closePhoto()});d.addEventListener('close',()=>{if(photoViewer===d)closePhoto()});document.body.append(d);d.showModal()}
function closeEditor(force=false){
 if(!editor||editor.busy&&!force)return;
 closePhoto();const e=editor;editor=null;e.controller.abort();if(e.previewUrl)revoke(e.previewUrl);if(e.dialog.open)e.dialog.close();e.dialog.remove();if(!force&&e.changed&&e.epoch===epoch&&active())load()
}
function reset(){epoch++;requestId++;aborter?.abort();aborter=null;closeEditor(true);closePhoto();for(const url of urls)URL.revokeObjectURL(url);urls.clear();host.replaceChildren();refresh.disabled=add.disabled=true}
function card(row){
 const b=node('button','note-card');b.type='button';b.append(icon('note'));const info=node('span','note-card-info');
 info.append(node('span','note-body',row.body||'Фото'));
 if(row.photo_public_id)info.append(node('span','note-photo-label','Фото прикреплено'));
 b.append(info);b.onclick=()=>openEditor(row);return b
}
async function load(){
 if(!active())return;
 const current=epoch;aborter?.abort();aborter=new AbortController();const signal=aborter.signal,id=++requestId;refresh.disabled=true;
 host.replaceChildren(message('Загрузка блокнота…'));
 try{
  const t=await token();if(signal.aborted)return;
  const rows=await db(t,'GET',{select,order:'created_at.desc'},undefined,signal);
  if(!Array.isArray(rows))throw Error('Некорректный ответ базы данных');
  if(epoch!==current||id!==requestId)return;
  const list=node('div','note-list');for(const row of rows)list.append(card(row));
  host.replaceChildren(rows.length?list:message('Блокнот пуст','Нажмите +, чтобы добавить первую запись.'));
 }catch(e){if(epoch===current&&id===requestId&&!signal.aborted)host.replaceChildren(message('Не удалось загрузить блокнот',e.message))}
 finally{if(epoch===current&&id===requestId)refresh.disabled=add.disabled=false}
}
function openEditor(row){
 if(!active()||editor)return;
 const d=node('dialog','note-dialog'),form=node('form','note-form'),bar=node('div','note-dialog-head'),label=node('strong','',row?'Редактирование записи':'Новая запись');
 const close=button('Закрыть','note-icon-button',()=>closeEditor());close.innerHTML=icons.close;close.setAttribute('aria-label','Закрыть');bar.append(label,close);
 const area=node('textarea','note-textarea');area.placeholder='Текст записи';area.setAttribute('aria-label','Текст записи');area.maxLength=20000;area.value=row?.body||'';
 const preview=node('div','note-image-preview'),input=node('input');input.type='file';input.accept='image/jpeg,image/png,image/webp,image/heic,image/heif';input.hidden=true;
 const fileButton=button('Добавить фото','note-secondary',()=>input.click()),removeButton=button('Убрать фото','note-secondary',()=>{state.file=null;input.value='';state.removePhoto=Boolean(state.row?.photo_public_id);setPreview(null);fileButton.textContent='Добавить фото'});removeButton.hidden=true;
 const imageActions=node('div','note-image-actions');imageActions.append(fileButton,removeButton,input);
 const status=node('div','note-status');status.setAttribute('role','status');const footer=node('div','note-dialog-footer');
 const save=node('button','eq-button eq-primary','Сохранить');save.type='submit';
 const del=button('Удалить','note-danger',deleteNote);del.hidden=!row;footer.append(del,save);
 form.append(area,preview,imageActions,status,footer);d.append(bar,form);document.body.append(d);
 const state={dialog:d,row:row||null,epoch,controller:new AbortController(),file:null,removePhoto:false,previewUrl:null,busy:false,id:row?.note_id||crypto.randomUUID(),created:Boolean(row)};
 editor=state;
 function still(){return editor===state&&state.epoch===epoch}
 function setPreview(blob){
  if(state.previewUrl)revoke(state.previewUrl);state.previewUrl=null;preview.replaceChildren();
  removeButton.hidden=!blob&&!state.row?.photo_public_id||state.removePhoto&&!state.file;
  if(!blob)return;state.previewUrl=blobUrl(blob);const img=node('img');img.alt='Фото записи';img.src=state.previewUrl;const b=button('Открыть фото','note-preview-button',()=>fullPhoto(state.previewUrl));b.replaceChildren(img);preview.append(b);
 }
 function busy(on){state.busy=on;area.disabled=on;save.disabled=on;del.disabled=on;close.disabled=on;fileButton.disabled=on;removeButton.disabled=on;save.textContent=on?'Сохранение…':'Сохранить'}
 async function getPhoto(){
  if(!row?.photo_public_id)return;
  fileButton.textContent='Заменить фото';removeButton.hidden=false;preview.textContent='Загрузка фото…';
  try{const t=await token();const blob=await photo(t,state.id,'GET',undefined,state.controller.signal);if(still()&&!state.file&&!state.removePhoto)setPreview(blob)}
  catch(e){if(still()&&!state.file&&!state.removePhoto)preview.textContent=e.message}
 }
 input.onchange=()=>{
  const file=input.files?.[0];if(!file)return;
  if(file.size>8*1024*1024){status.textContent='Максимальный размер фото 8 МБ.';return}
  if(!['image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(file.type)){status.textContent='Выберите JPG, PNG, WEBP или HEIC.';return}
  state.file=file;state.removePhoto=false;status.textContent='';setPreview(file);fileButton.textContent='Заменить фото';removeButton.hidden=false;
 };
 form.onsubmit=async e=>{
  e.preventDefault();if(state.busy)return;
  const text=area.value.trim();if(!text&&!state.file&&(!state.row?.photo_public_id||state.removePhoto)){status.textContent='Введите текст или добавьте фото.';return}
  busy(true);status.textContent='';
  try{
   const t=await token();if(!still())return;
   const results=state.created?await db(t,'PATCH',{note_id:'eq.'+state.id,select},{body:text,updated_at:new Date().toISOString()}):await db(t,'POST',{select},{note_id:state.id,body:text});
   if(!Array.isArray(results)||results.length!==1)throw Error('База не подтвердила сохранение.');
   state.created=true;state.changed=true;state.row=results[0];del.hidden=false;label.textContent='Редактирование записи';
   if(!still())return;
   if(state.file){try{await photo(t,state.id,'POST',state.file)}catch(e){throw Error('Текст сохранён в БД, фото не загружено: '+e.message)}}
   else if(state.removePhoto){try{await photo(t,state.id,'DELETE')}catch(e){throw Error('Текст сохранён в БД, фото не удалено: '+e.message)}}
   if(still()){closeEditor(true);load()}
  }catch(e){if(still())status.textContent=e.message}
  finally{if(still())busy(false)}
 };
 async function deleteNote(){
  if(!state.created||state.busy||!window.confirm('Удалить эту запись?'))return;
  busy(true);status.textContent='';
  try{
   const t=await token();if(!still())return;
   if(state.row?.photo_public_id)await photo(t,state.id,'DELETE');
   const rows=await db(t,'DELETE',{note_id:'eq.'+state.id,select});
   if(!Array.isArray(rows)||rows.length!==1)throw Error('База не подтвердила удаление.');
   if(still()){closeEditor(true);load()}
  }catch(e){if(still())status.textContent=e.message}
  finally{if(still())busy(false)}
 }
 d.addEventListener('cancel',e=>{e.preventDefault();closeEditor()});d.addEventListener('close',()=>{if(editor===state)closeEditor(true)});
 d.showModal();getPhoto();
}
function sync(account,auth,isVisible){
 if(!isVisible){if(visible){visible=false;identity='';reset()}return}
 visible=true;
 if(!auth||auth.checking){if(identity!=='checking'){identity='checking';reset();host.replaceChildren(message('Проверка аккаунта…'))}return}
 if(!account?.login){if(identity!=='signed-out'){identity='signed-out';reset();const box=message('Войдите в аккаунт','Для просмотра личного блокнота требуется вход.');box.append(button('Перейти в настройки','eq-button',()=>{location.hash='settings'}));host.replaceChildren(box)}return}
 const next=String(account.login);if(identity===next)return;identity=next;reset();load();
}
refresh.onclick=load;add.onclick=()=>openEditor(null);window.smbNotebook={sync};
})();