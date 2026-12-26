/* Read-only illustrated spare-parts library. Uses the site's existing authenticated session. */
(()=>{
'use strict';
const BASE="https://gntmfiuqvjyfhgjrqxim.supabase.co",KEY="sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd";
const host=document.getElementById('partsHost'),crumbs=document.getElementById('partsCrumbs'),actions=document.getElementById('partsActions');
const icons={
 video:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
 copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 scheme:'<rect x="3" y="3" width="7" height="6" rx="1"/><rect x="14" y="3" width="7" height="6" rx="1"/><rect x="8.5" y="15" width="7" height="6" rx="1"/><path d="M6.5 9v3h11V9M12 12v3"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',
 refresh:'<path d="M20 11a8 8 0 1 0-2.3 6M20 4v7h-7"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 maximize:'<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
 minimize:'<path d="M9 3v4a2 2 0 0 1-2 2H3M15 3v4a2 2 0 0 0 2 2h4M3 15h4a2 2 0 0 1 2 2v4M21 15h-4a2 2 0 0 0-2 2v4"/>'
};
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);return e};
function icon(name){const e=node('span','eq-icon');e.setAttribute('aria-hidden','true');e.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';return e}
function button(label,kind,fn,cls='smb-header-action eq-tone-search'){const b=node('button',cls);b.type='button';b.setAttribute('aria-label',label);b.title=label;b.append(icon(kind));b.onclick=fn;return b}
function message(title,description){const e=node('div','parts-state');e.append(node('strong','',title));if(description)e.append(node('p','',description));return e}
let visible=false,identity='',searchOpen=false,query='',items=[],requestId=0,aborter=null,viewer=null,grid=null,returnState=null;
function safeImage(value){try{const u=new URL(String(value));return u.protocol==='https:'?u.href:null}catch{return null}}
function closeViewer(){const d=viewer;if(!d)return;viewer=null;if(d.open)d.close();d.remove()}
function showViewer(item,url){
 closeViewer();const d=node('dialog','eq-image-dialog');viewer=d;d.setAttribute('aria-label','Фото запчасти '+item.part_number);
 const bar=node('div','eq-image-toolbar'),group=node('div','eq-image-controls'),area=node('div','eq-image-viewport'),img=node('img');
 bar.append(node('strong','',item.part_number),group);let natural=false;
 const zoom=button('Оригинальный размер','maximize',()=>setNatural(!natural),'eq-image-action'),close=button('Закрыть фото','close',closeViewer,'eq-image-action');
 function setNatural(value){natural=Boolean(value);area.classList.toggle('eq-image-natural',natural);zoom.replaceChildren(icon(natural?'minimize':'maximize'));zoom.setAttribute('aria-label',natural?'Вписать в экран':'Оригинальный размер');zoom.setAttribute('aria-pressed',String(natural));zoom.title=natural?'Вписать в экран':'Оригинальный размер';area.scrollTop=area.scrollLeft=0}
 group.append(zoom,close);setNatural(false);img.alt='Запчасть '+item.part_number;img.referrerPolicy='no-referrer';img.onclick=()=>setNatural(!natural);img.onerror=()=>{area.replaceChildren(message('Фото недоступно',''));zoom.disabled=true};img.src=url;area.append(img);d.append(bar,area);document.body.append(d);
 d.addEventListener('cancel',e=>{e.preventDefault();closeViewer()});d.addEventListener('close',()=>{if(viewer===d){viewer=null;d.remove()}});
 d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeViewer()});d.showModal();
}
function normalize(value){return String(value??'').toLowerCase().replace(/[^a-zа-яё0-9]/gi,'')}
function openScheme(item){if(!visible||!identity)return;const origin={identity,partNumber:String(item.part_number),query,searchOpen,scroll:host.scrollTop};if(!window.siteOpenManualFromLibrary?.(origin))window.alert('Выберите боулинг-центр в настройках')}
function card(item){
 const card=node('article','parts-card'),head=node('div','parts-card-header'),left=node('div','parts-number-line'),label=node('strong','parts-number',item.part_number);
 const copy=window.smbPartCardTools.copy(item.part_number),scheme=window.smbPartCardTools.scheme(()=>openScheme(item));
 left.append(copy,label);head.append(left,scheme);const preview=node('button','parts-preview'),url=safeImage(item.image_url);preview.type='button';preview.setAttribute('aria-label','Открыть фото запчасти '+item.part_number);card.append(head,preview);
 if(!url){preview.append(node('span','parts-image-missing','Фото недоступно'));preview.disabled=true;return card}
 const img=node('img');img.alt='Запчасть '+item.part_number;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';const thumbnail=/^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(url)?url.replace('/image/upload/','/image/upload/c_limit,w_720,q_auto,f_auto/'):url;let triedOriginal=thumbnail===url;preview.classList.add('smb-photo-pending');img.onload=()=>preview.classList.remove('smb-photo-pending');img.onerror=()=>{if(!triedOriginal){triedOriginal=true;img.src=url;return}preview.classList.remove('smb-photo-pending');preview.replaceChildren(node('span','parts-image-missing','Фото недоступно'));preview.disabled=true};img.src=thumbnail;preview.append(img);preview.onclick=()=>showViewer(item,url);return card;
}
function draw(){
 if(!grid)return;grid.replaceChildren();const text=normalize(query),filtered=items.filter(x=>!text||normalize(x.part_number).includes(text));if(!filtered.length){grid.append(message(text?'Ничего не найдено':'Библиотека пуста',text?'Проверьте номер запчасти.':''));return}
 const frag=document.createDocumentFragment();for(const item of filtered)frag.append(card(item));grid.append(frag);
}
function header(loading=false,enabled=true){
 crumbs.replaceChildren();actions.replaceChildren();document.body.classList.toggle('parts-search-open',enabled&&searchOpen);
 if(enabled&&searchOpen){const search=node('label','eq-top-search');const input=node('input');input.type='search';input.value=query;input.placeholder='Номер запчасти';input.setAttribute('aria-label','Поиск по номеру запчасти');input.disabled=loading;input.oninput=()=>{query=input.value;draw()};input.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();toggleSearch(false)}};search.append(input);const title=node('span','eq-crumb-root eq-search-title','Библиотека запчастей');title.setAttribute('aria-current','page');crumbs.append(title,search)}
 else{if(enabled){const back=window.siteManualLibraryParent?.()?node('button','eq-crumb-link','Мануалы'):node('span','eq-crumb-link','Мануалы');if(back.tagName==='BUTTON'){back.type='button';back.onclick=()=>window.siteReturnToManualsFromParts?.()}crumbs.append(back,node('span','eq-crumb-sep','›'))}const title=node('span',enabled?'eq-crumb-current':'eq-crumb-root','Библиотека запчастей');title.setAttribute('aria-current','page');crumbs.append(title)}
 if(!enabled)return;
 const searchButton=button(searchOpen?'Закрыть поиск':'Поиск запчасти',searchOpen?'close':'search',()=>toggleSearch(!searchOpen));searchButton.setAttribute('aria-expanded',String(searchOpen));searchButton.disabled=loading;
 const refresh=button('Обновить','refresh',load,'smb-header-action eq-tone-refresh');refresh.disabled=loading;actions.append(searchButton);if(!searchOpen&&!window.siteManualLibraryParent?.()&&window.siteManualGroupAllowed?.('videos')){const video=button('Видеомануалы','video',()=>window.siteOpenManualGroupPage?.('videos'),'smb-header-action eq-tone-history');video.disabled=loading;actions.append(video)}actions.append(refresh);
}
function toggleSearch(on){searchOpen=on;if(!on)query='';header();draw();if(on)crumbs.querySelector('input')?.focus()}
function matte(on){document.body.classList.toggle('parts-loading',Boolean(on))}
function cancel(){requestId++;aborter?.abort();aborter=null;matte(false)}
async function load(){
 if(!visible||!identity)return;
 cancel();const id=requestId;aborter=new AbortController();const signal=aborter.signal;grid=null;header(true);matte(true);
 try{const token=await document.getElementById('gameFrame').contentWindow.gameManualToken();const rows=[];
 for(let offset=0;;offset+=500){if(signal.aborted)return;const params=new URLSearchParams({select:'part_number,image_url',order:'part_number.asc',limit:'500',offset:String(offset)});const r=await fetch(BASE+'/rest/v1/parts_library?'+params,{headers:{apikey:KEY,Authorization:'Bearer '+token,Accept:'application/json'},cache:'no-store',signal});const data=await r.json().catch(()=>null);if(!r.ok)throw Error(data?.message||'HTTP '+r.status);if(!Array.isArray(data))throw Error('База вернула некорректный ответ');rows.push(...data);if(data.length<500)break}
 if(!visible||id!==requestId)return;items=rows.filter(x=>x?.part_number);const wrap=node('div','parts-wrap');grid=node('div','parts-grid');wrap.append(grid);host.replaceChildren(wrap);const restore=returnState?.identity===identity?returnState:null;returnState=null;if(restore){query=String(restore.query||'');searchOpen=!!restore.searchOpen}header();draw();host.scrollTop=restore?Math.max(0,Number(restore.scroll)||0):0;
 }catch(e){if(!visible||id!==requestId||signal.aborted)return;header();host.replaceChildren(message('Не удалось загрузить библиотеку',e.message))}
 finally{if(visible&&id===requestId)matte(false)}
}
function reset(){cancel();closeViewer();items=[];grid=null;searchOpen=false;query='';document.body.classList.remove('parts-search-open')}
function sync(account,auth,isVisible){
 if(!isVisible){if(visible){visible=false;identity='';reset();host.replaceChildren();crumbs.replaceChildren();actions.replaceChildren()}return}
 visible=true;
 if(!auth||auth.checking){if(identity!=='checking'){identity='checking';reset();header(false,false);host.replaceChildren();matte(true)}return}
 if(!account?.login){if(identity!=='signed-out'){identity='signed-out';reset();header(false,false);const box=message('Войдите в аккаунт','Для просмотра библиотеки требуется вход.');const b=node('button','eq-button','Перейти в настройки');b.type='button';b.onclick=()=>{location.hash='settings'};box.append(b);host.replaceChildren(box)}return}
 const next=String(account.login);if(identity===next)return;identity=next;reset();host.replaceChildren();load();
}
document.addEventListener('click',event=>{if(!visible||!searchOpen||crumbs.querySelector('.eq-top-search')?.contains(event.target)||actions.contains(event.target)||event.target.closest?.('.parts-card,.eq-image-dialog'))return;setTimeout(()=>{if(visible&&searchOpen)toggleSearch(false)},0)},true);

function capturePage(){return visible&&grid?{query:query.slice(0,160),search:searchOpen,scroll:host.scrollTop}:null}
function restorePage(x){if(!visible||!grid)return false;searchOpen=!!x.search;query=searchOpen?String(x.query||'').slice(0,160):'';header();draw();host.scrollTop=Math.max(0,Number(x.scroll)||0);return true}

window.smbParts={capturePage,restorePage,sync,restore:origin=>{returnState=origin},clearNavigation:()=>{returnState=null}};
})();
