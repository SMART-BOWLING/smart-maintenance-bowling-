/* Shared lane configuration for inventory. Independent of the GAME monitoring setup. */
(()=>{
'use strict';
const BASE="https://gntmfiuqvjyfhgjrqxim.supabase.co",KEY="sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd",centers={skymall:'SKYMALL',blockbuster:'BLOCKBUSTER',ls_kh:'LUCKY STRIKE KH'};
let active='',controller=null,version=0,saved=null,canEdit=false,busy=false;
const token=()=>document.getElementById('gameFrame').contentWindow.gameManualToken();
const headers=t=>({apikey:KEY,Authorization:'Bearer '+t,Accept:'application/json'});
const elems=()=>({box:document.getElementById('laneSettings'),input:document.getElementById('clubLaneCount'),save:document.getElementById('clubLaneSave'),status:document.getElementById('clubLaneStatus')});
const matte=on=>document.body.classList.toggle('lane-settings-loading',Boolean(on));
function status(message,error=false){const s=elems().status;if(!s)return;s.textContent=message;s.hidden=!message;s.classList.toggle('error',error)}
function validate(value){return /^\d+$/.test(value)&&Number(value)>=1&&Number(value)<=100}
function update(){const {input,save}=elems();if(!input||!save)return;input.disabled=busy||!canEdit;save.hidden=!canEdit;save.disabled=busy||!canEdit||!validate(input.value)||Number(input.value)===saved}
function cancel(){version++;controller?.abort();controller=null;busy=false;matte(false)}
async function load(center){
 cancel();const v=version;controller=new AbortController();const signal=controller.signal;busy=true;canEdit=false;saved=null;const {input,save}=elems();input.value='';status('');update();matte(true);
 try{
  const t=await token(),params=new URLSearchParams({select:'bowling_center,lane_count',bowling_center:'eq.'+center});
  const [r,a]=await Promise.all([fetch(BASE+'/rest/v1/club_lane_settings?'+params,{headers:headers(t),signal,cache:'no-store'}),fetch(BASE+'/rest/v1/monitoring_users?select=access_role&active=eq.true&limit=1',{headers:headers(t),signal,cache:'no-store'})]);
  const data=await r.json(),roles=await a.json();if(!r.ok||!a.ok||data.length!==1)throw Error('Не удалось открыть настройки дорожек.');
  if(v!==version||signal.aborted)return;
  saved=data[0].lane_count===null?null:Number(data[0].lane_count);canEdit=window.siteAccount?.()?.profile?!!window.siteCan?.('settings.lanes'):roles?.[0]?.access_role==='ceo';input.value=saved===null?'':String(saved);
 }catch(e){if(v===version&&!signal.aborted)status(e.message,true)}
 finally{if(v===version&&!signal.aborted){busy=false;matte(false);update()}}
}
async function save(center){
 const {input}=elems();if(busy||!canEdit||!validate(input.value))return;const v=version,count=Number(input.value);busy=true;status('');update();matte(true);
 try{
  const t=await token(),params=new URLSearchParams({select:'bowling_center,lane_count',bowling_center:'eq.'+center});if(v!==version)return;
  const r=await fetch(BASE+'/rest/v1/club_lane_settings?'+params,{method:'PATCH',headers:{...headers(t),'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({lane_count:count}),signal:controller?.signal,cache:'no-store'}),rows=await r.json().catch(()=>null);
  if(!r.ok||rows?.length!==1||Number(rows[0].lane_count)!==count)throw Error(rows?.message||'База не подтвердила настройку.');
  if(v!==version)return;saved=count;status('Сохранено');setTimeout(()=>{if(v===version&&elems().status?.textContent==='Сохранено')status('')},2200)
 }catch(e){if(v===version)status(e.message,true)}
 finally{if(v===version){busy=false;matte(false);update()}}
}
function sync(account,auth,visible){
 const {box,input,save:button}=elems();if(!box)return;
 const center=visible&&auth?.ready&&account?.login?account?.clubs?.find(c=>c.id===account.active)?.name:null,next=center?account.login+'|'+center:'';
 if(!next){if(active){active='';cancel();saved=null;canEdit=false;status('')}box.hidden=true;return}
 box.hidden=false;if(next===active)return;active=next;input.oninput=()=>{status('');update()};button.onclick=()=>save(center);load(center)
}
window.smbLaneSettings={sync};
})();