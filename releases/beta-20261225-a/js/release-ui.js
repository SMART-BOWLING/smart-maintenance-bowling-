/* Owner controls, release publication changes code pointer only. */
(()=>{"use strict";
const state=window.__SMB_RELEASE;if(!state||window.parent!==window)return;
const BASE="https://gntmfiuqvjyfhgjrqxim.supabase.co",KEY="sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd";
async function rpc(name,body){const token=await window.smbProfiles.personalToken();const res=await fetch(BASE+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body)});const value=await res.json().catch(()=>null);if(!res.ok)throw new Error(value?.message||"Операция не выполнена");return value}
async function admin(action){const token=await window.smbProfiles.personalToken();const r=await fetch(BASE+"/functions/v1/beta-release-admin",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({action})});const v=await r.json().catch(()=>null);if(!r.ok)throw new Error(v?.message||"Не удалось открыть Beta");return v}
const enter=async()=>{try{await admin("prepare")}catch(e){alert(e.message);return}const u=new URL(location.href);u.search="";u.searchParams.set("beta","1");u.hash="settings";location.assign(u)};
const exit=()=>{const u=new URL(location.href);u.search="";u.hash="settings";location.assign(u)};
function button(label,fn){const b=document.createElement("button");b.type="button";b.className="profile-primary";b.textContent=label;b.onclick=fn;return b}
function sync(a){
 const host=document.getElementById("profileAdminSettings");if(!host)return;const prev=document.getElementById("smbReleaseSettings");if(!a?.profile?.owner||!a.profile.enabled){prev?.remove();return}if(prev?.dataset.mode===state.mode)return;prev?.remove();
 const group=document.createElement("div");group.id="smbReleaseSettings";group.dataset.mode=state.mode;group.className="settings-group";const row=document.createElement("div");row.className="setting-row";const label=document.createElement("span");label.textContent=state.mode==="beta"?"Beta · тестовая версия":"Версия сайта";row.append(label,button(state.mode==="beta"?"Рабочая версия":"Beta",state.mode==="beta"?exit:enter));group.append(row);
 const status=document.createElement("div");status.className="profile-status";status.hidden=true;
 if(state.mode==="beta"){
 const controls=document.createElement("div");controls.className="setting-row";const reset=button("Сбросить тестовые данные",async()=>{if(!confirm("Удалить только изменения в Beta и снова взять рабочие данные?"))return;reset.disabled=true;try{await admin("reset");try{indexedDB.deleteDatabase("smb-notebook-pending-beta-v1")}catch{}location.reload()}catch(e){status.hidden=false;status.textContent=e.message;reset.disabled=false}});
 const publish=button("Опубликовать",async()=>{if(!confirm("Опубликовать текущую версию для всех сотрудников? Тестовые записи не будут перенесены."))return;publish.disabled=true;try{await rpc("beta_publish_release",{p_release:state.candidate});exit()}catch(e){status.hidden=false;status.textContent=e.message;publish.disabled=false}});
 publish.disabled=!state.candidate||state.candidate===state.active;controls.style.flexWrap="wrap";controls.append(reset,publish);group.append(controls);
 }
 group.append(status);host.after(group);
}
window.smbReleaseUi={sync};
if(state.mode==="beta"){const add=()=>{if(document.getElementById("smbBetaBadge"))return;const badge=button("BETA · Тестовые данные",()=>{location.hash="settings"});badge.id="smbBetaBadge";Object.assign(badge.style,{position:"fixed",bottom:"max(10px,env(safe-area-inset-bottom))",right:"10px",zIndex:"9999",background:"#f4e7e9",color:"#923e4c",border:"1px solid #d9b2b8",borderRadius:"8px",padding:"7px 10px",fontSize:"12px",boxShadow:"none"});document.body.append(badge)};document.readyState==="loading"?document.addEventListener("DOMContentLoaded",add,{once:true}):add()}
})();