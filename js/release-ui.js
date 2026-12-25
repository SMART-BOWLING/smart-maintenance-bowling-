/* Owner controls, release publication changes code pointer only. */
(()=>{"use strict";
const state=window.__SMB_RELEASE;if(!state||window.parent!==window)return;
const BASE="https://gntmfiuqvjyfhgjrqxim.supabase.co",KEY="sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd";
async function rpc(name,body){const token=await window.smbProfiles.personalToken();const res=await fetch(BASE+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body)});const value=await res.json().catch(()=>null);if(!res.ok)throw new Error(value?.message||"Операция не выполнена");return value}
async function admin(action){const token=await window.smbProfiles.personalToken();const r=await fetch(BASE+"/functions/v1/beta-release-admin",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({action})});const v=await r.json().catch(()=>null);if(!r.ok)throw new Error(v?.message||"Не удалось открыть Beta");return v}
const enter=async()=>{try{await admin("prepare")}catch(e){alert(e.message);return}const u=new URL(location.href);u.search="";u.searchParams.set("beta","1");u.hash="settings";location.assign(u)};
const exit=()=>{const u=new URL(location.href);u.search="";u.hash="settings";location.assign(u)};
function button(label,fn,tone=""){const b=document.createElement("button");b.type="button";b.className="profile-primary"+(tone?" smb-beta-button smb-beta-"+tone:"");b.textContent=label;b.onclick=fn;return b}
function sync(a){
 const host=document.getElementById("profileAdminSettings");if(!host)return;const prev=document.getElementById("smbReleaseSettings");if(!a?.profile?.owner||!a.profile.enabled){prev?.remove();return}if(prev?.dataset.mode===state.mode)return;prev?.remove();
 const group=document.createElement("div");group.id="smbReleaseSettings";group.dataset.mode=state.mode;group.className="settings-group";const row=document.createElement("div");row.className="setting-row";const label=document.createElement("span");if(state.mode==="beta"){row.classList.add("smb-beta-head");label.className="smb-beta-title";const title=document.createElement("strong"),sub=document.createElement("small");title.textContent="Beta";sub.textContent="Тестовая версия";label.append(title,sub)}else label.textContent="Версия сайта";row.append(label,button(state.mode==="beta"?"Рабочая версия":"Beta",state.mode==="beta"?exit:enter,state.mode==="beta"?"neutral":""));group.append(row);
 const status=document.createElement("div");status.className="profile-status";status.hidden=true;
 if(state.mode==="beta"){
 const controls=document.createElement("div");controls.className="setting-row smb-beta-controls";const reset=button("Сбросить данные",async()=>{if(!confirm("Удалить только изменения в Beta и снова взять рабочие данные?"))return;reset.disabled=true;try{await admin("reset");try{indexedDB.deleteDatabase("smb-notebook-pending-beta-v1")}catch{}location.reload()}catch(e){status.hidden=false;status.textContent=e.message;reset.disabled=false}},"danger");
 const publish=button("Опубликовать",async()=>{if(!confirm("Опубликовать текущую версию для всех сотрудников? Тестовые записи не будут перенесены."))return;publish.disabled=true;try{await rpc("beta_publish_release",{p_release:state.candidate});exit()}catch(e){status.hidden=false;status.textContent=e.message;publish.disabled=false}},"publish");
 publish.disabled=!state.candidate||state.candidate===state.active;controls.append(reset,publish);group.append(controls);
 }
 group.append(status);host.after(group);
}
window.smbReleaseUi={sync};
if(state.mode==="beta"){
 const add=()=>{
  if(document.getElementById("smbBetaStyles"))return;
  const css=document.createElement("style");css.id="smbBetaStyles";css.textContent=`
 #smbReleaseSettings .smb-beta-head{gap:10px;align-items:center}
 #smbReleaseSettings .smb-beta-title{min-width:0;display:grid;gap:3px}
 #smbReleaseSettings .smb-beta-title strong{font-size:16px;font-weight:650;color:#30343b}
 #smbReleaseSettings .smb-beta-title small{font-size:12px;font-weight:500;color:#9a4b55;white-space:normal}
 #smbReleaseSettings .smb-beta-controls{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:9px}
 #smbReleaseSettings .smb-beta-button{min-height:42px;padding:9px 10px;font-size:14px;line-height:1.2;font-weight:600;border:0;border-radius:9px;white-space:normal;text-align:center}
 #smbReleaseSettings .smb-beta-controls .smb-beta-button{width:100%;min-width:0}
 #smbReleaseSettings .smb-beta-neutral{color:#5b6b80;background:#e8edf3}
 #smbReleaseSettings .smb-beta-danger{color:#a6515d;background:#f4e5e8}
 #smbReleaseSettings .smb-beta-publish{color:#467862;background:#dfebe4}
 #smbReleaseSettings .smb-beta-button:disabled{opacity:.45;cursor:default}
 #smbReleaseSettings>.profile-status:not([hidden]){padding:0 14px 12px}
 #menuButton.smb-beta-menu{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:0;position:relative}
 #menuButton.smb-beta-menu::after{content:"BETA";font-size:8px;line-height:9px;font-weight:800;color:#a4525d;letter-spacing:.5px}
 `;document.head.append(css);
  const menu=document.getElementById("menuButton");if(menu){menu.classList.add("smb-beta-menu");menu.title="Beta · тестовые данные";}
 };
 document.readyState==="loading"?document.addEventListener("DOMContentLoaded",add,{once:true}):add();
}
})();