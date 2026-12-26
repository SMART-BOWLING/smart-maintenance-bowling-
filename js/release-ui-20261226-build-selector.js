/* Owner controls, release publication changes code pointer only. */
(()=>{"use strict";
const state=window.__SMB_RELEASE;if(!state||window.parent!==window)return;
const BASE="https://gntmfiuqvjyfhgjrqxim.supabase.co",KEY="sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd";
async function rpc(name,body){const token=await window.smbProfiles.personalToken();const res=await fetch(BASE+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body)});const value=await res.json().catch(()=>null);if(!res.ok)throw new Error(value?.message||"Операция не выполнена");return value}
async function admin(action){const token=await window.smbProfiles.personalToken();const r=await fetch(BASE+"/functions/v1/beta-release-admin",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({action})});const v=await r.json().catch(()=>null);if(!r.ok)throw new Error(v?.message||"Не удалось открыть Beta");return v}

// The version selector is shared release infrastructure, visible only to the owner.
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const validRelease=v=>typeof v==="string"&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(v);
const cleanNumber=n=>Number.isInteger(n)&&n>0?n:null;
const liveNumber=()=>cleanNumber(state.version_number);
const betaNumber=()=>cleanNumber(state.candidate_version_number)??(liveNumber()===null?null:liveNumber()+(state.candidate!==state.active?1:0));
const labelNumber=n=>n===null?"V. —":"V."+n;
const versionLabel=mode=>labelNumber(mode==="beta"?betaNumber():liveNumber());
// Preserve the identity of the code in this document, independently of updated release metadata.
const loadedId=state.loaded||(state.mode==="beta"?state.candidate:state.active);
const loadedNumber=cleanNumber(state.loaded_version_number)??(state.mode==="beta"?betaNumber():liveNumber());
const dateLabel=value=>{const d=new Date(value||0);return value&&Number.isFinite(d.getTime())?new Intl.DateTimeFormat("ru-RU",{day:"2-digit",month:"2-digit",year:"2-digit",hour:"2-digit",minute:"2-digit",timeZone:"Europe/Kyiv"}).format(d):""};
const selectedLatest=()=>loadedId===(state.mode==="beta"?state.candidate:state.active);
const pending=()=>validRelease(state.candidate)&&state.candidate!==state.active;
let ownerAccount=null,busy=false,loadingState=false,refreshed=false,statusText="";
function button(label,fn,tone=""){const b=node("button","profile-primary smb-beta-button smb-beta-"+tone,label);b.type="button";b.onclick=fn;b.disabled=busy;return b}
function modeUrl(mode){const u=new URL(location.href);u.search="";if(mode==="beta")u.searchParams.set("beta","1");u.hash="settings";return u}
const exit=()=>location.assign(modeUrl("live"));
function reloadLatest(){if(busy)return;busy=true;render();location.reload()}
async function enter(){if(busy||state.mode==="beta"||!validRelease(state.candidate))return;busy=true;statusText="";render();try{await admin("prepare");location.assign(modeUrl("beta"))}catch(e){statusText=e.message;busy=false;render()}}
async function resetData(){if(busy||state.mode!=="beta"||!confirm("Удалить только изменения в Beta и снова взять рабочие данные?"))return;busy=true;statusText="";render();try{await admin("reset");try{indexedDB.deleteDatabase("smb-notebook-pending-beta-v1")}catch{}location.reload()}catch(e){busy=false;statusText=e.message;render()}}
async function publish(){
 if(busy||!pending()||(state.mode==="beta"&&!selectedLatest()))return;
 const release=state.candidate,number=versionLabel("beta");
 if(!confirm("Опубликовать "+number+" для всех сотрудников? Тестовые записи не будут перенесены."))return;
 busy=true;statusText="";render();
 try{await rpc("beta_publish_release",{p_release:release});exit()}catch(e){statusText=e.message;busy=false;render();void refreshState()}
}
function updateMenu(){
 const menu=document.getElementById("menuButton");if(!menu)return;
 if(state.mode==="beta"){menu.classList.add("smb-beta-menu");menu.classList.toggle("smb-beta-update",!selectedLatest());menu.title="Beta · "+labelNumber(loadedNumber)+(selectedLatest()?"":" · доступна "+versionLabel("beta"))}
}
function versionRow(mode,id,date){
 const selected=state.mode===mode,latest=!selected||loadedId===id;
 const r=node("div","setting-row smb-version-row"+(selected?" smb-version-selected":"")),label=node("div","smb-version-label"),top=node("div","smb-version-top");
 top.append(node("strong","",versionLabel(mode)),node("span","smb-version-kind",mode==="beta"?"Beta":"Рабочая"));
 label.append(top);
 const updated=dateLabel(date);
 label.append(node("small",mode==="beta"?"smb-beta-version-status":"smb-live-version-status",mode==="beta"?(pending()?(updated?"Обновлена "+updated:"Не опубликована"):"Тестовые данные"+(updated?" · "+updated:"")):(updated?"Опубликована "+updated:"Опубликована")));
 if(selected&&!latest)label.append(node("small","smb-version-old","Сейчас открыта "+labelNumber(loadedNumber)));
 const toggle=node("button","smb-version-switch"+(selected?" is-active":""));toggle.type="button";toggle.setAttribute("role","switch");toggle.setAttribute("aria-checked",String(selected));toggle.setAttribute("aria-label",mode==="beta"?"Beta-версия":"Рабочая версия");toggle.disabled=busy||selected;toggle.title=selected?"Выбрана":(mode==="beta"?"Перейти в Beta":"Перейти в рабочую версию");toggle.append(node("span","smb-version-knob"));
 toggle.onclick=mode==="beta"?enter:()=>{if(!busy&&state.mode==="beta")exit()};r.append(label,toggle);return r
}
function render(){
 const host=document.getElementById("profileAdminSettings"),prev=document.getElementById("smbReleaseSettings");if(!host||!ownerAccount?.profile?.owner||!ownerAccount.profile.enabled){prev?.remove();return}
 const group=prev||node("div","settings-group");group.id="smbReleaseSettings";group.dataset.mode=state.mode;group.replaceChildren();
 group.append(node("div","smb-release-heading","Версии"));
 if(validRelease(state.candidate)||state.mode==="beta")group.append(versionRow("beta",state.candidate,state.candidate_built_at));
 group.append(versionRow("live",state.active,state.published_at));
 const controls=node("div","setting-row smb-version-actions");
 if(!selectedLatest())controls.append(button("Обновить до "+versionLabel(state.mode),reloadLatest,"update"));
 if(pending()&&(state.mode!=="beta"||selectedLatest()))controls.append(button("Опубликовать для всех",publish,"publish"));
 if(state.mode==="beta")controls.append(button("Сбросить тестовые данные",resetData,"danger"));
 if(controls.childElementCount)group.append(controls);
 const status=node("div","profile-status",statusText);status.hidden=!statusText;status.setAttribute("role","status");group.append(status);
 if(!prev)host.after(group);updateMenu()
}
async function refreshState(){
 if(loadingState||busy||!ownerAccount?.profile?.owner||!ownerAccount.profile.enabled||document.visibilityState==="hidden")return;loadingState=true;
 try{
 const current=await rpc("smb_release_state",{});if(!current?.owner||!validRelease(current.active))return;
 if(!ownerAccount?.profile?.owner||!ownerAccount.profile.enabled)return;
 const next={active:current.active,candidate:validRelease(current.candidate)?current.candidate:null,published_at:current.published_at,version_number:current.version_number,candidate_version_number:current.candidate_version_number,candidate_built_at:current.candidate_built_at};
 const changed=Object.keys(next).some(k=>next[k]!==state[k]);Object.assign(state,next);
 if(changed||!document.getElementById("smbReleaseSettings"))render();updateMenu()
 }catch(e){if(!state.active){statusText="Не удалось загрузить версии";render()}}finally{loadingState=false}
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
 #smbReleaseSettings .smb-release-heading{padding:12px 14px 4px;font-size:14px;font-weight:650;color:#657180}
 #smbReleaseSettings .smb-version-top{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
 #smbReleaseSettings .smb-version-label strong{font-size:18px;font-weight:700;color:#30343b;font-variant-numeric:tabular-nums}
 #smbReleaseSettings .smb-version-kind{font-size:13px;font-weight:600;color:#687582}
 #smbReleaseSettings .smb-version-old{color:#a35a62;font-weight:600}
 #smbReleaseSettings .smb-beta-update{color:var(--design-ink,#536f8d);background:var(--design-soft,#e6edf5)}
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
 #menuButton.smb-beta-menu.smb-beta-update::after{content:"BETA ↑";color:#a4525d}
 `;document.head.append(css);
 updateMenu()
}
document.readyState==="loading"?document.addEventListener("DOMContentLoaded",add,{once:true}):add();
window.addEventListener("focus",()=>void refreshState());
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")void refreshState()});
setInterval(()=>{if(state.mode==="beta"||document.getElementById("smbReleaseSettings")?.getClientRects().length)void refreshState()},45000);
})();