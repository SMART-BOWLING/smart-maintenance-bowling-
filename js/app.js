

const drawer=document.getElementById('drawer');
const menuButton=document.getElementById('menuButton');

let closing=false;
function openMenu(){if(drawer.open)return;drawer.showModal();menuButton.setAttribute('aria-expanded','true');}
function closeMenu(){if(!drawer.open||closing)return;closing=true;drawer.classList.add('closing');let timer;const finish=()=>{clearTimeout(timer);drawer.removeEventListener('animationend',onEnd);drawer.close();drawer.classList.remove('closing');closing=false;menuButton.setAttribute('aria-expanded','false');menuButton.focus({preventScroll:true});};const onEnd=e=>{if(e.target===drawer&&e.animationName==='slide-out')finish();};drawer.addEventListener('animationend',onEnd);timer=setTimeout(finish,250);}
menuButton.addEventListener('click',openMenu);
let swipe=null;
drawer.addEventListener('touchstart',e=>{if(e.touches.length!==1){swipe=null;return;}const t=e.touches[0];const r=drawer.getBoundingClientRect();swipe=t.clientX>=r.left&&t.clientX<=r.right?{x:t.clientX,y:t.clientY}:null;},{passive:true});
drawer.addEventListener('touchcancel',()=>{swipe=null;},{passive:true});
drawer.addEventListener('touchend',e=>{if(!swipe)return;const t=e.changedTouches[0];const dx=t.clientX-swipe.x,dy=t.clientY-swipe.y;swipe=null;if(dx<-55&&Math.abs(dx)>Math.abs(dy)*1.4)closeMenu();},{passive:true});
drawer.addEventListener('cancel',e=>{e.preventDefault();closeMenu();});
drawer.addEventListener('click',e=>{const r=drawer.getBoundingClientRect();if(e.target===drawer&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closeMenu();});
const settingsButton=document.getElementById('settingsButton'), gameButton=document.getElementById('gameButton'), frame=document.getElementById('gameFrame'), host=document.getElementById('settingsHost');
function renderPage(){const active=location.hash==='#settings';frame.hidden=active;host.hidden=!active;document.getElementById('pageTitle').textContent=active?'Настройки':'GAME';for(const [b,on] of [[settingsButton,active],[gameButton,!active]]){if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}if(!active)requestAnimationFrame(()=>frame.contentWindow.dispatchEvent(new Event('resize')));syncAccount();}
function navigate(page){location.hash=page;renderPage();closeMenu();}
settingsButton.onclick=()=>navigate('settings');gameButton.onclick=()=>navigate('game');window.addEventListener('hashchange',renderPage);
function syncAccount(){const account=document.getElementById('account'), club=document.getElementById('club'), logout=document.getElementById('logout');if(!account)return;let state;try{state=frame.contentWindow.gameAccount?.()}catch(e){};account.textContent=state?.login||'Не авторизован';const options=state?.clubs||[];const signature=JSON.stringify(options);if(club.dataset.signature!==signature){club.replaceChildren(...(options.length?options.map(c=>new Option(c.name,c.id)):[new Option('Боулинг-центр не выбран','')]));club.dataset.signature=signature;}club.value=state?.active||'';club.disabled=options.length<2;logout.disabled=!state?.login;}
fetch('pages/settings.html').then(r=>{if(!r.ok)throw Error();return r.text()}).then(html=>{host.innerHTML=html;document.getElementById('settingsPage').hidden=false;document.getElementById('club').onchange=e=>frame.contentWindow.gameSelectClub?.(e.target.value);document.getElementById('logout').onclick=()=>{frame.contentWindow.gameLogout?.();navigate('game');};syncAccount();}).catch(()=>{host.textContent='Не удалось открыть настройки.'});
frame.addEventListener('load',syncAccount);setInterval(syncAccount,500);renderPage();
