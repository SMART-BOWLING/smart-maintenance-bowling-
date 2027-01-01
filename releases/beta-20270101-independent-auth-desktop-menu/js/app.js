
const drawer=document.getElementById('drawer');
const menuButton=document.getElementById('menuButton'),gameRefreshButton=document.getElementById('gameRefreshButton'),gameRotateButton=document.getElementById('gameRotateButton');

let closing=false,desktopNavActive=false,desktopNavExpanded=false,desktopNavIdentity="",desktopNavPreferred=false,desktopNavWasEditing=false;
const desktopNavQuery=window.matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)'),desktopMenuButton=document.getElementById('desktopMenuButton');
for(const b of drawer.querySelectorAll('.settings-link')){const name=b.textContent.trim();if(name){b.title=name;b.setAttribute('aria-label',name)}}
function desktopNavResize(){requestAnimationFrame(()=>{window.dispatchEvent(new Event('resize'));try{if(!frame.hidden)frame.contentWindow.dispatchEvent(new Event('resize'));if(!manualFrame.hidden)manualFrame.contentWindow.dispatchEvent(new Event('resize'))}catch{}})}
function setDesktopNavExpanded(value){if(!desktopNavActive)return;const next=!!value;if(next===desktopNavExpanded&&document.body.classList.contains('desktop-nav-expanded')===next)return;desktopNavExpanded=next;document.body.classList.toggle('desktop-nav-expanded',next);for(const b of [desktopMenuButton,menuButton]){b.setAttribute('aria-expanded',String(next));b.setAttribute('aria-label',next?'Свернуть меню':'Развернуть меню');b.title=next?'Свернуть меню':'Развернуть меню'}desktopNavResize()}
// Sidebar preference is personal to the signed-in account in this PC browser.
const desktopNavKey=id=>'smb_desktop_sidebar_v1:'+encodeURIComponent(id);
function readDesktopNavPreference(id){try{return localStorage.getItem(desktopNavKey(id))==='open'}catch{return false}}
function syncDesktopNavSetting(){
 const group=document.getElementById('desktopNavSettings'),choice=document.getElementById('desktopNavPreference'),status=document.getElementById('desktopNavStatus');
 if(!group||!choice||!status)return;
 group.hidden=!desktopNavActive||!desktopNavIdentity;
 const label=desktopNavPreferred?'Всегда открыто':'Всегда свёрнуто',action=desktopNavPreferred?'Свернуть':'Развернуть';
 if(status.textContent!==label)status.textContent=label;
 if(choice.textContent!==action)choice.textContent=action;
 choice.disabled=desktopNavWasEditing;
 choice.setAttribute('aria-label',desktopNavPreferred?'Всегда держать боковое меню свёрнутым':'Всегда держать боковое меню открытым');
}
function chooseDesktopNav(value){
 if(!desktopNavActive||!desktopNavIdentity||desktopNavWasEditing)return;
 desktopNavPreferred=!!value;
 try{localStorage.setItem(desktopNavKey(desktopNavIdentity),value?'open':'closed')}catch{}
 setDesktopNavExpanded(desktopNavPreferred);syncDesktopNavSetting();
}
function syncDesktopNavigation(account){
 const id=account?.login?String(account.login).trim().toLowerCase():'',changed=id!==desktopNavIdentity;
 if(changed){desktopNavIdentity=id;desktopNavPreferred=id?readDesktopNavPreference(id):false}
 const should=desktopNavQuery.matches&&!!id,editing=!!window.smbMenuOrder?.isEditing(),editingChanged=editing!==desktopNavWasEditing;
 desktopNavWasEditing=editing;
 if(should===desktopNavActive){if(should&&(changed||editingChanged))setDesktopNavExpanded(editing||desktopNavPreferred);syncDesktopNavSetting();return}
 if(closing)return;
 if(should){
  const previous=document.activeElement,wasOpen=drawer.open;if(wasOpen)drawer.close();drawer.classList.remove('closing');desktopNavActive=true;desktopNavExpanded=false;document.body.classList.add('desktop-nav');document.body.classList.remove('desktop-nav-expanded');drawer.classList.add('desktop-navigation');drawer.show();drawer.setAttribute('role','navigation');for(const b of [desktopMenuButton,menuButton]){b.setAttribute('aria-expanded','false');b.setAttribute('aria-label','Развернуть меню');b.title='Развернуть меню'}if(previous&&previous!==document.body&&previous.isConnected&&!drawer.contains(previous))previous.focus?.({preventScroll:true});setDesktopNavExpanded(editing||desktopNavPreferred);desktopNavResize()
 }else{
  desktopNavActive=false;desktopNavExpanded=false;if(drawer.open)drawer.close();drawer.classList.remove('desktop-navigation','closing');drawer.removeAttribute('role');document.body.classList.remove('desktop-nav','desktop-nav-expanded');menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-label','Открыть меню');menuButton.title='Открыть меню';desktopNavResize()
 }
 syncDesktopNavSetting();
}
desktopMenuButton.onclick=()=>{if(!desktopNavActive||window.smbMenuOrder?.isEditing())return;chooseDesktopNav(!desktopNavExpanded);if(desktopNavExpanded)window.smbMenuOrder?.onOpen()};
desktopNavQuery.addEventListener?.('change',()=>syncDesktopNavigation(siteAccount()));
window.addEventListener('storage',e=>{if(desktopNavIdentity&&e.key===desktopNavKey(desktopNavIdentity)){desktopNavPreferred=readDesktopNavPreference(desktopNavIdentity);if(!desktopNavWasEditing)setDesktopNavExpanded(desktopNavPreferred);syncDesktopNavSetting()}});
function openMenu(){if(!siteAccount()?.login)return;if(desktopNavActive){if(window.smbMenuOrder?.isEditing())setDesktopNavExpanded(true);else chooseDesktopNav(true);window.smbMenuOrder?.onOpen();return}if(drawer.open)return;setGameLandscape(false);drawer.showModal();menuButton.setAttribute('aria-expanded','true');window.smbMenuOrder?.onOpen();}
function closeMenu(){if(desktopNavActive){if(!window.smbMenuOrder?.isEditing())setDesktopNavExpanded(desktopNavPreferred);return}if(!drawer.open||closing)return;drawer.close();drawer.classList.remove('closing');menuButton.setAttribute('aria-expanded','false');}
menuButton.addEventListener('click',openMenu);
// Open across regular mobile pages; the active drawer receives the reverse gesture.
// Gestures in the interactive 3D viewer rotate/pan the model, even
// when the finger starts at the left edge. The menu BUTTON is unaffected.
const canOpenMenu=()=>!desktopNavActive&&!!siteAccount()?.login&&!drawer.open&&!closing&&!document.body.classList.contains('game-rotated')&&!document.querySelector('dialog[open]');
window.smbSwipe.bind(document,{direction:1,eligible:target=>!target.closest('iframe'),valid:canOpenMenu,action:openMenu});
window.smbSwipe.bind(drawer,{direction:-1,eligible:()=>true,valid:()=>!desktopNavActive&&drawer.open&&!closing&&!window.smbMenuOrder?.isDragging(),action:closeMenu});
drawer.addEventListener('cancel',e=>{e.preventDefault();closeMenu();});
drawer.addEventListener('click',e=>{if(desktopNavActive)return;const r=drawer.getBoundingClientRect();if(e.target===drawer&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closeMenu();});
const settingsButton=document.getElementById('settingsButton'), gameButton=document.getElementById('gameButton'), frame=document.getElementById('gameFrame'), host=document.getElementById('settingsHost');
/* Safari on iPhone cannot reliably lock a normal browser tab's physical orientation.
   Rotate the application viewport instead, preserving the live game iframe. */
let gameLandscape=false,gameRotationSignature='';
function syncGameLandscape(){
 const vv=window.visualViewport,
  short=Math.round(vv?.width||document.documentElement.clientWidth||window.innerWidth),
  long=Math.round(vv?.height||window.innerHeight),
  rotate=gameLandscape&&!frame.hidden&&window.matchMedia('(orientation: portrait)').matches&&long>short;
 const signature=rotate?short+'x'+long:'normal';
 if(signature===gameRotationSignature)return;gameRotationSignature=signature;
 const root=document.body;
 if(rotate){root.style.setProperty('--smb-game-short',short+'px');root.style.setProperty('--smb-game-long',long+'px');}
 root.classList.toggle('game-rotated',rotate);
 if(!rotate){root.style.removeProperty('--smb-game-short');root.style.removeProperty('--smb-game-long')}
 requestAnimationFrame(()=>{try{if(!frame.hidden)frame.contentWindow.dispatchEvent(new Event('resize'))}catch{}});
}
function setGameLandscape(on){gameLandscape=!!on&&!frame.hidden;gameRotateButton.setAttribute('aria-pressed',String(gameLandscape));const label=gameLandscape?'Вертикальный вид':'Горизонтальный вид';gameRotateButton.title=label;gameRotateButton.setAttribute('aria-label',label);syncGameLandscape()}
gameRotateButton.onclick=()=>{if(!frame.hidden)setGameLandscape(!gameLandscape)};
window.addEventListener('resize',syncGameLandscape);window.visualViewport?.addEventListener('resize',syncGameLandscape);window.addEventListener('orientationchange',()=>requestAnimationFrame(syncGameLandscape));
const reserveHost=document.getElementById('reserveHost'),reserveButton=document.getElementById('reserveButton'),reserveRefreshButton=document.getElementById('reserveRefreshButton'),reserveStatsButton=document.getElementById('reserveStatsButton');
const directoryHost=document.getElementById('directoryHost'),directoryButton=document.getElementById('directoryButton'),directoryCrumbs=document.getElementById('directoryCrumbs'),directoryActions=document.getElementById('directoryActions');
const personalPageAllowed=(a,page)=>!!a?.login&&a.profile?.enabled===true&&(a.profile.owner||a.profile.permissions.includes(page+'.read')&&(page!=='reserve'||a.clubs?.find(c=>c.id===a.active)?.name==='LUCKY STRIKE KH'));
const reserveAllowed=a=>personalPageAllowed(a,'reserve'),directoryAllowed=a=>personalPageAllowed(a,'bowling-centers');
const manualFrame=document.getElementById("manualFrame"),manualButton=document.getElementById("manualButton"),equipmentHost=document.getElementById("equipmentHost"),equipmentButton=document.getElementById("equipmentButton"),partsHost=document.getElementById("partsHost"),partsButton=document.getElementById("partsButton");
const stockHost=document.getElementById('stockHost'),stockButton=document.getElementById('stockButton'),storeButton=document.getElementById('storeButton');
const videoHost=document.getElementById('videoHost'),videoButton=document.getElementById('videoButton'),videoRefreshButton=document.getElementById('videoRefreshButton');
const ballsHost=document.getElementById('ballsHost'),ballsButton=document.getElementById('ballsButton'),ballsSearchButton=document.getElementById('ballsSearchButton'),ballsRefreshButton=document.getElementById('ballsRefreshButton'),ballsAddButton=document.getElementById('ballsAddButton'),ballsCrumbs=document.getElementById('ballsCrumbs');
const allTasksHost=document.getElementById('allTasksHost'),allTasksButton=document.getElementById('allTasksButton'),allTasksCrumbs=document.getElementById('allTasksCrumbs'),allTasksActions=document.getElementById('allTasksActions');
const tasksHost=document.getElementById('tasksHost'),tasksButton=document.getElementById('tasksButton'),tasksCrumbs=document.getElementById('tasksCrumbs'),tasksActions=document.getElementById('tasksActions');
const instructionsHost=document.getElementById('instructionsHost'),instructionsButton=document.getElementById('instructionsButton'),instructionsCrumbs=document.getElementById('instructionsCrumbs'),instructionsActions=document.getElementById('instructionsActions');
const lanesHost=document.getElementById('lanesHost'),lanesButton=document.getElementById('lanesButton'),lanesCrumbs=document.getElementById('lanesCrumbs'),lanesSearchButton=document.getElementById('lanesSearchButton'),lanesChartButton=document.getElementById('lanesChartButton'),lanesRefreshButton=document.getElementById('lanesRefreshButton');
const framesHost=document.getElementById('framesHost'),framesButton=document.getElementById('framesButton'),framesCrumbs=document.getElementById('framesCrumbs'),framesAddButton=document.getElementById('framesAddButton'),framesSearchButton=document.getElementById('framesSearchButton'),framesRefreshButton=document.getElementById('framesRefreshButton'),framesViewButton=document.getElementById('framesViewButton'),framesDeleteButton=document.getElementById('framesDeleteButton');
const shoppingHost=document.getElementById('shoppingHost'),shoppingButton=document.getElementById('shoppingButton'),shoppingRefreshButton=document.getElementById('shoppingRefreshButton'),shoppingSearchButton=document.getElementById('shoppingSearchButton'),shoppingAddButton=document.getElementById('shoppingAddButton'),shoppingCrumbs=document.getElementById('shoppingCrumbs');
const ordersHost=document.getElementById('ordersHost'),ordersButton=document.getElementById('ordersButton'),orderRefreshButton=document.getElementById('orderRefreshButton'),orderSearchButton=document.getElementById('orderSearchButton');
const noteHost=document.getElementById('noteHost'),noteButton=document.getElementById('noteButton'),noteRefreshButton=document.getElementById('noteRefreshButton'),noteAddButton=document.getElementById('noteAddButton');
// GAME remains unchanged; only a touch starting by its left edge opens global navigation.
let gameGestureDocument=null;
function installGameGesture(){
 try{
  const doc=frame.contentDocument;if(!doc||doc===gameGestureDocument)return;gameGestureDocument=doc;
  window.smbSwipe.bind(doc,{direction:1,eligible:(target,t)=>t.clientX<=64&&!target.closest('dialog'),valid:()=>!frame.hidden&&canOpenMenu()&&!doc.querySelector('dialog[open]'),action:openMenu});
 }catch{}
}
frame.addEventListener('load',installGameGesture);installGameGesture();
let siteClub=null,profileBootPending=true;
function siteAuthState(){if(profileBootPending)return {ready:false,checking:true,busy:true};try{return window.smbProfiles?.personalAuthState()||frame.contentWindow.gameAuthState?.()||{ready:false,checking:true,busy:true}}catch{return {ready:false,checking:true,busy:true}}}
window.siteAuthState=siteAuthState;
function siteAccount(){if(profileBootPending)return null;const personal=window.smbProfiles?.personalAuthState();const a=personal?window.smbProfiles?.personalAccount():frame.contentWindow.gameAccount?.();if(!a?.login){siteClub=null;return a;}const clubs=[...a.clubs];if(!a.profile&&clubs.some(c=>c.id==='skymall')&&clubs.some(c=>c.id==='blockbuster')&&!clubs.some(c=>c.id==='ls_kh'))clubs.push({id:'ls_kh',name:'LUCKY STRIKE KH'});if(!clubs.some(c=>c.id===siteClub)){let saved;try{saved=localStorage.getItem('smb_site_club_v1')}catch{}siteClub=clubs.some(c=>c.id===saved)?saved:a.active;}return {...a,clubs,active:siteClub};}
window.siteAccount=siteAccount;window.siteOpenMenu=openMenu;window.siteCan=(permission)=>{const a=siteAccount();return !!a?.login&&(!a.profile||a.profile.enabled&&(a.profile.owner||(a.profile.permissions.includes(permission)&&(permission.endsWith('.read')||permission.startsWith('settings.')||a.profile.permissions.includes(permission.split('.')[0]+'.read')))))};
let orderSchemeTarget=null,libraryManualOrigin=null,stockManualOrigin=null;
window.siteOpenManualFromOrder=function(origin){if(routeName()!=='orders'||!window.siteCan('manuals.read'))return false;const account=siteAccount(),center=account?.clubs?.find(c=>c.id===account.active)?.name;if(!account?.login||!center||origin?.identity!==String(account.login)+'|'+center||!origin?.orderId||!String(origin.partNumber||'').trim())return false;orderSchemeTarget={identity:origin.identity,orderId:String(origin.orderId),partNumber:String(origin.partNumber).trim(),center};location.hash='manuals';return true};
window.siteManualGroupAllowed=page=>['manuals','parts','videos'].includes(page)&&!!window.smbProfiles?.pageAllowed(siteAccount(),page);
window.siteOpenManualGroupPage=function(page){if(!['manuals','parts','videos'].includes(routeName())||routeName()===page||!window.siteManualGroupAllowed(page))return false;orderSchemeTarget=libraryManualOrigin=null;if(page==='manuals')try{manualFrame.contentWindow?.smbOpenStandaloneManual?.()}catch{}location.hash=page;return true};
window.siteOpenPartsFromManuals=()=>window.siteOpenManualGroupPage('parts');
window.siteManualLibraryParent=()=>!!window.smbProfiles?.pageAllowed(siteAccount(),'manuals');
window.siteClearManualLibraryOrigin=()=>{if(libraryManualOrigin||orderSchemeTarget?.source==='parts')libraryManualOrigin=orderSchemeTarget=null};
window.siteReturnToManualsFromParts=()=>routeName()==='parts'&&window.siteOpenManualGroupPage('manuals');
window.siteOpenManualFromLibrary=function(origin){if(!window.siteCan('manuals.read'))return false;const account=siteAccount(),center=account?.clubs?.find(c=>c.id===account.active)?.name;if(routeName()!=='parts'||!account?.login||!center||origin?.identity!==String(account.login)||!String(origin.partNumber||'').trim())return false;const target={source:'parts',identity:String(account.login)+'|'+center,libraryIdentity:String(account.login),partNumber:String(origin.partNumber).trim().slice(0,100),center,query:String(origin.query||'').slice(0,300),searchOpen:!!origin.searchOpen,scroll:Math.max(0,Number(origin.scroll)||0)};orderSchemeTarget=libraryManualOrigin=target;location.hash='manuals';return true};
window.siteReturnFromManualLibrary=function(origin){const account=siteAccount(),center=account?.clubs?.find(c=>c.id===account.active)?.name;if(!origin||origin.source!=='parts'||!account?.login||origin.identity!==String(account.login)+'|'+center)return false;libraryManualOrigin=orderSchemeTarget=null;window.smbParts?.restore({...origin,identity:String(account.login)});location.hash='parts';return true};
window.siteOpenManualFromStock=function(origin){if(!window.siteCan('manuals.read'))return false;const account=siteAccount(),center=account?.clubs?.find(c=>c.id===account.active)?.name,source=origin?.source;if(!['stock','store'].includes(source)||routeName()!==source||!account?.login||!center||origin.identity!==String(account.login)+'|'+(source==='store'?'STORE':center)||!origin.partId||!String(origin.partNumber||'').trim())return false;const target={source,identity:String(account.login)+'|'+center,partId:String(origin.partId),partNumber:String(origin.partNumber).trim().slice(0,100),center,fromOrder:!!origin.orderOrigin};stockManualOrigin={target,state:origin};orderSchemeTarget=target;location.hash='manuals';return true};
window.siteReturnFromManualStock=function(origin,mode){const saved=stockManualOrigin;if(!saved||origin?.source!==saved.target.source||origin.partId!==saved.target.partId||origin.identity!==taskOriginIdentity())return false;stockManualOrigin=orderSchemeTarget=null;if(mode==='order'&&saved.state.orderOrigin)return window.smbOrders?.returnFromStock(saved.state.orderOrigin,'detail');const state={...saved.state};if(mode==='list'){state.detail=false;state.orderOrigin=null;state.clubOrigin=null}else if(mode==='detail')state.detail=true;window.smbStock?.restoreScheme(state);location.hash=origin.source;return true};
window.siteRestoreManualOrigin=function(o){
 const a=siteAccount(),center=a?.clubs?.find(c=>c.id===a.active)?.name,identity=taskOriginIdentity(),source=o?.source;
 if(!identity||routeName()!=='manuals'||!window.siteCan('manuals.read')||!['stock','store','parts','orders'].includes(source)||!window.siteCan(source+'.read'))return null;
 const partNumber=typeof o.partNumber==='string'?o.partNumber.trim().slice(0,100):'';if(!partNumber)return null;
 const t={identity,center,partNumber};
 if(source==='parts'){t.source='parts';t.libraryIdentity=String(a.login);t.query='';t.searchOpen=false;t.scroll=0;libraryManualOrigin=t}
 else if(source==='orders'){if(typeof o.orderId!=='string'||!o.orderId||o.orderId.length>180)return null;t.orderId=o.orderId}
 else{if(typeof o.partId!=='string'||!o.partId||o.partId.length>180)return null;t.source=source;t.partId=o.partId;stockManualOrigin={target:t,state:{identity:String(a.login)+'|'+(source==='store'?'STORE':center),source,partId:t.partId,partNumber,detail:true,query:'',searchOpen:false,listScroll:0,detailScroll:0,historyScrollX:0}}}
 return t;
};
window.siteTakeManualOrderRequest=function(){if(!orderSchemeTarget||location.hash!=='#manuals')return null;const account=siteAccount(),center=account?.clubs?.find(c=>c.id===account.active)?.name;const target=orderSchemeTarget;orderSchemeTarget=null;if(!account?.login||target.identity!==String(account.login)+'|'+center)return null;return target};
let taskInstructionTarget=null,taskInstructionRoute=null;
function taskOriginIdentity(){const account=siteAccount(),center=account?.clubs?.find(c=>c.id===account.active)?.name;return account?.login&&center?String(account.login)+'|'+center:null}
window.siteOpenInstructionFromTask=function(origin){const identity=taskOriginIdentity(),source=origin?.source==='all-tasks'?'all-tasks':'tasks';if(routeName()!==source||!window.siteCan(source+'.read')||!identity||origin?.identity!==identity||!/^[a-f0-9-]{8,80}$/i.test(String(origin.instructionId||''))||!origin.taskId)return false;taskInstructionTarget={identity,source,instructionId:String(origin.instructionId),taskId:String(origin.taskId),query:String(origin.query||'').slice(0,300),searchOpen:!!origin.searchOpen,scroll:Math.max(0,Number(origin.scroll)||0),scrollX:Math.max(0,Number(origin.scrollX)||0),earlyMode:source==='tasks'&&!!origin.earlyMode,earlyEquipment:source==='tasks'?String(origin.earlyEquipment||'').slice(0,300):'',sortKey:String(origin.sortKey||'title'),sortDir:origin.sortDir===-1?-1:1,fromTasks:source==='all-tasks'&&window.siteAllTasksFromTasks()};taskInstructionRoute=taskInstructionTarget;location.hash='instructions';return true};
window.siteTakeTaskInstructionRequest=function(){const origin=taskInstructionTarget;if(location.hash!=='#instructions'||!origin||origin.identity!==taskOriginIdentity())return null;taskInstructionTarget=null;return origin};
window.siteReturnFromTaskInstruction=function(origin,target){if(!origin||origin.identity!==taskOriginIdentity())return false;taskInstructionTarget=taskInstructionRoute=null;if(origin.source==='all-tasks'){if(target==='tasks'&&origin.fromTasks&&window.siteAllTasksFromTasks())return window.siteReturnFromAllTasks();window.smbAllTasks?.restore(origin);location.hash='all-tasks';return true}window.smbTasks?.restore(origin);location.hash='tasks';return true};
const pageNames={game:'Игры',reserve:'Бильярд','bowling-centers':'Боулинг-центры',settings:'Настройки',manuals:'Мануалы',equipment:'Техника',parts:'Библиотека запчастей',stock:'Запчасти',store:'Магазин',videos:'Видеомануалы',notebook:'Блокнот',shopping:'Покупки',orders:'Заказ запчастей',balls:'Учёт шаров',frames:'Фреймы',lanes:'Дорожки',instructions:'Инструкции',tasks:'Задачи','all-tasks':'Все задачи'};
let displayedRoute=null,settingsOrigin=null,allTasksOrigin=null,instructionListOrigin=null;
const routeName=()=>location.hash.slice(1)||'game';
// Remember only the last permitted section, per account and release mode.
// The URL wins on explicit links. Restore after authentication, never from a login screen.
let resumePagePending=true,resumeInitialPage=window.smbProfiles?.isAuthEntry?.()?'':location.hash.slice(1),lastRememberedPage='',deepPending=null,deepLast='',resumeIdentity='',resumeHadLocal=false;
const resumeMode=window.__SMB_RELEASE?.mode==='beta'?'beta':'live';
function pageMemoryKey(state){return 'smb_last_page_v1:'+resumeMode+':'+String(state.login).trim().toLowerCase()}
function canRememberPage(state,page){
 return !!state?.login&&(!state.profile||state.profile.enabled===true)&&Object.prototype.hasOwnProperty.call(pageNames,page)&&
 (window.smbProfiles?window.smbProfiles.pageAllowed(state,page):page!=='game'||['skymall','blockbuster'].includes(state.active));
}
function rememberedPage(state){try{return localStorage.getItem(pageMemoryKey(state))||''}catch{return ''}}
function safeFallback(state,exclude){const prior=state?.login?rememberedPage(state):'';return [prior,'tasks','manuals','stock','game','parts','videos','equipment','notebook','orders','frames','lanes','balls','shopping','reserve','bowling-centers','all-tasks','instructions','store','settings'].find(p=>p&&p!==exclude&&canRememberPage(state,p))||'settings'}
window.siteFallbackPage=exclude=>safeFallback(siteAccount(),exclude);
function restoreRememberedPage(state,pref){
 if(!state?.login){document.body.classList.remove('resume-waiting');return false}
 const identity=pageMemoryKey(state);if(resumeIdentity!==identity){resumeIdentity=identity;resumeHadLocal=!!rememberedPage(state);if(!resumePagePending){resumePagePending=true;resumeInitialPage=''}}
 if(!resumePagePending)return false;
 const local=rememberedPage(state),explicit=resumeInitialPage;
 // Existing local routes never wait for the server. First browser only may use cloud fallback.
 if(!local&&pref?.status==='pending'){document.body.classList.add('resume-waiting');return true}
 document.body.classList.remove('resume-waiting');resumePagePending=false;
 let page=explicit||local||pref?.row?.last_page||routeName();
 if(!canRememberPage(state,page))page=safeFallback(state,page);
 try{const memory=JSON.parse(localStorage.getItem(identity+':screen')||'null');if(memory&&memory.club===state.active&&memory.page===page&&memory.screen&&typeof memory.screen==='object')deepPending={...memory,accountKey:identity,deadline:Date.now()+15000};}catch{}
 if(routeName()===page)return false;
 location.hash=page;return true;
}
function deepAdapter(page){switch(page){
 case 'stock':case 'store':return window.smbStock;
 case 'orders':return window.smbOrders;case 'equipment':return window.smbEquipment;
 case 'bowling-centers':return window.smbDirectory;case 'lanes':return window.smbLanes;
 case 'frames':return window.smbFrames;case 'tasks':return window.smbTasks;
 case 'all-tasks':return window.smbAllTasks;case 'instructions':return window.smbInstructions;
 case 'balls':return window.smbBalls;case 'parts':return window.smbParts;
 case 'shopping':return window.smbShopping;case 'reserve':return window.smbReserveDemo;
 case 'manuals':return manualFrame.contentWindow?.smbManualPageMemory;
 default:return null;
}}
function rememberDeepPage(state){
 const page=routeName();if(resumePagePending||window.smbWelcome?.isActive()||!canRememberPage(state,page))return;
 const adapter=deepAdapter(page);
 if(deepPending){
  if(deepPending.page!==page||deepPending.club!==state.active||deepPending.accountKey!==pageMemoryKey(state)||Date.now()>deepPending.deadline){deepPending=null}
  else{
   const pending=deepPending;
   if(page==='settings'){const parent=pending.screen.parent;if(parent&&parent!=='settings'&&canRememberPage(state,parent)){settingsOrigin={route:parent};settingsPath()}deepPending=null}
   else if(!adapter?.restorePage){if(page==='manuals')return;deepPending=null}
   else{
    try{if((page==='all-tasks'&&pending.screen.fromTasks||page==='instructions'&&pending.screen.origin?.fromTasks)&&canRememberPage(state,'tasks')&&!allTasksOrigin)allTasksOrigin={identity:taskOriginIdentity(),query:'',searchOpen:false,scroll:0};if(!adapter.restorePage(pending.screen))return}catch(e){console.warn('Page restore unavailable',e)}
    deepPending=null;
    return;
   }
  }
 }
 let screen;try{screen=page==='settings'?{parent:settingsOrigin?.route||null}:adapter?.capturePage?.()||null}catch{return}
 // Page without nested screen: invalidate any saved snapshot of a different section.
 if(!screen){if(adapter||page==='manuals')return;screen={}}
 const key=pageMemoryKey(state)+':screen';try{const raw=JSON.stringify({page,club:state.active,screen});const sig=key+'|'+raw;if(raw.length<=4096&&sig!==deepLast){localStorage.setItem(key,raw);deepLast=sig}}catch{}
}
function rememberCurrentPage(state){
 const page=routeName();if(resumePagePending||window.smbWelcome?.isActive()||!canRememberPage(state,page))return;
 window.smbNavigation?.save(page);
 const key=pageMemoryKey(state),signature=key+'|'+page;if(signature===lastRememberedPage)return;
 try{localStorage.setItem(key,page);lastRememberedPage=signature}catch{}
}

window.siteOpenAllTasksFromTasks=function(origin){if(routeName()!=='tasks')return false;const current=taskOriginIdentity();allTasksOrigin={identity:current,query:current&&origin?.identity===current?String(origin.query||'').slice(0,300):'',searchOpen:!!(current&&origin?.identity===current&&origin.searchOpen),scroll:current&&origin?.identity===current?Math.max(0,Number(origin.scroll)||0):0};location.hash='all-tasks';return true};
window.siteOpenInstructionListFromTasks=function(origin){const source=routeName(),identity=taskOriginIdentity();if(!['tasks','all-tasks'].includes(source)||!identity||origin?.identity!==identity||!window.siteCan('instructions.read')||!window.siteCan(source+'.read'))return false;instructionListOrigin={...origin,identity,source};taskInstructionTarget=taskInstructionRoute=null;location.hash='instructions';return true};
window.siteInstructionListParent=function(){const origin=instructionListOrigin;if(origin?.identity===taskOriginIdentity()&&window.siteCan(origin.source+'.read'))return origin.source;return window.siteCan('tasks.read')?'tasks':window.siteCan('all-tasks.read')?'all-tasks':null};
window.siteReturnFromInstructionList=function(){const source=window.siteInstructionListParent();if(!source)return false;const origin=instructionListOrigin;instructionListOrigin=null;if(origin?.identity===taskOriginIdentity()&&origin.source===source){if(source==='tasks')window.smbTasks?.restore(origin);else window.smbAllTasks?.restore(origin)}location.hash=source;return true};
window.siteAllTasksFromTasks=()=>!!allTasksOrigin&&allTasksOrigin.identity===taskOriginIdentity();
window.siteReturnFromAllTasks=function(){if(!allTasksOrigin)return false;const origin=allTasksOrigin;allTasksOrigin=null;settingsOrigin=null;if(origin.identity&&origin.identity===taskOriginIdentity())window.smbTasks?.restore(origin);location.hash='tasks';return true};
let settingsCrumbSignature='';
function settingsPath(){const nav=document.getElementById('settingsCrumbs');const visible=routeName()==='settings'&&!!settingsOrigin&&!!siteAccount()?.login;nav.hidden=!visible;const signature=visible?JSON.stringify([settingsOrigin.route,settingsOrigin.route==='all-tasks'&&window.siteAllTasksFromTasks()]):'';if(signature===settingsCrumbSignature&&(!visible||nav.childElementCount))return visible;settingsCrumbSignature=signature;nav.replaceChildren();if(!visible)return false;
 const link=(label,fn)=>{const b=document.createElement('button');b.type='button';b.className='eq-crumb-link';b.textContent=label;b.onclick=fn;return b},sep=()=>{const s=document.createElement('span');s.className='eq-crumb-sep';s.textContent='›';s.setAttribute('aria-hidden','true');return s};
 const from=settingsOrigin.route;if(from==='all-tasks'&&window.siteAllTasksFromTasks())nav.append(link('Задачи',()=>window.siteReturnFromAllTasks()),sep());
 nav.append(link(pageNames[from]||'Игры',()=>{settingsOrigin=null;location.hash=from}),sep());const current=document.createElement('span');current.className='eq-crumb-current';current.textContent='Настройки';nav.append(current);return true}
function clearMenuOrigins(){settingsOrigin=null;allTasksOrigin=null;instructionListOrigin=null;orderSchemeTarget=libraryManualOrigin=stockManualOrigin=null;window.smbParts?.clearNavigation?.();taskInstructionTarget=taskInstructionRoute=null;window.smbAllTasks?.clearNavigation?.();window.smbOrders?.clearNavigation?.();window.smbStock?.clearNavigation?.();window.smbTasks?.clearNavigation?.();try{manualFrame.contentWindow?.smbClearOrderManual?.()}catch{}}
function resetSection(page){const modules={'bowling-centers':window.smbDirectory,equipment:window.smbEquipment,parts:window.smbParts,stock:window.smbStock,store:window.smbStock,videos:window.smbVideos,notebook:window.smbNotebook,shopping:window.smbShopping,frames:window.smbFrames,lanes:window.smbLanes,instructions:window.smbInstructions,tasks:window.smbTasks,'all-tasks':window.smbAllTasks,balls:window.smbBalls,orders:window.smbOrders};modules[page]?.sync(null,null,false);if(page==='manuals')try{manualFrame.contentWindow?.smbOpenStandaloneManual?.()}catch{}}
function renderPage(fromMenu=false){
 if(window.smbProfiles?.guardRoute(siteAccount(),routeName(),taskInstructionRoute))return;
 window.smbMenuOrder?.routeChanged(routeName());
 if(location.hash!=='#instructions')taskInstructionTarget=null;
 if(location.hash!=='#manuals')orderSchemeTarget=null;
 const nextRoute=routeName();if(nextRoute!==displayedRoute){if(displayedRoute==='manuals'&&nextRoute!=='manuals'&&stockManualOrigin){const saved=stockManualOrigin;stockManualOrigin=null;if(nextRoute===saved.target.source&&saved.target.identity===taskOriginIdentity())window.smbStock?.restoreScheme(saved.state)}if(displayedRoute==='manuals'&&nextRoute!=='manuals'&&libraryManualOrigin){const origin=libraryManualOrigin;libraryManualOrigin=null;if(nextRoute==='parts'&&origin.identity===taskOriginIdentity())window.smbParts?.restore({...origin,identity:origin.libraryIdentity})}if(nextRoute==='settings'&&displayedRoute&&fromMenu!==true)settingsOrigin={route:displayedRoute};else if(nextRoute!=='settings')settingsOrigin=null;if(nextRoute==='tasks'&&displayedRoute==='all-tasks'&&allTasksOrigin){const origin=allTasksOrigin;allTasksOrigin=null;if(origin.identity&&origin.identity===taskOriginIdentity())window.smbTasks?.restore(origin)}else if(nextRoute!=='all-tasks'&&!(nextRoute==='settings'&&settingsOrigin?.route==='all-tasks')&&!(nextRoute==='instructions'&&(taskInstructionRoute?.source==='all-tasks'||instructionListOrigin?.source==='all-tasks')))allTasksOrigin=null;if(displayedRoute==='instructions'&&nextRoute!=='instructions'&&taskInstructionRoute){const origin=taskInstructionRoute;taskInstructionRoute=null;if(origin.identity===taskOriginIdentity()&&nextRoute===origin.source){if(origin.source==='all-tasks')window.smbAllTasks?.restore(origin);else window.smbTasks?.restore(origin)}}if(displayedRoute==='instructions'&&nextRoute!=='instructions'&&instructionListOrigin){const origin=instructionListOrigin;if(nextRoute!=='settings')instructionListOrigin=null;if(origin.identity===taskOriginIdentity()&&nextRoute===origin.source){if(origin.source==='tasks')window.smbTasks?.restore(origin);else window.smbAllTasks?.restore(origin)}}displayedRoute=nextRoute;}
 if(siteClub&&!['skymall','blockbuster'].includes(siteClub)&&!['#settings','#manuals','#equipment','#parts','#stock','#videos','#notebook','#shopping','#orders','#store','#balls','#frames','#lanes','#instructions','#tasks','#all-tasks','#reserve','#bowling-centers'].includes(location.hash))location.hash='manuals';
 const active=location.hash==='#settings',manual=location.hash==='#manuals',equipment=location.hash==='#equipment',parts=location.hash==='#parts',stock=location.hash==='#stock',store=location.hash==='#store',videos=location.hash==='#videos',notebook=location.hash==='#notebook',shopping=location.hash==='#shopping',orders=location.hash==='#orders',balls=location.hash==='#balls',frames=location.hash==='#frames',lanes=location.hash==='#lanes',instructions=location.hash==='#instructions',tasks=location.hash==='#tasks',allTasks=location.hash==='#all-tasks',reserve=location.hash==='#reserve',directory=location.hash==='#bowling-centers',game=!directory&&!reserve&&!active&&!manual&&!equipment&&!parts&&!stock&&!store&&!videos&&!notebook&&!shopping&&!orders&&!balls&&!frames&&!lanes&&!instructions&&!tasks&&!allTasks;
 document.body.classList.toggle('settings-active',active);
 document.body.classList.toggle("manual-page",manual);
 document.body.classList.toggle("equipment-page",equipment);
 document.body.classList.toggle("parts-page",parts);
 document.body.classList.toggle("stock-page",stock||store);document.body.classList.toggle('shopping-page',shopping);
 directoryHost.hidden=!directory||!directoryAllowed(siteAccount());directoryCrumbs.hidden=directoryActions.hidden=directoryHost.hidden;reserveHost.hidden=!reserve||!reserveAllowed(siteAccount());reserveRefreshButton.hidden=reserveHost.hidden;reserveStatsButton.hidden=reserveHost.hidden||!window.siteCan('reserve.analytics');frame.hidden=!game;gameRotateButton.hidden=!game;if(!game&&gameLandscape)setGameLandscape(false);else if(game&&gameLandscape)syncGameLandscape();gameRefreshButton.hidden=!game;manualFrame.hidden=!manual;equipmentHost.hidden=!equipment;partsHost.hidden=!parts;stockHost.hidden=!(stock||store);stockHost.setAttribute('aria-label',store?'Магазин':'Запчасти');videoHost.hidden=!videos;document.getElementById('videoCrumbs').hidden=!videos;videoRefreshButton.hidden=!videos;if(!videos)document.getElementById('videoPartsButton').hidden=true;noteHost.hidden=!notebook;noteRefreshButton.hidden=!notebook;noteAddButton.hidden=!notebook;ballsHost.hidden=!balls;ballsCrumbs.hidden=!balls;ballsSearchButton.hidden=!balls||!!window.smbBalls?.isEntry();ballsRefreshButton.hidden=!balls||!!window.smbBalls?.isEntry()||!!window.smbBalls?.isSearchOpen();ballsAddButton.hidden=!balls||!!window.smbBalls?.isEntry()||!!window.smbBalls?.isSearchOpen();tasksHost.hidden=!tasks;tasksCrumbs.hidden=!tasks;tasksActions.hidden=!tasks;allTasksHost.hidden=!allTasks;allTasksCrumbs.hidden=!allTasks;allTasksActions.hidden=!allTasks;instructionsHost.hidden=!instructions;instructionsCrumbs.hidden=!instructions;instructionsActions.hidden=!instructions;lanesHost.hidden=!lanes;lanesCrumbs.hidden=!lanes;lanesSearchButton.hidden=!lanes;lanesChartButton.hidden=!lanes||!window.siteCan('lanes.analytics')||!!window.smbLanes?.isHistory()||!!window.smbLanes?.isSearchOpen();lanesRefreshButton.hidden=!lanes||!!window.smbLanes?.isSearchOpen();framesHost.hidden=!frames;if(!frames)framesDeleteButton.hidden=true;framesCrumbs.hidden=!frames;framesAddButton.hidden=!frames||!!window.smbFrames?.isEntry()||!!window.smbFrames?.isSearchOpen()||!!window.smbFrames?.isDrill();framesRefreshButton.hidden=!frames||!!window.smbFrames?.isEntry()||!!window.smbFrames?.isSearchOpen();framesSearchButton.hidden=!frames||!!window.smbFrames?.isEntry()||!!window.smbFrames?.isDrill();framesViewButton.hidden=!frames||!window.siteCan('frames.analytics')||!!window.smbFrames?.isEntry()||!!window.smbFrames?.isSearchOpen();shoppingHost.hidden=!shopping;shoppingCrumbs.hidden=!shopping;shoppingRefreshButton.hidden=!shopping||!!window.smbShopping?.isEntry()||!!window.smbShopping?.isSearchOpen();shoppingSearchButton.hidden=!shopping||!!window.smbShopping?.isEntry();shoppingAddButton.hidden=!shopping||!!window.smbShopping?.isEntry()||!!window.smbShopping?.isSearchOpen();ordersHost.hidden=!orders;orderRefreshButton.hidden=!orders;orderSearchButton.hidden=!orders;host.hidden=!active;
 // The manuals iframe is loaded only after the parent session has been restored.
 const pageTitle=document.getElementById('pageTitle');pageTitle.textContent=active?'Настройки':directory?'Боулинг-центры':reserve?'Бильярд':manual?'Мануалы':equipment?'Техника':stock?'Запчасти':videos?'Видеомануалы':notebook?'Блокнот':tasks?'Задачи':allTasks?'Все задачи':instructions?'Инструкции':lanes?'Дорожки':frames?'Фреймы':shopping?'Покупки':balls?'Учёт шаров':orders?'Заказ запчастей':'Игры';pageTitle.hidden=directory||equipment||parts||videos||stock||store||orders||balls||shopping||frames||lanes||instructions||tasks||allTasks||settingsPath();if(!active)document.getElementById('settingsCrumbs').hidden=true;document.getElementById('ordersCrumbs').hidden=!orders;document.getElementById('stockCrumbs').hidden=!(stock||store);document.getElementById('stockActions').hidden=!(stock||store);document.getElementById('equipmentCrumbs').hidden=!equipment;document.getElementById('equipmentActions').hidden=!equipment;document.getElementById('partsCrumbs').hidden=!parts;document.getElementById('partsActions').hidden=!parts;
 for(const [b,on] of [[settingsButton,active],[gameButton,game],[reserveButton,reserve],[directoryButton,directory],[manualButton,manual||parts||videos],[equipmentButton,equipment],[partsButton,false],[stockButton,stock],[storeButton,store],[videoButton,false],[noteButton,notebook],[shoppingButton,shopping],[framesButton,frames],[lanesButton,lanes],[instructionsButton,false],[tasksButton,tasks||allTasks||instructions],[allTasksButton,false],[ordersButton,orders],[ballsButton,balls]]){if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
 if(game)requestAnimationFrame(()=>frame.contentWindow.dispatchEvent(new Event('resize')));
 syncAccount();updatePageMatte();
}
let pendingMenuPage=null;
function abandonPendingScreen(e){if(!deepPending||!e.isTrusted)return;if(e.type==='keydown'&&!['Enter',' ','Tab'].includes(e.key))return;deepPending=null;}
document.addEventListener('pointerdown',abandonPendingScreen,true);document.addEventListener('keydown',abandonPendingScreen,true);
function navigate(request){
 // The last explicit click wins, even if the login/profile is still settling.
 // Do not load or reveal a protected page until the verified profile allows it.
 const auth=siteAuthState(),account=siteAccount();
 if(auth?.checking||(!auth?.ready&&auth?.busy)){pendingMenuPage=request;return false}
 const allowed=p=>!window.smbProfiles||window.smbProfiles.pageAllowed(account,p);
 const page=request==='manuals-group'?['manuals','parts','videos'].find(allowed):request==='tasks-group'?['tasks','all-tasks','instructions'].find(allowed):request;
 if(!page||!allowed(page))return false;
 if(window.smbMenuOrder?.isEditing()){if(page==='settings')closeMenu();return false}
 pendingMenuPage=null;resumeIdentity=pageMemoryKey(account);resumeHadLocal=true;resumePagePending=false;document.body.classList.remove('resume-waiting');window.smbWelcome?.complete();deepPending=null;clearMenuOrigins();if(routeName()===page||((routeName()==='store'||routeName()==='stock')&&(page==='store'||page==='stock')))resetSection(routeName());if(page==='manuals')try{manualFrame.contentWindow?.smbOpenStandaloneManual?.()}catch{}if(!desktopNavActive)closeMenu();location.hash=page;renderPage(true);return true;}
manualButton.onclick=()=>{orderSchemeTarget=null;try{manualFrame.contentWindow?.smbClearOrderManual?.()}catch{}navigate('manuals-group')};equipmentButton.onclick=()=>navigate('equipment');partsButton.onclick=()=>navigate('parts');stockButton.onclick=()=>navigate('stock');storeButton.onclick=()=>navigate('store');videoButton.onclick=()=>navigate('videos');noteButton.onclick=()=>navigate('notebook');shoppingButton.onclick=()=>navigate('shopping');framesButton.onclick=()=>navigate('frames');lanesButton.onclick=()=>navigate('lanes');instructionsButton.onclick=()=>{taskInstructionTarget=null;window.smbInstructions?.clearTaskOrigin?.();navigate('instructions')};tasksButton.onclick=()=>navigate('tasks-group');allTasksButton.onclick=()=>navigate('all-tasks');ballsButton.onclick=()=>navigate('balls');ordersButton.onclick=()=>navigate('orders');settingsButton.onclick=()=>navigate('settings');gameButton.onclick=()=>navigate('game');reserveButton.onclick=()=>navigate('reserve');directoryButton.onclick=()=>navigate('bowling-centers');window.addEventListener('hashchange',()=>{if(displayedRoute!==routeName())renderPage()});
let reconnectPanel=null;
function syncReconnect(auth){
 if(auth?.reconnecting){if(!reconnectPanel){reconnectPanel=document.createElement('section');reconnectPanel.id='sessionReconnect';reconnectPanel.setAttribute('role','status');const title=document.createElement('span');title.textContent='Восстанавливаем подключение…';const retry=document.createElement('button');retry.type='button';retry.textContent='Повторить';retry.onclick=()=>window.smbProfiles?.retrySession?.();reconnectPanel.append(title,retry);document.body.append(reconnectPanel)}reconnectPanel.hidden=false}
 else if(reconnectPanel)reconnectPanel.hidden=true;
}
function syncAccount(){const account=document.getElementById('account'), logout=document.getElementById('logout');let state,auth;try{state=siteAccount();auth=siteAuthState()}catch(e){};const checking=!auth||auth.checking||(!auth.ready&&auth.busy);document.body.classList.toggle('auth-checking',checking);window.smbDesign?.sync(checking?null:state);syncReconnect(auth);if(checking)return;const pref=window.smbNavigation?.sync(state);if(!state?.login){window.smbWelcome?.hide();if(resumeIdentity){resumeIdentity='';resumePagePending=true;resumeInitialPage='';lastRememberedPage='';deepPending=null;}}if(pendingMenuPage){const requested=pendingMenuPage;pendingMenuPage=null;if(state?.login&&navigate(requested))return;}const signedOut=!state?.login;document.body.classList.toggle('profile-signed-out',signedOut);syncDesktopNavigation(state);if(state?.login){window.smbProfiles?.sync(state,auth,!host.hidden);window.smbMenuOrder?.sync(state,auth);}if(restoreRememberedPage(state,pref))return;if(signedOut){settingsOrigin=null;if(drawer.open)closeMenu();const nav=document.getElementById('settingsCrumbs');nav.hidden=true;if(nav.childElementCount)nav.replaceChildren();settingsCrumbSignature='';const title=document.getElementById('pageTitle');title.hidden=false;title.textContent='Вход';}else if(routeName()==='settings'){const title=document.getElementById('pageTitle');if(title.textContent!=='Настройки')title.textContent='Настройки';title.hidden=settingsPath();}gameButton.hidden=!['skymall','blockbuster'].includes(state?.active)||!!state?.profile&&!window.siteCan('game.read');const reserveAccess=reserveAllowed(state),directoryAccess=directoryAllowed(state);reserveButton.hidden=!reserveAccess;directoryButton.hidden=!directoryAccess;directoryHost.hidden=routeName()!=='bowling-centers'||!directoryAccess;directoryCrumbs.hidden=directoryActions.hidden=directoryHost.hidden;window.smbDirectory?.sync(directoryAccess?state:null,auth,!directoryHost.hidden);reserveHost.hidden=routeName()!=='reserve'||!reserveAccess;reserveRefreshButton.hidden=reserveHost.hidden;reserveStatsButton.hidden=reserveHost.hidden||!window.siteCan('reserve.analytics');window.smbReserveDemo?.sync(reserveAccess?state:null,!reserveHost.hidden);if(state?.login&&((routeName()==='reserve'&&!reserveAccess)||(routeName()==='bowling-centers'&&!directoryAccess))){location.hash=safeFallback(state,routeName());return;}if(signedOut)window.smbProfiles?.sync(state,auth,!host.hidden);if(window.smbProfiles?.guardRoute(state,routeName(),taskInstructionRoute))return;if(signedOut&&routeName()!=='settings'){location.hash='settings';return;}if(window.smbWelcome?.sync(state,auth,{eligible:pref?.status==='ready'&&!pref.row?.welcome_seen,hasSavedPage:resumeHadLocal||!!pref?.row?.last_page,onComplete:()=>{}}))return;if(!signedOut&&routeName()==='manuals'&&!manualFrame.getAttribute('src'))manualFrame.src='pages/manuals.html?v=20261229-manual-article-cards';if(state?.active&&!['skymall','blockbuster'].includes(state.active)&&!['#settings','#manuals','#equipment','#parts','#stock','#videos','#notebook','#shopping','#orders','#store','#balls','#frames','#lanes','#instructions','#tasks','#all-tasks','#reserve','#bowling-centers'].includes(location.hash)){location.hash='manuals';return;}if(state?.login&&['skymall','blockbuster'].includes(state.active)&&frame.contentWindow.gameAccount?.()?.active!==state.active)frame.contentWindow.gameSelectClub?.(state.active);rememberCurrentPage(state);window.smbEquipment?.sync(state,auth,!equipmentHost.hidden);window.smbParts?.sync(state,auth,!partsHost.hidden);window.smbStock?.sync(state,auth,!stockHost.hidden,location.hash==='#store');window.smbLaneSettings?.sync(state,auth,!host.hidden&&(!state?.profile||window.siteCan('settings.lanes')));window.smbVideos?.sync(state,auth,!videoHost.hidden);window.smbNotebook?.sync(state,auth,!noteHost.hidden);window.smbShopping?.sync(state,auth,!shoppingHost.hidden);window.smbFrames?.sync(state,auth,!framesHost.hidden);window.smbLanes?.sync(state,auth,!lanesHost.hidden);window.smbInstructions?.sync(state,auth,!instructionsHost.hidden);window.smbTasks?.sync(state,auth,!tasksHost.hidden);window.smbAllTasks?.sync(state,auth,!allTasksHost.hidden);window.smbBalls?.sync(state,auth,!ballsHost.hidden);window.smbOrders?.sync(state,auth,!ordersHost.hidden);rememberDeepPage(state);gameRefreshButton.disabled=!auth?.ready||gameLoading;if(!account)return;const form=document.getElementById('siteLogin'),panel=document.getElementById('siteAccount'),button=document.getElementById('siteLoginButton'),msg=document.getElementById('siteLoginStatus');form.hidden=Boolean(state?.login);panel.hidden=!state?.login;button.disabled=!auth||auth.busy||Boolean(state?.login);const statusText=auth?.message||'',accountText=state?.login||'Не авторизован';if(msg.textContent!==statusText)msg.textContent=statusText;msg.classList.toggle('error',Boolean(auth?.error));if(account.textContent!==accountText)account.textContent=accountText;logout.disabled=!state?.login;window.smbSettingsLayout?.sync(state);}
window.siteSelectClub=function(id){const state=siteAccount();if(!state?.login||!state.clubs.some(c=>c.id===id))return;siteClub=id;try{localStorage.setItem('smb_site_club_v1',siteClub)}catch{}if(['skymall','blockbuster'].includes(siteClub))frame.contentWindow.gameSelectClub?.(siteClub);syncAccount();};
document.body.classList.add('settings-loading');
async function loadSettingsShell(){let error;for(let n=0;n<3;n++){try{const r=await fetch('pages/settings.html?v=20270101-desktop-menu-button',{cache:n?'reload':'default'});if(r.ok)return r;error=Error('Settings unavailable')}catch(e){error=e}await new Promise(r=>setTimeout(r,350*(n+1)))}throw error}
loadSettingsShell().then(r=>{if(!r.ok)throw Error();return r.text()}).then(html=>{host.innerHTML=html;document.getElementById('settingsPage').hidden=false;document.getElementById('desktopNavPreference').onclick=()=>chooseDesktopNav(!desktopNavPreferred);document.getElementById('logout').onclick=()=>{if(window.smbProfiles?.isPersonal())window.smbProfiles.logoutPersonal();else frame.contentWindow.gameLogout?.();syncAccount();};window.smbProfiles?.install(host,frame,()=>syncAccount());document.getElementById('siteLogin').onsubmit=async e=>{e.preventDefault();if(window.smbProfiles?.handleSubmit())return;const password=document.getElementById('sitePassword');const login=document.getElementById('siteLoginName').value;const api=frame.contentWindow.gameSignIn;if(!api)return;try{await api(login,password.value);}finally{password.value='';syncAccount();}};syncAccount();}).catch(()=>{host.textContent='Не удалось открыть настройки.'}).finally(()=>{profileBootPending=false;document.body.classList.remove('settings-loading');syncAccount()});
frame.addEventListener('load',syncAccount);setInterval(syncAccount,100);window.addEventListener('pagehide',()=>{try{const s=siteAccount();if(s?.login&&!deepPending){rememberCurrentPage(s);rememberDeepPage(s)}}catch{}});
// Reflect GAME requests in the full application, including the top bar.
let gameLoading=false;
gameRefreshButton.onclick=()=>{if(frame.hidden||gameRefreshButton.disabled)return;try{frame.contentDocument?.getElementById('refresh')?.click()}catch(e){}};
function updatePageMatte(){document.body.classList.toggle('page-loading',gameLoading&&!frame.hidden);let ready=false;try{ready=Boolean(frame.contentWindow.gameAuthState?.()?.ready)}catch{}gameRefreshButton.disabled=!ready||gameLoading;}
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.type!=='bowling-data-loading'||typeof e.data.loading!=='boolean')return;gameLoading=e.data.loading;updatePageMatte();});
window.addEventListener('hashchange',updatePageMatte);
frame.addEventListener('load',()=>{try{gameLoading=frame.contentDocument.getElementById('viewport')?.getAttribute('aria-busy')==='true';}catch(e){gameLoading=false;}updatePageMatte();});

renderPage();
