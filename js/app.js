
const drawer=document.getElementById('drawer');
const menuButton=document.getElementById('menuButton'),gameRefreshButton=document.getElementById('gameRefreshButton');

let closing=false;
function openMenu(){if(drawer.open)return;drawer.showModal();menuButton.setAttribute('aria-expanded','true');}
function closeMenu(){if(!drawer.open||closing)return;closing=true;drawer.classList.add('closing');let timer;const finish=()=>{clearTimeout(timer);drawer.removeEventListener('animationend',onEnd);drawer.close();drawer.classList.remove('closing');closing=false;menuButton.setAttribute('aria-expanded','false');menuButton.focus({preventScroll:true});};const onEnd=e=>{if(e.target===drawer&&e.animationName==='slide-out')finish();};drawer.addEventListener('animationend',onEnd);timer=setTimeout(finish,250);}
menuButton.addEventListener('click',openMenu);
// Open across regular mobile pages; the active drawer receives the reverse gesture.
const canOpenMenu=()=>!drawer.open&&!closing&&!document.querySelector('dialog[open]');
window.smbSwipe.bind(document,{direction:1,eligible:target=>!target.closest('iframe'),valid:canOpenMenu,action:openMenu});
window.smbSwipe.bind(drawer,{direction:-1,eligible:()=>true,valid:()=>drawer.open&&!closing,action:closeMenu});
drawer.addEventListener('cancel',e=>{e.preventDefault();closeMenu();});
drawer.addEventListener('click',e=>{const r=drawer.getBoundingClientRect();if(e.target===drawer&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closeMenu();});
const settingsButton=document.getElementById('settingsButton'), gameButton=document.getElementById('gameButton'), frame=document.getElementById('gameFrame'), host=document.getElementById('settingsHost');
const manualFrame=document.getElementById("manualFrame"),manualButton=document.getElementById("manualButton"),equipmentHost=document.getElementById("equipmentHost"),equipmentButton=document.getElementById("equipmentButton"),partsHost=document.getElementById("partsHost"),partsButton=document.getElementById("partsButton");
const stockHost=document.getElementById('stockHost'),stockButton=document.getElementById('stockButton'),storeButton=document.getElementById('storeButton');
const videoHost=document.getElementById('videoHost'),videoButton=document.getElementById('videoButton'),videoRefreshButton=document.getElementById('videoRefreshButton');
const ballsHost=document.getElementById('ballsHost'),ballsButton=document.getElementById('ballsButton'),ballsSearchButton=document.getElementById('ballsSearchButton'),ballsRefreshButton=document.getElementById('ballsRefreshButton'),ballsAddButton=document.getElementById('ballsAddButton'),ballsCrumbs=document.getElementById('ballsCrumbs');
const shoppingHost=document.getElementById('shoppingHost'),shoppingButton=document.getElementById('shoppingButton'),shoppingRefreshButton=document.getElementById('shoppingRefreshButton'),shoppingSearchButton=document.getElementById('shoppingSearchButton');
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
let siteClub=null;
function siteAccount(){const a=frame.contentWindow.gameAccount?.();if(!a?.login){siteClub=null;return a;}const clubs=[...a.clubs];if(clubs.some(c=>c.id==='skymall')&&clubs.some(c=>c.id==='blockbuster'))clubs.push({id:'ls_kh',name:'LS KH'});if(!clubs.some(c=>c.id===siteClub)){let saved;try{saved=localStorage.getItem('smb_site_club_v1')}catch{}siteClub=clubs.some(c=>c.id===saved)?saved:a.active;}return {...a,clubs,active:siteClub};}
window.siteAccount=siteAccount;window.siteOpenMenu=openMenu;
let orderSchemeTarget=null;
window.siteOpenManualFromOrder=function(origin){const account=siteAccount(),center=account?.clubs?.find(c=>c.id===account.active)?.name;if(!account?.login||!center||origin?.identity!==String(account.login)+'|'+center||!origin?.orderId||!String(origin.partNumber||'').trim())return false;orderSchemeTarget={identity:origin.identity,orderId:String(origin.orderId),partNumber:String(origin.partNumber).trim(),center};location.hash='manuals';return true};
window.siteTakeManualOrderRequest=function(){if(!orderSchemeTarget||location.hash!=='#manuals')return null;const account=siteAccount(),center=account?.clubs?.find(c=>c.id===account.active)?.name;const target=orderSchemeTarget;orderSchemeTarget=null;if(!account?.login||target.identity!==String(account.login)+'|'+center)return null;return target};
function renderPage(){
 if(location.hash!=='#manuals')orderSchemeTarget=null;
 if(siteClub==='ls_kh'&&!['#settings','#manuals','#equipment','#parts','#stock','#videos','#notebook','#shopping','#orders','#store','#balls'].includes(location.hash))location.hash='manuals';
 const active=location.hash==='#settings',manual=location.hash==='#manuals',equipment=location.hash==='#equipment',parts=location.hash==='#parts',stock=location.hash==='#stock',store=location.hash==='#store',videos=location.hash==='#videos',notebook=location.hash==='#notebook',shopping=location.hash==='#shopping',orders=location.hash==='#orders',balls=location.hash==='#balls',game=!active&&!manual&&!equipment&&!parts&&!stock&&!store&&!videos&&!notebook&&!shopping&&!orders&&!balls;
 document.body.classList.toggle('settings-active',active);
 document.body.classList.toggle("manual-page",manual);
 document.body.classList.toggle("equipment-page",equipment);
 document.body.classList.toggle("parts-page",parts);
 document.body.classList.toggle("stock-page",stock||store);document.body.classList.toggle('shopping-page',shopping);
 frame.hidden=!game;gameRefreshButton.hidden=!game;manualFrame.hidden=!manual;equipmentHost.hidden=!equipment;partsHost.hidden=!parts;stockHost.hidden=!(stock||store);stockHost.setAttribute('aria-label',store?'Магазин':'Запчасти');videoHost.hidden=!videos;videoRefreshButton.hidden=!videos;noteHost.hidden=!notebook;noteRefreshButton.hidden=!notebook;noteAddButton.hidden=!notebook;ballsHost.hidden=!balls;ballsCrumbs.hidden=!balls;ballsSearchButton.hidden=!balls||!!window.smbBalls?.isEntry();ballsRefreshButton.hidden=!balls||!!window.smbBalls?.isEntry()||!!window.smbBalls?.isSearchOpen();ballsAddButton.hidden=!balls||!!window.smbBalls?.isEntry()||!!window.smbBalls?.isSearchOpen();shoppingHost.hidden=!shopping;shoppingRefreshButton.hidden=!shopping;shoppingSearchButton.hidden=!shopping;ordersHost.hidden=!orders;orderRefreshButton.hidden=!orders;orderSearchButton.hidden=!orders;host.hidden=!active;
 if(manual&&!manualFrame.getAttribute('src'))manualFrame.src='pages/manuals.html?v=20261223-order-scheme-links';
 const pageTitle=document.getElementById('pageTitle');pageTitle.textContent=active?'Настройки':manual?'Мануалы':equipment?'Техника':stock?'Запчасти':videos?'Видеомануалы':notebook?'Блокнот':shopping?'Покупки':balls?'Учёт шаров':orders?'Заказ запчастей':'Игры';pageTitle.hidden=equipment||parts||stock||store||orders||balls;document.getElementById('ordersCrumbs').hidden=!orders;document.getElementById('stockCrumbs').hidden=!(stock||store);document.getElementById('stockActions').hidden=!(stock||store);document.getElementById('equipmentCrumbs').hidden=!equipment;document.getElementById('equipmentActions').hidden=!equipment;document.getElementById('partsCrumbs').hidden=!parts;document.getElementById('partsActions').hidden=!parts;
 for(const [b,on] of [[settingsButton,active],[gameButton,game],[manualButton,manual],[equipmentButton,equipment],[partsButton,parts],[stockButton,stock],[storeButton,store],[videoButton,videos],[noteButton,notebook],[shoppingButton,shopping],[ordersButton,orders],[ballsButton,balls]]){if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
 if(game)requestAnimationFrame(()=>frame.contentWindow.dispatchEvent(new Event('resize')));
 syncAccount();updatePageMatte();
}
function navigate(page){location.hash=page;renderPage();closeMenu();}
manualButton.onclick=()=>{orderSchemeTarget=null;try{manualFrame.contentWindow?.smbClearOrderManual?.()}catch{}navigate('manuals')};equipmentButton.onclick=()=>navigate('equipment');partsButton.onclick=()=>navigate('parts');stockButton.onclick=()=>navigate('stock');storeButton.onclick=()=>navigate('store');videoButton.onclick=()=>navigate('videos');noteButton.onclick=()=>navigate('notebook');shoppingButton.onclick=()=>navigate('shopping');ballsButton.onclick=()=>navigate('balls');ordersButton.onclick=()=>navigate('orders');settingsButton.onclick=()=>navigate('settings');gameButton.onclick=()=>navigate('game');window.addEventListener('hashchange',renderPage);
function syncAccount(){const account=document.getElementById('account'), club=document.getElementById('club'), logout=document.getElementById('logout');let state,auth;try{state=siteAccount();auth=frame.contentWindow.gameAuthState?.()}catch(e){};document.body.classList.toggle('auth-checking',!auth||auth.checking||(!auth.ready&&auth.busy));gameButton.hidden=state?.active==='ls_kh';if(gameButton.hidden&&!['#settings','#manuals','#equipment','#parts','#stock','#videos','#notebook','#shopping','#orders','#store','#balls'].includes(location.hash)){location.hash='manuals';return;}if(state?.login&&state.active!=='ls_kh'&&frame.contentWindow.gameAccount?.()?.active!==state.active)frame.contentWindow.gameSelectClub?.(state.active);window.smbEquipment?.sync(state,auth,!equipmentHost.hidden);window.smbParts?.sync(state,auth,!partsHost.hidden);window.smbStock?.sync(state,auth,!stockHost.hidden,location.hash==='#store');window.smbLaneSettings?.sync(state,auth,!host.hidden);window.smbVideos?.sync(state,auth,!videoHost.hidden);window.smbNotebook?.sync(state,auth,!noteHost.hidden);window.smbShopping?.sync(state,auth,!shoppingHost.hidden);window.smbBalls?.sync(state,auth,!ballsHost.hidden);window.smbOrders?.sync(state,auth,!ordersHost.hidden);gameRefreshButton.disabled=!auth?.ready||gameLoading;if(!account)return;const form=document.getElementById('siteLogin'),panel=document.getElementById('siteAccount'),button=document.getElementById('siteLoginButton'),msg=document.getElementById('siteLoginStatus');form.hidden=Boolean(state?.login);panel.hidden=!state?.login;button.disabled=!auth||auth.busy||Boolean(state?.login);msg.textContent=auth?.message||'';msg.classList.toggle('error',Boolean(auth?.error));account.textContent=state?.login||'Не авторизован';const options=state?.clubs||[];const signature=JSON.stringify(options);if(club.dataset.signature!==signature){club.replaceChildren(...(options.length?options.map(c=>new Option(c.name,c.id)):[new Option('Боулинг-центр не выбран','')]));club.dataset.signature=signature;}club.value=state?.active||'';club.disabled=options.length<2;logout.disabled=!state?.login;}
window.siteSelectClub=function(id){const state=siteAccount();if(!state?.login||!state.clubs.some(c=>c.id===id))return;siteClub=id;try{localStorage.setItem('smb_site_club_v1',siteClub)}catch{}if(siteClub!=='ls_kh')frame.contentWindow.gameSelectClub?.(siteClub);syncAccount();};
document.body.classList.add('settings-loading');
fetch('pages/settings.html?v=20261223-lane-settings').then(r=>{if(!r.ok)throw Error();return r.text()}).then(html=>{host.innerHTML=html;document.getElementById('settingsPage').hidden=false;document.getElementById('club').onchange=e=>window.siteSelectClub(e.target.value);document.getElementById('logout').onclick=()=>{frame.contentWindow.gameLogout?.();syncAccount();};document.getElementById('siteLogin').onsubmit=async e=>{e.preventDefault();const password=document.getElementById('sitePassword');const login=document.getElementById('siteLoginName').value;const api=frame.contentWindow.gameSignIn;if(!api)return;try{await api(login,password.value);}finally{password.value='';syncAccount();}};syncAccount();}).catch(()=>{host.textContent='Не удалось открыть настройки.'}).finally(()=>document.body.classList.remove('settings-loading'));
frame.addEventListener('load',syncAccount);setInterval(syncAccount,100);
// Reflect GAME requests in the full application, including the top bar.
let gameLoading=false;
gameRefreshButton.onclick=()=>{if(frame.hidden||gameRefreshButton.disabled)return;try{frame.contentDocument?.getElementById('refresh')?.click()}catch(e){}};
function updatePageMatte(){document.body.classList.toggle('page-loading',gameLoading&&!frame.hidden);let ready=false;try{ready=Boolean(frame.contentWindow.gameAuthState?.()?.ready)}catch{}gameRefreshButton.disabled=!ready||gameLoading;}
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.type!=='bowling-data-loading'||typeof e.data.loading!=='boolean')return;gameLoading=e.data.loading;updatePageMatte();});
window.addEventListener('hashchange',updatePageMatte);
frame.addEventListener('load',()=>{try{gameLoading=frame.contentDocument.getElementById('viewport')?.getAttribute('aria-busy')==='true';}catch(e){gameLoading=false;}updatePageMatte();});

renderPage();
