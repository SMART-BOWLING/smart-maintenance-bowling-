/* Account-scoped appearance. Only the signed-in account's own preference is synchronized. */
(()=>{
'use strict';
const palettes=Object.freeze([
 {id:'green',label:'Зелёный',swatch:'#4c7b69'},
 {id:'red',label:'Красный',swatch:'#a64c43'},
 {id:'blue',label:'Синий',swatch:'#4d759c'},
 {id:'violet',label:'Фиолетовый',swatch:'#80689c'},
 {id:'sand',label:'Песочный',swatch:'#947242'},
 {id:'graphite',label:'Графитовый',swatch:'#596675'}
]);
const BASE='https://gntmfiuqvjyfhgjrqxim.supabase.co',API_KEY='sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd';
const DEFAULT='green',ATTR='data-smb-design-theme',CUSTOM='data-smb-design-custom',KEY='smb_design_preview_v1:',PANEL='smbDesignSettings';
const properties=['--design-soft','--design-ink','--design-strong','--design-border','--design-bar','--design-wash','--design-page','--design-heat-filter'];
const valid=v=>typeof v==='string'&&(palettes.some(p=>p.id===v)||/^#[0-9a-f]{6}$/.test(v));
const normalize=v=>{const x=String(v??'').trim().toLowerCase();return valid(x)?x:valid('#'+x)?'#'+x:''};
const accountIdentity=state=>state?.login&&state.profile?.enabled===true?String(state.login).trim().toLowerCase():'';
const storageKey=id=>KEY+encodeURIComponent(id);
let identity='',selected=DEFAULT,persisted=null,panel=null,disclosure=null,designBody=null,designLabel=null,designSwatch=null,resetButton=null,optionButtons=[],colorInput=null,hexInput=null,customRow=null,statusNode=null;
let epoch=0,ready=false,loading=false,saving=false,pending=null,commitTimer=null,lastRead=0,lastSave=0,status='',error=false;
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const cacheTheme=id=>{try{return normalize(localStorage.getItem(storageKey(id)))||DEFAULT}catch{return DEFAULT}};
function saveCache(id,theme){try{if(theme===DEFAULT)localStorage.removeItem(storageKey(id));else localStorage.setItem(storageKey(id),theme)}catch{}}
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))}
function hex(c){return '#'+c.map(n=>Math.max(0,Math.min(255,Math.round(n))).toString(16).padStart(2,'0')).join('')}
const blend=(a,b,t)=>a.map((n,i)=>n*(1-t)+b[i]*t);
function luminance(c){return c.map(n=>{const x=n/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0)}
const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
function darkenFor(c,bg,min){let out=c;for(let i=0;i<20&&contrast(out,bg)<min;i++)out=blend(out,[0,0,0],.10);return out}
function customPalette(value){
 const base=rgb(value),white=[255,255,255],soft=blend(base,white,.78),strong=darkenFor(base,white,3.15),ink=darkenFor(strong,soft,4.7);
 const [r,g,b]=base.map(n=>n/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
 const hue=!d?0:(max===r?((g-b)/d)%6:max===g?(b-r)/d+2:(r-g)/d+4)*60;
 return { '--design-soft':hex(soft),'--design-ink':hex(ink),'--design-strong':hex(strong),'--design-border':hex(blend(strong,white,.55)),'--design-bar':hex(blend(strong,white,.27)),'--design-wash':hex(blend(base,white,.94)),'--design-page':hex(blend(base,[248,249,250],.96)),'--design-heat-filter':d<.06?'grayscale(1)':'hue-rotate('+Math.round((hue+360)%360-156)+'deg)' };
}
function frameDocuments(){return ['gameFrame','manualFrame'].map(id=>{try{return document.getElementById(id)?.contentDocument||null}catch{return null}}).filter(Boolean)}
function designStyleURL(){return document.getElementById('smbDesignStyles')?.href||new URL('css/design-theme.css?v=20261226-account-theme',document.baseURI).href}
function applyTo(doc,theme){
 if(!doc?.documentElement)return;const html=doc.documentElement,custom=theme[0]==='#';
 if(html.hasAttribute(CUSTOM)&&(!custom||html.getAttribute(CUSTOM)!==theme)){for(const name of properties)html.style.removeProperty(name);html.removeAttribute(CUSTOM)}
 if(theme===DEFAULT){html.removeAttribute(ATTR);return}
 if(doc!==document){if(!doc.head)return;let link=doc.getElementById('smbDesignEmbeddedStyles');if(!link){link=doc.createElement('link');link.rel='stylesheet';link.id='smbDesignEmbeddedStyles';doc.head.append(link)}const url=designStyleURL();if(link.href!==url)link.href=url}
 if(custom&&html.getAttribute(CUSTOM)!==theme){const values=customPalette(theme);for(const [name,value] of Object.entries(values))html.style.setProperty(name,value);html.setAttribute(CUSTOM,theme)}
 const active=custom?'custom':theme;if(html.getAttribute(ATTR)!==active)html.setAttribute(ATTR,active)
}
function applyTheme(){const theme=identity?selected:DEFAULT;applyTo(document,theme);for(const doc of frameDocuments())applyTo(doc,theme)}
function swatch(){return palettes.find(x=>x.id===selected)?.swatch||selected}
function setStatus(text='',failed=false){status=text;error=failed;updatePanel()}
function updatePanel(){
 if(!panel?.isConnected)return;if(designBody)designBody.setAttribute('aria-busy',String(loading&&!ready));
 for(const [button,id] of optionButtons){button.setAttribute('aria-pressed',String(id===selected));button.disabled=!ready}
 if(resetButton)resetButton.disabled=!ready||selected===DEFAULT;
 const color=swatch();if(designSwatch)designSwatch.style.backgroundColor=color;if(designLabel){const text=palettes.find(p=>p.id===selected)?.label||(selected[0]==='#'?selected.toUpperCase():'Свой цвет');if(designLabel.textContent!==text)designLabel.textContent=text;}
 if(colorInput){colorInput.disabled=!ready;if(colorInput.value!==color)colorInput.value=color}
 if(hexInput){hexInput.disabled=!ready;if(document.activeElement!==hexInput||!hexInput.value)hexInput.value=color.toUpperCase()}
 if(customRow)customRow.classList.toggle('smb-design-custom-selected',selected[0]==='#');
 if(statusNode){statusNode.textContent=status;statusNode.hidden=!status;statusNode.classList.toggle('error',error)}
}
function currentIdentity(){try{const state=window.siteAccount?.(),auth=window.siteAuthState?.();return auth?.checking||(!auth?.ready&&auth?.busy)?'':accountIdentity(state)}catch{return ''}}
const current=(who,gen)=>identity===who&&epoch===gen&&currentIdentity()===who;
async function rpc(name,body,who,gen){
 const token=await window.smbProfiles?.personalToken?.();if(!token||!current(who,gen))throw Error('Войдите в аккаунт заново.');
 const r=await fetch(BASE+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:API_KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'});
 const value=await r.json().catch(()=>null);if(!r.ok)throw Error('Настройки не синхронизированы.');if(value!==null&&!valid(value))throw Error('Некорректный ответ.');return value
}
async function readTheme(){
 if(!identity||loading||saving||pending!==null)return;const who=identity,gen=epoch;loading=true;lastRead=Date.now();if(!ready)setStatus();
 try{
  let cloud=await rpc('smb_get_my_design_theme',{},who,gen);if(!current(who,gen))return;
  // A previous device-local choice is imported once, only when no account choice exists.
  if(cloud===null){const local=cacheTheme(who);if(local!==DEFAULT)cloud=await rpc('smb_save_my_design_theme',{p_theme:local,p_only_if_missing:true},who,gen)}
  if(!current(who,gen))return;persisted=cloud||DEFAULT;
  if(pending===null){selected=persisted;saveCache(who,persisted);applyTheme()}
  ready=true;setStatus()
 }catch(e){if(current(who,gen)){ready=true;setStatus('Не удалось загрузить оформление. Повторная попытка автоматически.',true)}}
 finally{if(current(who,gen)){loading=false;updatePanel();if(pending!==null)pump()}}
}
async function pump(){
 if(!identity||!ready||loading||saving||pending===null)return;
 clearTimeout(commitTimer);commitTimer=null;const who=identity,gen=epoch,value=pending;pending=null;saving=true;lastSave=Date.now();setStatus('Сохранение в аккаунте…');
 let success=false;
 try{const saved=await rpc('smb_save_my_design_theme',{p_theme:value,p_only_if_missing:false},who,gen);if(!current(who,gen))return;if(!valid(saved))throw Error('Цвет не подтверждён');persisted=saved;saveCache(who,saved);if(pending===null){selected=saved;applyTheme();setStatus()}success=true}
 catch(e){if(current(who,gen)){if(pending===null)pending=value;setStatus('Цвет не сохранён. Повторю при восстановлении связи.',true)}}
 finally{if(current(who,gen)){saving=false;updatePanel();if(success&&pending!==null)pump()}}
}
function choose(value,delay=false){
 const theme=normalize(value);if(!identity||currentIdentity()!==identity||!ready||!theme)return;
 if(theme===selected&&pending===theme){if(!delay){clearTimeout(commitTimer);commitTimer=null;pump()}return}if(theme===selected&&persisted===theme&&pending===null&&!saving)return;
 selected=theme;pending=theme;applyTheme();setStatus('Сохранение в аккаунте…');clearTimeout(commitTimer);
 if(delay)commitTimer=setTimeout(()=>{commitTimer=null;pump()},500);else{commitTimer=null;pump()}
}
function setDesignExpanded(expanded){
 if(!designBody||!disclosure)return;
 designBody.hidden=!expanded;disclosure.setAttribute('aria-expanded',String(expanded));
}
function ensurePanel(){
 if(!identity)return;const host=document.getElementById('settingsInterfaceCard')||document.getElementById('siteAccount');if(!host||panel?.isConnected)return;
 panel=make('section','smb-setting-section smb-design-settings');panel.id=PANEL;panel.setAttribute('aria-labelledby','smbDesignTitle');
 disclosure=make('button','smb-setting-row smb-setting-action smb-design-disclosure');disclosure.type='button';disclosure.setAttribute('aria-label','Дизайн');disclosure.setAttribute('aria-controls','smbDesignBody');disclosure.setAttribute('aria-expanded','false');
 const designIcon=make('span','smb-setting-icon');designIcon.setAttribute('aria-hidden','true');designIcon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 0 0 0 18h2a2 2 0 0 0 1.5-3.3 1.5 1.5 0 0 1 1.1-2.5H19A3 3 0 0 0 22 12c0-5-4.3-9-10-9z"/><circle cx="7.5" cy="11" r=".8"/><circle cx="10" cy="7.5" r=".8"/><circle cx="15" cy="7.5" r=".8"/></svg>';
 const titleWrap=make('span','smb-setting-label'),title=make('span','smb-setting-title','Дизайн');title.id='smbDesignTitle';designLabel=make('span','smb-setting-sub','Зелёный');titleWrap.append(title,designLabel);
 const right=make('span','smb-setting-right');designSwatch=make('span','smb-design-current-swatch');designSwatch.setAttribute('aria-hidden','true');const arrow=make('span','smb-setting-chevron-wrap');arrow.innerHTML='<svg class="smb-setting-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg>';right.append(designSwatch,arrow);disclosure.append(designIcon,titleWrap,right);
 designBody=make('div','smb-design-body');designBody.id='smbDesignBody';designBody.hidden=true;designBody.setAttribute('role','region');designBody.setAttribute('aria-labelledby','smbDesignTitle');
 disclosure.onclick=()=>setDesignExpanded(designBody.hidden);panel.append(disclosure,designBody);
 const resetRow=make('div','smb-design-reset-row');resetButton=make('button','smb-design-reset','Сбросить');resetButton.type='button';resetButton.onclick=()=>choose(DEFAULT);resetRow.append(resetButton);designBody.append(resetRow);
 const controls=make('div','smb-design-options');controls.setAttribute('role','group');controls.setAttribute('aria-label','Цвет интерфейса');optionButtons=[];
 for(const p of palettes){const button=make('button','smb-design-option'),sample=make('span','smb-design-swatch');button.type='button';sample.setAttribute('aria-hidden','true');sample.style.backgroundColor=p.swatch;button.append(sample,make('span','smb-design-option-label',p.label));button.onclick=()=>choose(p.id);controls.append(button);optionButtons.push([button,p.id])}
 customRow=make('div','smb-design-custom');const label=make('label','smb-design-custom-label','Свой цвет');colorInput=make('input','smb-design-color');colorInput.type='color';colorInput.id='smbDesignColor';colorInput.setAttribute('aria-label','Выбрать любой цвет');label.htmlFor=colorInput.id;
 colorInput.oninput=()=>choose(colorInput.value,true);colorInput.onchange=()=>choose(colorInput.value);
 hexInput=make('input','smb-design-hex');hexInput.type='text';hexInput.maxLength=7;hexInput.autocomplete='off';hexInput.autocapitalize='characters';hexInput.spellcheck=false;hexInput.setAttribute('aria-label','HEX-код цвета');hexInput.placeholder='#4C7B69';
 function commitHex(){const value=normalize(hexInput.value);if(!value||value[0]!=='#'){setStatus('Введите HEX-цвет, например #4C7B69.',true);return}hexInput.value=value.toUpperCase();choose(value)}
 hexInput.onchange=commitHex;hexInput.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();commitHex();hexInput.blur()}};
 customRow.append(colorInput,label,hexInput);
 statusNode=make('p','smb-design-status');statusNode.setAttribute('role','status');statusNode.hidden=true;
 designBody.append(controls,customRow,make('p','smb-design-hint','Сохраняется в вашем аккаунте и синхронизируется на всех устройствах.'));panel.append(statusNode);
 const menu=document.getElementById('menuOrderSettings');if(menu?.parentElement===host)host.insertBefore(panel,menu);else host.append(panel);updatePanel()
}
function removePanel(){if(panel?.isConnected)panel.remove();panel=disclosure=designBody=designLabel=designSwatch=resetButton=colorInput=hexInput=customRow=statusNode=null;optionButtons=[]}
function sync(state){
 const next=accountIdentity(state);
 if(next!==identity){epoch++;clearTimeout(commitTimer);commitTimer=null;identity=next;selected=next?cacheTheme(next):DEFAULT;persisted=pending=null;ready=loading=saving=false;lastRead=lastSave=0;status='';error=false;if(!next)removePanel();else setDesignExpanded(false);applyTheme();updatePanel()}
 if(!identity)return;ensurePanel();if(location.hash!=='#settings'&&designBody&&!designBody.hidden)setDesignExpanded(false);
 if(!ready&&!loading){readTheme();return}
 if(pending!==null&&!saving&&!loading&&!commitTimer&&Date.now()-lastSave>15000){pump();return}
 if(document.visibilityState!=='hidden'&&pending===null&&!loading&&!saving&&Date.now()-lastRead>45000)readTheme()
}
function onReturn(){if(identity&&currentIdentity()===identity&&!loading&&!saving){if(pending!==null)pump();else if(Date.now()-lastRead>2000)readTheme()}}
window.addEventListener('focus',onReturn);window.addEventListener('online',onReturn);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')onReturn()});
for(const id of ['gameFrame','manualFrame'])document.getElementById(id)?.addEventListener('load',()=>{if(identity!==currentIdentity())return;try{applyTo(document.getElementById(id).contentDocument,identity?selected:DEFAULT)}catch{}});
window.addEventListener('storage',event=>{if(identity&&event.key===storageKey(identity)&&currentIdentity()===identity&&pending===null&&!saving&&!loading){selected=cacheTheme(identity);applyTheme();updatePanel();onReturn()}});
window.smbDesign=Object.freeze({sync});
})();
