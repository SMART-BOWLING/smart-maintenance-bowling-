/* Presentation-only settings rows. Actual actions remain in their existing modules. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const text=(el,value)=>{if(el&&el.textContent!==value)el.textContent=value};
let bound=null,identity='',lastRoute='',clubSignature='';
function setClubExpanded(open){const button=$('clubOpen'),list=$('clubOptions');if(!button||!list)return;open=!!open&&!button.disabled;list.hidden=!open;button.setAttribute('aria-expanded',String(open));text(button,open?'Отмена':'Изменить');}
function syncClub(account){const button=$('clubOpen'),list=$('clubOptions');if(!button||!list)return;const clubs=account?.login?account.clubs||[]:[];button.hidden=button.disabled=clubs.length<2;if(button.disabled)setClubExpanded(false);const signature=JSON.stringify([clubs,account?.active]);if(signature!==clubSignature){clubSignature=signature;list.replaceChildren(...(clubs.length>1?clubs:[]).map(c=>{const option=document.createElement('button');option.type='button';option.className='smb-club-option';option.dataset.club=c.id;option.setAttribute('aria-pressed',String(c.id===account.active));const label=document.createElement('span');label.textContent=c.name;const check=document.createElement('span');check.className='smb-club-check';check.setAttribute('aria-hidden','true');check.textContent=c.id===account.active?'✓':'';option.append(label,check);option.onclick=()=>{setClubExpanded(false);window.siteSelectClub?.(c.id);};return option;}));}}
// The owner updates the release via the same authenticated, server-guarded
// publication RPC as the previous Versions panel; everyone else reloads.
const RELEASE_BASE='https://gntmfiuqvjyfhgjrqxim.supabase.co/rest/v1/rpc/',RELEASE_KEY='sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd';
let versionBusy=false,versionError='',releaseView=null,releaseEpoch=0,releaseChecking=false,lastReleaseCheck=0;
const releaseId=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(v);
function reloadWorking(){const u=new URL(location.href);if(u.searchParams.has('beta')){u.searchParams.delete('beta');location.replace(u.href)}else location.reload()}
async function versionRpc(name,payload,token){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);try{const r=await fetch(RELEASE_BASE+name,{method:'POST',headers:{apikey:RELEASE_KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store',signal:controller.signal});const value=await r.json().catch(()=>null);if(!r.ok)throw Error(value?.message||'Не удалось обновить');return value}finally{clearTimeout(timer)}}
// Poll only while Settings is visible; never draw an update button for an
// unchanged build. A regular employee only sees published releases.
const RELEASE_CHECK_MS=20000;
async function checkRelease(account){
 if(releaseChecking||versionBusy||!account?.login||document.visibilityState==='hidden')return;
 const epoch=releaseEpoch;releaseChecking=true;lastReleaseCheck=Date.now();
 try{
  const token=await (window.smbProfiles?.isPersonal()?window.smbProfiles.personalToken():$('gameFrame')?.contentWindow?.gameManualToken?.());
  if(!token||epoch!==releaseEpoch)return;
  const result=await versionRpc('smb_release_state',{},token);
  if(epoch===releaseEpoch&&releaseId(result?.active))releaseView=result;
 }catch{}finally{if(epoch===releaseEpoch)releaseChecking=false}
}
function releaseInfo(account){
 const loaded=window.__SMB_RELEASE,latest=releaseView||loaded,owner=!!account?.profile?.owner&&account.profile.enabled===true;
 const active=latest?.active,candidate=latest?.candidate,canPublish=owner&&latest?.owner!==false&&releaseId(candidate)&&candidate!==active;
 const outdated=releaseId(active)&&releaseId(loaded?.loaded)&&active!==loaded.loaded;
 const available=canPublish||outdated;
 const shown=Number.isInteger(loaded?.loaded_version_number)?loaded.loaded_version_number:Number.isInteger(loaded?.version_number)?loaded.version_number:null;
 const target=canPublish?(Number.isInteger(latest?.candidate_version_number)?latest.candidate_version_number:Number.isInteger(latest?.version_number)?latest.version_number+1:null):Number.isInteger(latest?.version_number)?latest.version_number:null;
 return {available,canPublish,shown,target};
}
window.addEventListener('focus',()=>{lastReleaseCheck=0});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')lastReleaseCheck=0});
async function updateVersion(){
 if(versionBusy)return;const account=window.siteAccount?.();if(!account?.login||!releaseInfo(account).available)return;
 const button=$('settingsVersionRefresh'),status=$('settingsVersionError');
 versionBusy=true;versionError='';button.disabled=true;text(button,'Обновляю…');status.hidden=true;
 if(!account.profile?.owner||account.profile.enabled!==true){reloadWorking();return}
 try{
  const token=await window.smbProfiles.personalToken();
  const state=await versionRpc('smb_release_state',{},token);
  const current=window.siteAccount?.();if(!current?.profile?.owner||current.profile.enabled!==true||current.login!==account.login)throw Error('Права доступа изменились');
  if(!state?.owner||!releaseId(state.active))throw Error('Не удалось проверить версию');
  if(releaseId(state.candidate)&&state.candidate!==state.active)await versionRpc('beta_publish_release',{p_release:state.candidate},token);
  reloadWorking();
 }catch(e){versionBusy=false;versionError=e.name==='AbortError'?'Не удалось обновить. Повторите попытку.':(e.message||'Не удалось обновить');button.disabled=false;text(button,'Обновить');text(status,versionError);status.hidden=false}
}
function sync(account){
 const host=$('siteAccount'),entry=$('menuOrderEntry'),start=$('menuOrderStart'),versions=$('settingsVersionRefresh'),content=$('settingsVersionsContent');
 if(!host||!entry||!start||!versions||!content)return;
 if(bound!==host){bound=host;clubSignature='';$('clubOpen').onclick=()=>setClubExpanded($('clubOptions').hidden);$('clubOptions').onkeydown=e=>{if(e.key==='Escape'){setClubExpanded(false);$('clubOpen').focus();}};document.addEventListener('click',e=>{if(!$('settingsClubCard')?.contains(e.target))setClubExpanded(false);});const editLane=()=>{const input=$('clubLaneCount');if(!input.disabled){input.focus();try{input.select()}catch{}}};$('laneCountEdit').onclick=editLane;$('laneSettings').querySelector('.lane-setting-row').onclick=e=>{if(!e.target.closest('input,button'))editLane();};entry.onclick=()=>{if(!start.disabled&&!start.hidden)start.click()};versions.onclick=updateVersion;}
 const who=String(account?.login||'').toLowerCase(),route=location.hash.slice(1);
 if(who!==identity||route!=='settings'&&lastRoute==='settings'){setClubExpanded(false);if(who!==identity){versionBusy=false;versionError='';releaseView=null;releaseEpoch++;releaseChecking=false;lastReleaseCheck=0}}
 if(route==='settings'&&lastRoute!=='settings')lastReleaseCheck=0;
 identity=who;lastRoute=route;
 text($('settingsAccountRole'),account?.profile?.owner?'Главный администратор':'Пользователь');
 text($('clubCurrentName'),account?.clubs?.find(x=>x.id===account.active)?.name||'Не выбран');
 syncClub(account);const laneInput=$('clubLaneCount'),laneEdit=$('laneCountEdit');if(laneInput&&laneEdit){laneEdit.disabled=laneInput.disabled;laneEdit.hidden=laneInput.disabled;laneInput.parentElement.classList.toggle('smb-lane-readonly',laneInput.disabled);}
 entry.hidden=start.hidden;entry.disabled=start.disabled;const menuControls=$('menuOrderControls');if(menuControls)menuControls.hidden=!start.hidden;
 const sub=entry.querySelector('.smb-setting-sub');text(sub,start.textContent==='Сохранено'?'Сохранено':'Настройка бокового меню');

 // Retain the existing release infrastructure for authorization and router state,
 // but no longer expose its two version rows or switches.
 const release=$('smbReleaseSettings'),isOwner=!!account?.profile?.owner&&account.profile.enabled===true;
 if(release&&release.parentElement!==content)content.append(release);
 const versionsRow=$('settingsVersionsRow');versionsRow.hidden=!account?.login;
 if(route==='settings'&&account?.login&&Date.now()-lastReleaseCheck>=RELEASE_CHECK_MS)void checkRelease(account);
 const info=releaseInfo(account);
 const suffix=info.available&&info.target?' · Доступна V'+info.target+(info.canPublish?' для всех':''):'';
 text($('settingsVersionSub'),(info.shown===null?'V —':'V'+info.shown)+suffix);
 versions.hidden=!info.available&&!versionBusy;
 versions.disabled=versionBusy;text(versions,versionBusy?'Обновляю…':'Обновить');
 const status=$('settingsVersionError');if(status){status.hidden=!versionError||!info.available;text(status,versionError)}
 const admin=$('settingsAdminCard'),children=['profileOwnerSetup','profileAdminSettings','profileStaffSettings','settingsVersionsRow'];if(admin)admin.hidden=children.every(id=>!$(id)||$(id).hidden);
 const int=$('settingsInterfaceCard');if(int)int.hidden=!Array.from(int.children).some(e=>!e.hidden);
}
window.smbSettingsLayout=Object.freeze({sync});
})();
