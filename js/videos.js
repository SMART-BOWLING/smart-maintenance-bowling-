/* Read-only video manuals, loaded from the authenticated database. */
(()=>{
'use strict';
const BASE="https://gntmfiuqvjyfhgjrqxim.supabase.co",KEY="sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd";
const host=document.getElementById('videoHost'),refresh=document.getElementById('videoRefreshButton'),crumbs=document.getElementById('videoCrumbs'),partsButton=document.getElementById('videoPartsButton');
const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=String(text);return el};
const glyph='<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/></svg>',closeGlyph='<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m6 6 12 12M18 6 6 18"/></svg>';
let visible=false,identity='',requestId=0,aborter=null,viewer=null,navSignature='';
function header(){const canManual=!!window.siteManualLibraryParent?.(),canParts=!!window.siteManualGroupAllowed?.('parts'),signature=String(canManual)+'|'+String(canParts);if(navSignature===signature&&crumbs.children.length)return;navSignature=signature;crumbs.replaceChildren();const root=node(canManual?'button':'span','eq-crumb-link','Мануалы');if(canManual){root.type='button';root.onclick=()=>window.siteOpenManualGroupPage?.('manuals')}const current=node('span','eq-crumb-current','Видеомануалы');current.setAttribute('aria-current','page');crumbs.append(root,node('span','eq-crumb-sep','›'),current);partsButton.hidden=!visible||canManual||!canParts;partsButton.onclick=()=>window.siteOpenManualGroupPage?.('parts')}
function httpsUrl(value){try{const url=new URL(String(value));return url.protocol==='https:'?url.href:null}catch{return null}}
function message(title,detail){const box=node('div','parts-state');box.append(node('strong','',title));if(detail)box.append(node('p','',detail));return box}
function closeViewer(){
 const d=viewer;if(!d)return;viewer=null;
 const video=d.querySelector('video');if(video){video.pause();video.removeAttribute('src');video.load()}
 if(d.open)d.close();d.remove()
}
function openVideo(item,url){
 closeViewer();
 const d=node('dialog','smb-video-dialog');viewer=d;d.setAttribute('aria-label',item.name);
 const bar=node('div','smb-video-toolbar'),title=node('strong','',item.name),close=node('button','smb-video-close');close.type='button';close.innerHTML=closeGlyph;close.title='Закрыть';close.setAttribute('aria-label','Закрыть видео');close.onclick=closeViewer;bar.append(title,close);
 const area=node('div','smb-video-area'),video=node('video');video.controls=true;video.playsInline=true;video.preload='metadata';video.setAttribute('aria-label',item.name);video.src=url;
 const error=node('div','smb-video-error');error.hidden=true;error.append(node('p','','Не удалось загрузить видео.'),node('a','','Открыть видео отдельно'));const link=error.querySelector('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';
 video.onerror=()=>{if(viewer===d){video.hidden=true;error.hidden=false}};
 area.append(video,error);d.append(bar,area);document.body.append(d);
 d.addEventListener('cancel',e=>{e.preventDefault();closeViewer()});
 d.addEventListener('close',()=>{if(viewer===d)closeViewer()});
 d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeViewer()});
 d.showModal();video.play()?.catch(()=>{});
}
function card(item){
 const b=node('button','smb-video-card');b.type='button';const box=node('span','manual-icon');box.innerHTML=glyph;const label=node('strong','smb-video-name',item.name);b.append(box,label);
 const url=httpsUrl(item.video_url);if(!url){b.disabled=true;b.title='Видео недоступно'}else b.onclick=()=>openVideo(item,url);
 return b;
}
function matte(on){document.body.classList.toggle('videos-loading',Boolean(on))}
function cancel(){requestId++;aborter?.abort();aborter=null;matte(false)}
async function load(){
 if(!visible||!identity||identity==='checking'||identity==='signed-out')return;
 cancel();const id=requestId;aborter=new AbortController();const signal=aborter.signal;refresh.disabled=true;matte(true);
 try{
  const token=await document.getElementById('gameFrame').contentWindow.gameManualToken();if(signal.aborted)return;
  const params=new URLSearchParams({select:'video_id,name,video_url',order:'video_id.asc'});
  const r=await fetch(BASE+'/rest/v1/maintenance_videos?'+params,{headers:{apikey:KEY,Authorization:'Bearer '+token,Accept:'application/json'},cache:'no-store',signal});
  const data=await r.json().catch(()=>null);if(!r.ok)throw Error(data?.message||'HTTP '+r.status);if(!Array.isArray(data))throw Error('База вернула некорректный ответ');
  if(!visible||id!==requestId)return;
  const list=node('div','smb-video-list');for(const item of data){if(item?.name)list.append(card(item))}
  host.replaceChildren(list.childElementCount?list:message('Видео пока нет'));host.scrollTop=0;
 }catch(e){if(visible&&id===requestId&&!signal.aborted)host.replaceChildren(message('Не удалось загрузить видео',e.message))}
 finally{if(visible&&id===requestId){refresh.disabled=false;matte(false)}}
}
function reset(){cancel();closeViewer();refresh.disabled=true;host.replaceChildren()}
function sync(account,auth,isVisible){
 if(!isVisible){partsButton.hidden=true;if(visible){visible=false;identity='';reset();navSignature='';crumbs.replaceChildren()}return}
 visible=true;header();
 if(!auth||auth.checking){if(identity!=='checking'){identity='checking';reset();host.replaceChildren();matte(true)}return}
 if(!account?.login){if(identity!=='signed-out'){identity='signed-out';reset();const box=message('Войдите в аккаунт','Для просмотра видео требуется вход.');const b=node('button','eq-button','Перейти в настройки');b.type='button';b.onclick=()=>{location.hash='settings'};box.append(b);host.replaceChildren(box)}return}
 const next=String(account.login);if(identity===next)return;identity=next;reset();load();
}
refresh.onclick=load;
window.smbVideos={sync};
})();