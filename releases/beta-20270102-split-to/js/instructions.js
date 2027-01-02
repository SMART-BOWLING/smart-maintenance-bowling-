/* Club-scoped maintenance instructions and ordered text/photo/video steps. */
(()=>{'use strict';
const BASE='https://gntmfiuqvjyfhgjrqxim.supabase.co',KEY='sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd';
const $=id=>document.getElementById(id),host=$('instructionsHost'),crumbs=$('instructionsCrumbs'),actions=$('instructionsActions');
const allowed={skymall:'SKYMALL',blockbuster:'BLOCKBUSTER',ls_kh:'LUCKY STRIKE KH'},node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);return e};
const icons={search:'<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',add:'<path d="M12 5v14M5 12h14"/>',refresh:'<path d="M20 11a8 8 0 1 0-2.3 6M20 4v7h-7"/>',edit:'<path d="m14 5 5 5M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15z"/>',delete:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',book:'<path d="M12 6C9 4 5 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>',photo:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 6-6 4 4 3-3 5 5"/>',video:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',chevron:'<path d="m9 18 6-6-6-6"/>'};
icons.expandView='<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>';icons.panView='<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>';icons.prevStage='<path d="m15 18-6-6 6-6"/>';icons.nextStage='<path d="m9 18 6-6-6-6"/>';icons.minus='<path d="M5 12h14"/>';icons.resetView='<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/><circle cx="12" cy="12" r="3"/>';
const icon=k=>'<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>';
const button=(cls,text,fn,k)=>{const b=node('button',cls,k?undefined:text);b.type='button';b.onclick=fn;if(k){b.innerHTML=icon(k);b.setAttribute('aria-label',text);b.title=text}return b};
let visible=false,identity='',center='',epoch=0,aborter=null,loading=false,loaded=false,items=[],steps=[],view='list',selectedId=null,formState=null,taskOrigin=null,searchOpen=false,query='',searchField=null,searchInput=null,grid=null,viewer=null,observer=null,photoEpoch=0,listScroll=0;
const photos=new Map(),current=()=>items.find(i=>i.instruction_id===selectedId),ordered=id=>steps.filter(s=>s.instruction_id===id).sort((a,b)=>a.position-b.position),safeLink=raw=>{try{const u=new URL(raw);return ['http:','https:'].includes(u.protocol)&&u.hostname&&!u.username&&!u.password?u.href:null}catch{return null}};
function box(title,detail){const b=node('div','parts-state');b.append(node('strong','',title));if(detail)b.append(node('p','',detail));return b}
const token=async()=>{const t=await window.siteDataToken();if(!t)throw Error('Войдите повторно.');return t};
const headers=t=>({apikey:KEY,Authorization:'Bearer '+t,Accept:'application/json'});
function matte(on){loading=!!on;document.body.classList.toggle('instructions-loading',loading);host.setAttribute('aria-busy',String(loading))}
function top(label,k,fn,tone=k){const b=button('smb-header-action eq-top-action eq-tone-'+tone,label,fn,k);b.disabled=loading||!loaded;return b}
function header(){searchField=searchInput=null;crumbs.replaceChildren();actions.replaceChildren();if(!visible)return;
 if(taskOrigin){const all=taskOrigin.source==='all-tasks';if(all&&taskOrigin.fromTasks)crumbs.append(button('eq-crumb-link','Задачи',()=>window.siteReturnFromTaskInstruction?.(taskOrigin,'tasks')),node('span','eq-crumb-sep','›'));crumbs.append(button('eq-crumb-link',all?'Все задачи':'Задачи',()=>window.siteReturnFromTaskInstruction?.(taskOrigin)),node('span','eq-crumb-sep','›'),node('span','eq-crumb-current',current()?.title||'Инструкция'));updateHeaderProgress();return}
 if(!searchOpen){const parent=window.siteInstructionListParent?.(),back=parent?button('eq-crumb-link','Задачи',()=>{if(!loading&&!formState?.busy)window.siteReturnFromInstructionList?.()}):node('span','eq-crumb-root','Задачи');back.disabled=!!formState?.busy;crumbs.append(back,node('span','eq-crumb-sep','›'))}
 const root=view==='list'?node('span',searchOpen?'eq-crumb-root eq-search-title':'eq-crumb-current','Инструкции'):button('eq-crumb-link','Инструкции',()=>{if(!loading&&!formState?.busy)goList()});root.disabled=!!formState?.busy;crumbs.append(root);
 if(view!=='list'){const i=current();crumbs.append(node('span','eq-crumb-sep','›'));if(view==='detail'){crumbs.append(node('span','eq-crumb-current',i?.title||'Инструкция'))}else if(view==='title'&&!i){crumbs.append(node('span','eq-crumb-current','Новая инструкция'))}else{const b=button('eq-crumb-link',i?.title||'Инструкция',()=>{if(!formState?.busy)goDetail(selectedId)});b.disabled=!!formState?.busy;crumbs.append(b,node('span','eq-crumb-sep','›'),node('span','eq-crumb-current',view==='title'?'Редактирование':formState?.original?'Редактирование пункта':'Новый пункт'))}}
 if(view==='title'||view==='step')return;
 if(view==='list'){if(searchOpen){searchField=node('label','eq-top-search');searchInput=node('input');searchInput.type='search';searchInput.placeholder='Поиск инструкций';searchInput.value=query;searchInput.setAttribute('aria-label','Поиск инструкций');searchInput.oninput=()=>{query=searchInput.value;drawList()};searchInput.onkeydown=e=>{if(e.key==='Escape')toggleSearch(false)};searchField.append(searchInput);crumbs.append(searchField)}
 const s=top(searchOpen?'Закрыть поиск':'Поиск',searchOpen?'close':'search',()=>toggleSearch(!searchOpen),'search');s.setAttribute('aria-expanded',String(searchOpen));actions.append(s);if(!searchOpen)actions.append(top('Добавить инструкцию','add',()=>openTitle(null),'add'),top('Обновить','refresh',load,'refresh'));
 }else{actions.append(top('Добавить пункт','add',()=>openStep(null),'add'),top('Редактировать инструкцию','edit',()=>openTitle(current()),'edit'),top('Удалить инструкцию','delete',()=>removeInstruction(current()),'delete'),top('Обновить','refresh',load,'refresh'))}
}
function toggleSearch(on){if(view!=='list'||!loaded||loading)return;searchOpen=on;if(!on)query='';header();drawList();if(on)searchInput?.focus()}
function clearObserver(){observer?.disconnect();observer=null}
function clearPhotos(){photoEpoch++;for(const p of photos.values())if(p.url)URL.revokeObjectURL(p.url);photos.clear()}
function privatePhoto(s,size='thumb'){const key=s.bowling_center+'|'+s.step_id+'|'+s.photo_public_id+'|'+size,old=photos.get(key);if(old)return old.promise;const entry={url:null,promise:null},gen=photoEpoch;photos.set(key,entry);entry.promise=(async()=>{try{const t=await token();const params=new URLSearchParams({club:s.bowling_center,step_id:s.step_id,size,v:s.photo_public_id});const r=await fetch(BASE+'/functions/v1/instruction-entry?'+params,{headers:headers(t),cache:'default'});if(!r.ok||!/^image\/(jpeg|png|webp)/i.test(r.headers.get('Content-Type')||''))throw Error('Фото недоступно');const blob=await r.blob();if(gen!==photoEpoch||photos.get(key)!==entry)throw Error('Запрос отменён');return entry.url=URL.createObjectURL(blob)}catch(e){if(photos.get(key)===entry)photos.delete(key);throw e}})();return entry.promise}
function closeViewer(){if(!viewer)return;const d=viewer;viewer=null;d._onClose?.();if(d.open)d.close();d.remove()}
function openPhoto(s,thumb){closeViewer();const d=node('dialog','eq-image-dialog'),bar=node('div','eq-image-toolbar'),group=node('div','eq-image-controls'),area=node('div','eq-image-viewport'),img=node('img');viewer=d;d.setAttribute('aria-label','Фото инструкции');group.append(button('eq-image-action','Закрыть',closeViewer,'close'));bar.append(node('strong','','Фото инструкции'),group);img.alt='Фото пункта';if(thumb)img.src=thumb;else area.classList.add('smb-photo-pending');area.append(img);d.append(bar,area);document.body.append(d);d.addEventListener('cancel',e=>{e.preventDefault();closeViewer()});d.addEventListener('close',()=>{if(viewer===d)closeViewer()});d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeViewer()}});d.showModal();privatePhoto(s,'full').then(u=>{if(viewer!==d)return;img.src=u;area.classList.remove('smb-photo-pending')}).catch(()=>{if(viewer===d)area.classList.remove('smb-photo-pending')})}
// The schematic photo immediately below step 8, shared across all clubs.
const isClutchPhoto=s=>s.instruction_id==='2a64ef54'&&s.step_id==='30d07d17'&&s.content_type==='ФОТО';
// The two existing photos immediately below item 11 are retained as the
// "Схема" option. All clubs share these stable step IDs.
const wearKind=s=>s.content_type==='ФОТО'?(((isAmfGuide(s.instruction_id)&&s.step_id==='d7c17daf-e020-5338-a782-a7cfd9cf50ba')||(s.instruction_id===VPS_GUIDE_ID&&s.step_id==='009f4a193c434c939528ef654214bd4c'))?'fit':s.instruction_id==='2a64ef54'?({'9c3b43d4':'gear','8addae5c':'sleeve','9eb103eb':'fit'}[s.step_id]||null):null):null;
let wearLoad=null;const wearInlines=new Set();
function disposeWear(){for(const item of wearInlines)item.destroy();wearInlines.clear()}
function loadWear(){
 if(window.smbInstructionWear)return Promise.resolve(window.smbInstructionWear);
 if(!wearLoad)wearLoad=new Promise((resolve,reject)=>{const script=node('script');script.src=new URL('js/instruction-wear.js?v=20261231-fit-protrusion',document.baseURI).href;script.onload=()=>window.smbInstructionWear?resolve(window.smbInstructionWear):reject(Error('Модель недоступна'));script.onerror=()=>{script.remove();reject(Error('Не удалось загрузить 3D-модель'))};document.head.append(script)}).catch(e=>{wearLoad=null;throw e});
 return wearLoad;
}
// Embedded 3D cards are scrollable previews; only the expanded dialog is interactive.
// Keep native tap-to-open, but ignore scroll, drag and multi-touch gestures.
function setInstructionModelInteractive(area,interactive){
 const canvas=area.querySelector('.instruction-clutch-canvas');
 if(canvas){canvas.tabIndex=interactive?0:-1;if(!interactive&&document.activeElement===canvas)canvas.blur()}
}
function bindInstructionModelPreview(area,open){
 let press=null,blocked=false;
 const inline=()=>!!area.closest('.instruction-clutch-slot');
 area.addEventListener('pointerdown',e=>{if(!inline()||e.target!==area)return;if(e.isPrimary===false){blocked=true;return}press={id:e.pointerId,x:e.clientX,y:e.clientY};blocked=false},{passive:true});
 area.addEventListener('pointermove',e=>{if(press&&press.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>8)blocked=true},{passive:true});
 area.addEventListener('pointercancel',()=>{blocked=true;press=null},{passive:true});
 area.addEventListener('click',e=>{if(inline()&&e.target===area&&!blocked)open();press=null;blocked=false});
}
function addWearPhoto(card,s,i,kind,comparison=false){
 const title=kind==='fit'?'Шестерня со вставленной стальной гильзой':kind==='gear'?'Шестерня с изношенной втулкой · разрез':'Изношенная стальная втулка';
 const photo=(kind==='gear'||kind==='fit'||comparison)&&s?picture(s,i):null,slot=node('div','instruction-clutch-slot'),area=node('div','instruction-clutch-area');
 let active=true,alive=true,model=null,loadingModel=false,modal=null,panMode=false,watch=null;
 if(photo){photo.hidden=true;card.append(photo)}slot.hidden=false;area.append(node('div','instruction-clutch-status','Загрузка 3D…'));slot.append(area);card.append(slot);
 const scheme=photo&&!comparison?button('instruction-clutch-tab','Схема',()=>switchMode(false)):null,three=button('instruction-clutch-tab','3D',()=>switchMode(true)),tabs=node('div','instruction-clutch-tabs');
 tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Режим просмотра');if(scheme){tabs.append(scheme);scheme.setAttribute('aria-pressed','false')}tabs.append(three);three.setAttribute('aria-pressed','true');
 function switchMode(value){
  if(!alive||(!photo&&!value))return;
  if(!value&&modal&&viewer===modal)closeViewer();
  active=!!value;if(photo)photo.hidden=active;slot.hidden=!active;scheme?.setAttribute('aria-pressed',String(!active));three.setAttribute('aria-pressed',String(active));
  if(!active){if(photo._smbStart){observer?.unobserve(photo);photo._smbStart();photo._smbStart=null}return}
  if(model){model.resume();return}if(loadingModel)return;
  watch?.disconnect();watch=null;loadingModel=true;area.replaceChildren(node('div','instruction-clutch-status','Загрузка 3D…'));
  loadWear().then(m=>{loadingModel=false;if(!alive||!card.isConnected||!active)return;model=m.mount(area,{kind,onTap:openFull});setInstructionModelInteractive(area,false);bindInstructionModelPreview(area,openFull);area.append(button('instruction-icon instruction-clutch-expand','Развернуть 3D',openFull,'expandView'))}).catch(e=>{loadingModel=false;if(!alive||!active)return;const msg=node('div','instruction-clutch-status',e.message||'Не удалось открыть 3D-модель');msg.append(button('instruction-clutch-tab','Повторить',()=>switchMode(true)));area.replaceChildren(msg)});
 }
 function openFull(){
  if(!alive||!active||!model||modal)return;closeViewer();
  const d=node('dialog','eq-image-dialog instruction-clutch-dialog'),bar=node('div','eq-image-toolbar'),group=node('div','eq-image-controls');
  const pan=button('eq-image-action','Перемещение',()=>{panMode=model.setPanMode(!panMode);pan.setAttribute('aria-pressed',String(panMode))},'panView');pan.setAttribute('aria-pressed','false');
  group.append(pan,button('eq-image-action','Увеличить',()=>model.zoomIn(),'add'),button('eq-image-action','Уменьшить',()=>model.zoomOut(),'minus'),button('eq-image-action','Закрыть',closeViewer,'close'));
  bar.append(node('strong','',kind==='gear'||kind==='fit'?'3D — шестерня':'3D — втулка'),group);
  slot.style.minHeight=slot.getBoundingClientRect().height+'px';d.append(bar,area);setInstructionModelInteractive(area,true);modal=d;viewer=d;d.setAttribute('aria-label',title);document.body.append(d);
  d._onClose=()=>{modal=null;slot.style.minHeight='';slot.append(area);setInstructionModelInteractive(area,false);panMode=false;model?.setPanMode(false);model?.resume()};
  d.addEventListener('cancel',e=>{e.preventDefault();closeViewer()});d.addEventListener('close',()=>{if(viewer===d)closeViewer()});d.showModal();model.resume();
 }
 wearInlines.add({destroy(){alive=false;watch?.disconnect();watch=null;if(modal&&viewer===modal)closeViewer();model?.destroy();model=null}});
 // Do not block initial menu or unrelated instructions. The two models
 // enter only when this photo card approaches the viewport.
 if(typeof IntersectionObserver==='function'){watch=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)&&alive&&active)switchMode(true)},{root:host,rootMargin:'260px'});watch.observe(card)}else requestAnimationFrame(()=>{if(alive&&active)switchMode(true)});
 return tabs;
}



// Animations are real, ordered VIDEO records; a URL fragment is a persistent
// playback preference, never sent to the remote media server.
const ANIMATION_TYPE='АНИМАЦИЯ',ANIMATION_TAG='#smb-animation';
const directAnimationURL=raw=>{try{const link=safeLink(raw);if(!link)return null;const u=new URL(link);if(!/\.(mp4|webm|mov)$/i.test(u.pathname))return null;u.hash='';return u.href}catch{return null}};
const isAnimation=s=>s?.content_type==='ВІДЕО'&&String(s.video_url||'').endsWith(ANIMATION_TAG)&&!!directAnimationURL(s.video_url);
const markedAnimationURL=raw=>{const u=directAnimationURL(raw);return u?u+ANIMATION_TAG:null};
// Shared inline transport. Keep the original video node (and its position) when
// opening the expanded view; no second decoder or system video controls.
function addInstructionVideoPlayer(card,video,url,options={}){
 const {poster='',mode='manual',guide=false,onMetadata=null}=options;
 const shell=node('div','instruction-media-shell'),player=node('div','instruction-animation-player'),toggle=node('button','instruction-animation-toggle'),seek=node('input','instruction-animation-seek'),time=node('span','instruction-animation-time','0:00 / 0:00'),expand=button('instruction-animation-toggle instruction-media-expand','На весь экран',toggleExpanded,'expandView');
 const shrinkIcon='<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h5V3m13 5h-5V3M3 16h5v5m13-5h-5v5"/></svg>';
 let alive=true,ready=false,watch=null,ratio=0,attemptedAuto=false,userPaused=false,scrubbing=false,resumeAfterSeek=false,expanded=null,placeholder=null,fullscreenActive=false;
 const stamp=t=>{t=Math.max(0,Math.floor(Number.isFinite(t)?t:0));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
 const hasDuration=()=>Number.isFinite(video.duration)&&video.duration>0;
 const visibilityRatio=()=>expanded?1:ratio;
 const isGuideBusy=()=>guide&&amfPlaying&&amfPlaying!==video&&!amfPlaying.paused;
 toggle.type='button';seek.type='range';seek.min='0';seek.max='1';seek.step='0.05';seek.value='0';seek.disabled=true;
 seek.setAttribute('aria-label','Перемотка видео');time.setAttribute('aria-hidden','true');
 video.controls=false;video.removeAttribute('controls');video.playsInline=true;video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');
 video.setAttribute('disablepictureinpicture','');video.preload='metadata';if(poster)video.poster=poster;
 player.setAttribute('role','group');player.setAttribute('aria-label','Управление видео');player.append(toggle,seek,time,expand);shell.append(video,player);card.append(shell);
 function status(){
  const paused=video.paused&&!scrubbing,label=paused?'Воспроизвести':'Пауза';
  if(toggle.getAttribute('aria-label')!==label){toggle.setAttribute('aria-label',label);toggle.title=label;toggle.innerHTML=paused?'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4.5 15 10 7 15.5Z" fill="currentColor"/></svg>':'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 5v10M13 5v10" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>'}
 }
 function progress(){
  if(!alive)return;
  const d=hasDuration()?video.duration:0,t=scrubbing?Number(seek.value):Math.max(0,video.currentTime||0);
  seek.disabled=!d;seek.max=String(d||1);if(!scrubbing)seek.value=String(d?Math.min(d,t):0);
  seek.style.setProperty('--progress',(d?Math.max(0,Math.min(100,t/d*100)):0)+'%');
  if(d)seek.setAttribute('aria-valuetext',stamp(t)+' из '+stamp(d));else seek.removeAttribute('aria-valuetext');
  time.textContent=video.error?'Недоступно':stamp(t)+' / '+stamp(d);status();
 }
 function prepare(){if(!alive||ready||!url)return;ready=true;video.src=url;}
 function play(manual=false){
  if(!alive||document.hidden||scrubbing)return;
  if(!manual&&(userPaused||isGuideBusy()||(mode==='loop'?visibilityRatio()<=0:visibilityRatio()<.55)))return;
  if(manual){userPaused=false;attemptedAuto=true}
  prepare();if(video.error)video.load();if(video.ended)try{video.currentTime=0}catch{}
  const promise=video.play();if(promise&&typeof promise.catch==='function')promise.catch(()=>progress());progress();
 }
 function maybeAuto(){
  if(!alive||document.hidden||mode==='manual'||userPaused||scrubbing||isGuideBusy())return;
  if(mode==='loop'){if(visibilityRatio()>0&&video.paused)play();}
  else if(visibilityRatio()>=.55&&!attemptedAuto&&!video.ended&&video.paused){attemptedAuto=true;play();}
 }
 function visibility(){if(document.hidden)video.pause();else maybeAuto()}
 function togglePlayback(){if(!alive)return;if(video.paused||video.ended){play(true)}else{userPaused=true;attemptedAuto=true;video.pause()}progress()}
 function begin(){if(seek.disabled||scrubbing)return;attemptedAuto=true;resumeAfterSeek=!video.paused;scrubbing=true;video.pause();progress()}
 function move(){if(!hasDuration())return;const t=Math.max(0,Math.min(video.duration,Number(seek.value)));try{video.currentTime=t}catch{}progress()}
 function end(){if(!scrubbing)return;move();scrubbing=false;const resume=resumeAfterSeek;resumeAfterSeek=false;progress();if(resume)play(true);else userPaused=true}
 function started(){if(!alive)return;if(guide){pauseOtherGuideVideos(video);amfPlaying=video}attemptedAuto=true;progress()}
 function paused(){if(guide&&amfPlaying===video)amfPlaying=null;progress()}
 function metadata(){if(video.videoWidth&&video.videoHeight){video.style.aspectRatio=video.videoWidth+' / '+video.videoHeight;onMetadata?.(video)}progress()}
 function onFullscreenChange(){if(!expanded)return;if(document.fullscreenElement===shell){fullscreenActive=true}else if(fullscreenActive){fullscreenActive=false;if(viewer===expanded)closeViewer()}}
 function toggleExpanded(){
  if(!alive)return;if(expanded){if(viewer===expanded)closeViewer();return}
  closeViewer();prepare();
  const dialog=node('dialog','instruction-video-dialog');dialog.setAttribute('aria-label','Видео на весь экран');
  const wasPlaying=!video.paused;placeholder=node('div','instruction-media-placeholder');placeholder.style.height=shell.getBoundingClientRect().height+'px';shell.before(placeholder);
  expanded=dialog;viewer=dialog;dialog.append(shell);document.body.append(dialog);
  expand.innerHTML=shrinkIcon;expand.setAttribute('aria-label','Выйти из полноэкранного режима');expand.title='Выйти из полноэкранного режима';
  dialog._onClose=()=>{
   const resume=!video.paused;document.removeEventListener('fullscreenchange',onFullscreenChange);expanded=null;fullscreenActive=false;
   if(placeholder?.parentNode)placeholder.replaceWith(shell);placeholder=null;
   expand.innerHTML=icon('expandView');expand.setAttribute('aria-label','На весь экран');expand.title='На весь экран';
   if(document.fullscreenElement===shell&&document.exitFullscreen)document.exitFullscreen().catch(()=>{});
   if(alive&&resume&&visibilityRatio()>0&&video.paused)play(true);progress();
  };
  dialog.addEventListener('cancel',e=>{e.preventDefault();if(viewer===dialog)closeViewer()});dialog.addEventListener('close',()=>{if(viewer===dialog)closeViewer()});
  dialog.showModal();document.addEventListener('fullscreenchange',onFullscreenChange);
  // iOS Safari may not implement element fullscreen; the viewport-sized modal remains
  // usable with the same custom controls instead of falling back to the system player.
  if(shell.requestFullscreen&&document.fullscreenEnabled){try{shell.requestFullscreen().catch(()=>{})}catch{}}
  if(wasPlaying&&video.paused)play(true);
 }
 toggle.addEventListener('click',togglePlayback);video.addEventListener('click',togglePlayback);
 seek.addEventListener('pointerdown',begin);seek.addEventListener('input',move);seek.addEventListener('change',end);seek.addEventListener('pointercancel',end);seek.addEventListener('blur',end);window.addEventListener('pointerup',end);
 for(const ev of ['durationchange','timeupdate','seeking','seeked','error','emptied'])video.addEventListener(ev,progress);
 video.addEventListener('loadedmetadata',metadata);video.addEventListener('play',started);video.addEventListener('pause',paused);video.addEventListener('ended',paused);
 document.addEventListener('visibilitychange',visibility);
 if(typeof IntersectionObserver==='function'){
  const threshold=mode==='loop'?[0,.01]:[0,.18,.55,.8,1];
  watch=new IntersectionObserver(es=>{for(const e of es){ratio=e.intersectionRatio;if(e.isIntersecting)prepare();if(!expanded&&(mode==='loop'?!e.isIntersecting:ratio<.18))video.pause();else maybeAuto()}},{root:host,threshold});
  watch.observe(card)
 }else{ratio=1;prepare();if(mode!=='manual')requestAnimationFrame(maybeAuto)}
 progress();
 wearInlines.add({destroy(){alive=false;watch?.disconnect();window.removeEventListener('pointerup',end);document.removeEventListener('visibilitychange',visibility);if(expanded&&viewer===expanded)closeViewer();if(guide&&amfPlaying===video)amfPlaying=null;video.pause();video.removeAttribute('src');video.load()}})
}
function addInstructionAnimation(card,s){
 const video=node('video','instruction-video'),url=directAnimationURL(s.video_url);
 const name=url?new URL(url).pathname.split('/').pop():'',seizure=/^seizure-real-models-/.test(name),backlash=/^backlash-overview-/.test(name),clutch=/^clutch-assembly-final/.test(name);
 card.classList.add('instruction-animation-card');card.style.setProperty('--animation-card-width',(seizure?600:backlash?600:clutch?706:900)+'px');card.setAttribute('aria-label','Анимация инструкции');video.setAttribute('aria-label','Анимация инструкции');
 video.muted=true;video.defaultMuted=true;video.setAttribute('muted','');video.loop=true;
 video.style.cssText='display:block;width:100%;height:auto;aspect-ratio:'+(seizure?'1392 / 1392':backlash?'1360 / 1360':clutch?'1332 / 1132':'16 / 9')+';object-fit:contain;background:var(--background);border-radius:0;max-width:100%;max-height:none;';
 const poster=seizure||backlash||clutch?new URL(seizure?'wear-animation-poster.jpg':backlash?'backlash-animation-poster.jpg':'clutch-assembly-poster.jpg',document.baseURI).href:'';
 addInstructionVideoPlayer(card,video,url,{poster,mode:'loop',guide:isDistributorGuide(s.instruction_id),onMetadata:v=>card.style.setProperty('--animation-card-width',Math.min(960,Math.round(600*v.videoWidth/v.videoHeight))+'px')});
}

let clutchLoad=null,clutchInline=null;
function disposeClutch(){disposeWear();if(!clutchInline)return;const c=clutchInline;clutchInline=null;c.destroy()}
function loadClutch(){
 if(window.smbInstructionClutch)return Promise.resolve(window.smbInstructionClutch);
 if(!clutchLoad)clutchLoad=new Promise((resolve,reject)=>{const script=node('script');script.src=new URL('js/instruction-clutch.js?v=20261230-smooth-clutch',document.baseURI).href;script.onload=()=>window.smbInstructionClutch?resolve(window.smbInstructionClutch):reject(Error('Модель недоступна'));script.onerror=()=>{script.remove();reject(Error('Не удалось загрузить 3D-модель'))};document.head.append(script)}).catch(e=>{clutchLoad=null;throw e});
 return clutchLoad;
}
function addClutchPhoto(card,s,i){
 const photo=picture(s,i),modelSlot=node('div','instruction-clutch-slot'),area=node('div','instruction-clutch-area'),sliderRow=node('div','instruction-clutch-slider-row'),label=node('div','instruction-clutch-stage','Муфта в сборе'),slider=node('input','instruction-clutch-slider');
 let active=true,alive=true,model=null,loadingModel=false,progress=0,targetProgress=0,names=[],modal=null,panMode=false,clutchObserver=null,animation=0,lastDraw=0;
 slider.type='range';slider.min='0';slider.max='1200';slider.step='1';slider.value='0';slider.disabled=true;slider.setAttribute('aria-label','Поэтапная разборка муфты');sliderRow.hidden=true;modelSlot.hidden=false;photo.hidden=true;area.append(node('div','instruction-clutch-status','Загрузка 3D…'));
 const sbtn=button('instruction-clutch-tab','Схема',()=>switchMode(false)),mbtn=button('instruction-clutch-tab','3D',()=>switchMode(true));
 const tabs=node('div','instruction-clutch-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Режим просмотра');tabs.append(sbtn,mbtn);sbtn.setAttribute('aria-pressed','false');mbtn.setAttribute('aria-pressed','true');
 const back=button('instruction-icon instruction-clutch-small','Предыдущий этап',()=>jump(-1),'prevStage'),next=button('instruction-icon instruction-clutch-small','Следующий этап',()=>jump(1),'nextStage'),resetView=button('instruction-icon instruction-clutch-small','Сбросить ракурс',()=>model?.reset(),'resetView');
 const sliderLine=node('div','instruction-clutch-slider-line');sliderLine.append(back,slider,next,resetView);sliderRow.append(label,sliderLine);modelSlot.append(area);card.append(photo,modelSlot);
 function updateStage(){
  const pos=progress*names.length,step=Math.min(names.length,Math.max(1,Math.ceil(pos-1e-7)));
  const title=progress<=0?'Муфта в сборе':progress>=1?'Муфта разобрана':step+' / '+names.length+' · '+names[step-1];
  label.textContent=title;slider.setAttribute('aria-valuetext',title);back.disabled=!model||targetProgress<=0;next.disabled=!model||targetProgress>=1;resetView.disabled=!model;
 }
 function applyProgress(v,moveThumb){progress=Math.max(0,Math.min(1,v));if(moveThumb)slider.value=String(Math.round(progress*Number(slider.max)));model?.setProgress(progress);updateStage()}
 function stopAnimation(){if(animation)cancelAnimationFrame(animation);animation=0;targetProgress=progress;slider.value=String(Math.round(progress*Number(slider.max)));updateStage()}
 function animateTo(raw,byArrow=false){
  if(!model||!modal)return;const goal=Math.max(0,Math.min(1,raw)),start=progress,distance=Math.abs(goal-start);
  if(animation)cancelAnimationFrame(animation);animation=0;targetProgress=goal;
  if(distance<1e-6){applyProgress(goal,true);return}
  // A step button traverses a whole mechanical operation smoothly instead
  // of jumping. Manual scrubbing follows the target with bounded speed.
  const springStep=byArrow&&Math.floor(Math.min(start,goal)*names.length+1e-6)===1;const perStep=springStep?2100:1600;const duration=byArrow?Math.max(perStep,Math.min(6500,distance*names.length*perStep)):Math.max(240,Math.min(6500,240+distance*12000));
  let since=null;lastDraw=0;updateStage();
  function tick(now){
   animation=0;if(!alive||!modal||!model)return;if(since===null)since=now;
   const t=Math.max(0,Math.min(1,(now-since)/duration)),u=t*t*(3-2*t);
   // 30fps is sufficient for an exploded view; avoid rebuilding spring
   // geometry on every display refresh on a phone.
   if(t===1||!lastDraw||now-lastDraw>=30){lastDraw=now;applyProgress(start+(goal-start)*u,byArrow||t===1)}
   if(t<1)animation=requestAnimationFrame(tick);else targetProgress=progress;
  }
  animation=requestAnimationFrame(tick);
 }
 function jump(d){const v=targetProgress*names.length;if(!names.length)return;animateTo((d>0?Math.floor(v+1e-6)+1:Math.ceil(v-1e-6)-1)/names.length,true)}
 slider.addEventListener('input',()=>animateTo(Number(slider.value)/Number(slider.max)));updateStage();
 function switchMode(value){
  if(!alive)return;active=value;photo.hidden=value;modelSlot.hidden=!value;sbtn.setAttribute('aria-pressed',String(!value));mbtn.setAttribute('aria-pressed',String(value));
  if(!value)return;if(model){model.resume();return}if(loadingModel)return;
  clutchObserver?.disconnect();clutchObserver=null;loadingModel=true;area.replaceChildren(node('div','instruction-clutch-status','Загрузка 3D…'));
  loadClutch().then(m=>{loadingModel=false;if(!alive||!card.isConnected||!active)return;model=m.mount(area,{onTap:openFull});setInstructionModelInteractive(area,false);bindInstructionModelPreview(area,openFull);const expand=button('instruction-icon instruction-clutch-expand','Развернуть 3D',openFull,'expandView');area.append(expand);names=m.stageNames;slider.max=String(names.length*100);slider.disabled=false;targetProgress=progress;applyProgress(progress,true)}).catch(e=>{loadingModel=false;if(!alive||!active)return;const msg=node('div','instruction-clutch-status',e.message||'Не удалось открыть 3D-модель');msg.append(button('instruction-clutch-tab','Повторить',()=>switchMode(true)));area.replaceChildren(msg)});
 }
 function openFull(){
  if(!alive||!active||!model||modal)return;closeViewer();
  const d=node('dialog','eq-image-dialog instruction-clutch-dialog'),bar=node('div','eq-image-toolbar'),group=node('div','eq-image-controls');
  const pan=button('eq-image-action','Перемещение',()=>{panMode=!panMode;model.setPanMode(panMode);pan.setAttribute('aria-pressed',String(panMode))},'panView');pan.setAttribute('aria-pressed',String(panMode));
  group.append(pan,button('eq-image-action','Увеличить',()=>model.zoomIn(),'add'),button('eq-image-action','Уменьшить',()=>model.zoomOut(),'minus'),button('eq-image-action','Закрыть',closeViewer,'close'));
  bar.append(node('strong','','3D — муфта'),group);
  // Move the existing canvas and slider, not a second renderer; retain the
  // chosen angle, zoom and disassembly position on closing the large view.
  modelSlot.style.minHeight=modelSlot.getBoundingClientRect().height+'px';sliderRow.hidden=false;d.append(bar,area,sliderRow);setInstructionModelInteractive(area,true);modal=d;viewer=d;d.setAttribute('aria-label','3D-модель муфты');document.body.append(d);
  d._onClose=()=>{stopAnimation();modal=null;sliderRow.hidden=true;sliderRow.remove();modelSlot.style.minHeight='';modelSlot.append(area);setInstructionModelInteractive(area,false);panMode=false;model?.setPanMode(false);model?.resume()};
  d.addEventListener('cancel',e=>{e.preventDefault();closeViewer()});d.addEventListener('close',()=>{if(viewer===d)closeViewer()});d.showModal();model.resume();
 }
 clutchInline={destroy(){alive=false;clutchObserver?.disconnect();stopAnimation();if(modal&&viewer===modal)closeViewer();model?.destroy();model=null}};
 // Default to 3D but do not load this heavy model on unrelated pages or
 // until the instruction photo is approaching the visible scroll area.
 if(typeof IntersectionObserver==='function'){clutchObserver=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)&&alive&&active)switchMode(true)},{root:host,rootMargin:'300px'});clutchObserver.observe(card)}else requestAnimationFrame(()=>{if(alive&&active)switchMode(true)});
 return tabs;
}
function picture(s,i){const b=button('instruction-photo','',()=>openPhoto(s,b.querySelector('img')?.src));b.setAttribute('aria-label','Открыть фото');const missing=()=>{b.classList.remove('smb-photo-pending');b.disabled=true;b.replaceChildren(node('span','instruction-photo-placeholder','Фото недоступно'))};if(!s.photo_public_id){missing();return b}
 const img=node('img');img.alt='Фото пункта '+s.position;img.decoding='async';b.append(img);b.classList.add('smb-photo-pending');img.onload=()=>b.classList.remove('smb-photo-pending');img.onerror=missing;
 const start=()=>{privatePhoto(s).then(u=>{if(b.isConnected)img.src=u}).catch(()=>{if(b.isConnected)missing()})};
 if(i<2||typeof IntersectionObserver!=='function')start();else{observer??=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){observer.unobserve(e.target);e.target._smbStart?.()}},{root:host,rootMargin:'350px'});b._smbStart=start;observer.observe(b)}return b}
function drawList(){if(!grid||view!=='list')return;grid.replaceChildren();const q=query.trim().toLowerCase(),list=items.filter(i=>!q||i.title.toLowerCase().includes(q));if(!list.length){grid.append(box(q?'Ничего не найдено':'Инструкций пока нет'));return}for(const i of list){const card=node('article','instruction-list-card'),open=button('instruction-open','',()=>goDetail(i.instruction_id)),glyph=node('span','instruction-book');glyph.innerHTML=icon('book');open.append(glyph,node('strong','',i.title));const buttons=node('div','instruction-row-actions');buttons.append(button('instruction-icon eq-tone-edit','Редактировать инструкцию',()=>openTitle(i),'edit'),button('instruction-icon eq-tone-delete','Удалить инструкцию',()=>removeInstruction(i),'delete'));card.append(open,buttons);grid.append(card)}}
function renderList(){disposeClutch();clearObserver();header();const wrap=node('div','instructions-wrap');grid=node('div','instruction-list');wrap.append(grid);host.replaceChildren(wrap);drawList()}
function goList(){if(loading||formState?.busy)return;disposeForm();view='list';selectedId=null;searchOpen=false;query='';closeViewer();renderList();host.scrollTop=listScroll}
const DISTRIBUTOR_ID='2a64ef54',AMF_GUIDE_ID='b05463a9-76b5-5348-ac16-1b56affbed9a',VPS_GUIDE_ID='1d07c830-1a91-588b-a6bd-42ae3b856995',isAmfGuide=id=>id===DISTRIBUTOR_ID||id===AMF_GUIDE_ID,isDistributorGuide=id=>isAmfGuide(id)||id===VPS_GUIDE_ID,SECTION_TYPE='РАЗДЕЛ',ROLLER_TYPE='3D-РОЛИКИ';
const ROLLER_ROOT='https://smart-bowling.github.io/smart-bowling-3d/worn-parts/roller.html',ROLLER_VERSION='20261230-roller-chaotic-fracture';
const rollerUrl=(mode='normal')=>ROLLER_ROOT+'?type=117&damage='+mode+'&v='+ROLLER_VERSION;
const ROLLER_RECORD=rollerUrl()+'#smb-roller-gallery';
const isSection=s=>isDistributorGuide(s?.instruction_id)&&s?.content_type==='ТЕКСТ'&&String(s.body||'').startsWith('## ');
const isRollerGallery=s=>isDistributorGuide(s?.instruction_id)&&s?.content_type==='ВІДЕО'&&String(s.video_url||'')===ROLLER_RECORD;
function renderDistributorText(card,s,number){
 const value=String(s.body||''),lines=value.split(/\n\s*\n/),first=lines[0]||'';
 const supplement=isAmfGuide(s.instruction_id)&&first.startsWith('Дополнение SMB · ');
 if((!/^\d+\.\s/.test(first)&&!supplement)||lines.length<2){card.append(node('p','instruction-step-text',value));return}
 card.classList.add('instruction-distributor-text');
 if(supplement){card.append(node('h3','instruction-distributor-title',first.slice('Дополнение SMB · '.length)))}else card.append(node('h3','instruction-distributor-title',(number==null?'':number+'. ')+first.replace(/^\d+\.\s*/,'')));
 for(const line of lines.slice(1)){
  if(!line.trim())continue;
  if(/^Важно\./i.test(line)){const note=node('aside','instruction-distributor-note'),b=node('strong','','Важно.');note.append(b,document.createTextNode(' '+line.replace(/^Важно\.\s*/i,'')));card.append(note)}
  else if(line.split('\n').every(x=>/^•\s/.test(x))){const ul=node('ul','instruction-distributor-list');for(const part of line.split('\n'))ul.append(node('li','',part.replace(/^•\s*/,'')));card.append(ul)}
  else card.append(node('p','instruction-step-text',line));
 }
}
function openRollerPhoto(src,title){closeViewer();const d=node('dialog','eq-image-dialog'),bar=node('div','eq-image-toolbar'),group=node('div','eq-image-controls'),area=node('div','eq-image-viewport'),img=node('img');viewer=d;d.setAttribute('aria-label',title);group.append(button('eq-image-action','Закрыть',closeViewer,'close'));bar.append(node('strong','',title),group);img.alt=title;img.src=src;area.append(img);d.append(bar,area);document.body.append(d);d.addEventListener('cancel',e=>{e.preventDefault();closeViewer()});d.addEventListener('close',()=>{if(viewer===d)closeViewer()});d.showModal()}
function addRollerGallery(card,plain=false){
 const grid=node('div','instruction-roller-grid');
 for(const [mode,title] of [['normal','Новый'],['crack','Продольная трещина'],['chip','Сколы кромки']]){
  const tile=node('div','instruction-roller-tile'),src=new URL('assets/instruction-roller-'+mode+'.jpg',document.baseURI).href;
  const b=plain?node('div','instruction-roller-image'):button('instruction-roller-image','',()=>openRollerPhoto(src,title));if(plain)b.style.cursor='default';else b.setAttribute('aria-label','Увеличить: '+title);
  const img=node('img');img.src=src;img.alt=title;img.loading='lazy';img.decoding='async';b.append(img);
  tile.append(b,node('strong','instruction-roller-label',title));if(!plain){const a=node('a','instruction-roller-link','3D');a.href=rollerUrl(mode);a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label','3D: '+title);tile.append(a)}grid.append(tile);
 }card.append(grid);
}

const AMF_MEDIA='https://smart-bowling.github.io/smart-maintenance-bowling-/media/amf-distributor-video-v2/';
let amfPlaying=null;
function amfGuideURL(s){if(!isDistributorGuide(s?.instruction_id))return null;const u=directAnimationURL(s.video_url);return u&&u.startsWith(AMF_MEDIA+'clips/')&&/\/clips\/(?:01-cardan|0[5-9]|1[0-9]|2[0-4])\.mp4$/.test(u)?u:null}
function pauseOtherGuideVideos(video){if(amfPlaying&&amfPlaying!==video&&!amfPlaying.paused)amfPlaying.pause();for(const other of host.querySelectorAll('video'))if(other!==video&&!other.paused)other.pause()}
function addAmfGuideClip(card,s){
 const url=amfGuideURL(s),video=node('video','instruction-video');if(!url)return;
 video.defaultMuted=video.muted=true;video.setAttribute('muted','');
 video.style.cssText='display:block;width:100%;height:auto;aspect-ratio:3 / 2;object-fit:contain;background:#edf0f2;border-radius:10px;max-width:100%';
 video.setAttribute('aria-label','Фрагмент видео AMF');
 addInstructionVideoPlayer(card,video,url,{poster:url.replace('/clips/','/posters/').replace(/\.mp4$/,'.jpg'),mode:'once',guide:true});
}

// One native animation record renders the two existing worn components and its
// approved seizure animation. The original instruction photos are used only
// when already available in this club's authorized rows.
const isAmfWearComparison=s=>((isAmfGuide(s?.instruction_id)&&s.step_id==='0575f94b-4e66-5803-b720-2a2550dd72e9')||(s?.instruction_id===VPS_GUIDE_ID&&s.step_id==='8b7252fb6aefa5740aae7a1a329917cb'))&&isAnimation(s)&&/\/seizure-real-models-[^/]+\.mp4$/i.test(directAnimationURL(s.video_url)||'');
function addAmfWearComparison(card,s,i){
 card.classList.add('instruction-wear-comparison');
 const grid=node('div','instruction-wear-comparison-grid');
 for(const [kind,id,label] of [['gear','9c3b43d4','Шестерня с износом · разрез'],['sleeve','8addae5c','Изношенная стальная гильза']]){
  const panel=node('div','instruction-wear-comparison-panel instruction-wear-comparison-model'),title=node('strong','instruction-wear-comparison-label',label);
  const original=steps.find(x=>x.instruction_id===DISTRIBUTOR_ID&&x.bowling_center===s.bowling_center&&x.step_id===id&&x.content_type==='ФОТО'&&x.photo_public_id)||null;
  panel.append(title);const tabs=addWearPhoto(panel,original,i,kind,true);
  // The comparison intentionally shows only the 3D tab; its source
  // photos remain in the original instruction.
  if(original){tabs.classList.add('instruction-wear-comparison-tabs');panel.append(tabs)}
  grid.append(panel)
 }
 const video=node('div','instruction-wear-comparison-panel instruction-wear-comparison-video');video.append(node('strong','instruction-wear-comparison-label','Заклинивание втулок'));addInstructionAnimation(video,s);grid.append(video);
 card.append(grid)
}

let taskChecklist=null,checklistBusy=false,checklistRefreshing=false,checklistNotice='',expandedTask='';
const instructionCache=new Map();
const memoryKey=(origin)=>origin?.identity+'|'+origin?.instructionId;
function rememberInstruction(origin,ii,ss){if(!origin||!ii.length)return;const key=memoryKey(origin);instructionCache.delete(key);instructionCache.set(key,{at:Date.now(),items:ii,steps:ss});while(instructionCache.size>12)instructionCache.delete(instructionCache.keys().next().value)}
const canMark=()=>!window.siteCan||window.siteCan('tasks.complete');
async function getTaskChecklist(t,club,origin,signal){if(!origin?.taskId)return null;const r=await fetch(BASE+'/rest/v1/rpc/maintenance_task_checklist',{method:'POST',headers:{...headers(t),'Content-Type':'application/json'},signal,body:JSON.stringify({p_center:club,p_task:origin.taskId,p_split:true})});const j=await r.json().catch(()=>null);if(!r.ok||!Array.isArray(j))throw Error(j?.message||'Не удалось загрузить прогресс');const x=j[0];return x?.instruction_id===origin.instructionId&&x.task_id===origin.taskId?x:null}
function updateHeaderProgress(){if(!taskOrigin)return;actions.querySelector('.instruction-header-progress')?.remove();const ring=window.smbTasks?.createProgressRing?.(taskChecklist,taskChecklist?.equipment||'');if(ring){ring.classList.add('instruction-header-progress');actions.append(ring)}}
function syncChecklistUI(){const x=taskChecklist;updateHeaderProgress();if(!x)return;const basic=x.basic_steps?.length?x.basic_steps:x.steps,deep=x.advanced_steps||[],total=basic.length,done=basic.filter(k=>x.checked.includes(k)).length,pct=total?Math.round(done/total*100):0,deepDone=deep.filter(k=>x.checked.includes(k)).length;const advanced=host.querySelector('.instruction-advanced-count');if(advanced)advanced.textContent=deepDone+' из '+deep.length+' · '+(deep.length?Math.round(deepDone/deep.length*100):0)+'%';const summary=host.querySelector('.instruction-checklist-summary');if(summary){summary.querySelector('.instruction-checklist-notice').textContent=checklistNotice||(done===total&&total?(deep.length?'Плановое ТО выполнено. Расширенные проверки — по необходимости.':'Все пункты выполнены. Подтвердите задачу в списке задач.'):'')}for(const card of host.querySelectorAll('[data-check-step]')){const checked=x.checked.includes(card.dataset.checkStep);card.classList.toggle('instruction-step-done',checked);const b=card.querySelector('.instruction-check-step');if(b){b.setAttribute('aria-checked',String(checked));b.disabled=checklistBusy||checklistRefreshing||!canMark();b.querySelector('.instruction-check-label').textContent=checked?'Выполнено':'Отметить выполненным'}}}
function checklistPanel(){const x=taskChecklist;if(!taskOrigin||!x?.steps?.length)return null;const wrap=node('section','instruction-checklist-summary instruction-checklist-compact'),row=node('div','instruction-checklist-heading');row.append(node('strong','',x.equipment||x.title));const message=node('div','instruction-checklist-notice');message.setAttribute('aria-live','polite');wrap.append(row,message);return wrap}
function attachStepCheck(card,s){if(!taskOrigin||!taskChecklist?.steps?.includes(s.step_id))return;card.dataset.checkStep=s.step_id;const ctl=node('button','instruction-check-step');ctl.type='button';ctl.setAttribute('role','checkbox');ctl.innerHTML='<span class="instruction-check-box"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg></span>';ctl.append(node('span','instruction-check-label','Отметить выполненным'));ctl.onclick=()=>toggleTaskStep(s.step_id);card.append(ctl)}
async function toggleTaskStep(step){const x=taskChecklist,gen=epoch,club=center,origin=taskOrigin;if(!x||!origin||checklistBusy||checklistRefreshing||!canMark()||!x.steps.includes(step))return;checklistBusy=true;checklistNotice='Сохранение…';syncChecklistUI();try{const t=await token();const r=await fetch(BASE+'/rest/v1/rpc/set_maintenance_task_step',{method:'POST',headers:{...headers(t),'Content-Type':'application/json'},body:JSON.stringify({p_center:club,p_task:x.task_id,p_due:x.due,p_step:step,p_done:!x.checked.includes(step),p_split:true})});const j=await r.json().catch(()=>null);if(!r.ok||j?.task_id!==x.task_id||j.due!==x.due)throw Error(j?.message||'Отметка не сохранена');if(gen===epoch&&club===center&&origin===taskOrigin){taskChecklist=j;window.smbTasks?.updateCachedChecklist?.(origin,j);checklistNotice=''}}catch(e){if(gen===epoch&&origin===taskOrigin)checklistNotice=e.message||'Не удалось сохранить отметку'}finally{if(gen===epoch&&origin===taskOrigin){checklistBusy=false;syncChecklistUI()}}}
function renderDetail(){disposeClutch();clearObserver();header();grid=null;const wrap=node('div','instructions-wrap instruction-detail-wrap'),list=ordered(selectedId);let distNum=0;const progress=checklistPanel();if(progress)wrap.append(progress);if(isDistributorGuide(selectedId))wrap.classList.add('instruction-distributor-wrap');if(!list.length){wrap.append(box('Пунктов пока нет','Добавьте первый пункт кнопкой +.'))}
 const split=!!(taskOrigin&&isDistributorGuide(selectedId)&&taskChecklist?.basic_steps?.length&&taskChecklist?.advanced_steps?.length),deepIds=new Set(taskChecklist?.advanced_steps||[]),eligibleIds=new Set(taskChecklist?.steps||[]),basicCards=[],deepCards=[];let inDeep=false;const itemsWithIndex=list.map((s,i)=>({s,i}));if(split){for(const entry of itemsWithIndex){if(isSection(entry.s))continue;if(eligibleIds.has(entry.s.step_id))inDeep=deepIds.has(entry.s.step_id);(inDeep?deepCards:basicCards).push(entry)}}
 const draw=(entries,target)=>entries.forEach(({s,i})=>{const card=node('article','instruction-step-card');let clutchTabs=null;if(isSection(s)){card.classList.add('instruction-distributor-section');card.append(node('h2','instruction-distributor-section-title',String(s.body).slice(3).trim()));if(!taskOrigin){const group=node('div','instruction-row-actions');group.append(button('instruction-icon eq-tone-edit','Редактировать раздел',()=>openStep(s),'edit'),button('instruction-icon eq-tone-delete','Удалить раздел',()=>removeStep(s),'delete'));card.append(group)}target.append(card);return}if(isRollerGallery(s)){addRollerGallery(card,isDistributorGuide(s.instruction_id))}else if(s.content_type==='ТЕКСТ'){if(isDistributorGuide(s.instruction_id)){const numbered=/^\d+\.\s/.test(String(s.body||''));if(numbered)distNum++;renderDistributorText(card,s,split?(target.classList.contains('instruction-advanced-content')?(Number(String(s.body||'').match(/^\d+/)?.[0])||null):null):distNum)}else card.append(node('p','instruction-step-text',s.body||''))}else if(s.content_type==='ФОТО'){if(isClutchPhoto(s))clutchTabs=addClutchPhoto(card,s,i);else if(wearKind(s))clutchTabs=addWearPhoto(card,s,i,wearKind(s));else card.append(picture(s,i))}else if(s.content_type==='ВІДЕО'&&isAmfWearComparison(s)){addAmfWearComparison(card,s,i)}else if(s.content_type==='ВІДЕО'&&isAnimation(s)){addInstructionAnimation(card,s)}else if(s.content_type==='ВІДЕО'&&amfGuideURL(s)){addAmfGuideClip(card,s)}else if(s.content_type==='ВІДЕО'){const link=safeLink(s.video_url);if(link){if(/\.(mp4|webm|mov)(?:$|[?#])/i.test(link)){const video=node('video','instruction-video');video.setAttribute('aria-label','Видео инструкции');addInstructionVideoPlayer(card,video,link,{guide:isDistributorGuide(s.instruction_id)})}else{const a=node('a','instruction-video-link','Открыть видео');a.href=link;a.target='_blank';a.rel='noopener noreferrer';card.append(a)}}else card.append(box('Видео недоступно'))}
 if(!taskOrigin||clutchTabs){const footer=node('div','instruction-step-footer'),type=isDistributorGuide(s.instruction_id)?'':s.content_type==='ФОТО'?'Фото':s.content_type==='ВІДЕО'&&!isAnimation(s)&&!isRollerGallery(s)?'Видео':'';footer.append(clutchTabs||node('span','instruction-step-type',type));const btns=node('div','instruction-row-actions');if(!taskOrigin)btns.append(button('instruction-icon eq-tone-edit','Редактировать пункт',()=>openStep(s),'edit'),button('instruction-icon eq-tone-delete','Удалить пункт',()=>removeStep(s),'delete'));footer.append(btns);card.append(footer)}attachStepCheck(card,s);target.append(card)});
 if(split){
  const intro=node('div','instruction-plan-safety');intro.append(node('strong','','Плановое обслуживание'),node('p','','Перед работой отключить питание и исключить случайный запуск. Осмотреть, очистить, смазать и проверить подачу кегель. Обязательные проверки по регламенту производителя не пропускать.'));
  wrap.append(intro);draw(basicCards,wrap);
  const fold=node('details','instruction-advanced-fold'),summary=node('summary','instruction-advanced-toggle'),glyph=node('span','instruction-advanced-book');glyph.innerHTML=icon('book');
  const info=node('div','instruction-advanced-info');info.append(node('strong','','Расширенное ТО'),node('small','instruction-advanced-count',''));const arrow=node('span','instruction-advanced-chevron');arrow.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';summary.append(glyph,info,arrow);
  const content=node('div','instruction-advanced-content');fold.append(summary,content);wrap.append(fold);
  const key=identity+'|'+taskOrigin.taskId+'|'+taskChecklist.due;let built=false;
  const build=()=>{if(built)return;built=true;content.append(node('p','instruction-advanced-notice','Диагностика и регулировки по необходимости. После вмешательства вернуть защиты и повторить предусмотренную контрольную проверку.'));draw(deepCards,content);syncChecklistUI()};
  if(expandedTask===key){fold.open=true;build()}
  fold.addEventListener('toggle',()=>{if(fold.open){expandedTask=key;build()}else{if(expandedTask===key)expandedTask='';for(const video of content.querySelectorAll('video'))video.pause()}});
 }else draw(itemsWithIndex,wrap);
 host.replaceChildren(wrap);syncChecklistUI()}
function goDetail(id){if(loading||formState?.busy||!items.some(i=>i.instruction_id===id))return;const same=view==='detail'&&selectedId===id;if(view==='list')listScroll=host.scrollTop;disposeForm();closeViewer();selectedId=id;view='detail';searchOpen=false;query='';renderDetail();if(!same)host.scrollTop=0}
async function rpc(name,p){const t=await token();const r=await fetch(BASE+'/rest/v1/rpc/'+name,{method:'POST',headers:{...headers(t),'Content-Type':'application/json'},body:JSON.stringify(p)}),j=await r.json().catch(()=>null);if(!r.ok)throw Error(j?.message||'Не удалось сохранить');return Array.isArray(j)?j[0]:j}
function disposeForm(){if(formState?.objectUrl)URL.revokeObjectURL(formState.objectUrl);formState=null}
function openTitle(original){if(window.siteCan&&!window.siteCan(original?'instructions.edit':'instructions.create'))return;if(!loaded||loading||formState)return;if(view==='list')listScroll=host.scrollTop;selectedId=original?.instruction_id||null;view='title';searchOpen=false;query='';const st={original,identity,center,busy:false,id:original?.instruction_id||crypto.randomUUID()};formState=st;disposeClutch();header();clearObserver();
 const wrap=node('div','stock-entry-wrap'),form=node('form','stock-entry-form'),field=node('label','stock-entry-field','Название инструкции'),input=node('input');input.type='text';input.required=true;input.maxLength=300;input.value=original?.title||'';field.append(input);const error=node('p','stock-entry-status'),save=node('button','stock-entry-save','Сохранить');save.type='submit';form.append(field,error,save);wrap.append(form);host.replaceChildren(wrap);host.scrollTop=0;const update=()=>save.disabled=st.busy||!input.value.trim();input.oninput=update;update();
 form.onsubmit=async e=>{e.preventDefault();if(save.disabled)return;st.busy=true;input.disabled=true;update();header();matte(true);error.textContent='';try{const result=await rpc('save_maintenance_instruction',{p_center:st.center,p_id:st.id,p_title:input.value.trim(),p_new:!st.original});if(formState!==st||identity!==st.identity)return;if(result?.instruction_id!==st.id||result.bowling_center!==st.center)throw Error('Сохранение не подтверждено');items=[result,...items.filter(i=>i.instruction_id!==st.id)].sort(sortTitles);st.busy=false;matte(false);disposeForm();selectedId=result.instruction_id;view='detail';renderDetail();host.scrollTop=0}catch(err){if(formState===st)error.textContent=err.message}finally{if(formState===st){st.busy=false;input.disabled=false;matte(false);header();update()}}};
}
function sortTitles(a,b){if(a.source_order==null&&b.source_order!=null)return -1;if(b.source_order==null&&a.source_order!=null)return 1;return (a.source_order??0)-(b.source_order??0)||String(b.created_at).localeCompare(String(a.created_at))}
async function removeInstruction(i){if(window.siteCan&&!window.siteCan('instructions.delete'))return;if(!i||loading||!window.confirm('Удалить инструкцию «'+i.title+'» вместе со всеми пунктами?'))return;const gen=epoch,club=center;matte(true);header();try{const ok=await rpc('delete_maintenance_instruction',{p_center:club,p_id:i.instruction_id});if(ok!==true)throw Error('Удаление не подтверждено');if(epoch!==gen||center!==club)return;items=items.filter(x=>x.instruction_id!==i.instruction_id);steps=steps.filter(x=>x.instruction_id!==i.instruction_id);matte(false);if(selectedId===i.instruction_id)goList();else{header();drawList()}}catch(e){if(epoch===gen)window.alert(e.message||'Не удалось удалить инструкцию')}finally{if(epoch===gen){matte(false);header()}}}
async function removeStep(s){if(window.siteCan&&!window.siteCan('instructions.delete'))return;if(loading||!window.confirm('Удалить этот пункт инструкции?'))return;const gen=epoch,club=center;matte(true);header();try{const ok=await rpc('delete_instruction_step',{p_center:club,p_instruction:s.instruction_id,p_step:s.step_id});if(ok!==true)throw Error('Удаление не подтверждено');if(epoch!==gen||center!==club)return;steps=steps.filter(x=>x.step_id!==s.step_id);matte(false);const scroll=host.scrollTop;if(isDistributorGuide(s.instruction_id))await load();else renderDetail();host.scrollTop=scroll}catch(e){if(epoch===gen)window.alert(e.message||'Не удалось удалить пункт')}finally{if(epoch===gen){matte(false);header()}}}
async function preparePhoto(file){if(!file||!file.size)throw Error('Выберите фото');let type=(file.type||'').toLowerCase();if(!type){type={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',heic:'image/heic',heif:'image/heif'}[String(file.name||'').split('.').pop().toLowerCase()]||'';if(type)file=new File([file],file.name,{type})}if(!['image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(type))throw Error('Выберите JPG, PNG, WEBP или HEIC');if(file.size<=8*1024*1024)return file;const bitmap=await createImageBitmap(file);try{const scale=Math.min(1,2400/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);const b=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.85));if(!b||b.size>8*1024*1024)throw Error('Фото слишком большое');return new File([b],'photo.jpg',{type:'image/jpeg'})}finally{bitmap.close()}}
function openStep(original){if(window.siteCan&&!window.siteCan(original?'instructions.edit':'instructions.create'))return;if(loading||!current()||formState)return;const instruction=current();view='step';const st={original,identity,center,instruction:instruction.instruction_id,id:original?.step_id||crypto.randomUUID(),request:crypto.randomUUID(),busy:false,preparing:false,file:null,objectUrl:null,photoRemoved:false};formState=st;disposeClutch();clearObserver();header();
 const wrap=node('div','stock-entry-wrap'),form=node('form','stock-entry-form'),typeL=node('label','stock-entry-field','Тип пункта'),type=node('select');for(const [v,t] of [['ТЕКСТ','Текст'],['ФОТО','Фото'],['ВІДЕО','Видео'],[ANIMATION_TYPE,'Анимация'],...(isDistributorGuide(st.instruction)?[[SECTION_TYPE,'Раздел'],[ROLLER_TYPE,'Примеры роликов']]:[])]){const op=node('option','',t);op.value=v;type.append(op)}type.value=isSection(original)?SECTION_TYPE:isRollerGallery(original)?ROLLER_TYPE:isAnimation(original)?ANIMATION_TYPE:original?.content_type||'ТЕКСТ';typeL.append(type);
 const posL=node('label','stock-entry-field','Порядок'),pos=node('input');pos.type='text';pos.inputMode='numeric';pos.value=String(original?.position??(Math.max(0,...ordered(st.instruction).map(x=>x.position))+1));posL.append(pos);
 const textL=node('label','stock-entry-field','Текст'),txt=node('textarea','instruction-textarea');txt.value=isSection(original)?String(original.body).slice(3):original?.body||'';txt.maxLength=20000;textL.append(txt);
 const photoArea=node('div','stock-entry-photo-frame'),preview=button('stock-entry-preview stock-entry-preview-interactive','Добавить фото',()=>picker.click()),picker=node('input'),clear=button('stock-entry-clear-photo','Удалить фото',()=>{if(st.objectUrl)URL.revokeObjectURL(st.objectUrl);st.objectUrl=null;st.file=null;st.photoRemoved=true;picker.value='';showPhoto();update()},'close');picker.type='file';picker.accept='image/*';picker.hidden=true;photoArea.append(preview,clear,picker);
 const linkL=node('label','stock-entry-field','Ссылка на видео'),link=node('input');link.type='url';link.value=isAnimation(original)?directAnimationURL(original.video_url):original?.video_url||'';link.placeholder='https://…';linkL.append(link);const err=node('p','stock-entry-status'),save=node('button','stock-entry-save','Сохранить');save.type='submit';form.append(typeL,posL,textL,photoArea,linkL,err,save);wrap.append(form);host.replaceChildren(wrap);host.scrollTop=0;
 const still=()=>formState===st&&identity===st.identity&&center===st.center;
 function showPhoto(){preview.replaceChildren();preview.classList.remove('smb-photo-pending');clear.hidden=!st.objectUrl&&!(original?.content_type==='ФОТО'&&original.photo_public_id&&!st.photoRemoved);const empty=()=>{const e=node('span','stock-entry-empty');e.innerHTML=icon('photo');preview.replaceChildren(e)};if(st.objectUrl){const im=node('img');im.src=st.objectUrl;im.alt='Фото пункта';im.onerror=empty;preview.append(im)}else if(original?.content_type==='ФОТО'&&original.photo_public_id&&!st.photoRemoved){preview.classList.add('smb-photo-pending');const im=node('img');im.alt='Фото пункта';im.onload=()=>preview.classList.remove('smb-photo-pending');im.onerror=()=>{preview.classList.remove('smb-photo-pending');empty()};preview.append(im);privatePhoto(original).then(u=>{if(still()&&!st.photoRemoved&&!st.objectUrl)im.src=u}).catch(()=>{if(still()){preview.classList.remove('smb-photo-pending');empty()}})}else empty()}
 function update(){const t=type.value; textL.hidden=t!=='ТЕКСТ'&&t!==SECTION_TYPE;textL.firstChild.textContent=t===SECTION_TYPE?'Название раздела':'Текст';photoArea.hidden=t!=='ФОТО';linkL.hidden=t!=='ВІДЕО'&&t!==ANIMATION_TYPE;txt.disabled=st.busy||(t!=='ТЕКСТ'&&t!==SECTION_TYPE);link.disabled=st.busy||(t!=='ВІДЕО'&&t!==ANIMATION_TYPE);linkL.firstChild.textContent=t===ANIMATION_TYPE?'Ссылка на анимацию (MP4, WebM)':'Ссылка на видео';const validPos=/^\d+$/.test(pos.value)&&Number(pos.value)>0&&Number(pos.value)<=100000;const valid=t===ROLLER_TYPE?true:t==='ТЕКСТ'||t===SECTION_TYPE?!!txt.value.trim():t===ANIMATION_TYPE?!!markedAnimationURL(link.value.trim()):t==='ВІДЕО'?!!safeLink(link.value.trim()):!!st.file||original?.content_type==='ФОТО'&&!st.photoRemoved&&!!(original.photo_public_id||original.source_photo_path);save.disabled=st.busy||st.preparing||!validPos||!valid;preview.disabled=clear.disabled=st.busy||st.preparing}
 picker.onchange=async()=>{const f=picker.files?.[0];if(!f)return;st.preparing=true;err.textContent='';update();try{const ready=await preparePhoto(f);if(!still())return;if(st.objectUrl)URL.revokeObjectURL(st.objectUrl);st.file=ready;st.objectUrl=URL.createObjectURL(ready);st.photoRemoved=false;showPhoto()}catch(e){if(still())err.textContent=e.message||'Не удалось выбрать фото'}finally{if(still()){st.preparing=false;picker.value='';update()}}};
 for(const control of [type,pos,txt,link])control.oninput=control.onchange=update;showPhoto();update();
 form.onsubmit=async e=>{e.preventDefault();if(save.disabled)return;st.busy=true;update();header();for(const x of [type,pos,txt,link,picker])x.disabled=true;matte(true);err.textContent='';
  try{const t=await token();if(!still())return;const body=new FormData();for(const [k,v] of Object.entries({club:st.center,instruction_id:st.instruction,step_id:st.id,request_id:st.request,position:pos.value,type:type.value===ANIMATION_TYPE||type.value===ROLLER_TYPE?'ВІДЕО':type.value===SECTION_TYPE?'ТЕКСТ':type.value,body:type.value===SECTION_TYPE?'## '+txt.value.trim():txt.value,video_url:type.value===ROLLER_TYPE?ROLLER_RECORD:type.value===ANIMATION_TYPE?markedAnimationURL(link.value.trim()):link.value,is_new:!original}))body.set(k,String(v));if(type.value==='ФОТО'&&st.file)body.set('file',st.file,st.file.name||'photo.jpg');const r=await fetch(BASE+'/functions/v1/instruction-entry',{method:'POST',headers:headers(t),body}),res=await r.json().catch(()=>null);if(!r.ok)throw Error(res?.message||'Не удалось сохранить пункт');if(!still())return;const item=res?.item;if(item?.step_id!==st.id||item.bowling_center!==st.center)throw Error('Сохранение не подтверждено');steps=[item,...steps.filter(s=>s.step_id!==item.step_id)];st.busy=false;matte(false);disposeForm();view='detail';if(type.value===ANIMATION_TYPE||isDistributorGuide(st.instruction))await load();else renderDetail();host.scrollTop=0}catch(e){if(still())err.textContent=e.message||'Не удалось сохранить'}finally{if(still()){st.busy=false;matte(false);for(const x of [type,pos,txt,link,picker])x.disabled=false;header();update()}}
 };
}
function reset(){epoch++;aborter?.abort();aborter=null;closeViewer();disposeClutch();clearObserver();clearPhotos();disposeForm();loaded=false;items=[];steps=[];taskChecklist=null;checklistBusy=false;checklistRefreshing=false;checklistNotice='';expandedTask='';taskOrigin=null;view='list';selectedId=null;searchOpen=false;query='';grid=null;listScroll=0;matte(false);host.replaceChildren();header()}
async function load(){if(!visible||!center||formState||checklistBusy)return;const origin=window.siteTakeTaskInstructionRequest?.();if(origin?.identity===identity){taskOrigin=origin;selectedId=origin.instructionId;view='detail'}if(!taskOrigin&&window.siteCan&&!window.siteCan('instructions.read'))return;if(!taskOrigin)instructionCache.clear();epoch++;aborter?.abort();aborter=new AbortController();const signal=aborter.signal,id=epoch,club=center;const cached=origin?.identity===identity?instructionCache.get(memoryKey(origin)):null;const quick=!!(cached&&Date.now()-cached.at<300000&&cached.items.some(x=>x.instruction_id===selectedId));if(quick){items=cached.items;steps=cached.steps;taskChecklist=window.smbTasks?.getCachedChecklist?.(origin)||null;checklistRefreshing=true;loaded=true;matte(false);renderDetail();}else{matte(true);header()}try{const t=await token();async function get(table,select,order){const records=[];for(let offset=0;;offset+=500){const p=new URLSearchParams({select,bowling_center:'eq.'+club,order,limit:'500',offset:String(offset),...(taskOrigin?{instruction_id:'eq.'+taskOrigin.instructionId}:{})}),r=await fetch(BASE+'/rest/v1/'+table+'?'+p,{headers:headers(t),cache:'no-store',signal}),xs=await r.json().catch(()=>null);if(!r.ok||!Array.isArray(xs))throw Error('Не удалось загрузить инструкции');records.push(...xs.filter(x=>x.bowling_center===club));if(xs.length<500)return records}}
 const [ii,ss,progress]=await Promise.all([get('maintenance_instructions','*','source_order.asc.nullsfirst,created_at.desc,instruction_id.asc'),get('instruction_steps','*','instruction_id.asc,position.asc'),getTaskChecklist(t,club,taskOrigin,signal)]);if(id!==epoch||!visible||center!==club)return;const previousSteps=taskChecklist?.steps||[];const scroll=host.scrollTop;const same=quick&&JSON.stringify(items)===JSON.stringify(ii)&&JSON.stringify(steps)===JSON.stringify(ss)&&JSON.stringify(previousSteps)===JSON.stringify(progress?.steps||[]);items=ii.sort(sortTitles);steps=ss;taskChecklist=progress;checklistRefreshing=false;checklistNotice='';loaded=true;if(taskOrigin)rememberInstruction(taskOrigin,items,steps);if(taskOrigin&&progress)window.smbTasks?.updateCachedChecklist?.(taskOrigin,progress);matte(false);if(view==='detail'&&current()){if(same)syncChecklistUI();else{renderDetail();if(quick)host.scrollTop=scroll}}else if(taskOrigin){header();host.replaceChildren(box('Инструкция недоступна'));}else{view='list';selectedId=null;renderList()}
 }catch(e){if(id===epoch&&visible&&!signal.aborted){if(quick){checklistRefreshing=true;checklistNotice='Не удалось обновить. Откройте инструкцию заново.';if(taskChecklist)syncChecklistUI();else host.prepend(box('Не удалось обновить инструкцию',checklistNotice))}else{loaded=false;host.replaceChildren(box('Не удалось загрузить инструкции',e.message))}}}finally{if(id===epoch&&visible){matte(false);header()}}
}
function sync(account,auth,on){if(!on){if(visible){visible=false;identity='';center='';reset()}return}visible=true;if(!auth||auth.checking){if(identity!=='checking'){identity='checking';center='';reset();matte(true)}return}const club=account?.login?account?.clubs?.find(c=>c.id===account.active)?.name:null,next=club?String(account.login)+'|'+club:'signed-out';if(next===identity)return;identity=next;center=club||'';reset();if(!club){const b=box('Войдите в аккаунт');b.append(button('eq-button','Настройки',()=>location.hash='settings'));host.append(b);return}load()}
document.addEventListener('click',e=>{if(visible&&searchOpen&&view==='list'&&!searchField?.contains(e.target)&&!actions.contains(e.target))setTimeout(()=>{if(searchOpen&&view==='list')toggleSearch(false)},0)},true);

function capturePage(){if(!visible||!loaded)return null;return {id:selectedId||null,query:query.slice(0,160),search:searchOpen,scroll:host.scrollTop,origin:taskOrigin?{source:taskOrigin.source,taskId:String(taskOrigin.taskId||''),instructionId:String(taskOrigin.instructionId||''),fromTasks:!!taskOrigin.fromTasks}:null}}
function restorePage(x){if(!visible||!loaded||loading)return false;const item=items.find(r=>r.instruction_id===x.id);if(item){const o=x.origin;if(o&&o.instructionId===x.id&&['tasks','all-tasks'].includes(o.source)&&window.siteCan?.(o.source+'.read')&&window.siteCan?.('instructions.read')){taskOrigin={...o,identity,query:'',scroll:0,searchOpen:false};selectedId=item.instruction_id;view='detail';load().then(()=>{if(visible&&selectedId===item.instruction_id)host.scrollTop=Math.max(0,Number(x.scroll)||0)});return true}goDetail(item.instruction_id)}else{searchOpen=!!x.search;query=searchOpen?String(x.query||'').slice(0,160):'';renderList()}host.scrollTop=Math.max(0,Number(x.scroll)||0);return true}

window.smbInstructions={capturePage,restorePage,sync,clearTaskOrigin:()=>{if(taskOrigin){taskOrigin=null;if(visible&&!loading)goList()}}};
})();