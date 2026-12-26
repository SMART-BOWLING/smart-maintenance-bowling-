/* Owner controls, release publication changes code pointer only. */
(()=>{"use strict";
const state=window.__SMB_RELEASE;if(!state||window.parent!==window)return;
const BASE="https://gntmfiuqvjyfhgjrqxim.supabase.co",KEY="sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd";
async function rpc(name,body){const token=await window.smbProfiles.personalToken();const res=await fetch(BASE+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body)});const value=await res.json().catch(()=>null);if(!res.ok)throw new Error(value?.message||"Операция не выполнена");return value}
async function admin(action){const token=await window.smbProfiles.personalToken();const r=await fetch(BASE+"/functions/v1/beta-release-admin",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({action})});const v=await r.json().catch(()=>null);if(!r.ok)throw new Error(v?.message||"Не удалось открыть Beta");return v}

// The version selector is shared release infrastructure, visible only to the owner.
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const validRelease=v=>typeof v==="string"&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(v);
const versionLabel=id=>{if(!validRelease(id)||id==="root")return "Базовая версия";const m=id.match(/^(?:beta-)?(\d{4})(\d{2})(\d{2})(?:-(.*))?$/);const names={"directory-search":"Поиск боулинг-центров","directory-status":"Статусы боулинг-центров","directory-contacts":"Контакты боулинг-центров","versions-phone-copy":"Переключение версий и копирование"};return m?m[3]?(names[m[3]]||m[3].replace(/-/g," ")):m[0]:id};
const publishedLabel=value=>{const d=new Date(value||0);return value&&Number.isFinite(d.getTime())?"Опубликована "+new Intl.DateTimeFormat("ru-RU",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",timeZone:"Europe/Kyiv"}).format(d):"Опубликована"};
let ownerAccount=null, busy=false, loadingState=false, refreshed=false, statusText="";
function button(label,fn,tone=""){const b=node("button","profile-primary smb-beta-button smb-beta-"+tone,label);b.type="button";b.onclick=fn;b.disabled=busy;return b}
function modeUrl(mode){const u=new URL(location.href);u.search="";if(mode==="beta")u.searchParams.set("beta","1");u.hash="settings";return u}
const exit=()=>location.assign(modeUrl("live"));
async function enter(){if(busy||state.mode==="beta"||!validRelease(state.candidate))return;busy=true;statusText="";render();try{await admin("prepare");location.assign(modeUrl("beta"))}catch(e){statusText=e.message;busy=false;render()}}
async function resetData(){if(busy||state.mode!=="beta"||!confirm("Удалить только изменения в Beta и снова взять рабочие данные?"))return;busy=true;statusText="";render();try{await admin("reset");try{indexedDB.deleteDatabase("smb-notebook-pending-beta-v1")}catch{}location.reload()}catch(e){busy=false;statusText=e.message;render()}}
async function publish(){if(busy||!validRelease(state.candidate)||state.candidate===state.active)return;const release=state.candidate;if(!confirm("Опубликовать Beta «"+versionLabel(release)+"» для всех сотрудников? Тестовые записи не будут перенесены."))return;busy=true;statusText="";render();try{await rpc("beta_publish_release",{p_release:release});exit()}catch(e){statusText=e.message;busy=false;render();void refreshState()}}
function versionRow(mode,id,date){
 const selected=state.mode===mode,r=node("div","setting-row smb-version-row"),label=node("div","smb-version-label"),title=node("strong","",mode==="beta"?"Beta":"Рабочая версия"),name=node("small","smb-version-name",versionLabel(id));name.title=id||"";label.append(title,name,node("small",mode==="beta"?"smb-beta-version-status":"smb-live-version-status",mode==="beta"?(id!==state.active?"Не опубликована":"Тестовые данные"):publishedLabel(date)));
 const toggle=node("button","smb-version-switch"+(selected?" is-active":""));toggle.type="button";toggle.setAttribute("role","switch");toggle.setAttribute("aria-checked",String(selected));toggle.setAttribute("aria-label",mode==="beta"?"Beta-версия":"Рабочая версия");toggle.disabled=busy||selected;toggle.title=selected?"Выбрана":(mode==="beta"?"Перейти в Beta":"Перейти в рабочую версию");toggle.append(node("span","smb-version-knob"));
 toggle.onclick=mode==="beta"?enter:()=>{if(!busy&&state.mode==="beta")exit()};r.append(label,toggle);return r;
}
function render(){
 const host=document.getElementById("profileAdminSettings"),prev=document.getElementById("smbReleaseSettings");if(!host||!ownerAccount?.profile?.owner||!ownerAccount.profile.enabled){prev?.remove();return}
 const group=prev||node("div","settings-group");group.id="smbReleaseSettings";group.dataset.mode=state.mode;group.replaceChildren();
 const pending=validRelease(state.candidate)&&state.candidate!==state.active,showBeta=pending||state.mode==="beta";
 if(showBeta)group.append(versionRow("beta",state.candidate,null));
 group.append(versionRow("live",state.active,state.published_at));
 if(pending||state.mode==="beta"){
  const controls=node("div","setting-row smb-version-actions");
  if(pending)controls.append(button("Опубликовать для всех",publish,"publish"));
  if(state.mode==="beta")controls.append(button("Сбросить тестовые данные",resetData,"danger"));
  group.append(controls);
 }
 const status=node("div","profile-status",statusText);status.hidden=!statusText;status.setAttribute("role","status");group.append(status);
 if(!prev)host.after(group)
}
async function refreshState(){
 if(loadingState||busy||!ownerAccount?.profile?.owner||!ownerAccount.profile.enabled)return;loadingState=true;
 try{const current=await rpc("smb_release_state",{});if(!current?.owner||!validRelease(current.active))return;if(!ownerAccount?.profile?.owner||!ownerAccount.profile.enabled)return;state.active=current.active;state.candidate=validRelease(current.candidate)?current.candidate:null;state.published_at=current.published_at;render()}catch(e){if(!state.active){statusText="Не удалось загрузить версии";render()}}finally{loadingState=false}
}
function sync(a){
 const wasOwner=!!ownerAccount?.profile?.owner&&ownerAccount.profile.enabled;ownerAccount=a;
 if(!a?.profile?.owner||!a.profile.enabled){document.getElementById("smbReleaseSettings")?.remove();refreshed=false;return}
 if(!wasOwner||!document.getElementById("smbReleaseSettings"))render();
 if(!refreshed){refreshed=true;void refreshState()}
}
window.smbReleaseUi={sync};
function add(){
 if(document.getElementById("smbBetaStyles"))return;
 const css=node("style");css.id="smbBetaStyles";css.textContent=`
 #smbReleaseSettings .smb-version-row{display:flex;justify-content:space-between;align-items:center;gap:12px}
 #smbReleaseSettings .smb-version-label{min-width:0;display:grid;gap:4px}
 #smbReleaseSettings .smb-version-label strong{font-size:16px;font-weight:650;color:#30343b}
 #smbReleaseSettings .smb-version-label small{font-size:12px;line-height:1.3;overflow-wrap:anywhere;color:#77818d}
 #smbReleaseSettings .smb-version-label .smb-beta-version-status{color:#a35a62}
 #smbReleaseSettings .smb-version-switch{position:relative;width:48px;height:28px;flex:none;border:0;padding:3px;border-radius:16px;background:#d7dce2;cursor:pointer;touch-action:manipulation;box-sizing:border-box}
 #smbReleaseSettings .smb-version-switch.is-active{background:#538b72}
 #smbReleaseSettings .smb-version-switch:disabled{opacity:1;cursor:default}
 #smbReleaseSettings .smb-version-knob{display:block;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .15s}
 #smbReleaseSettings .smb-version-switch.is-active .smb-version-knob{transform:translateX(20px)}
 #smbReleaseSettings .smb-version-actions{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
 #smbReleaseSettings .smb-beta-button{width:100%;min-height:44px;padding:10px 12px;border:0;border-radius:9px;font-size:14px;font-weight:650;line-height:1.25;white-space:normal;text-align:center;box-sizing:border-box}
 #smbReleaseSettings .smb-beta-danger{color:#a6515d;background:#f4e5e8}
 #smbReleaseSettings .smb-beta-publish{color:#467862;background:#dfebe4}
 #smbReleaseSettings .smb-beta-button:disabled{opacity:.45;cursor:default}
 #smbReleaseSettings>.profile-status:not([hidden]){padding:0 14px 12px}
 #menuButton.smb-beta-menu{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:0;position:relative}
 #menuButton.smb-beta-menu::after{content:"BETA";font-size:8px;line-height:9px;font-weight:800;color:#a4525d;letter-spacing:.5px}
 `;document.head.append(css);
 if(state.mode==="beta"){const menu=document.getElementById("menuButton");if(menu){menu.classList.add("smb-beta-menu");menu.title="Beta · тестовые данные"}}
}
document.readyState==="loading"?document.addEventListener("DOMContentLoaded",add,{once:true}):add();
window.addEventListener("focus",()=>{if(document.getElementById("smbReleaseSettings"))void refreshState()});
})();