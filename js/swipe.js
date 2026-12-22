/* Shared touch navigation. Vertical scroll, multi-touch and form controls are never consumed. */
(()=>{
'use strict';
const selector='input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="slider"],video,audio';
function safeTarget(target){
 if(!target||typeof target.closest!=='function'||target.closest(selector))return false;
 const doc=target.ownerDocument;
 if(String(doc.defaultView?.getSelection?.()||'').length)return false;
 for(let el=target;el&&el!==doc.body;el=el.parentElement){
  if(el.scrollWidth>el.clientWidth+8&&/^(auto|scroll)$/.test(doc.defaultView.getComputedStyle(el).overflowX))return false;
 }
 return true;
}
function bind(target,{direction,eligible,valid=()=>true,action}){
 let start=null;
 const reset=()=>{start=null};
 function begin(e){
  reset();if(e.touches.length!==1||!valid())return;
  const t=e.touches[0];if(!safeTarget(e.target)||!eligible(e.target,t))return;
  start={id:t.identifier,x:t.clientX,y:t.clientY,time:Date.now(),horizontal:false};
 }
 function move(e){
  if(!start)return;
  if(e.touches.length!==1||!valid()){reset();return}
  const t=e.touches[0];if(t.identifier!==start.id){reset();return}
  const dx=(t.clientX-start.x)*direction,dy=Math.abs(t.clientY-start.y);
  if(!start.horizontal){
   if(dy>14&&dy>Math.abs(dx)*.85||dx<-14){reset();return}
   if(dx>18&&dx>dy*1.6)start.horizontal=true;
  }
  if(start.horizontal&&e.cancelable)e.preventDefault();
 }
 function end(e){
  const s=start;reset();if(!s||e.touches.length||!valid())return;
  const t=Array.from(e.changedTouches).find(t=>t.identifier===s.id);if(!t)return;
  const dx=(t.clientX-s.x)*direction,dy=Math.abs(t.clientY-s.y);
  if(dx<60||dx<dy*1.65||Date.now()-s.time>1200)return;
  if(e.cancelable)e.preventDefault();e.stopPropagation();action();
 }
 target.addEventListener('touchstart',begin,{capture:true,passive:true});
 target.addEventListener('touchmove',move,{capture:true,passive:false});
 target.addEventListener('touchend',end,{capture:true,passive:false});
 target.addEventListener('touchcancel',reset,{capture:true,passive:true});
 return ()=>{target.removeEventListener('touchstart',begin,true);target.removeEventListener('touchmove',move,true);target.removeEventListener('touchend',end,true);target.removeEventListener('touchcancel',reset,true)};
}
window.smbSwipe={bind};
})();