/* Local route is the fast path; server remembers a section only (never card data). */
(()=>{'use strict';
const BASE='https://gntmfiuqvjyfhgjrqxim.supabase.co',KEY='sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd';
const live=window.__SMB_RELEASE?.mode!=='beta',valid=p=>['game','settings','manuals','parts','stock','store','orders','equipment','shopping','balls','frames','lanes','instructions','tasks','all-tasks','videos','notebook','reserve','bowling-centers'].includes(p);
let state=null,epoch=0;
const loginOf=a=>a?.login?String(a.login).trim().toLowerCase():'';
const view=()=>state||{status:'disabled',row:null};
const current=s=>state===s&&s.epoch===epoch&&loginOf(window.siteAccount?.())===s.login;
async function session(s){const token=await window.smbProfiles?.personalToken?.();if(!token||!current(s))throw Error('Session changed');const raw=token.split('.')[1];let sub;try{sub=JSON.parse(atob(raw.replace(/-/g,'+').replace(/_/g,'/'))).sub}catch{}if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sub||''))throw Error('Invalid session identity');return {token,sub}}
function headers(token){return {apikey:KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'}}
async function timed(url,options){const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),3500);try{return await fetch(url,{...options,signal:ac.signal,cache:'no-store'})}finally{clearTimeout(timer)}}
async function read(s){if(!current(s)||s.reading)return;s.reading=true;try{const {token}=await session(s),r=await timed(BASE+'/rest/v1/user_navigation_preferences?select=last_page,welcome_seen', {headers:headers(token)}),a=await r.json();if(!r.ok||!Array.isArray(a)||a.length>1)throw Error('Unavailable');if(!current(s))return;s.row=a[0]||null;s.status='ready';s.failAt=0;flush(s)}catch{if(current(s)){s.status='unavailable';s.failAt=Date.now()}}finally{if(current(s))s.reading=false}}
function sync(account){const login=loginOf(account);if(!live||!login||!account.profile?.enabled){if(state){clearTimeout(state.timer);state=null;epoch++}return view()}if(!state||state.login!==login){if(state)clearTimeout(state.timer);state={login,epoch:++epoch,status:'pending',row:null,desired:null,reading:false,saving:false,failAt:0,timer:0};void read(state)}else if(state.status==='unavailable'&&!state.reading&&Date.now()-state.failAt>10000&&!document.hidden)void read(state);
 return view();}
function save(page){const s=state;if(!s||!valid(page)||!current(s))return;if(s.desired===page||s.row?.welcome_seen&&s.row?.last_page===page&&!s.saving){return}s.desired=page;clearTimeout(s.timer);s.timer=setTimeout(()=>flush(s),350)}
async function flush(s){if(!current(s)||s.saving||s.status!=='ready'||!valid(s.desired))return;const page=s.desired;if(s.row?.welcome_seen&&s.row?.last_page===page){s.desired=null;return}s.saving=true;try{const {token,sub}=await session(s),r=await timed(BASE+'/rest/v1/user_navigation_preferences?on_conflict=user_id',{method:'POST',headers:{...headers(token),Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({user_id:sub,last_page:page,welcome_seen:true,updated_at:new Date().toISOString()})});if(!r.ok)throw Error('Unavailable');if(current(s)){s.row={last_page:page,welcome_seen:true};if(s.desired===page)s.desired=null}}catch{if(current(s)){s.status='unavailable';s.failAt=Date.now()}}finally{if(current(s)){s.saving=false;if(s.status==='ready'&&s.desired&&s.desired!==page)flush(s)}}}
function retry(){if(state&&current(state)&&state.status==='unavailable'&&!state.reading)void read(state)}
window.addEventListener('online',retry);window.addEventListener('pageshow',retry);document.addEventListener('visibilitychange',()=>{if(!document.hidden)retry()});
window.smbNavigation={sync,save,view,valid};
})();
