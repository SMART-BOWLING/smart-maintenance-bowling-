/* Presentation-only settings rows. Actual actions remain in their existing modules. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const text=(el,value)=>{if(el&&el.textContent!==value)el.textContent=value};
let bound=null,identity='',lastRoute='';
function setVersionsExpanded(open){
 const button=$('settingsVersionsOpen'),content=$('settingsVersionsContent');if(!button||!content)return;
 content.hidden=!open;button.setAttribute('aria-expanded',String(open));
}
function sync(account){
 const host=$('siteAccount'),entry=$('menuOrderEntry'),start=$('menuOrderStart'),versions=$('settingsVersionsOpen'),content=$('settingsVersionsContent');
 if(!host||!entry||!start||!versions||!content)return;
 if(bound!==host){bound=host;entry.onclick=()=>{if(!start.disabled&&!start.hidden)start.click()};versions.onclick=()=>setVersionsExpanded(content.hidden);}
 const who=String(account?.login||'').toLowerCase(),route=location.hash.slice(1);
 if(who!==identity||route!=='settings'&&lastRoute==='settings')setVersionsExpanded(false);
 identity=who;lastRoute=route;
 text($('settingsAccountRole'),account?.profile?.owner?'Главный администратор':'Пользователь');
 const club=$('club');text($('clubCurrentName'),account?.clubs?.find(x=>x.id===account.active)?.name||club?.selectedOptions?.[0]?.textContent||'Не выбран');
 const clubButton=club?.parentElement;clubButton?.classList.toggle('smb-club-disabled',!!club?.disabled);
 entry.hidden=start.hidden;entry.disabled=start.disabled;const menuControls=$('menuOrderControls');if(menuControls)menuControls.hidden=!start.hidden;
 const sub=entry.querySelector('.smb-setting-sub');text(sub,start.textContent==='Сохранено'?'Сохранено':'Настройка бокового меню');

 // The release infrastructure is injected by the immutable root router. Move its real
 // control node here, not a clone, preserving all event handlers, guards and RPCs.
 const release=$('smbReleaseSettings'),isOwner=!!account?.profile?.owner&&account.profile.enabled===true;
 if(release&&release.parentElement!==content)content.append(release);
 const versionsRow=$('settingsVersionsRow');versionsRow.hidden=!isOwner||!release;
 const state=window.__SMB_RELEASE,mode=state?.mode==='beta'?'beta':'live';
 if(isOwner&&release){
  const version=Number.isInteger(state?.version_number)?state.version_number:null,beta=Number.isInteger(state?.candidate_version_number)?state.candidate_version_number:version===null?null:version+(state?.candidate!==state?.active?1:0);
  const shown=mode==='beta'?beta:version;
  text($('settingsVersionNumber'),shown===null?'V. —':'V'+shown);
  text($('settingsVersionSub'),shown===null?'Рабочая и Beta':'V'+shown+' · '+(mode==='beta'?'Beta':'Рабочая и Beta'));
  $('settingsVersionBadge')?.classList.toggle('smb-setting-beta',mode==='beta');
 }
 const admin=$('settingsAdminCard'),children=['profileOwnerSetup','profileAdminSettings','profileStaffSettings','settingsVersionsRow'];if(admin)admin.hidden=children.every(id=>!$(id)||$(id).hidden);
 const int=$('settingsInterfaceCard');if(int)int.hidden=!Array.from(int.children).some(e=>!e.hidden);
}
window.smbSettingsLayout=Object.freeze({sync});
})();
