/* One-time welcome, shown only for a verified new account. No network or font dependency. */
(()=>{"use strict";
 const id='smbWelcome',body=document.body,drawer=document.getElementById('drawer');
 let current=null,completedThisRun=new Set(),active=false,screen=null,arrowSvg=null,arrow=null,arrowHead=null,word=null,resizeFrame=0,opts=null;
 const norm=s=>String(s||'').trim().toLowerCase();
 const mode=()=>window.__SMB_RELEASE?.mode==='beta'?'beta':'live';
 const key=login=>'smb_welcome_v1:'+mode()+':'+norm(login);
 const pageKey=login=>'smb_last_page_v1:'+mode()+':'+norm(login);
 function saved(k){try{return localStorage.getItem(k)}catch{return null}}
 function remember(k){try{localStorage.setItem(k,'1')}catch{}}
 const visible=el=>!!el&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';
 function menu(){return visible(document.getElementById('desktopMenuButton'))?document.getElementById('desktopMenuButton'):document.getElementById('menuButton')}
 function build(){
   if(screen)return;
   screen=document.createElement('section');screen.id=id;screen.hidden=true;screen.setAttribute('aria-label','Welcome. Откройте меню, чтобы начать работу.');
   screen.innerHTML=`<svg class="smb-welcome-arrow" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path class="smb-welcome-curve" pathLength="1"/><path class="smb-welcome-arrowhead" pathLength="1"/></svg>
   <svg class="smb-welcome-word" viewBox="0 0 520 155" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="welcome">
      <path class="smb-welcome-ink" pathLength="1" d="M 15,99 C 24,93 33,83 41,69 C 31,90 25,112 37,116 C 50,121 64,95 72,77 C 63,99 59,116 72,116 C 84,116 99,92 103,71 C 104,84 111,90 123,89 C 135,88 149,75 148,65 C 147,55 136,59 127,69 C 113,84 108,112 124,116 C 141,121 158,105 169,86 C 185,63 202,27 195,18 C 187,5 171,42 164,67 C 158,91 152,115 167,118 C 180,121 195,106 207,91 C 222,73 233,62 241,64 C 247,66 244,79 236,79 C 230,80 234,73 238,71 C 218,68 202,98 211,113 C 221,130 247,112 259,96 C 271,80 281,65 294,65 C 309,65 308,85 301,101 C 293,120 276,125 266,114 C 255,102 267,75 283,69 C 296,64 304,90 323,84 C 334,79 341,68 346,65 C 342,81 333,100 329,117 C 339,96 355,66 369,66 C 385,65 366,103 363,116 C 374,93 390,66 404,66 C 419,66 399,101 401,111 C 405,123 421,110 433,93 C 441,92 459,81 462,68 C 465,56 451,58 440,73 C 429,90 425,112 442,116 C 460,121 484,105 501,87"/>
   </svg>
`;
   document.body.append(screen);arrowSvg=screen.querySelector('.smb-welcome-arrow');arrowSvg.setAttribute('hidden','');document.body.append(arrowSvg);arrowSvg.id='smbWelcomeArrow';arrow=arrowSvg.querySelector('.smb-welcome-curve');arrowHead=arrowSvg.querySelector('.smb-welcome-arrowhead');word=screen.querySelector('.smb-welcome-word');
 }
 function position(){
   resizeFrame=0;if(!active||!screen||!word)return;
   const target=menu();if(!visible(target)){arrow.setAttribute('d','');arrowHead.setAttribute('d','');return}
   const w=screen.clientWidth,h=screen.clientHeight,b=target.getBoundingClientRect(),t=word.getBoundingClientRect();
   const desktop=body.classList.contains('desktop-nav');
   /* Keep text centered in the workspace (not underneath the desktop rail). */
   const gutter=desktop?drawer.getBoundingClientRect().right:0;
   const cx=(w+gutter)/2;
   screen.style.setProperty('--welcome-center',cx+'px');
   screen.style.setProperty('--welcome-width',Math.max(80,Math.min(420,(w-gutter)*0.76,h*1.2))+'px');
   const r=word.getBoundingClientRect();
   const x1=Math.max(gutter+8,r.left+r.width*0.30), y1=Math.max(50,r.top-10);
   const x2=b.right+6, y2=b.top+b.height*0.55;
   const dx=x1-x2,dy=y1-y2;
   const c1x=x1+Math.min(42,Math.max(8,dx*0.08)),c1y=y1-Math.min(118,Math.max(18,dy*0.40));
   const c2x=x2+Math.min(148,Math.max(42,dx*0.55+35)),c2y=y2+Math.min(16,Math.max(4,dy*0.06));
   arrow.setAttribute('d',`M${x1},${y1} C${c1x},${c1y} ${c2x},${c2y} ${x2},${y2}`);
   const phi=Math.atan2(y2-c2y,x2-c2x),len=13,angle=.55;
   arrowHead.setAttribute('d',`M${x2-len*Math.cos(phi-angle)},${y2-len*Math.sin(phi-angle)} L${x2},${y2} L${x2-len*Math.cos(phi+angle)},${y2-len*Math.sin(phi+angle)}`);
 }
 function schedule(){if(active&&!resizeFrame)resizeFrame=requestAnimationFrame(position)}
 function show(login){
   build();current=login;active=true;screen.hidden=false;arrowSvg.removeAttribute('hidden');body.classList.add('smb-welcome-active');
   screen.classList.remove('smb-welcome-enter');arrowSvg.classList.remove('smb-welcome-enter');void screen.offsetWidth;screen.classList.add('smb-welcome-enter');arrowSvg.classList.add('smb-welcome-enter');
   // Existing actual navigation remains clickable, including an already open sidebar.
   document.getElementById('workspace')?.setAttribute('inert','');
   schedule();
 }
 function hide(){
   if(!active)return;active=false;current=null;body.classList.remove('smb-welcome-active');
   document.getElementById('workspace')?.removeAttribute('inert');
   if(screen)screen.hidden=true;if(arrowSvg)arrowSvg.setAttribute('hidden','');if(resizeFrame)cancelAnimationFrame(resizeFrame);resizeFrame=0;
 }
 function complete(){
   if(!active||!current)return false;
   const login=current;const callback=opts?.onComplete;remember(key(login));completedThisRun.add(key(login));hide();try{const p=callback?.(login);if(p&&typeof p.catch==='function')p.catch(()=>{})}catch{}
   return true;
 }
 function sync(account,auth,options={}){
   if(!account?.login||!auth?.ready){if(!auth?.checking)hide();return false}
   const login=norm(account.login);
   if(active&&current===login){schedule();return true}
   if(active)hide();
   opts=options;
   // An explicit verified new-account flag is mandatory. A fresh browser is not a new user.
   if(options.eligible!==true||options.hasSavedPage===true||saved(pageKey(login))||saved(key(login))||completedThisRun.has(key(login)))return false;
   show(login);return true;
 }
 window.addEventListener('resize',schedule,{passive:true});
 window.visualViewport?.addEventListener('resize',schedule,{passive:true});
 window.smbWelcome={sync,complete,hide,isActive:()=>active,position:schedule};
})();
