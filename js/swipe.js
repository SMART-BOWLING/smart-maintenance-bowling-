/* Shared touch navigation. Vertical scroll, multi-touch and form controls are never consumed. */
(()=>{
'use strict';
const selector='input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="slider"],video,audio';
function panelTarget(target){return Boolean(target&&typeof target.closest==='function'&&!target.closest(selector))}
const activationSelector='button,a[href],[role=button],[role=link],label,summary';
const controlTarget=target=>!!target?.closest?.(activationSelector);
function safeTarget(target){
 if(!panelTarget(target))return false;
 const doc=target.ownerDocument;
 if(String(doc.defaultView?.getSelection?.()||'').length)return false;
 for(let el=target;el&&el!==doc.body;el=el.parentElement){
  if(el.scrollWidth>el.clientWidth+8&&/^(auto|scroll)$/.test(doc.defaultView.getComputedStyle(el).overflowX))return false;
 }
 return true;
}
function bind(target,{direction,eligible,valid=()=>true,action,checkTarget=safeTarget,distance=60,ratio=1.65,duration=1200}){
 const delta=(x,start)=>direction===0?Math.abs(x-start):((x-start)*direction);
 let start=null;
 const reset=()=>{start=null};
 function begin(e){
  reset();if(e.touches.length!==1||!valid())return;
  const t=e.touches[0];if(!checkTarget(e.target)||!eligible(e.target,t))return;
  start={id:t.identifier,x:t.clientX,y:t.clientY,time:Date.now(),horizontal:false,control:controlTarget(e.target)};
 }
 function move(e){
  if(!start)return;
  if(e.touches.length!==1||!valid()){reset();return}
  const t=e.touches[0];if(t.identifier!==start.id){reset();return}
  const dx=delta(t.clientX,start.x),dy=Math.abs(t.clientY-start.y);
  if(!start.horizontal){
   if(dy>14&&dy>Math.abs(dx)*.85||dx<-14){reset();return}
   if(dx>(start.control?Math.max(35,distance*.65):20)&&dx>dy*ratio)start.horizontal=true;
  }
  if(start.horizontal&&dx>=distance*.75&&e.cancelable)e.preventDefault();
 }
 function end(e){
  const s=start;reset();if(!s||e.touches.length||!valid())return;
  const t=Array.from(e.changedTouches).find(t=>t.identifier===s.id);if(!t)return;
  const dx=delta(t.clientX,s.x),dy=Math.abs(t.clientY-s.y);
  if(dx<distance||dx<dy*ratio||Date.now()-s.time>duration)return;
  if(e.cancelable)e.preventDefault();e.stopPropagation();action();
 }
 target.addEventListener('touchstart',begin,{capture:true,passive:true});
 target.addEventListener('touchmove',move,{capture:true,passive:false});
 target.addEventListener('touchend',end,{capture:true,passive:false});
 target.addEventListener('touchcancel',reset,{capture:true,passive:true});
 return ()=>{target.removeEventListener('touchstart',begin,true);target.removeEventListener('touchmove',move,true);target.removeEventListener('touchend',end,true);target.removeEventListener('touchcancel',reset,true)};
}
/* The marker drawer is a fixed overflow:auto panel on iOS. Do not apply the
   regular page's horizontal-scroll/selection checks to it. Pointer events
   use the panel's pan-y touch-action and keep working with implicit capture. */
function bindPanel(panel,{valid,action}){
 let gesture=null,lastSwipe=0;
 const commit=()=>{if(Date.now()-lastSwipe<400||!valid())return;lastSwipe=Date.now();action()};
 // Touch events remain enabled as a fallback on iOS. Both paths share one
 // commit guard so ending the same physical gesture cannot close twice.
 bind(panel,{direction:0,eligible:()=>true,valid,action:commit,checkTarget:panelTarget,distance:38,ratio:1.35,duration:1800});
 if(!('PointerEvent' in window))return;
 const clear=()=>{gesture=null};
 function down(e){
  if(e.pointerType!=='touch')return;
  if(!e.isPrimary){clear();return}
  clear();if(!valid()||!panelTarget(e.target))return;
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY,time:Date.now(),horizontal:false,control:controlTarget(e.target)};
 }
 function move(e){
  if(!gesture||gesture.id!==e.pointerId)return;
  if(!valid()){clear();return}
  const dx=Math.abs(e.clientX-gesture.x),dy=Math.abs(e.clientY-gesture.y);
  if(!gesture.horizontal){
   if(dy>14&&dy>dx){clear();return}
   if(dx>(gesture.control?35:20)&&dx>dy*1.35)gesture.horizontal=true;
  }
  if(gesture.horizontal&&dx>=38&&e.cancelable)e.preventDefault();
 }
 function up(e){
  if(!gesture||gesture.id!==e.pointerId)return;
  const g=gesture;clear();if(!valid())return;
  const dx=Math.abs(e.clientX-g.x),dy=Math.abs(e.clientY-g.y);
  if(dx<38||dx<dy*1.35||Date.now()-g.time>1800)return;
  if(e.cancelable)e.preventDefault();e.stopPropagation();commit();
 }
 function suppress(e){if(e.isTrusted&&Date.now()-lastSwipe<400){e.preventDefault();e.stopImmediatePropagation()}}
 panel.addEventListener('pointerdown',down,true);
 panel.addEventListener('pointermove',move,true);
 panel.addEventListener('pointerup',up,true);
 panel.addEventListener('pointercancel',clear,true);
 panel.addEventListener('lostpointercapture',clear,true);
 panel.addEventListener('click',suppress,true);
}
window.smbSwipe={bind,bindPanel};
})();