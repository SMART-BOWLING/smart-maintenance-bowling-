/* Presentation-only settings rows. Actual actions remain in their existing modules. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const text=(el,value)=>{if(el&&el.textContent!==value)el.textContent=value};
let bound=null,identity='',lastRoute='',clubSignature='';
function setClubExpanded(open){const button=$('clubOpen'),list=$('clubOptions');if(!button||!list)return;open=!!open&&!button.disabled;list.hidden=!open;button.setAttribute('aria-expanded',String(open));}
function syncClub(account){const button=$('clubOpen'),list=$('clubOptions'),native=$('club');if(!button||!list||!native)return;button.disabled=native.disabled;button.hidden=native.disabled;if(button.disabled)setClubExpanded(false);const clubs=account?.clubs||[],signature=JSON.stringify([clubs,account?.active]);if(signature!==clubSignature){clubSignature=signature;list.replaceChildren(...clubs.map(c=>{const option=document.createElement('button');option.type='button';option.className='smb-club-option';option.dataset.club=c.id;option.setAttribute('aria-pressed',String(c.id===account.active));const label=document.createElement('span');label.textContent=c.name;const check=document.createElement('span');check.className='smb-club-check';check.setAttribute('aria-hidden','true');check.textContent=c.id===account.active?'✓':'';option.append(label,check);option.onclick=()=>{setClubExpanded(false);window.siteSelectClub?.(c.id);};return option;}));}}
function setVersionsExpanded(open){
 const button=$('settingsVersionsOpen'),content=$('settingsVersionsContent');if(!button||!content)return;
 content.hidden=!open;button.setAttribute('aria-expanded',String(open));
}
function sync(account){
 const host=$('siteAccount'),entry=$('menuOrderEntry'),start=$('menuOrderStart'),versions=$('settingsVersionsOpen'),content=$('settingsVersionsContent');
 if(!host||!entry||!start||!versions||!content)return;
 if(bound!==host){bound=host;clubSignature='';$('clubOpen').onclick=()=>setClubExpanded($('clubOptions').hidden);$('settingsClubRow').onclick=e=>{if(e.target.closest('button,select'))return;setClubExpanded($('clubOptions').hidden);};$('clubOptions').onkeydown=e=>{if(e.key==='Escape'){setClubExpanded(false);$('clubOpen').focus();}};document.addEventListener('click',e=>{if(!$('settingsClubCard')?.contains(e.target))setClubExpanded(false);});const editLane=()=>{const input=$('clubLaneCount');if(!input.disabled){input.focus();try{input.select()}catch{}}};$('laneCountEdit').onclick=editLane;$('laneSettings').querySelector('.lane-setting-row').onclick=e=>{if(!e.target.closest('input,button'))editLane();};entry.onclick=()=>{if(!start.disabled&&!start.hidden)start.click()};versions.onclick=()=>setVersionsExpanded(content.hidden);}
 const who=String(account?.login||'').toLowerCase(),route=location.hash.slice(1);
 if(who!==identity||route!=='settings'&&lastRoute==='settings'){setVersionsExpanded(false);setClubExpanded(false);}
 identity=who;lastRoute=route;
 text($('settingsAccountRole'),account?.profile?.owner?'Главный администратор':'Пользователь');
 const club=$('club');text($('clubCurrentName'),account?.clubs?.find(x=>x.id===account.active)?.name||club?.selectedOptions?.[0]?.textContent||'Не выбран');
 syncClub(account);const laneInput=$('clubLaneCount'),laneEdit=$('laneCountEdit');if(laneInput&&laneEdit){laneEdit.disabled=laneInput.disabled;laneEdit.hidden=laneInput.disabled;laneInput.parentElement.classList.toggle('smb-lane-readonly',laneInput.disabled);}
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
