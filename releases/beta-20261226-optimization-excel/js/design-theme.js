/* Private, local design preview. No server data or user preferences are written to the DB. */
(()=>{
'use strict';
const palettes=Object.freeze([
  {id:'green', label:'Зелёный', swatch:'#4c7b69'},
  {id:'red', label:'Красный', swatch:'#a64c43'},
  {id:'blue', label:'Синий', swatch:'#4d759c'},
  {id:'violet', label:'Фиолетовый', swatch:'#80689c'},
  {id:'sand', label:'Песочный', swatch:'#947242'},
  {id:'graphite', label:'Графитовый', swatch:'#596675'}
]);
const DEFAULT='green', ATTR='data-smb-design-theme', KEY='smb_design_preview_v1:', PANEL='smbDesignSettings';
const themeValid=id=>palettes.some(p=>p.id===id);
const ownerIdentity=state=>state?.login&&state.profile?.enabled===true&&state.profile?.owner===true?String(state.login).trim().toLowerCase():'';
const storageKey=id=>KEY+encodeURIComponent(id);
let identity='',selected=DEFAULT,panel=null,resetButton=null,optionButtons=[];
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
function savedTheme(id){
  try{const saved=localStorage.getItem(storageKey(id));return themeValid(saved)?saved:DEFAULT}catch{return DEFAULT}
}
function saveTheme(id,theme){
  try{if(theme===DEFAULT)localStorage.removeItem(storageKey(id));else localStorage.setItem(storageKey(id),theme)}catch{/* private browsers may deny storage; preview still works */}
}
function frameDocuments(){
  return ['gameFrame','manualFrame'].map(id=>{try{return document.getElementById(id)?.contentDocument||null}catch{return null}}).filter(Boolean);
}
function designStyleURL(){
  const link=document.getElementById('smbDesignStyles');
  return link?.href||new URL('css/design-theme.css?v=20261226-design-preview',document.baseURI).href;
}
function applyTo(doc,theme){
  if(!doc?.documentElement)return;
  const html=doc.documentElement;
  if(theme===DEFAULT){if(html.hasAttribute(ATTR))html.removeAttribute(ATTR);return}
  if(doc!==document){
    if(!doc.head)return;
    let link=doc.getElementById('smbDesignEmbeddedStyles');
    if(!link){link=doc.createElement('link');link.rel='stylesheet';link.id='smbDesignEmbeddedStyles';link.href=designStyleURL();doc.head.append(link)}
  }
  if(html.getAttribute(ATTR)!==theme)html.setAttribute(ATTR,theme);
}
function applyTheme(){
  const theme=identity?selected:DEFAULT;
  applyTo(document,theme);for(const doc of frameDocuments())applyTo(doc,theme);
}
function updatePanel(){
  if(!panel?.isConnected)return;
  for(const [button,id] of optionButtons)button.setAttribute('aria-pressed',String(id===selected));
  if(resetButton)resetButton.disabled=selected===DEFAULT;
}
function currentOwner(){
  try{
    const state=window.siteAccount?.(),auth=window.siteAuthState?.();
    return auth?.checking||(!auth?.ready&&auth?.busy)?'':ownerIdentity(state);
  }catch{return ''}
}
function choose(theme){
  if(!identity||currentOwner()!==identity||!themeValid(theme))return;
  selected=theme;saveTheme(identity,theme);applyTheme();updatePanel();
}
function ensurePanel(){
  if(!identity)return;
  const host=document.getElementById('siteAccount');if(!host)return;
  if(panel?.isConnected)return;
  panel=make('section','settings-group smb-design-settings');panel.id=PANEL;panel.setAttribute('aria-labelledby','smbDesignTitle');
  const heading=make('div','setting-row smb-design-heading'),title=make('span','', 'Дизайн');title.id='smbDesignTitle';
  resetButton=make('button','smb-design-reset','Сбросить');resetButton.type='button';resetButton.onclick=()=>choose(DEFAULT);
  heading.append(title,resetButton);panel.append(heading);
  const controls=make('div','smb-design-options');controls.setAttribute('role','group');controls.setAttribute('aria-label','Цвет интерфейса');optionButtons=[];
  for(const p of palettes){
    const button=make('button','smb-design-option'),swatch=make('span','smb-design-swatch');
    button.type='button';swatch.setAttribute('aria-hidden','true');swatch.style.backgroundColor=p.swatch;
    button.append(swatch,make('span','smb-design-option-label',p.label));button.onclick=()=>choose(p.id);controls.append(button);optionButtons.push([button,p.id]);
  }
  panel.append(controls,make('p','smb-design-hint','Только на этом устройстве. Не меняет оформление других сотрудников.'));
  const menu=document.getElementById('menuOrderSettings');
  if(menu?.parentElement===host)host.insertBefore(panel,menu);else host.append(panel);
  updatePanel();
}
function removePanel(){
  if(panel?.isConnected)panel.remove();
  panel=null;resetButton=null;optionButtons=[];
}
function sync(state){
  const next=ownerIdentity(state);
  if(next!==identity){
    identity=next;selected=identity?savedTheme(identity):DEFAULT;
    if(!identity)removePanel();applyTheme();updatePanel();
  }
  if(identity)ensurePanel();
}
for(const id of ['gameFrame','manualFrame']){
  const frame=document.getElementById(id);
  frame?.addEventListener('load',()=>{
    if(identity!==currentOwner()){sync(null);return}
    try{applyTo(frame.contentDocument,identity?selected:DEFAULT)}catch{}
  });
}
// A second tab on this device uses the same personal preview.
window.addEventListener('storage',event=>{
  if(identity&&event.key===storageKey(identity)&&currentOwner()===identity){
    selected=savedTheme(identity);applyTheme();updatePanel();
  }
});
window.smbDesign=Object.freeze({sync});
})();
