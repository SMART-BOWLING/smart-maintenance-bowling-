
const URL_BASE='https://gntmfiuqvjyfhgjrqxim.supabase.co', KEY='sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd';
const $=id=>document.getElementById(id), date=$('date'), table=$('table'), viewport=$('viewport');
// Public project key only. Passwords are verified by Supabase Auth.
const LOGIN_DOMAIN='pinspotter.example.com';
const AUTH_STORAGE='pinspotter_monitor_session_v2',CLUB_STORAGE='pinspotter_monitor_club_v1';
const CLUBS=Object.freeze({
  skymall:{name:'SKYMALL',table:'skymall_daily',lanes:16},
  blockbuster:{name:'BLOCKBUSTER',table:'blockbuster_daily',lanes:14},ls_kh:{name:'LUCKY STRIKE KH',table:null,lanes:14}
});
let activeClub='skymall';
try{const saved=localStorage.getItem(CLUB_STORAGE);if(Object.hasOwn(CLUBS,saved))activeClub=saved}catch(e){}
const ROLE_CLUBS=Object.freeze({ceo:Object.freeze(['skymall','blockbuster']),bb:Object.freeze(['blockbuster']),sm:Object.freeze(['skymall'])});
let allowedClubs=[],accessRole=null,personalProfile=null;const canGame=()=>Boolean(CLUBS[activeClub]?.table)&&(!personalProfile||personalProfile.enabled&&(personalProfile.owner||personalProfile.permissions?.includes('game.read')));
let authSession=null,authEpoch=0,refreshPromise=null,authReady=false;
class ApiError extends Error{constructor(message,status){super(message);this.status=status}}
const loginEmail=login=>login.includes('@')?login.trim().toLowerCase():login.trim().toLowerCase()+'@'+LOGIN_DOMAIN;
// Remember the session across browser restarts, without storing passwords.
let persistentStorage=true;
function savedSession(){
  let raw=null;
  try{if(persistentStorage)raw=localStorage.getItem(AUTH_STORAGE)}catch(e){persistentStorage=false}
  if(!persistentStorage){try{raw=sessionStorage.getItem(AUTH_STORAGE)}catch(e){}}
  try{
    const v=JSON.parse(raw||'null');
    return v&&typeof v.access_token==='string'&&typeof v.refresh_token==='string'&&Number.isFinite(v.expires_at)&&typeof v.login==='string'&&typeof v.local_id==='string'?v:null;
  }catch(e){return null}
}
function setSession(data,login,localId=null){
  const expires=Number(data.expires_at)||Math.floor(Date.now()/1000)+Number(data.expires_in||3600);
  if(!data.access_token||!data.refresh_token||!Number.isFinite(expires))throw new Error('Сервер не вернул сеанс.');
  const id=localId||(typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2));
  authSession={access_token:data.access_token,refresh_token:data.refresh_token,expires_at:expires,login,local_id:id};
  const encoded=JSON.stringify(authSession);
  try{if(persistentStorage)localStorage.setItem(AUTH_STORAGE,encoded)}catch(e){persistentStorage=false}
  if(!persistentStorage){try{sessionStorage.setItem(AUTH_STORAGE,encoded)}catch(e){}}
  return authSession;
}
async function authRequest(path,body,token=null){
  const headers={apikey:KEY,'Content-Type':'application/json'};
  if(token)headers.Authorization='Bearer '+token;
  const response=await fetch(URL_BASE+'/auth/v1/'+path,{method:'POST',headers,body:JSON.stringify(body)});
  if(!response.ok)throw new ApiError('Ошибка авторизации',response.status);
  if(response.status===204)return null;
  return response.json();
}
function loginStatus(text='',error=false){
  $('loginStatus').textContent=text;
  $('loginStatus').classList.toggle('error',error);
}
function setLoginBusy(busy){
  document.body.classList.toggle('login-loading',Boolean(busy)&&window.parent===window);
  $('loginButton').disabled=busy;
  $('loginName').disabled=busy;
  $('loginPassword').disabled=busy;
}
function clearSession(message='',removeStored=true){
  const previous=authSession;
  const saved=savedSession();
  authEpoch++;authSession=null;authReady=false;refreshPromise=null;allowedClubs=[];accessRole=null;personalProfile=null;
  if(removeStored&&(!saved||!previous||saved.local_id===previous.local_id)){
    try{localStorage.removeItem(AUTH_STORAGE)}catch(e){}
    try{sessionStorage.removeItem(AUTH_STORAGE);sessionStorage.removeItem('pinspotter_monitor_session_v1')}catch(e){}
  }
  seq++;controller?.abort();rows=[];deviceIds=[];expanded.clear();table.innerHTML='';
  $('detail').textContent='';setDataLoading(false);status();
  $('settings').removeAttribute('open');$('settingsShade').classList.remove('visible');
  document.querySelector('.app').inert=false;
  $('stage').hidden=true;$('authGate').hidden=false;
  $('loginPassword').value='';setLoginBusy(false);loginStatus(message,Boolean(message));
}
async function getAccessToken(force=false){
 if(personalProfile&&window.parent!==window&&window.parent.smbProfiles?.isPersonal())return window.parent.smbProfiles.personalToken(force);
  if(!authSession)throw new ApiError('Войдите в систему.',401);
  const saved=savedSession();
  if(saved&&saved.local_id===authSession.local_id)authSession=saved;
  if(!force&&authSession.expires_at*1000>Date.now()+60000)return authSession.access_token;
  if(refreshPromise)return refreshPromise;
  const original=authSession,epoch=authEpoch;
  const refresh=async()=>{
    try{
      if(epoch!==authEpoch)throw new DOMException('Aborted','AbortError');
      const latest=savedSession();
      if(latest&&latest.local_id!==original.local_id)throw new DOMException('Aborted','AbortError');
      if(latest&&latest.local_id===original.local_id&&latest.refresh_token!==original.refresh_token&&latest.expires_at*1000>Date.now()+60000){
        authSession=latest;return latest.access_token;
      }
      const data=await authRequest('token?grant_type=refresh_token',{refresh_token:(latest||original).refresh_token});
      const after=savedSession();
      if(epoch!==authEpoch||(persistentStorage&&(!after||after.local_id!==original.local_id)))throw new DOMException('Aborted','AbortError');
      return setSession(data,original.login,original.local_id).access_token;
    }catch(e){
      if(epoch===authEpoch&&(e.status===400||e.status===401||e.status===403))clearSession('Сеанс завершён. Войдите снова.');
      throw e;
    }
  };
  // A shared refresh lock prevents tabs from rotating the same refresh token at once.
  const pending=typeof navigator!=='undefined'&&navigator.locks?.request
    ?navigator.locks.request('pinspotter-refresh-'+original.local_id,refresh):refresh();
  refreshPromise=pending;
  try{return await pending}finally{if(refreshPromise===pending)refreshPromise=null}
}
async function authenticatedFetch(path,options={}){
  const epoch=authEpoch;
  let token=await getAccessToken();
  const send=t=>fetch(URL_BASE+path,{...options,headers:{apikey:KEY,Authorization:'Bearer '+t,...options.headers}});
  if(epoch!==authEpoch)throw new DOMException('Aborted','AbortError');
  let response=await send(token);
  if(response.status===401){
    if(epoch!==authEpoch)throw new DOMException('Aborted','AbortError');
    token=authSession?.access_token!==token?await getAccessToken():await getAccessToken(true);
    if(epoch!==authEpoch)throw new DOMException('Aborted','AbortError');
    response=await send(token);
    if(response.status===401&&epoch===authEpoch&&!personalProfile)clearSession('Сеанс завершён. Войдите снова.');
  }
  return response;
}
async function checkMonitoringAccess(signal){
 const response=await authenticatedFetch('/rest/v1/monitoring_users?select=access_role,profile_payload&active=eq.true&limit=1',{signal});
 if(!response.ok)throw new ApiError('Доступ к профилю не настроен.',response.status);
 const data=await response.json(),row=Array.isArray(data)?data[0]:data;
 let profile=row?.profile_payload;if(typeof profile==='string'){try{profile=JSON.parse(profile)}catch{profile=null}}
 if(profile?.personal){if(!profile.enabled)throw new ApiError('Доступ заблокирован.',403);return profile}
 const role=row?.access_role;
 if(!role||!Object.hasOwn(ROLE_CLUBS,role))throw new ApiError('Администратор не предоставил доступ.',403);
 return role;
}
function applyMonitoringAccess(role){
  if(role?.personal){personalProfile=role;accessRole='personal';allowedClubs=Object.keys(CLUBS).filter(id=>role.clubs.includes(CLUBS[id].name));}
  else{if(!Object.hasOwn(ROLE_CLUBS,role))throw new ApiError('Доступ к мониторингу не предоставлен.',403);personalProfile=null;accessRole=role;allowedClubs=[...ROLE_CLUBS[role]];}
  const changed=!allowedClubs.includes(activeClub);
  if(changed){
    activeClub=allowedClubs[0]||null;rows=[];deviceIds=[];expanded.clear();table.innerHTML='';
    $('detail').textContent='';initialJumpPending=true;
    if(authReady&&canGame())render();
  }
  syncClubDisplay();
  return changed;
}
function syncClubDisplay(){
  $('clubName').textContent=CLUBS[activeClub]?.name||'Боулинг-центр не выбран';
  $('clubSwitch').hidden=allowedClubs.length<2;
  document.querySelectorAll('[data-club]').forEach(b=>{
    b.hidden=!allowedClubs.includes(b.dataset.club);
    b.disabled=b.hidden;
    b.setAttribute('aria-pressed',String(b.dataset.club===activeClub));
  });
}
function showMonitor(){
  authReady=true;$('authGate').hidden=true;$('stage').hidden=false;
  $('accountName').textContent=authSession.login;
  syncClubDisplay();initialJumpPending=true;if(canGame()){orientStage();render();load();}else{$('stage').hidden=true;}
}
async function restoreLogin(){
  authSession=savedSession();
  if(!authSession)return;
  setLoginBusy(true);loginStatus();
  const epoch=authEpoch;
  try{
    const role=await checkMonitoringAccess();
    if(epoch!==authEpoch)return;
    applyMonitoringAccess(role);showMonitor();
  }catch(e){
    if(epoch!==authEpoch||e.name==='AbortError')return;
    if(e.status===400||e.status===401||e.status===403)clearSession(e.status===403?'Доступ к мониторингу не предоставлен.':'Войдите снова.');
    else loginStatus('Не удалось проверить сохранённый сеанс. Обновите страницу после восстановления связи.',true);
  }finally{if(epoch===authEpoch)setLoginBusy(false)}
}
async function signIn(e){
  e.preventDefault();
  const login=$('loginName').value.trim().toLowerCase(),password=$('loginPassword').value;
  if(!( /^[a-z0-9][a-z0-9_-]{0,39}$/.test(login)||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(login)&&login.length<=254)||!password){loginStatus('Введите логин и пароль.',true);return}
  setLoginBusy(true);loginStatus();
  let signedIn=false;const epoch=++authEpoch;
  try{
    const data=await authRequest('token?grant_type=password',{email:loginEmail(login),password});
    if(epoch!==authEpoch)return;
    setSession(data,login);signedIn=true;
    const role=await checkMonitoringAccess();
    if(epoch!==authEpoch)return;
    applyMonitoringAccess(role);
    $('loginPassword').value='';loginStatus();showMonitor();
  }catch(e){
    if(epoch!==authEpoch)return;
    if(signedIn){const token=authSession?.access_token;clearSession(e.status===403?'Доступ к мониторингу не предоставлен.':'Не удалось проверить доступ.');if(token)authRequest('logout?scope=local',{},token).catch(()=>{})}
    else loginStatus(e.status===429?'Слишком много попыток. Попробуйте позже.':e.status===400||e.status===401||e.status===403?'Неверный логин или пароль.':'Не удалось подключиться. Попробуйте ещё раз.',true);
  }finally{if(epoch===authEpoch)setLoginBusy(false)}
}
function signOut(){
  const saved=savedSession();
  const token=saved?.local_id===authSession?.local_id?saved?.access_token:authSession?.access_token;
  clearSession();
  if(token)authRequest('logout?scope=local',{},token).catch(()=>{});
}
function handleStoredSessionChange(event){
  if(!persistentStorage||(event.key!==AUTH_STORAGE&&event.key!==null))return;
  const saved=savedSession();
  if(!saved){if(authSession)clearSession('',false);return}
  if(authSession?.local_id===saved.local_id){authSession=saved;return}
  // Another tab switched accounts. Never keep the previous account's visible data.
  clearSession('',false);restoreLogin();
}
async function selectClub(club){
  if(!Object.hasOwn(CLUBS,club)||!authReady||!allowedClubs.includes(club)||club===activeClub)return;
  closeSettings();
  seq++;controller?.abort();activeClub=club;
  try{localStorage.setItem(CLUB_STORAGE,club)}catch(e){}
  syncClubDisplay();
  rows=[];deviceIds=[];expanded.clear();table.innerHTML='';$('detail').textContent='';
  $('stage').hidden=!canGame();if(canGame()){render();initialJumpPending=true;await load();}
}

const TIME_SCALE_KEY='skymall_pinspotter_time_scale';
const validTimeScale=value=>['1','5','10','15','30','60'].includes(String(value));
function readTimeScale(){
  try{
    const pair=document.cookie.split(';').map(x=>x.trim()).find(x=>x.startsWith(TIME_SCALE_KEY+'='));
    const value=pair?decodeURIComponent(pair.slice(TIME_SCALE_KEY.length+1)):'';
    if(validTimeScale(value))return value;
  }catch(e){}
  try{const saved=localStorage.getItem(TIME_SCALE_KEY);if(validTimeScale(saved))return saved}catch(e){}
  return '15';
}
function saveTimeScale(value){
  value=String(value);if(!validTimeScale(value))return;
  try{document.cookie=TIME_SCALE_KEY+'='+encodeURIComponent(value)+'; Max-Age=31536000; Path=/; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'')}catch(e){}
  try{localStorage.setItem(TIME_SCALE_KEY,value)}catch(e){}
}
const DEFAULT_CYCLE_COLOR='#79c99c';
const CYCLE_COLOR_KEY='skymall_pinspotter_cycle_color';
let cycleColor=DEFAULT_CYCLE_COLOR;
const validCycleColor=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
function readCycleColor(){
  try {
    const pair=document.cookie.split(';').map(x=>x.trim()).find(x=>x.startsWith(CYCLE_COLOR_KEY+'='));
    const value=pair?decodeURIComponent(pair.slice(CYCLE_COLOR_KEY.length+1)):'';
    if(validCycleColor(value))return value.toLowerCase();
  }catch(e){}
  try {const fallback=localStorage.getItem(CYCLE_COLOR_KEY);if(validCycleColor(fallback))return fallback.toLowerCase()}catch(e){}
  return DEFAULT_CYCLE_COLOR;
}
function hexToHsl(hex){
  const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;
  let h=0,s=0;
  if(d){
    s=d/(1-Math.abs(2*l-1));
    h=max===r?((g-b)/d)%6:max===g?(b-r)/d+2:(r-g)/d+4;
    h=(h*60+360)%360;
  }
  return [Math.round(h)%360,Math.round(s*100),Math.round(l*100)];
}
function hslToHex(h,s,l){
  s/=100;l/=100;
  const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
  const rgb=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
  return '#'+rgb.map(n=>Math.round((n+m)*255).toString(16).padStart(2,'0')).join('');
}
function updateColorSliders(){
  const h=Number($('cycleHue').value),s=Number($('cycleSaturation').value),l=Number($('cycleLightness').value);
  $('hueValue').textContent=h+'°';$('satValue').textContent=s+'%';$('lightValue').textContent=l+'%';
  $('cycleSaturation').style.setProperty('--slider-track','linear-gradient(to right,hsl('+h+' 0% '+l+'%),hsl('+h+' 100% '+l+'%))');
  $('cycleLightness').style.setProperty('--slider-track','linear-gradient(to right,#000,hsl('+h+' '+s+'% 50%),#fff)');
}
function applyCycleColor(value,save=false,syncSliders=true){
  if(!validCycleColor(value))return;
  cycleColor=value.toLowerCase();
  document.documentElement.style.setProperty('--state-cycle',cycleColor);
  $('cycleHex').textContent=cycleColor.toUpperCase();
  document.querySelectorAll('.palette-swatch').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.color===cycleColor)));
  if(syncSliders){
    const [h,s,l]=hexToHsl(cycleColor);
    $('cycleHue').value=h;$('cycleSaturation').value=s;$('cycleLightness').value=l;
  }
  updateColorSliders();
  if(save){
    try{document.cookie=CYCLE_COLOR_KEY+'='+encodeURIComponent(cycleColor)+'; Max-Age=31536000; Path=/; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'')}catch(e){}
    try{localStorage.setItem(CYCLE_COLOR_KEY,cycleColor)}catch(e){}
  }
}
function applySliderColor(){
  const h=Number($('cycleHue').value),s=Number($('cycleSaturation').value),l=Number($('cycleLightness').value);
  applyCycleColor(hslToHex(h,s,l),true,false);
}
['cycleHue','cycleSaturation','cycleLightness'].forEach(id=>$(id).addEventListener('input',applySliderColor));
document.querySelectorAll('.palette-swatch').forEach(button=>button.onclick=()=>applyCycleColor(button.dataset.color,true));
applyCycleColor(readCycleColor());

const menuPanels={main:'menuFields',date:'calendarPanel',scale:'scalePanel',jump:'jumpPanel',color:'cyclePalettePanel'};
const menuTitles={main:'Настройки',date:'Выбор даты',scale:'Масштаб времени',jump:'Перейти ко времени',color:'Цвет циклов'};
const menuTriggers={date:'dateOpen',scale:'scaleOpen',jump:'jumpOpen',color:'cyclePaletteOpen'};
const scaleNames={'1':'1 минута','5':'5 минут','10':'10 минут','15':'15 минут','30':'30 минут','60':'1 час'};
let menuPage='main',settingsEntry='main',calendarYear=0,calendarMonth=0;
function syncMenuValues(){
  $('scaleText').textContent=scaleNames[$('scale').value]||scaleNames['15'];
  $('jumpText').textContent=time(Number($('jump').value));
  document.querySelectorAll('[data-scale]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scale===$('scale').value)));
  document.querySelectorAll('[data-jump]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.jump===$('jump').value)));
}
function showMenuPage(page,focus=true){
  if(!menuPanels[page])return;
  const previous=menuPage;menuPage=page;
  Object.entries(menuPanels).forEach(([name,id])=>$(id).hidden=name!==page);
  $('menuBack').hidden=page==='main';
  $('settingsTitle').textContent=menuTitles[page];
  Object.entries(menuTriggers).forEach(([name,id])=>$(id).setAttribute('aria-expanded',String(name===page)));
  $('settings').scrollTop=0;
  if(page==='date'){
    const [y,m]=date.value.split('-').map(Number);
    calendarYear=y;calendarMonth=m-1;renderCalendar();
  }
  syncMenuValues();
  if(focus&&!matchMedia('(pointer: coarse)').matches&&$('settings').open){
    (page==='main'&&menuTriggers[previous]?$(menuTriggers[previous]):$('menuBack')).focus({preventScroll:true});
  }
}
function renderCalendar(){
  const first=new Date(Date.UTC(calendarYear,calendarMonth,1,12));
  const length=new Date(Date.UTC(calendarYear,calendarMonth+1,0,12)).getUTCDate();
  const start=(first.getUTCDay()+6)%7;
  const today=kyiv(new Date()).slice(0,10);
  $('calendarMonthText').textContent=new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric',timeZone:'UTC'}).format(first).replace(/ г\.$/,'');
  let html='';
  for(let i=0;i<start;i++)html+='<span aria-hidden="true"></span>';
  for(let i=1;i<=length;i++){
    const day=new Date(Date.UTC(calendarYear,calendarMonth,i,12)).toISOString().slice(0,10);
    html+='<button type="button" class="calendar-day" data-date="'+day+'" data-today="'+String(day===today)+'" aria-label="'+day.split('-').reverse().join('.')+'" aria-pressed="'+String(day===date.value)+'">'+i+'</button>';
  }
  $('calendarDays').innerHTML=html;
}
function shiftCalendarMonth(delta){
  const d=new Date(Date.UTC(calendarYear,calendarMonth+delta,1,12));
  calendarYear=d.getUTCFullYear();calendarMonth=d.getUTCMonth();renderCalendar();
}
function chooseDate(value){
  date.value=value;dateChoicePending=true;syncDateDisplay();if(settingsEntry==='date')closeSettings();else showMenuPage('main');load();
}
$('dateOpen').onclick=()=>showMenuPage('date');
$('scaleOpen').onclick=()=>showMenuPage('scale');
$('jumpOpen').onclick=()=>showMenuPage('jump');
$('cyclePaletteOpen').onclick=()=>showMenuPage('color');
$('cyclePaletteDone').onclick=()=>showMenuPage('main');
$('menuBack').onclick=()=>{if(settingsEntry==='date'&&menuPage==='date')closeSettings();else showMenuPage('main');};
$('calendarPrev').onclick=()=>shiftCalendarMonth(-1);
$('calendarNext').onclick=()=>shiftCalendarMonth(1);
$('calendarToday').onclick=()=>chooseDate(kyiv(new Date()).slice(0,10));
$('calendarDays').onclick=e=>{
  const button=e.target.closest('[data-date]');if(button)chooseDate(button.dataset.date);
};
$('scaleOptions').onclick=e=>{
  const button=e.target.closest('[data-scale]');if(!button)return;
  $('scale').value=button.dataset.scale;syncMenuValues();showMenuPage('main');$('scale').onchange();
};
$('jumpOptions').onclick=e=>{
  const button=e.target.closest('[data-jump]');if(!button)return;
  $('jump').value=button.dataset.jump;syncMenuValues();showMenuPage('main');$('jump').onchange();
};

const time=i=>String(Math.floor(i/60)).padStart(2,'0')+':'+String(i%60).padStart(2,'0');
const fmt=n=>Math.floor(n/60)+'ч '+n%60+'м';
const kyiv=d=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d);
let deviceIds=[],rows=[],expanded=new Set(),controller,seq=0,initialJumpPending=true,dateChoicePending=false;
function status(text='',error=false){$('status').textContent=text;$('status').classList.toggle('error',error)}
let lastValidDate='';
function syncDateDisplay(){
  if(!date.value)date.value=lastValidDate||kyiv(new Date()).slice(0,10);
  lastValidDate=date.value;
  const [year,month,day]=date.value.split('-');
  const formatted=day+'.'+month+'.'+year;
  $('dateText').textContent=formatted;
  $('dateOpen').setAttribute('aria-label','Дата: '+formatted);
  const headerDate=$('tableDateOpen');
  if(headerDate){
    headerDate.textContent=day+'.'+month;
    headerDate.setAttribute('aria-label','Выбрать дату: '+formatted);
    headerDate.setAttribute('title','Выбрать дату: '+formatted);
  }
}

function dayShift(n){const d=new Date(date.value+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);date.value=d.toISOString().slice(0,10);dateChoicePending=true;load()}
function makeRows(data){
  const map=new Map(data.map(r=>[r.device_id,r]));
  const now=kyiv(new Date()),today=now.slice(0,10);
  // Missing reports in elapsed time mean offline; future minutes remain unknown.
  const cutoff=date.value<today?1440:date.value===today?currentKyivMinute(now):0;
  return deviceIds.map(device=>{
    const r=map.get(device),states=new Uint8Array(1440);
    const h=new Set((r?.heartbeat_times??[]).map(v=>v.slice(0,5)));
    const s=new Set((r?.sensor_times??[]).map(v=>v.slice(0,5)));
    let active=0;
    for(let m=0;m<1440;m++){
      const t=time(m);
      states[m]=s.has(t)?3:h.has(t)?2:m<cutoff?1:0;
      if(states[m]===3)active++;
    }
    return {states,count:r?.sensor_count??null,active};
  });
}
function columns(){const step=Number($('scale').value),out=[];for(let i=0;i<1440;i+=step){if(step>1&&expanded.has(i)){for(let j=i;j<i+step;j++)out.push({start:j,len:1,parent:i,first:j===i})}else out.push({start:i,len:step,parent:i,first:true})}return out}
// Preserve chronological order of every contiguous state inside a grouped cell.
const stateColors=['var(--state-unknown)','var(--state-offline)','var(--state-online)','var(--state-cycle)'];
function timelineGradient(states,start,len){
  const stops=[];
  const percent=offset=>Number((offset/len*100).toFixed(6))+'%';
  let runStart=0;
  for(let offset=1;offset<=len;offset++){
    if(offset===len||states[start+offset]!==states[start+runStart]){
      const color=stateColors[states[start+runStart]];
      stops.push(color+' '+percent(runStart),color+' '+percent(offset));
      runStart=offset;
    }
  }
  return 'linear-gradient(to right,'+stops.join(',')+')';
}
function render(anchor){const cols=columns(),step=Number($('scale').value);table.style.setProperty('--column-count',cols.length);let html='<thead><tr><th class="lane"><button id="settingsOpen" aria-label="Настройки" title="Настройки"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.09a2 2 0 0 1-1-1.74v-.51a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg></button></th><th class="sum"><button type="button" id="tableDateOpen" aria-label="Выбрать дату" aria-controls="calendarPanel"></button></th>';for(const c of cols){html+=`<th data-start="${c.start}" class="${c.start%60===0?'hourstart':''}"><button data-group="${c.parent}" ${step===1?'disabled':''}>${time(c.start)}${step>1&&c.first?'<small class="'+(expanded.has(c.parent)?'collapse-mark':'expand-mark')+'">'+(expanded.has(c.parent)?'−':'+')+'</small>':''}</button></th>`}html+='</tr></thead><tbody>';rows.forEach((r,i)=>{html+=`<tr><th class="lane">${deviceIds[i]}</th><th class="sum" title="Суточный счётчик: ${r.count??'нет данных'}">${fmt(r.active)}</th>`;for(const c of cols){const n=[0,0,0,0];for(let j=c.start;j<c.start+c.len;j++)n[r.states[j]]++;const cls=n[3]===c.len?'cycle':n[2]===c.len?'on':n[1]===c.len?'off':n[0]===c.len?'unknown':'mixed';html+=`<td class="${cls} ${c.start%60===0?'hourstart':''}" data-lane="${i}" data-start="${c.start}" data-len="${c.len}" ${cls==='mixed'?'style="--timeline:'+timelineGradient(r.states,c.start,c.len)+'"':''}></td>`}html+='</tr>'});table.innerHTML=html+'</tbody>';syncDateDisplay();fitEqualRows();if(anchor!==undefined)jump(anchor)}
function jump(m,center=false){
  const minute=Math.max(0,Math.min(1439,Math.floor(Number(m))));
  if(!Number.isFinite(minute))return;
  const column=columns().find(c=>minute>=c.start&&minute<c.start+c.len);
  const start=column?column.start:minute;
  const th=table.querySelector('thead th[data-start="'+start+'"]');
  if(!th)return;
  if(center){
    // Use the actual rendered centers, following the rotated stage's horizontal axis.
    const cellRect=th.getBoundingClientRect(),viewRect=viewport.getBoundingClientRect();
    const rotated=$('stage').classList.contains('rotated');
    const delta=rotated?(cellRect.top+cellRect.bottom-viewRect.top-viewRect.bottom)/2
                       :(cellRect.left+cellRect.right-viewRect.left-viewRect.right)/2;
    const maxScroll=Math.max(0,viewport.scrollWidth-viewport.clientWidth);
    viewport.scrollLeft=Math.max(0,Math.min(maxScroll,viewport.scrollLeft+delta));
  }else{
    viewport.scrollLeft=th.offsetLeft-table.querySelector('.lane').offsetWidth-table.querySelector('.sum').offsetWidth;
  }
}
function currentKyivMinute(stamp=kyiv(new Date())){
  const [hours,minutes]=stamp.slice(11,16).split(':').map(Number);
  return hours*60+minutes;
}
function positionAfterLoad(oldScroll){
  const now=kyiv(new Date());
  if((initialJumpPending||dateChoicePending)&&date.value===now.slice(0,10)){
    const minute=currentKyivMinute(now);
    $('jump').value=String(minute);
    syncMenuValues();
    jump(minute,true);
  }else if(initialJumpPending){
    $('jump').value='600';
    syncMenuValues();
    jump(600);
  }else{
    viewport.scrollLeft=oldScroll;
  }
  initialJumpPending=false;
  dateChoicePending=false;
}

function setDataLoading(on){
  viewport.classList.toggle('data-loading',on);
  viewport.setAttribute('aria-busy',String(on));
  if(window.parent!==window)window.parent.postMessage({type:'bowling-data-loading',loading:on},location.origin);
  else document.body.classList.toggle('standalone-loading',on);
}
async function load(){
 if(!canGame())return;
  if(!authReady||!authSession)return;
  syncDateDisplay();
  const id=++seq;
  controller?.abort();
  controller=new AbortController();
  const signal=controller.signal,selectedDate=date.value,oldScroll=viewport.scrollLeft;
  setDataLoading(true);
  if(!rows.length){
    deviceIds=Array.from({length:CLUBS[activeClub].lanes},(_,i)=>i+1);
    rows=deviceIds.map(()=>({states:new Uint8Array(1440),count:null,active:0}));
    render();
  }
  $('detail').textContent='';status();
  try{
    const role=await checkMonitoringAccess(signal);
    if(id!==seq||!authReady)return;
    applyMonitoringAccess(role);
    if(!canGame()){$('stage').hidden=true;return;}const club=CLUBS[activeClub];
    const q=new URLSearchParams({select:'device_id,event_date,heartbeat_times,sensor_times,sensor_count,updated_at',event_date:'eq.'+selectedDate,order:'device_id.asc'});
    const response=await authenticatedFetch('/rest/v1/'+club.table+'?'+q,{signal});
    if(!response.ok)throw new ApiError('HTTP '+response.status,response.status);
    const data=await response.json();
    if(id!==seq||!authReady)return;
    if(!Array.isArray(data))throw new Error('Неверный формат данных');
    deviceIds=Array.from({length:club.lanes},(_,i)=>i+1);
    const validated=data.filter(r=>Number.isInteger(Number(r.device_id))&&Number(r.device_id)>=1&&Number(r.device_id)<=club.lanes).map(r=>({...r,device_id:Number(r.device_id),sensor_count:r.sensor_count==null||!Number.isFinite(Number(r.sensor_count))?null:Number(r.sensor_count)}));
    rows=makeRows(validated);render();positionAfterLoad(oldScroll);status(validated.length?'':'За выбранную дату нет данных.');
  }catch(e){
    if(id!==seq||e.name==='AbortError')return;
    if(e.status===403){clearSession('Доступ к мониторингу не предоставлен.');return}
    rows=[];deviceIds=[];render();
    status('Не удалось загрузить данные: '+e.message,true);
  }finally{
    if(id===seq)setDataLoading(false);
  }
}
function toggleGroup(i){if(Number($('scale').value)===1)return;if(expanded.has(i))expanded.delete(i);else expanded.add(i);render(i)}
let touchTap=null,lastTouchToggle=-Infinity;
viewport.addEventListener('touchstart',e=>{lastTouchToggle=-Infinity;const b=e.target.closest('button[data-group],#settingsOpen,#tableDateOpen');touchTap=b&&!b.disabled&&e.touches.length===1?{page:b.id==='settingsOpen'?'main':b.id==='tableDateOpen'?'date':null,group:Number(b.dataset.group),x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});
viewport.addEventListener('touchmove',e=>{if(touchTap&&(e.touches.length!==1||Math.hypot(e.touches[0].clientX-touchTap.x,e.touches[0].clientY-touchTap.y)>10))touchTap=null;},{passive:true});
viewport.addEventListener('touchcancel',()=>{touchTap=null;},{passive:true});
viewport.addEventListener('touchend',e=>{const tap=touchTap;touchTap=null;if(!tap||e.touches.length||!e.changedTouches.length)return;const t=e.changedTouches[0];if(Math.hypot(t.clientX-tap.x,t.clientY-tap.y)>10)return;if(e.cancelable)e.preventDefault();lastTouchToggle=performance.now();if(tap.page)openSettings(tap.page);else toggleGroup(tap.group);},{passive:false});
table.addEventListener('click',e=>{if(performance.now()-lastTouchToggle<500&&e.target.closest('button[data-group],#settingsOpen,#tableDateOpen')){lastTouchToggle=-Infinity;return;}if(e.target.closest('#settingsOpen')){openSettings();return;}if(e.target.closest('#tableDateOpen')){openSettings('date');return;}const b=e.target.closest('button[data-group]');if(b){if(!b.disabled)toggleGroup(Number(b.dataset.group));return}const c=e.target.closest('td[data-lane]');if(!c)return;const i=Number(c.dataset.lane),start=Number(c.dataset.start),len=Number(c.dataset.len),n=[0,0,0,0];for(let j=start;j<start+len;j++)n[rows[i].states[j]]++;$('detail').textContent=`Дорожка ${deviceIds[i]} · Ячейка: ${len} мин · с ${time(start)} по ${time(start+len)} · Циклы: ${n[3]} мин · Модуль выключен: ${n[1]} мин`});
function openSettings(page='main'){const d=$('settings');if(d.open)return;settingsEntry=page;showMenuPage(page,false);d.setAttribute('open','');$('settingsShade').classList.add('visible');document.querySelector('.app').inert=true; if(!matchMedia('(pointer: coarse)').matches)$('settingsClose').focus({preventScroll:true});}
function closeSettings(){const d=$('settings');if(!d.open)return;d.removeAttribute('open');showMenuPage('main',false);$('settingsShade').classList.remove('visible');document.querySelector('.app').inert=false;const x=viewport.scrollLeft;$(settingsEntry==='date'?'tableDateOpen':'settingsOpen')?.focus({preventScroll:true});settingsEntry='main';viewport.scrollLeft=x;}
$('settingsClose').onclick=closeSettings;$('settingsShade').onclick=closeSettings;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('settings').open){e.preventDefault();if(menuPage!=='main'&&settingsEntry!=='date')showMenuPage('main');else closeSettings();}});
function orientStage(){const stage=$('stage'),w=document.documentElement.clientWidth,h=window.innerHeight;stage.style.setProperty('--stage-w',w+'px');stage.style.setProperty('--stage-h',h+'px');stage.classList.remove('rotated');stage.classList.toggle('wide-menu',w>=480&&h<=550);requestAnimationFrame(fitEqualRows);}

window.addEventListener('resize',orientStage);window.visualViewport?.addEventListener('resize',orientStage);orientStage();
$('scale').onchange=()=>{saveTimeScale($('scale').value);expanded.clear();render(Number($('jump').value))};$('jump').onchange=()=>jump(Number($('jump').value));$('prev').onclick=()=>dayShift(-1);$('next').onclick=()=>dayShift(1);$('refresh').onclick=load;date.onchange=load;

function fitEqualRows(){
  const available=viewport.clientHeight;
  const heading=Math.min(36,Math.max(16,Math.floor(available*0.08)));
  const lane=Math.max(20,(available-heading)/Math.max(1,deviceIds.length));
  table.style.setProperty('--heading-height',heading+'px');
  table.style.setProperty('--lane-height',lane+'px');
}
new ResizeObserver(fitEqualRows).observe(viewport);
window.addEventListener('resize',fitEqualRows);
fitEqualRows();
$('scale').value=readTimeScale();$('jump').value=String(currentKyivMinute());date.value=kyiv(new Date()).slice(0,10);syncMenuValues();syncClubDisplay();
$('authForm').addEventListener('submit',signIn);
$('logoutButton').onclick=signOut;
document.querySelectorAll('[data-club]').forEach(b=>b.onclick=()=>selectClub(b.dataset.club));
window.addEventListener('storage',handleStoredSessionChange);
window.addEventListener('online',()=>{if(!authReady&&savedSession())restoreLogin()});
try{sessionStorage.removeItem('pinspotter_monitor_session_v1')}catch(e){}
let initialAuthPending=true;
restoreLogin().finally(()=>{initialAuthPending=false;$('authGate').hidden=authReady;});
setInterval(()=>{if(authReady&&date.value===kyiv(new Date()).slice(0,10))load();},300000);

window.gameAccount=()=>({login:authReady?authSession?.login:null,active:authReady?activeClub:null,clubs:authReady?allowedClubs.map(id=>({id,name:CLUBS[id].name})):[],profile:authReady?personalProfile:null});window.gameSelectClub=selectClub;window.gameLogout=signOut;
window.gameAuthState=()=>({ready:authReady,checking:initialAuthPending,busy:$('loginButton').disabled,message:$('loginStatus').textContent,error:$('loginStatus').classList.contains('error')});
window.gameSignIn=async(login,password)=>{if($('loginButton').disabled||authReady)return; $('loginName').value=login;$('loginPassword').value=password;try{await signIn({preventDefault(){}});}finally{$('loginPassword').value='';}};

window.gameManualToken=async()=>{if(window.parent!==window&&window.parent.smbProfiles?.isPersonal())return window.parent.smbProfiles.personalToken();if(!authReady)throw Error("Войдите в аккаунт");return getAccessToken();};
window.gameAdoptPersonal=(session,profile)=>{if(!session?.login||!profile?.personal)return;authEpoch++;authSession=session;applyMonitoringAccess(profile);showMonitor();};
window.gameClearPersonal=()=>{if(personalProfile)clearSession('',false)};

let checkingProfile=false;async function refreshPersonalProfile(){if(window.parent!==window&&window.parent.smbProfiles?.isPersonal())return;if(!authReady||!personalProfile||checkingProfile)return;checkingProfile=true;const epoch=authEpoch;try{const p=await checkMonitoringAccess();if(epoch!==authEpoch)return;if(!p?.personal)throw new ApiError('Доступ заблокирован.',403);const was=canGame();if(JSON.stringify(p)!==JSON.stringify(personalProfile)){applyMonitoringAccess(p);if(!canGame()){$('stage').hidden=true;seq++;controller?.abort();rows=[];table.innerHTML='';}else if(!was){$('stage').hidden=false;render();load();}}}catch(e){if(epoch===authEpoch&&[400,401,403].includes(e.status))clearSession('Доступ заблокирован.')}finally{checkingProfile=false}}
setInterval(refreshPersonalProfile,15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshPersonalProfile()});
