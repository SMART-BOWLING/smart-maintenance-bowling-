/* Club inventory catalog. Quantities come from the server-side operations ledger. */
(()=>{
'use strict';
const BASE="https://gntmfiuqvjyfhgjrqxim.supabase.co",KEY="sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd";
const host=document.getElementById('stockHost'),crumbs=document.getElementById('stockCrumbs'),actions=document.getElementById('stockActions');
const icons={
 optimize:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 8v8m2-6c0-1-4-1-4 .5s4 1 4 2.5-4 1.5-4 .5"/>',
 stats:'<path d="M3 19V5m0 14h18M6 14l5-5 4 4 5-7"/>',
 export:'<path d="M6 3h8l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM14 3v5h5M8 12l4 5m0-5-4 5M14 12h3m-3 5h3"/>',
 barcode:'<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3M21 16v3a2 2 0 0 1-2 2h-3M7 8v8m3-8v8m4-8v8m3-8v8"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',
 refresh:'<path d="M20 11a8 8 0 1 0-2.3 6M20 4v7h-7"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 history:'<path d="M3 12a9 9 0 1 1 2.6 6.4M3 12V6m0 6h6m3-4v5l3 2"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
 maximize:'<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
 minimize:'<path d="M9 3v4a2 2 0 0 1-2 2H3M15 3v4a2 2 0 0 0 2 2h4M3 15h4a2 2 0 0 1 2 2v4M21 15h-4a2 2 0 0 0-2 2v4"/>'
};
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);return e};
function icon(name){const e=node('span','eq-icon');e.setAttribute('aria-hidden','true');e.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';return e}
function button(label,kind,fn,cls='smb-header-action eq-tone-search'){const b=node('button',cls);b.type='button';b.setAttribute('aria-label',label);b.title=label;b.append(icon(kind));b.onclick=fn;return b}
function message(title,description){const e=node('div','parts-state');e.append(node('strong','',title));if(description)e.append(node('p','',description));return e}
const centers={skymall:'SKYMALL',blockbuster:'BLOCKBUSTER',ls_kh:'LUCKY STRIKE KH'};
let selectedCenter='',visible=false,identity='',searchOpen=false,query='',items=[],requestId=0,aborter=null,viewer=null,grid=null,selected=null,clubHistory=false,returnToClub=null,listScroll=0,listSearchOpen=false,newPart=null,takeForm=null,stockDeleting=false;
let pendingOrderPart=null,stockOrderOrigin=null,pendingOrderCreation=null,storeMode=false,schemeReturn=null,storeExport=null,stockStats=null,returnToStats=null;
const stockTable=center=>center==='STORE'?'store_parts_stock':'club_parts_stock';
const stockTitle=()=>storeMode?'Магазин':'Запчасти';
let optPage=null,optDialog=null,saleReturn=null,buyerClubs=new Map();
let referencePrices=null,storeCatalogPrices=null;
const canSeePrices=center=>['SKYMALL','BLOCKBUSTER','LUCKY STRIKE KH'].includes(center)&&window.siteAccount?.()?.profile?.owner===true&&window.siteAccount?.()?.profile?.enabled===true;
const priceKey=value=>String(value??'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const usd=value=>'≈ $'+Number(value).toLocaleString('ru-RU',{maximumFractionDigits:2});
const uah=value=>Number(value).toLocaleString('uk-UA',{minimumFractionDigits:0,maximumFractionDigits:2})+' грн';
const storePriceKey=value=>String(value??'').trim().toUpperCase();
async function readStoreCatalogPrices(center,signal){
 if(center!=='STORE')return null;
 try{
  const r=await fetch(new URL('data/ls-store-prices.json',document.baseURI),{signal,cache:'no-store'});
  if(!r.ok)return null;const d=await r.json();
  if(d.currency!=='UAH'||!/^\d{4}-\d{2}-\d{2}$/.test(d.checked_on)||!Array.isArray(d.entries))return null;
  const result=new Map();
  for(const row of d.entries){const key=storePriceKey(row.sku),price=Number(row.price_uah);if(!key||row.price_uah==null||!Number.isFinite(price)||price<=0||!/^https:\/\/ls1\.prom\.ua\/ua\/p\d+[-\w]+\.html$/.test(row.url))continue;
   if(result.has(key)){result.set(key,null);continue}
   result.set(key,{price,source:row.url,checkedOn:d.checked_on});
  }
  return result;
 }catch(e){if(signal?.aborted)throw e;return null}
}
async function readReferencePrices(t,center,signal){
 if(!canSeePrices(center))return null;
 try{const r=await fetch(BASE+'/rest/v1/rpc/stock_reference_prices',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify({p_center:center}),signal,cache:'no-store'});if(!r.ok)return null;const data=await r.json();if(!Array.isArray(data)||!data.length)return null;const result=new Map();for(const row of data){const v=Number(row.unit_usd);if(row.unit_usd!=null&&row.normalized_number&&Number.isFinite(v)&&v>=0)result.set(row.normalized_number,{...row,unit_usd:v})}return result;}catch(e){if(signal?.aborted)throw e;return null}
}
let protectedPhotos=new Map(),photoObserver=null,photoEpoch=0;
let historySort={key:'date',dir:-1},machineFilter=null,dateFilter=null,historyRows=null,historySection=null,historyError=null,sortDialog=null;
function safeImage(value){try{const u=new URL(String(value));return u.protocol==='https:'?u.href:null}catch{return null}}
function closeViewer(){const d=viewer;if(!d)return;viewer=null;if(d.open)d.close();d.remove()}
function showViewer(item,url){
 closeViewer();const d=node('dialog','eq-image-dialog');viewer=d;d.setAttribute('aria-label','Фото запчасти '+item.part_number);
 const bar=node('div','eq-image-toolbar'),group=node('div','eq-image-controls'),area=node('div','eq-image-viewport'),img=node('img');
 bar.append(node('strong','',item.part_number),group);let natural=false;
 const zoom=button('Оригинальный размер','maximize',()=>setNatural(!natural),'eq-image-action'),close=button('Закрыть фото','close',closeViewer,'eq-image-action');
 function setNatural(value){natural=Boolean(value);area.classList.toggle('eq-image-natural',natural);zoom.replaceChildren(icon(natural?'minimize':'maximize'));zoom.setAttribute('aria-label',natural?'Вписать в экран':'Оригинальный размер');zoom.setAttribute('aria-pressed',String(natural));zoom.title=natural?'Вписать в экран':'Оригинальный размер';area.scrollTop=area.scrollLeft=0}
 group.append(zoom,close);setNatural(false);img.alt='Запчасть '+item.part_number;img.referrerPolicy='no-referrer';img.onclick=()=>setNatural(!natural);img.onerror=()=>{area.replaceChildren(message('Фото недоступно',''));zoom.disabled=true};img.src=url;area.append(img);d.append(bar,area);document.body.append(d);
 d.addEventListener('cancel',e=>{e.preventDefault();closeViewer()});d.addEventListener('close',()=>{if(viewer===d){viewer=null;d.remove()}});
 d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeViewer()});d.showModal();
}
function normalize(value){return String(value??'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')}
function resetPrivatePhotos(){photoEpoch++;photoObserver?.disconnect();photoObserver=null;for(const entry of protectedPhotos.values())if(entry.url)URL.revokeObjectURL(entry.url);protectedPhotos.clear()}
function photoKey(item,size){return item.bowling_center+'|'+item.part_id+'|'+(item.created_at||'1')+'|'+size}
async function privatePhoto(item,size='thumb',accessToken=null){
 const key=photoKey(item,size),existing=protectedPhotos.get(key);if(existing)return existing.promise;
 const epoch=photoEpoch,entry={url:null,promise:null};protectedPhotos.set(key,entry);
 entry.promise=(async()=>{try{
  const t=accessToken||await document.getElementById('gameFrame').contentWindow.gameManualToken();if(epoch!==photoEpoch)throw Error('Запрос отменён');
  const params=new URLSearchParams({club:item.bowling_center,part_id:item.part_id,size,v:item.created_at||'1'});
  const r=await fetch(BASE+'/functions/v1/stock-part?'+params,{headers:{apikey:KEY,Authorization:'Bearer '+t},cache:'default'});
  if(!r.ok||!/^image\/(jpeg|png|webp)/i.test(r.headers.get('Content-Type')||''))throw Error('Фото недоступно');
  const blob=await r.blob();if(epoch!==photoEpoch||protectedPhotos.get(key)!==entry)throw Error('Запрос отменён');
  return entry.url=URL.createObjectURL(blob)
 }catch(e){if(protectedPhotos.get(key)===entry)protectedPhotos.delete(key);throw e}})();return entry.promise
}
function showPrivateViewer(item,thumb){
 showViewer(item,thumb);const dialog=viewer;
 privatePhoto(item,'full').then(url=>{if(viewer===dialog){const target=dialog.querySelector('.eq-image-viewport img');if(target){const full=new Image();full.onload=()=>{if(viewer===dialog)target.src=url};full.src=url}}}).catch(()=>{})
}
const inlineIcon=path=>'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
const cube=inlineIcon('<path d="m12 3 9 5-9 5-9-5 9-5zM3 8v8l9 5 9-5V8M12 13v8"/>');
function stockAction(label,positive,item){
 const b=node('button','stock-operation '+(positive?'stock-add':'stock-take'));b.type='button';b.disabled=!positive&&!(Number(item.stock_quantity)>0);const permission=(item.bowling_center==='STORE'?'store':'stock')+(positive?'.receive':'.take');b.dataset.stockPermission=permission;b.classList.toggle('profile-action-hidden',!!window.siteCan&&!window.siteCan(permission));b.setAttribute('aria-label',positive?'Добавить запчасть':item.bowling_center==='STORE'?'Продать запчасть':'Взять запчасть');
 b.title=positive?'Добавить запчасть':b.disabled?'Нет в наличии':item.bowling_center==='STORE'?'Продать запчасть':'Взять запчасть';b.onclick=()=>openTake(item,positive);b.append(node('span','',label.toUpperCase()));return b
}
function openPartScheme(item,detail){if(!visible||!identity||stockDeleting)return;const orderOrigin=detail&&hasOrderOrigin()?{...stockOrderOrigin}:null,clubOrigin=detail&&returnToClub?{sort:{...returnToClub.sort},machine:returnToClub.machine,date:returnToClub.date,scrollTop:returnToClub.scrollTop,scrollLeft:returnToClub.scrollLeft,refresh:true}:null;const origin={identity,source:storeMode?'store':'stock',partId:String(item.part_id),partNumber:String(item.part_number),detail:!!detail,query,searchOpen:detail?listSearchOpen:searchOpen,listScroll:detail?listScroll:host.scrollTop,detailScroll:detail?host.scrollTop:0,historyScrollX:detail?(historySection?.querySelector('.stock-history-scroll')?.scrollLeft||0):0,historySort:{...historySort},machineFilter,dateFilter,orderOrigin,clubOrigin,statsOrigin:detail&&hasStatsOrigin()?{...returnToStats,settings:{...returnToStats.settings}}:null};if(!window.siteOpenManualFromStock?.(origin))window.alert('Выберите боулинг-центр в настройках')}

/* Shared buyer selection for both sale forms. Directory stays governed by its existing read permissions. */
function buyerPhone(raw){
 const v=String(raw||'').trim().normalize('NFKC'),ua=window.smbDirectory?.phoneKey(v);
 if(ua)return '+'+ua;
 return /^\+[1-9][\d\s().-]+$/.test(v)&&/^\d{7,15}$/.test(v.replace(/\D/g,''))&&!v.startsWith('+380')?'+'+v.replace(/\D/g,''):'';
}
async function historyBuyerClubs(t,center,signal){if(!['STORE','SKYMALL'].includes(center)||!window.siteCan?.('bowling-centers.read'))return [];try{return await fetchRows(t,'smb_bowling_directory',{select:'id,name,city,address',order:'name.asc,id.asc'},signal)}catch(e){if(signal.aborted)throw e;return []}}
function buyerLabel(r){const n=String(r.name||'').trim(),a=String(r.address||r.city||'').trim();return (n+(a?' · '+a:'')).slice(0,160)}
async function saleDirectory(t,signal){
 if(window.siteCan&&!window.siteCan('bowling-centers.read')&&!window.siteAccount?.()?.profile?.owner)return [];
 return fetchRows(t,'smb_bowling_directory',{select:'id,name,city,address,public_phone,contacts,is_open',order:'name.asc,id.asc'},signal)
}
function buyerPicker(input,field,onChange){
 const results=node('div','store-customer-suggestions'),note=node('small','store-customer-note');results.hidden=true;
 input.type='text';input.maxLength=160;input.autocomplete='off';input.placeholder='Боулинг или номер телефона';
 field.append(results,note);
 let directory=[],remembered=[],chosen=null,ready=false,open=false,busy=false;
 const hits=()=>{const raw=input.value.trim();if(!raw)return [];return directory.filter(r=>window.smbDirectory?.matches(r,raw))};
 const legacy=()=>{const raw=input.value.trim().toLocaleLowerCase(),phone=buyerPhone(input.value);return remembered.filter(o=>o.label&&(String(o.label).toLocaleLowerCase().includes(raw)||(phone&&buyerPhone(o.label)===phone)))};
 function value(){if(!ready)return '';if(chosen)return chosen.label;const raw=input.value.trim(),p=buyerPhone(raw),found=hits();if(p&&found.length===1)return buyerLabel(found[0]);if(found.length)return '';if(p)return p;return remembered.find(o=>String(o.label).toLocaleLowerCase()===raw.toLocaleLowerCase())?.label||''}
 function draw(){
  results.replaceChildren();const raw=input.value.trim(),found=chosen?[]:hits(),phone=buyerPhone(raw),val=value();note.textContent=!ready?'':chosen?'Выбран: '+chosen.label:phone&&found.length===1?'Боулинг найден: '+buyerLabel(found[0]):found.length?'Выберите нужный боулинг.':phone?'Боулинг не найден. Продажа по номеру '+phone:raw&&val?'Выбран сохранённый покупатель.':raw?'Выберите боулинг или введите полный номер телефона.':'';
  if(!open||!ready||busy||chosen){results.hidden=true;return}
  const used=new Set();
  function option(label,detail,choose){const b=node('button','store-customer-option');b.type='button';b.append(node('strong','',label));if(detail)b.append(node('small','',detail));b.onpointerdown=e=>e.preventDefault();b.onclick=()=>{chosen=choose;input.value=choose.label;open=false;draw();onChange()};results.append(b)}
  for(const r of found.slice(0,25)){const label=buyerLabel(r);used.add(label.toLocaleLowerCase());option(r.name,r.address||r.city||'',{label,id:r.id})}
  if(!found.length)for(const o of legacy().slice(0,15)){const label=String(o.label);if(used.has(label.toLocaleLowerCase())||directory.some(r=>buyerLabel(r).toLocaleLowerCase()===label.toLocaleLowerCase()))continue;option(label,'Сохранённый покупатель',{label})}
  results.hidden=!results.children.length;
 }
 input.onfocus=()=>{open=true;draw()};input.onblur=()=>setTimeout(()=>{if(!field.contains(document.activeElement)){open=false;draw()}},120);
 input.oninput=()=>{chosen=null;open=true;draw();onChange()};input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(value()){open=false;draw();input.blur()}}};
 return {load(rows,old=[]){directory=rows;remembered=old;ready=true;input.disabled=busy;draw();onChange()},value,draw,busy(v){busy=v;input.disabled=v||!ready;if(v)open=false;draw()}};
}
/* SKYMALL linked optimization selection. The original inventory is the source of truth. */
const optAllowed=()=>!storeMode&&selectedCenter==='SKYMALL'&&canSeePrices('SKYMALL')&&(!window.siteCan||window.siteCan('stock.read'));
const optChange=()=>optAllowed()&&(!window.siteCan||window.siteCan('stock.take'));
const optMoney=(v,unit=false)=>v==null?'—':'$'+Number(v).toLocaleString('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2});
async function optRpc(action,values={},signal){
 if(!optAllowed())throw Error('Нет доступа к оптимизации склада.');
 const who=identity,t=await document.getElementById('gameFrame').contentWindow.gameManualToken();
 if(!t||who!==identity||!optAllowed())throw Error('Войдите в аккаунт заново.');
 const res=await fetch(BASE+'/rest/v1/rpc/stock_optimization',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify({p_action:action,...values}),signal,cache:'no-store'});
 const data=await res.json().catch(()=>null);if(!res.ok)throw Error(data?.message||'Не удалось выполнить операцию.');if(!Array.isArray(data))throw Error('Список недоступен.');return data;
}
function optBtn(label,cls,fn){const b=node('button',cls,label);b.type='button';b.onclick=fn;return b}
function optAdd(item){const b=optBtn('В ОПТИМИЗАЦИЮ','stock-operation stock-opt-add',e=>{e.stopPropagation();optEditor(item,'set')});b.disabled=!(Number(item.stock_quantity)>0);return b}
function closeOptDialog(force=false){const d=optDialog;if(!d||d.busy&&!force)return;optDialog=null;d.controller.abort();if(d.el.open)d.el.close();d.el.remove()}
function disposeOpt(){if(storeExport?.optimization)disposeStoreExport();closeOptDialog(true);if(optPage?.loading)matte(false);optPage?.controller?.abort();optPage=null}
function openOpt(){
 if(!visible||!grid||!optAllowed()||selected||takeForm||newPart||stockStats||storeExport||clubHistory)return;
 cancel();photoObserver?.disconnect();photoObserver=null;closeViewer();optPage={identity,scroll:host.scrollTop,searchOpen,rows:null,error:'',loading:false,controller:null};searchOpen=false;grid=null;loadOpt()
}
async function loadOpt(){
 const s=optPage;if(!s||s.loading||storeExport?.optimization||!optAllowed())return;s.controller?.abort();s.controller=new AbortController();s.loading=true;s.error='';matte(true);renderOpt();
 try{const rows=await optRpc('list',{},s.controller.signal);if(optPage===s&&!s.controller.signal.aborted)s.rows=rows}catch(e){if(optPage===s&&!s.controller.signal.aborted)s.error=e.message}
 finally{if(optPage===s&&!s.controller.signal.aborted){s.loading=false;matte(false);renderOpt();if(s.restoreScroll!=null){host.scrollTop=s.restoreScroll;delete s.restoreScroll}}}
}
function closeOpt(){if(!optPage||optDialog?.busy)return;const s=optPage,who=identity;disposeOpt();searchOpen=s.searchOpen;const pending=load();pending?.then(()=>{if(visible&&identity===who&&grid)host.scrollTop=s.scroll})}
function optMetric(label,value,cls='stock-opt-metric'){const e=node('div',cls);e.append(node('small','',label),node('strong','',value));return e}
function optPhoto(row){
 const item=items.find(x=>x.part_id===row.part_id&&x.bowling_center==='SKYMALL');
 const b=node('button','stock-preview stock-opt-photo');b.type='button';b.setAttribute('aria-label','Открыть фото запчасти '+row.part_number);
 function missing(){b.classList.remove('smb-photo-pending');b.replaceChildren();const p=node('span','stock-image-missing');p.innerHTML=inlineIcon('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>');p.append(node('span','','Фото пока недоступно'));b.append(p);b.disabled=true}
 function display(url,own=false){const img=node('img');img.alt='Запчасть '+row.part_number;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.onload=()=>b.classList.remove('smb-photo-pending');img.onerror=missing;b.replaceChildren(img);b.classList.add('smb-photo-pending');img.src=url;b.onclick=()=>own?showPrivateViewer(item,url):showViewer(item,url)}
 if(!item){missing();return b}
 if(item.has_own_photo){b.classList.add('smb-photo-pending');privatePhoto(item).then(url=>{if(b.isConnected)display(url,true)}).catch(()=>{if(b.isConnected)missing()});return b}
 const url=safeImage(item.image_url||item.library_image);if(url)display(url);else missing();return b;
}
function renderOpt(){
 const s=optPage;if(!s)return;header(s.loading);const wrap=node('div','stock-wrap stock-opt-wrap');if(s.error)wrap.append(node('p','stock-entry-status',s.error));
 if(!s.rows){host.replaceChildren(wrap);return}
 const rows=s.rows,qty=rows.reduce((n,r)=>n+Number(r.quantity),0),known=rows.filter(r=>r.unit_usd!=null),total=known.reduce((n,r)=>n+Number(r.quantity)*Number(r.unit_usd),0);
 const sum=node('section','stock-opt-summary');sum.append(optMetric('Позиций',rows.length),optMetric('Количество',qty+' шт.'),optMetric('Общая сумма',optMoney(total)+(known.length<rows.length?' + ?':'')));wrap.append(sum);
 if(!rows.length)wrap.append(message('Список пуст','Добавьте запчасти из основного склада.'));
 const list=node('div','stock-opt-grid');
 for(const r of rows){
  const c=node('article','stock-opt-card'),top=node('div','stock-opt-row');const copy=window.smbPartCardTools?.copy(r.part_number);if(copy)top.append(copy);const quantity=node('span','stock-quantity');quantity.title='В оптимизации: '+r.quantity;quantity.setAttribute('aria-label',quantity.title);quantity.innerHTML=cube;quantity.append(node('strong','',String(r.quantity)));top.append(node('strong','stock-number',r.part_number),quantity);c.append(top);
  const body=node('div','stock-opt-card-body'),price=node('div','stock-opt-prices');price.append(optMetric('Цена за шт.',optMoney(r.unit_usd,true)),optMetric('Сумма',r.unit_usd==null?'—':optMoney(Number(r.unit_usd)*Number(r.quantity))));body.append(optPhoto(r),price);c.append(body);
  if(optChange()){const buttons=node('div','stock-opt-ops');buttons.append(optBtn('ИЗМЕНИТЬ','stock-operation stock-opt-add',()=>optEditor(r,'set')),optBtn('ПРОДАТЬ','stock-operation stock-take',()=>optEditor(r,'take')),button('Убрать из оптимизации','trash',()=>optEditor(r,'remove'),'stock-opt-remove eq-tone-delete'));c.append(buttons)}
  list.append(c)
 }
 wrap.append(list);host.replaceChildren(wrap);
}
function optQuantityControl(input,max,busy,changed){
 const control=node('div','stock-qty-control'),minus=node('button','stock-qty-step stock-qty-minus'),plus=node('button','stock-qty-step stock-qty-plus');
 minus.type=plus.type='button';minus.setAttribute('aria-label','Уменьшить количество');plus.setAttribute('aria-label','Увеличить количество');
 minus.innerHTML=inlineIcon('<path d="M5 12h14"/>');plus.innerHTML=inlineIcon('<path d="M12 5v14M5 12h14"/>');control.append(input,minus,plus);
 function valid(){const n=Number(input.value);return /^\d+$/.test(input.value)&&Number.isSafeInteger(n)&&n>=1&&n<=max}
 function sync(){const n=Number(input.value),locked=busy();input.disabled=locked;minus.disabled=locked||!valid()||n<=1;plus.disabled=locked||max<1||Number.isFinite(n)&&n>=max}
 function update(){sync();changed()}
 function step(delta){if(busy()||max<1)return;const n=/^\d+$/.test(input.value)?Number(input.value):0;input.value=String(Math.max(1,Math.min(max,n+delta)));update()}
 minus.onclick=()=>step(-1);plus.onclick=()=>step(1);input.oninput=update;sync();return {control,sync,valid};
}
async function optEditor(item,action){
 if(!optChange()||optDialog||!item?.part_id)return;
 const el=node('dialog','stock-opt-dialog'),form=node('form','stock-opt-form'),status=node('p','stock-entry-status');el.setAttribute('aria-busy','true');
 const d={el,who:identity,controller:new AbortController(),busy:false};optDialog=d;document.body.append(el);el.append(form);
 form.append(node('strong','stock-opt-title',action==='take'?'Продажа из оптимизации':action==='remove'?'Убрать из оптимизации':'В оптимизацию'),node('strong','stock-opt-title',item.part_number),status);el.showModal();el.addEventListener('cancel',e=>{e.preventDefault();closeOptDialog()});
 const still=()=>optDialog===d&&d.who===identity&&optChange();
 try{
  const rows=await optRpc('list',{},d.controller.signal);if(!still())return;
  const existing=rows.find(r=>r.part_id===item.part_id),stock=Number(existing?.stock_quantity??item.stock_quantity);
  if(action!=='set'&&!existing)throw Error('Позиции больше нет в оптимизации.');if(!Number.isSafeInteger(stock)||stock<0)throw Error('Остаток недоступен.');
  status.textContent='';const put=e=>form.insertBefore(e,status),field=(label,input)=>{const f=node('label','stock-entry-field',label);f.append(input);put(f)};
  put(node('p','stock-opt-hint',action==='take'?'В оптимизации: '+existing.quantity+' шт.':'На основном складе: '+stock+' шт.'));
  let qty,price,buyer=null,qtyControl=null,quantityChanged=()=>{};const max=action==='take'?Math.min(stock,Number(existing.quantity)):stock;
  if(action!=='remove'){qty=node('input');qty.type='number';qty.inputMode='numeric';qty.min='1';qty.step='1';qty.max=String(max);qty.required=true;qty.value=String(action==='take'?1:(existing?.quantity??1));qty.id='optQuantity';qtyControl=optQuantityControl(qty,max,()=>d.busy,()=>quantityChanged());const qField=node('div','stock-entry-field'),qLabel=node('label','','Количество, шт.');qLabel.htmlFor=qty.id;qField.append(qLabel,qtyControl.control);put(qField);
   if(action==='set'){price=node('input');price.type='text';price.inputMode='decimal';price.value=existing?.unit_usd==null?'':String(Number(existing.unit_usd));price.placeholder='Не указана';field('Цена за штуку, $',price)}
  }
  if(action==='take'){
   const bf=node('div','stock-entry-field'),lbl=node('label','','Покупатель'),input=node('input');input.id='optBuyer';lbl.htmlFor=input.id;bf.append(lbl,input);put(bf);
   buyer=buyerPicker(input,bf,()=>{if(still())refreshSale()});
   const total=node('strong','stock-opt-hint');put(total);
   function showTotal(){total.textContent=existing.unit_usd==null?'Цена не указана':'Сумма: '+optMoney(Number(existing.unit_usd)*Math.max(0,Number(qty.value)||0))}
   quantityChanged=showTotal;showTotal();
  }
  put(node('small','stock-opt-hint',action==='take'?'Уменьшится остаток на основном складе и в оптимизации.':'Основной остаток не изменится.'));
  const footer=node('div','stock-opt-dialog-actions'),cancel=optBtn('Отмена','stock-opt-cancel',()=>closeOptDialog()),save=node('button',action==='remove'?'stock-opt-danger':'stock-entry-save',action==='take'?'Продать':action==='remove'?'Убрать':'Сохранить');save.type='submit';footer.append(cancel,save);form.append(footer);
  function refreshSale(){save.disabled=d.busy||(qtyControl&&!qtyControl.valid())||!!(buyer&&!buyer.value());qtyControl?.sync()}
  const previousQtyChanged=quantityChanged;quantityChanged=()=>{previousQtyChanged();refreshSale()};refreshSale();
  if(buyer){save.disabled=true;const t=await document.getElementById('gameFrame').contentWindow.gameManualToken();const directory=await saleDirectory(t,d.controller.signal);if(!still())return;buyer.load(directory);refreshSale()}
  el.setAttribute('aria-busy','false');const request=crypto.randomUUID();
  form.onsubmit=async e=>{e.preventDefault();if(!still()||d.busy)return;
   const q=action==='remove'?0:Number(qty.value),raw=String(price?.value??'').trim().replace(',','.'),unit=raw===''?null:Number(raw);
   if(action!=='remove'&&(!Number.isSafeInteger(q)||q<1||q>max)){status.textContent='Введите количество от 1 до '+max;return}
   if(raw&&(!/^\d{1,8}(?:\.\d{1,6})?$/.test(raw)||!Number.isFinite(unit)||unit<0||unit>=100000000)){status.textContent='Проверьте цену за штуку (до 6 знаков после запятой).';return}
   const customer=buyer?.value();if(action==='take'&&!customer){status.textContent='Выберите боулинг или введите номер телефона.';return}
   d.busy=true;el.setAttribute('aria-busy','true');cancel.disabled=save.disabled=true;qtyControl?.sync();if(price)price.disabled=true;buyer?.busy(true);status.textContent='';
   try{const result=await optRpc(action==='take'?'take':'set',{p_part_id:item.part_id,p_quantity:q,p_unit_usd:unit,p_request:action==='take'?request:null,...(action==='take'?{p_buyer:customer}:{})},d.controller.signal);if(!still())return;if(optPage){optPage.rows=result;optPage.error='';renderOpt()}d.busy=false;closeOptDialog()}
   catch(err){if(still()){status.textContent=err.message;d.busy=false;el.setAttribute('aria-busy','false');save.disabled=cancel.disabled=false;if(price)price.disabled=false;buyer?.busy(false);refreshSale()}}
  }
 }catch(e){if(still()){el.setAttribute('aria-busy','false');status.textContent=e.message;form.append(optBtn('Закрыть','stock-opt-cancel',()=>closeOptDialog()))}}
}

function card(item,detail=false,eager=false){
 const article=node('article','stock-card'+(detail?' stock-card-detail':' stock-card-compact')),head=node('div','stock-card-head'),details=node(detail?'span':'button','stock-card-details');if(!detail){details.type='button';details.setAttribute('aria-label','Открыть запчасть '+item.part_number);details.onclick=e=>{e.stopPropagation();openDetail(item)};head.onclick=()=>openDetail(item)}
 details.append(node('strong','stock-number',item.part_number));let priceBadge=null;
 if(item.bowling_center==='STORE'){
  const p=storeCatalogPrices?.get(storePriceKey(item.part_number));
  const badge=node(p?'a':'span','stock-price-badge'+(p?'':' stock-price-unknown'),p?uah(p.price):'—');
  badge.title=p?'Цена LS · проверено '+p.checkedOn.split('-').reverse().join('.'):'Нет однозначно подтверждённой цены LS';badge.setAttribute('aria-label',badge.title+(p?' · '+uah(p.price):''));
  if(p){badge.href=p.source;badge.target='_blank';badge.rel='noopener noreferrer';badge.style.textDecoration='none';badge.onclick=e=>e.stopPropagation()}
  priceBadge=badge;
 }else if(referencePrices&&canSeePrices(item.bowling_center)){const p=referencePrices.get(priceKey(item.part_number)),badge=node('span','stock-price-badge'+(p?'':' stock-price-unknown'),p?usd(p.unit_usd):'—');badge.title=p?'Оценка за 1 шт. · Bowling Vision'+(p.source_kind==='analog'?' · аналог '+p.supplier_sku:'')+' · '+p.quoted_on:'Нет подтверждённой цены';badge.setAttribute('aria-label',badge.title+(p?' · '+usd(p.unit_usd):''));priceBadge=badge}
 const copy=window.smbPartCardTools.copy(item.part_number),scheme=window.smbPartCardTools.scheme(()=>openPartScheme(item,detail));
 const quantity=node('span','stock-quantity'),stock=Number(item.stock_quantity);const known=item.stock_quantity!==null&&item.stock_quantity!==undefined&&Number.isSafeInteger(stock);quantity.title=known?'В наличии: '+stock:'Остаток недоступен';quantity.setAttribute('aria-label',quantity.title);quantity.innerHTML=cube;quantity.append(node('strong','',known?String(stock):'—'));head.append(copy,details);if(priceBadge)head.append(priceBadge);if(storeMode)head.append(quantity,scheme);else head.append(scheme,quantity);
 const preview=node('button','stock-preview'),url=safeImage(item.image_url||item.library_image);preview.type='button';preview.setAttribute('aria-label',(detail?'Открыть фото запчасти ':'Открыть запчасть ')+item.part_number);if(!detail)preview.onclick=()=>openDetail(item);
 function missing(){preview.classList.remove('smb-photo-pending');preview.replaceChildren();const placeholder=node('span','stock-image-missing');placeholder.innerHTML=inlineIcon('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>');placeholder.append(node('span','','Фото пока недоступно'));preview.append(placeholder);preview.disabled=detail}
 if(item.has_own_photo){
  preview.classList.add('smb-photo-pending');const begin=async()=>{try{const privateUrl=await privatePhoto(item);if(!preview.isConnected)return;const img=node('img');img.alt='Запчасть '+item.part_number;img.onload=()=>preview.classList.remove('smb-photo-pending');img.onerror=missing;preview.replaceChildren(img);img.src=privateUrl;if(detail)preview.onclick=()=>showPrivateViewer(item,privateUrl)}catch{if(preview.isConnected)missing()}};
  if(detail||eager||!('IntersectionObserver' in window))begin();else{if(!photoObserver)photoObserver=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){photoObserver.unobserve(entry.target);entry.target._stockPhoto?.()}},{root:host,rootMargin:'180px'});preview._stockPhoto=begin;photoObserver.observe(preview)}
 }else if(!url)missing();else{
  const img=node('img');img.alt='Запчасть '+item.part_number;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
  const thumb=/^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(url)?url.replace('/image/upload/','/image/upload/c_limit,w_640,q_auto,f_auto/'):(()=>{const u=new URL(url);if(u.hostname==='drive.google.com'&&u.pathname==='/thumbnail'){u.searchParams.set('sz','w640');return u.href}return url})();
  let triedOriginal=thumb===url;preview.classList.add('smb-photo-pending');img.onload=()=>preview.classList.remove('smb-photo-pending');
  img.onerror=()=>{if(!triedOriginal){triedOriginal=true;img.src=url;return}missing()};preview.append(img);img.src=thumb;if(detail)preview.onclick=()=>showViewer(item,url);
 }
 const operations=node('div','stock-operations');operations.append(stockAction('Добавить',true,item),stockAction(item.bowling_center==='STORE'?'Продать':'Взять',false,item));
 article.append(head,preview,operations);if(detail&&optChange()){const a=optAdd(item);a.classList.add('stock-opt-detail-action');article.append(a)}return article;
}
function draw(){
 if(!grid)return;photoObserver?.disconnect();photoObserver=null;grid.replaceChildren();const text=normalize(query),filtered=items.filter(x=>!text||normalize(x.part_number).includes(text));if(!filtered.length){grid.append(message(text?'Ничего не найдено':'Запчастей пока нет',text?'Проверьте номер запчасти.':''));return}
 const frag=document.createDocumentFragment();filtered.forEach((item,i)=>frag.append(card(item,false,i<2)));grid.append(frag);
}
function hasOrderOrigin(){return Boolean(stockOrderOrigin&&stockOrderOrigin.identity===identity&&selected&&String(selected.part_id)===stockOrderOrigin.partId)}
function returnToOrder(mode='detail'){
 if(stockDeleting||takeForm?.busy||!hasOrderOrigin())return;
 if(takeForm?.dirty&&!window.confirm('Закрыть форму без сохранения?'))return;
 window.smbOrders?.returnFromStock(stockOrderOrigin,mode);
}
function orderOriginCrumbs(taking=false){
 if(!hasOrderOrigin())return false;
 crumbs.classList.add('order-origin-crumbs');
 const sep=()=>{const n=node('span','eq-crumb-sep','›');n.setAttribute('aria-hidden','true');return n};
 const root=node('button','eq-crumb-link order-origin-root','Заказ запчастей');root.type='button';root.title='Вернуться к списку заказов';root.disabled=stockDeleting||!!takeForm?.busy;root.onclick=()=>returnToOrder('list');
 const order=node('button','eq-crumb-link order-origin-number',stockOrderOrigin.partNumber||selected.part_number);order.type='button';order.title='Вернуться к заказу '+order.textContent;order.disabled=root.disabled;order.onclick=()=>returnToOrder('detail');
 crumbs.append(root,sep(),order,sep());
 const part=node(taking?'button':'span',taking?'eq-crumb-link order-origin-part':'eq-crumb-current order-origin-part','Запчасть');
 if(taking){part.type='button';part.disabled=root.disabled;part.onclick=()=>closeTake(false);const current=node('span','eq-crumb-current',takeForm.receipt?'Добавить':'Взять');current.setAttribute('aria-current','page');crumbs.append(part,sep(),current)}
 else{part.setAttribute('aria-current','page');crumbs.append(part)}
 return true
}

// Shared stock catalog export: no buyer data or inventory writes.
const mayExportStore=()=>storeMode&&(!window.siteCan||window.siteCan('store.read'));
function disposeStoreExport(){const st=storeExport;storeExport=null;if(!st)return;st.controller?.abort();if(st.url)URL.revokeObjectURL(st.url)}
function openStoreExport(){if(!visible||!identity||!grid||!mayExportStore()||selected||clubHistory||newPart||takeForm)return;
 listScroll=host.scrollTop;listSearchOpen=searchOpen;searchOpen=false;photoObserver?.disconnect();photoObserver=null;grid=null;storeExport={identity,withPhotos:true,busy:false,url:null,rows:items.length,progress:'',error:'',photoCount:null};renderStoreExport();host.scrollTop=0
}
function openOptExport(){if(!visible||!optAllowed()||!optPage||optPage.loading||optDialog||storeExport||!optPage.rows?.length)return;storeExport={identity,optimization:true,scroll:host.scrollTop,withPhotos:true,busy:false,url:null,rows:optPage.rows.length,progress:'',error:'',photoCount:null};renderStoreExport();host.scrollTop=0}
function closeStoreExport(){if(!storeExport)return;const st=storeExport;disposeStoreExport();if(st.optimization){renderOpt();host.scrollTop=st.scroll;return}searchOpen=listSearchOpen;const wrap=node('div','stock-wrap');grid=node('div','stock-grid');wrap.append(grid);host.replaceChildren(wrap);header();draw();host.scrollTop=listScroll}
function renderStoreExport(){
 const st=storeExport;if(!st)return;header();const wrap=node('div','stock-export-wrap'),card=node('section','smb-analytics-card stock-export-card');
 card.append(node('h2','smb-analytics-title','Экспорт в Excel'));const metrics=node('div','smb-analytics-kpis');const m=node('div','smb-analytics-kpi');m.append(node('small','','Позиций'),node('strong','',String(st.rows)));metrics.append(m);card.append(metrics);
 const choice=node('label','stock-export-choice'),description=node('div');description.append(node('strong','','Включить фотографии'));const input=node('input');input.type='checkbox';input.checked=st.withPhotos;input.disabled=st.busy;input.setAttribute('aria-label','Включить фотографии');input.onchange=()=>{if(st.busy||storeExport!==st)return;st.withPhotos=input.checked;if(st.url)URL.revokeObjectURL(st.url);st.url=null;st.error=st.progress='';st.photoCount=null;renderStoreExport()};choice.append(description,input);card.append(choice);
 if(st.progress)card.append(node('p','stock-export-progress',st.progress));if(st.error)card.append(node('p','stock-export-error',st.error));
 if(st.url){const link=node('a','stock-entry-save stock-export-download','Скачать Excel');link.href=st.url;link.download=st.filename;card.append(link);if(st.photoCount!==null)card.append(node('p','smb-analytics-note','Встроено фото: '+st.photoCount+' из '+st.rows+'. Для отсутствующих фотографий указана причина.'))}
 else{const make=node('button','stock-entry-save','Сформировать Excel');make.type='button';make.disabled=st.busy||!st.rows;make.onclick=prepareStoreExport;card.append(make)}wrap.append(card);host.replaceChildren(wrap)
}
async function prepareStoreExport(){
 const st=storeExport,allowed=()=>st?.optimization?optAllowed()&&!!optPage:mayExportStore();if(!st||st.busy||!allowed()||!window.smbStoreExport)return;
 st.busy=true;st.error='';st.progress='Получение актуального остатка…';st.controller=new AbortController();const signal=st.controller.signal,valid=()=>visible&&allowed()&&storeExport===st&&identity===st.identity&&!signal.aborted;
 renderStoreExport();
 try{const t=await document.getElementById('gameFrame').contentWindow.gameManualToken();if(!t||!valid())throw Error('Войдите в аккаунт заново.');
  let fresh;
  if(st.optimization){
   const allocations=await optRpc('list',{},signal);if(!valid())return;
   const inventory=st.withPhotos?await fetchRows(t,'club_parts_stock',{select:'part_id,part_number,bowling_center,image_url,stock_quantity,has_own_photo,created_at',bowling_center:'eq.SKYMALL',order:'part_number.asc,part_id.asc'},signal):[];
   const byId=new Map(inventory.map(r=>[r.part_id,r]));fresh=allocations.map(r=>({...byId.get(r.part_id),...r,bowling_center:'SKYMALL',stock_quantity:r.quantity}));if(!valid())return;optPage.rows=allocations;
  }else fresh=(await fetchRows(t,'store_parts_stock',{select:'part_id,part_number,bowling_center,image_url,stock_quantity,has_own_photo,created_at',bowling_center:'eq.STORE',order:'part_number.asc,part_id.asc'},signal)).filter(r=>r.bowling_center==='STORE'&&r.part_number);
  if(!valid())return;if(!fresh.length)throw Error(st.optimization?'Оптимизация склада пока пуста':'Магазин пока пуст');
  st.rows=fresh.length;const photos=Array(fresh.length).fill(null);let done=0,photoCount=0,cursor=0;
  if(st.withPhotos){
   const fallback=new Map(items.filter(r=>r.library_image).map(r=>[String(r.part_number),safeImage(r.library_image)]));
   if(fresh.some(r=>!r.has_own_photo&&!safeImage(r.image_url)&&!fallback.get(String(r.part_number)))){try{const lib=await fetchRows(t,'parts_library',{select:'part_number,image_url',order:'part_number.asc'},signal);for(const r of lib)fallback.set(String(r.part_number),safeImage(r.image_url))}catch(e){if(signal.aborted)throw e}}
   st.progress='Фотографии: 0 из '+fresh.length;renderStoreExport();
   async function work(){while(valid()){const i=cursor++;if(i>=fresh.length)return;const r=fresh[i];try{
    let url=r.has_own_photo?await privatePhoto(r,'thumb',t):safeImage(r.image_url)||fallback.get(String(r.part_number));
    if(url&&!r.has_own_photo&&/^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(url)){const thumb=url.replace('/image/upload/','/image/upload/c_limit,w_320,h_240,q_auto,f_jpg/');try{photos[i]=await window.smbStoreExport.jpeg(thumb,signal)}catch{photos[i]=await window.smbStoreExport.jpeg(url,signal)}}else photos[i]=await window.smbStoreExport.jpeg(url,signal);
    if(photos[i]?.status==='ok')photoCount++
   }catch(e){if(!valid())return;photos[i]={status:'unavailable'}}
   if(!valid())return;done++;if(done===fresh.length||done%4===0){st.progress='Фотографии: '+done+' из '+fresh.length;renderStoreExport()}}}
   await Promise.all(Array.from({length:Math.min(4,fresh.length)},work));if(!valid())return;st.photoCount=photoCount
  }
  st.progress='Формирование файла…';renderStoreExport();const d=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const bytes=window.smbStoreExport.build(fresh,{withPhotos:st.withPhotos,photos,day:d,optimization:!!st.optimization});if(!valid())return;st.url=URL.createObjectURL(new Blob([bytes],{type:window.smbStoreExport.MIME}));st.filename=(st.optimization?'СКЛАД КИЕВ':'СКЛАД ХАРЬКОВ')+'.xlsx';st.progress='Файл готов'
 }catch(e){if(valid()){st.progress='';st.error=e.message||'Не удалось сформировать Excel'}}finally{if(valid()){st.busy=false;renderStoreExport()}}
}

const canStockStats=()=>!window.siteCan||(window.siteCan((storeMode?'store':'stock')+'.read')&&window.siteCan((storeMode?'store':'stock')+'.analytics'));
function openStockStats(){if(!visible||!identity||!grid||!canStockStats()||selected||clubHistory||newPart||takeForm)return;
 listScroll=host.scrollTop;listSearchOpen=searchOpen;searchOpen=false;photoObserver?.disconnect();photoObserver=null;grid=null;stockStats={identity,center:selectedCenter,settings:{},loading:false,ledger:null,inventory:null,error:''};loadStockStats();host.scrollTop=0
}
function openStatsPart(row){
 const st=stockStats;if(!visible||!st||st.loading||!canStockStats()||st.identity!==identity||st.center!==selectedCenter||!row?.id)return;
 const item=items.find(p=>String(p.part_id)===String(row.id)&&p.bowling_center===selectedCenter)||st.inventory.find(p=>String(p.part_id)===String(row.id)&&p.bowling_center===selectedCenter)||{part_id:row.id,part_number:row.label,bowling_center:selectedCenter,stock_quantity:row.remaining};
 returnToStats={identity,center:selectedCenter,settings:{...st.settings},scrollTop:host.scrollTop};stockStats=null;stockOrderOrigin=null;returnToClub=null;openDetail(item,true);
}
function hasStatsOrigin(){return !!(returnToStats&&canStockStats()&&returnToStats.identity===identity&&returnToStats.center===selectedCenter)}
function returnFromStatsPart(){
 if(stockDeleting||!hasStatsOrigin())return;
 if(takeForm?.busy||takeForm?.dirty&&!window.confirm('Закрыть форму без сохранения?'))return;
 disposeTake();cancel();closeHistoryMenu();closeViewer();historySection=null;historyRows=null;historyError=null;selected=null;clubHistory=false;returnToClub=null;grid=null;searchOpen=false;
 const saved=returnToStats;returnToStats=null;stockStats={identity,center:selectedCenter,settings:{...saved.settings},loading:false,ledger:null,inventory:null,error:'',restoreScroll:saved.scrollTop};loadStockStats();
}
function statsOriginCrumbs(taking=false){
 if(!hasStatsOrigin())return false;
 const sep=()=>node('span','eq-crumb-sep','›'),root=node('button','eq-crumb-link',stockTitle()),stats=node('button','eq-crumb-link','Статистика');root.type=stats.type='button';root.disabled=stats.disabled=stockDeleting||!!takeForm?.busy;
 root.onclick=()=>taking?closeTake(true):backToList(true);stats.onclick=returnFromStatsPart;
 const part=node(taking?'button':'span',taking?'eq-crumb-link':'eq-crumb-current',selected.part_number);crumbs.append(root,sep(),stats,sep(),part);
 if(taking){part.type='button';part.disabled=root.disabled;part.onclick=()=>closeTake(false);const current=node('span','eq-crumb-current',takeForm.receipt?'Добавить':storeMode?'Продать':'Взять');current.setAttribute('aria-current','page');crumbs.append(sep(),current)}else part.setAttribute('aria-current','page');return true;
}
function closeStockStats(){if(!stockStats)return;stockStats=null;cancel();searchOpen=listSearchOpen;const wrap=node('div','stock-wrap');grid=node('div','stock-grid');wrap.append(grid);host.replaceChildren(wrap);header();draw();host.scrollTop=listScroll}
function renderStockStats(){
 const st=stockStats;if(!st||!canStockStats())return;header(st.loading);const wrap=node('div','stock-stats-wrap');host.replaceChildren(wrap);
 if(st.error){wrap.append(message('Не удалось загрузить статистику',st.error));return}
 if(st.loading||!st.ledger||!st.inventory)return;
 window.smbStockStats.render(wrap,st.inventory,st.ledger,st.settings,()=>{host.scrollTop=0;renderStockStats()},openStatsPart,{store:storeMode,prices:canSeePrices(st.center)?st.prices:null,equipment:st.equipment||[]});if(st.restoreScroll!=null){host.scrollTop=st.restoreScroll;delete st.restoreScroll}
}
async function loadStockStats(){
 const st=stockStats;if(!st||!visible||!canStockStats()||st.identity!==identity||st.loading)return;cancel();const id=requestId,center=selectedCenter;aborter=new AbortController();const signal=aborter.signal;
 const current=()=>visible&&stockStats===st&&id===requestId&&selectedCenter===center&&canStockStats()&&!signal.aborted;
 st.loading=true;st.error='';matte(true);renderStockStats();
 const timer=setTimeout(()=>{if(!current())return;aborter?.abort();st.loading=false;st.error='Сервер долго не отвечает. Нажмите обновить.';matte(false);renderStockStats()},25000);
 try{const t=await document.getElementById('gameFrame').contentWindow.gameManualToken();if(!t)throw Error('Войдите в аккаунт заново.');if(!current())return;
 const [inventory,ledger,prices,equipment,clubs]=await Promise.all([fetchRows(t,stockTable(center),{select:'part_id,part_number,bowling_center,stock_quantity',bowling_center:'eq.'+center,order:'part_number.asc,part_id.asc'},signal),fetchRows(t,'part_operations',{select:'operation_id,occurred_at,part_id,bowling_center,operation_type,quantity,equipment_id'+(center==='STORE'?',buyer,buyer_directory_id':''),bowling_center:'eq.'+center,order:'occurred_at.asc,operation_id.asc'},signal),readReferencePrices(t,center,signal),center!=='STORE'?fetchRows(t,'club_equipment_options',{select:'equipment_id',bowling_center:'eq.'+center},signal).catch(()=>[]):Promise.resolve([]),center==='STORE'?historyBuyerClubs(t,center,signal):Promise.resolve([])]);
 if(!current())return;st.inventory=inventory.filter(r=>r.bowling_center===center&&r.part_number);const byBuyer=new Map(clubs.map(c=>[c.id,c]));st.ledger=ledger.filter(r=>r.bowling_center===center).map(r=>{const club=byBuyer.get(r.buyer_directory_id);return club?{...r,buyer_display:buyerLabel(club)}:r});st.prices=prices;st.equipment=equipment;referencePrices=prices
 }catch(e){if(current())st.error=e.message||'Не удалось загрузить операции'}finally{clearTimeout(timer);if(current()){st.loading=false;matte(false);renderStockStats()}}
}
function header(loading=false,enabled=true){
 crumbs.replaceChildren();crumbs.classList.remove('order-origin-crumbs');actions.replaceChildren();actions.classList.toggle('stock-store-actions',storeMode);actions.classList.toggle('stock-opt-actions',optAllowed());document.body.classList.toggle('stock-search-open',!selected&&!clubHistory&&!newPart&&!takeForm&&!optPage&&enabled&&searchOpen);
 if(optPage&&enabled){const root=node('button','eq-crumb-link',stockTitle());root.type='button';root.onclick=closeOpt;crumbs.append(root,node('span','eq-crumb-sep','›'));if(storeExport?.optimization){const back=node('button','eq-crumb-link','Оптимизация склада');back.type='button';back.onclick=closeStoreExport;crumbs.append(back,node('span','eq-crumb-sep','›'),node('span','eq-crumb-current','Excel'));return}crumbs.append(node('span','eq-crumb-current','Оптимизация склада'));const exportBtn=button('Экспорт в Excel','export',openOptExport,'smb-header-action eq-tone-search'),refresh=button('Обновить','refresh',loadOpt,'smb-header-action eq-tone-refresh');exportBtn.disabled=loading||!optPage.rows?.length;refresh.disabled=loading;actions.append(exportBtn,refresh);return}
 if(stockStats&&enabled){const root=node('button','eq-crumb-link',stockTitle());root.type='button';root.onclick=closeStockStats;crumbs.append(root,node('span','eq-crumb-sep','›'),node('span','eq-crumb-current','Статистика'));const refresh=button('Обновить','refresh',loadStockStats,'smb-header-action eq-tone-refresh');refresh.disabled=loading;actions.append(refresh);return}
 if(storeExport&&enabled){const root=node('button','eq-crumb-link','Магазин');root.type='button';root.onclick=closeStoreExport;crumbs.append(root,node('span','eq-crumb-sep','›'),node('span','eq-crumb-current','Excel'));return}
 if(takeForm&&enabled){if(orderOriginCrumbs(true)||statsOriginCrumbs(true))return;const s=takeForm,root=node('button','eq-crumb-link',stockTitle());root.type='button';root.disabled=s.busy;root.onclick=()=>closeTake(true);const sep=()=>node('span','eq-crumb-sep','›');const part=node('button','eq-crumb-link',s.item.part_number);part.type='button';part.disabled=s.busy;part.onclick=()=>closeTake(false);const current=node('span','eq-crumb-current',s.receipt?'Добавить':storeMode?'Продать':'Взять');current.setAttribute('aria-current','page');crumbs.append(root,sep(),part,sep(),current);return}
 if(newPart&&enabled){if(newPart.orderReceipt){const ctx=newPart.orderReceipt;crumbs.classList.add('order-origin-crumbs');const root=node('button','eq-crumb-link order-origin-root','Заказ запчастей');root.type='button';root.disabled=newPart.busy;root.onclick=()=>closeNewPart('list');const order=node('button','eq-crumb-link order-origin-number',ctx.partNumber);order.type='button';order.disabled=newPart.busy;order.onclick=()=>closeNewPart('detail');const current=node('span','eq-crumb-current','Новая запчасть');current.setAttribute('aria-current','page');crumbs.append(root,node('span','eq-crumb-sep','›'),order,node('span','eq-crumb-sep','›'),current);return}const root=node('button','eq-crumb-link',stockTitle());root.type='button';root.onclick=closeNewPart;root.disabled=newPart.busy;const sep=node('span','eq-crumb-sep','›');sep.setAttribute('aria-hidden','true');const current=node('span','eq-crumb-current','Новая запчасть');current.setAttribute('aria-current','page');crumbs.append(root,sep,current);return}
 if(clubHistory&&enabled){const root=node('button','eq-crumb-link',stockTitle());root.type='button';root.onclick=backToList;const sep=node('span','eq-crumb-sep','›');sep.setAttribute('aria-hidden','true');const current=node('span','eq-crumb-current','Операции');current.setAttribute('aria-current','page');crumbs.append(root,sep,current);const refresh=button('Обновить','refresh',loadClubHistory,'smb-header-action eq-tone-refresh');refresh.disabled=loading;actions.append(refresh);return}
 if(selected&&enabled){if(!orderOriginCrumbs()&&!statsOriginCrumbs()){const root=node('button','eq-crumb-link',stockTitle());root.type='button';root.disabled=stockDeleting;root.onclick=()=>backToList(true);const separator=()=>{const sep=node('span','eq-crumb-sep','›');sep.setAttribute('aria-hidden','true');return sep};crumbs.append(root,separator());if(returnToClub){const ops=node('button','eq-crumb-link','Операции');ops.type='button';ops.disabled=stockDeleting;ops.onclick=()=>backToList();crumbs.append(ops,separator())}const current=node('span','eq-crumb-current',selected.part_number);current.setAttribute('aria-current','page');crumbs.append(current)}const del=button('Удалить запчасть','trash',()=>deleteSelected(selected),'smb-header-action eq-tone-delete');del.disabled=loading||stockDeleting;const refresh=button('Обновить','refresh',()=>loadDetail(selected),'smb-header-action eq-tone-refresh');refresh.disabled=loading||stockDeleting;actions.append(del,refresh);return}
 if(enabled&&searchOpen){const search=node('label','eq-top-search');const input=node('input');input.type='search';input.value=query;input.placeholder='Номер запчасти';input.setAttribute('aria-label','Поиск по номеру запчасти');input.disabled=loading;input.oninput=()=>{query=input.value;draw()};input.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();toggleSearch(false)}};search.append(input);const title=node('span','eq-crumb-root eq-search-title',stockTitle());title.setAttribute('aria-current','page');crumbs.append(title,search)}
 else{const title=node('span','eq-crumb-root',stockTitle());title.setAttribute('aria-current','page');crumbs.append(title)}
 if(!enabled)return;
 const searchButton=button(searchOpen?'Закрыть поиск':'Поиск запчасти',searchOpen?'close':'search',()=>toggleSearch(!searchOpen));searchButton.setAttribute('aria-expanded',String(searchOpen));searchButton.disabled=loading;
 const history=button('Операции клуба','history',openClubHistory,'smb-header-action eq-tone-history');history.disabled=loading;const refresh=button('Обновить','refresh',load,'smb-header-action eq-tone-refresh');refresh.disabled=loading;const add=button('Добавить запчасть','plus',openNewPart,'smb-header-action eq-tone-add stock-new-button');add.disabled=loading;if(searchOpen&&!storeMode){const scan=button('Сканировать штрихкод','barcode',openStockScanner,'smb-header-action eq-tone-search stock-barcode-button');scan.disabled=loading;actions.append(scan)}actions.append(searchButton,add,history);if(canStockStats()&&!searchOpen){const stats=button('Статистика','stats',openStockStats,'smb-header-action eq-tone-history');stats.disabled=loading||!grid;actions.append(stats)}if(optAllowed()&&!searchOpen){const opt=button('Оптимизация склада','optimize',openOpt,'smb-header-action eq-tone-history');opt.disabled=loading||!grid;actions.append(opt)}if(mayExportStore()&&!searchOpen){const report=button('Экспорт Excel','export',openStoreExport,'smb-header-action eq-tone-history');report.disabled=loading||!grid;actions.append(report)}actions.append(refresh);
}
function openStockScanner(){if(!visible||storeMode||selected||clubHistory||newPart||takeForm||!grid||!searchOpen)return;const who=identity;document.activeElement?.blur?.();window.smbBarcodeScanner?.open(value=>{if(!visible||storeMode||identity!==who||selected||clubHistory||newPart||takeForm)return;const text=String(value).trim(),key=normalize(text);if(!key)return;const exact=items.find(item=>normalize(item.part_number)===key);query=exact?String(exact.part_number):text;searchOpen=true;header();draw();host.scrollTop=0})}
function toggleSearch(on){if(selected||clubHistory||newPart||takeForm)return;searchOpen=on;if(!on)query='';header();draw();if(on)crumbs.querySelector('input')?.focus()}
function matte(on){document.body.classList.toggle('stock-loading',Boolean(on))}
function cancel(){requestId++;aborter?.abort();aborter=null;matte(false)}
async function fetchRows(t,table,params,signal){
 const result=[];
 for(let offset=0;;offset+=500){
  if(signal.aborted)throw new DOMException('Отменено','AbortError');
  const q=new URLSearchParams({...params,limit:'500',offset:String(offset)});
  const r=await fetch(BASE+'/rest/v1/'+table+'?'+q,{headers:{apikey:KEY,Authorization:'Bearer '+t,Accept:'application/json'},cache:'no-store',signal});
  const data=await r.json().catch(()=>null);if(!r.ok)throw Error(data?.message||'HTTP '+r.status);if(!Array.isArray(data))throw Error('База вернула некорректный ответ');result.push(...data);if(data.length<500)break;
 }
 return result;
}
// New part form. The server independently resolves the library photo and creates the
// catalog entry + initial receipt in one transaction; no client-side inventory writes.
const maxPhoto=8*1024*1024,photoTypes=['image/jpeg','image/png','image/webp','image/heic','image/heif'];
function matchLibrary(rows,value){
 const raw=String(value||'').trim(),key=normalize(raw);if(!key)return null;
 const exact=rows.find(x=>String(x.part_number).trim().toLocaleLowerCase()===raw.toLocaleLowerCase());
 if(exact)return exact;const matches=rows.filter(x=>normalize(x.part_number)===key);return matches.length===1?matches[0]:null;
}
function disposeNewPart(){if(!newPart)return;const state=newPart;newPart=null;state.controller.abort();if(state.objectUrl)URL.revokeObjectURL(state.objectUrl)}
function closeNewPart(mode='detail'){
 if(!newPart||newPart.busy)return;
 if(newPart.dirty&&!window.confirm('Закрыть форму без сохранения?'))return;
 const ctx=newPart.orderReceipt;disposeNewPart();cancel();if(ctx){window.smbOrders?.returnFromStock(ctx,mode==='list'?'list':'detail');return}searchOpen=listSearchOpen;const wrap=node('div','stock-wrap');grid=node('div','stock-grid');wrap.append(grid);host.replaceChildren(wrap);header();draw();host.scrollTop=listScroll;
}
async function preparePhoto(original){
 let type=String(original.type||'').toLowerCase();if(!type){const ext=String(original.name||'').split('.').pop().toLowerCase();type={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',heic:'image/heic',heif:'image/heif'}[ext]||''}
 if(!photoTypes.includes(type)||!original.size)throw Error('Выберите фото JPG, PNG, WEBP или HEIC.');
 const bytes=await original.arrayBuffer();if(!bytes.byteLength)throw Error('Не удалось прочитать фотографию.');
 let file=new File([bytes],original.name||'photo.jpg',{type});
 if(file.size<=maxPhoto)return file;
 const local=URL.createObjectURL(file);
 try{
  const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=local});
  const scale=Math.min(1,2000/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));const context=canvas.getContext('2d');if(!context)throw Error();context.fillStyle='white';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(img,0,0,canvas.width,canvas.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.85));if(!blob||blob.size>maxPhoto)throw Error();file=new File([blob],'photo.jpg',{type:'image/jpeg'});return file;
 }catch{throw Error('Фото слишком большое. Выберите снимок до 8 МБ.')}finally{URL.revokeObjectURL(local)}
}
function openNewPart(context=null){
 if(!visible||!selectedCenter||selected||clubHistory||newPart)return;
 if(context){if(!validOrderCreation(context,window.siteAccount?.())||context.identity!==identity||context.club!==selectedCenter)return;}else if(window.siteCan&&!window.siteCan((storeMode?'store':'stock')+'.create'))return;
 cancel();listScroll=host.scrollTop;listSearchOpen=searchOpen;searchOpen=false;grid=null;
 const state={center:selectedCenter,identity,controller:new AbortController(),request:context?.requestId||crypto.randomUUID(),orderReceipt:context,library:[],libraryReady:false,libraryError:false,busy:false,preparing:false,dirty:false,file:null,objectUrl:null};
 newPart=state;header();const wrap=node('div','stock-entry-wrap'),form=node('form','stock-entry-form');
 const fields=node('div','stock-entry-fields'),numberLabel=node('label','stock-entry-field','Номер запчасти'),number=node('input');number.type='text';number.placeholder='000-000-000';number.maxLength=100;number.autocomplete='off';number.setAttribute('aria-label','Номер запчасти');numberLabel.append(number);if(context){number.value=context.partNumber;number.readOnly=true}
 const qtyField=node('div','stock-entry-field'),qtyLabel=node('label','','Количество'),qty=node('input');qty.id='stockNewQuantity';qtyLabel.htmlFor=qty.id;qty.type='number';qty.inputMode='numeric';qty.min='0';qty.max='1000000';qty.step='1';qty.value=context?String(context.quantity):'';qty.readOnly=!!context;qty.required=true;qty.setAttribute('aria-label','Количество');
 const qtyControl=node('div','stock-qty-control'),minus=node('button','stock-qty-step stock-qty-minus'),plus=node('button','stock-qty-step stock-qty-plus');minus.type=plus.type='button';minus.setAttribute('aria-label','Уменьшить количество');plus.setAttribute('aria-label','Увеличить количество');minus.innerHTML=inlineIcon('<path d="M5 12h14"/>');plus.innerHTML=inlineIcon('<path d="M12 5v14M5 12h14"/>');qtyControl.append(qty,minus,plus);qtyField.append(qtyLabel,qtyControl);fields.append(numberLabel,qtyField);
 const ownLabel=node('label','stock-entry-own'),own=node('input');own.type='checkbox';own.setAttribute('aria-label','Своё фото');const ownCopy=node('span','stock-entry-own-label');ownCopy.append(node('strong','','Своё фото'));ownLabel.append(ownCopy,own);
 const photoSection=node('section','stock-entry-photo'),preview=node('button','stock-entry-preview');preview.type='button';preview.setAttribute('aria-label','Выбрать или заменить фото');
 const picker=node('input');picker.type='file';picker.accept='image/*';picker.hidden=true;
 preview.onclick=()=>{if(own.checked&&!state.busy&&!state.preparing)picker.click()};
 const previewFrame=node('div','stock-entry-photo-frame'),clearPhoto=node('button','stock-entry-clear-photo');clearPhoto.type='button';clearPhoto.hidden=true;clearPhoto.setAttribute('aria-label','Удалить своё фото');clearPhoto.title='Удалить фото';clearPhoto.innerHTML=inlineIcon('<path d="m6 6 12 12M18 6 6 18"/>');clearPhoto.onclick=()=>{if(state.busy||state.preparing)return;if(state.objectUrl)URL.revokeObjectURL(state.objectUrl);state.objectUrl=null;state.file=null;picker.value='';state.dirty=true;status.textContent='';update()};previewFrame.append(preview,clearPhoto);photoSection.append(ownLabel,previewFrame,picker);
 const status=node('p','stock-entry-status');status.setAttribute('role','status');const footer=node('div','stock-entry-footer'),save=node('button','stock-entry-save','Сохранить');save.type='submit';footer.append(save);
 form.append(fields,photoSection,status,footer);wrap.append(form);host.replaceChildren(wrap);host.scrollTop=0;
 const still=()=>newPart===state&&visible&&identity===state.identity&&selectedCenter===state.center&&!state.controller.signal.aborted;
 function showPhoto(url){
  preview.replaceChildren();preview.classList.remove('smb-photo-pending');
  if(!url){const empty=node('span','stock-entry-empty');empty.innerHTML=inlineIcon('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 6-6 4 4 3-3 5 5"/>');preview.append(empty);return}
  const img=node('img');img.alt='Фото запчасти';preview.classList.add('smb-photo-pending');img.onload=()=>{if(img.isConnected)preview.classList.remove('smb-photo-pending')};img.onerror=()=>{if(img.isConnected){preview.classList.remove('smb-photo-pending');preview.replaceChildren(node('span','stock-entry-empty','Не удалось показать фото'))}};preview.append(img);img.src=url;
 }
 let shownUrl;
 function update(){
  if(!still())return;
  const raw=number.value.trim(),match=matchLibrary(state.library,raw),duplicate=!state.orderReceipt&&normalize(raw)&&items.some(x=>normalize(x.part_number)===normalize(raw));
  const url=own.checked?state.objectUrl:safeImage(match?.image_url);
  if(url!==shownUrl){shownUrl=url;showPhoto(url)}
  preview.disabled=!own.checked||state.busy||state.preparing;preview.classList.toggle('stock-entry-preview-interactive',own.checked);clearPhoto.hidden=!own.checked||!state.file;clearPhoto.disabled=state.busy||state.preparing;
  number.disabled=qty.disabled=own.disabled=state.busy;
  const quantityOK=/^\d+$/.test(qty.value)&&Number(qty.value)<=1000000;
  minus.disabled=!!state.orderReceipt||state.busy||!quantityOK||Number(qty.value)<=0;plus.disabled=!!state.orderReceipt||state.busy||quantityOK&&Number(qty.value)>=1000000;
  save.disabled=state.busy||state.preparing||!normalize(raw)||raw.includes('|')||Boolean(duplicate)||!quantityOK||own.checked&&!state.file;
  if(duplicate)status.textContent='Такая запчасть уже есть в этом клубе.';
  else if(status.textContent==='Такая запчасть уже есть в этом клубе.')status.textContent='';
 }
 for(const el of [number,qty,own])el.addEventListener('input',()=>{state.dirty=true;status.textContent='';update()});
 function changeQty(delta){if(state.busy||state.orderReceipt)return;const current=/^\d+$/.test(qty.value)?Number(qty.value):0;qty.value=String(Math.max(0,Math.min(1000000,current+delta)));state.dirty=true;status.textContent='';update()}
 minus.onclick=()=>changeQty(-1);plus.onclick=()=>changeQty(1);
 // Use the trusted toggle click synchronously so Safari opens its native menu.
 own.addEventListener('click',()=>{state.dirty=true;update();if(own.checked&&!state.busy&&!state.preparing)picker.click()});
 own.addEventListener('change',()=>{state.dirty=true;update()});
 picker.onchange=async()=>{const original=picker.files?.[0];picker.value='';if(!original||state.busy)return;state.preparing=true;status.textContent='';update();try{const file=await preparePhoto(original);if(!still())return;if(state.objectUrl)URL.revokeObjectURL(state.objectUrl);state.file=file;state.objectUrl=URL.createObjectURL(file);state.dirty=true;}catch(e){if(still())status.textContent=e.message}finally{if(still()){state.preparing=false;update()}}};
 form.onsubmit=async e=>{
  e.preventDefault();if(!still()||save.disabled||(state.orderReceipt?!validOrderCreation(state.orderReceipt,window.siteAccount?.()):window.siteCan&&!window.siteCan((storeMode?'store':'stock')+'.create')))return;state.busy=true;status.textContent='';update();header(true);matte(true);
  try{const t=await document.getElementById('gameFrame').contentWindow.gameManualToken();if(!t)throw Error('Войдите в аккаунт заново.');
   const body=new FormData();body.set('club',state.center);body.set('part_number',number.value.trim());body.set('quantity',qty.value);body.set('request_id',state.request);if(own.checked&&state.file)body.set('file',state.file,state.file.name||'photo.jpg');
   let action=state.center==='STORE'?'?action=store-create':'';if(state.orderReceipt){const ctx=state.orderReceipt;body.set('order_id',ctx.orderId);body.set('revision',String(ctx.revision));if(ctx.mode==='edit'){action='?action=order-edit-create';body.set('patch',JSON.stringify(ctx.patch))}else{action='?action=order-receive-create';body.set('received_at',ctx.receivedAt)}}
   const r=await fetch(BASE+'/functions/v1/stock-part'+action,{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+t},body,signal:state.controller.signal,cache:'no-store'});const data=await r.json().catch(()=>null);
   if(!r.ok||!data?.ok||(state.orderReceipt?data.order?.order_id!==state.orderReceipt.orderId:!data.part?.part_id))throw Error(data?.message||'Сервер не подтвердил сохранение.');
   if(!still())return;if(state.orderReceipt){const ctx=state.orderReceipt;disposeNewPart();matte(false);window.smbOrders?.returnFromStock(ctx,'detail');return}const item=data.part;items=[...items.filter(x=>x.part_id!==item.part_id),item].sort(compareStock);disposeNewPart();selected=item;returnToClub=null;historySort={key:'date',dir:-1};machineFilter=null;dateFilter=null;loadDetail(item);host.scrollTop=0;
  }catch(e){if(still())status.textContent=e.message||'Не удалось сохранить.'}
  finally{if(still()){state.busy=false;header();matte(false);update()}}
 };
 update();
 (async()=>{try{const t=await document.getElementById('gameFrame').contentWindow.gameManualToken();const rows=await fetchRows(t,'parts_library',{select:'part_number,image_url',order:'part_number.asc'},state.controller.signal);if(still()){state.library=rows;state.libraryReady=true;update()}}catch{if(still()){state.libraryError=true;state.libraryReady=true;update()}}})();
}
/* Take parts: quantities are totals for the selected equipment/range. */
const equipmentGroups={pinspotter:'LANE',lane_pair:'Пара дорожек',lane_machine:'Натирочная машина'};
function disposeTake(){if(!takeForm)return;const state=takeForm;takeForm=null;state.controller.abort()}
function closeTake(toList=false){
 if(!takeForm||takeForm.busy)return;
 if(takeForm.dirty&&!window.confirm('Закрыть форму без сохранения?'))return;
 const part=takeForm.item;disposeTake();cancel();selected=part;
 if(toList)backToList(true);else{loadDetail(part);host.scrollTop=0}
}
function openTake(item,receipt=false){if(window.siteCan&&!window.siteCan((item.bowling_center==='STORE'?'store':'stock')+(receipt?'.receive':'.take')))return;
 if(!visible||clubHistory||newPart||takeForm||stockDeleting||!item||item.bowling_center!==selectedCenter||(!receipt&&!(Number(item.stock_quantity)>0)))return;
 if(!selected){listScroll=host.scrollTop;listSearchOpen=searchOpen;returnToClub=null}
 cancel();closeViewer();closeHistoryMenu();selected=item;searchOpen=false;grid=null;
 const state={item,receipt,identity,center:selectedCenter,controller:new AbortController(),request:crypto.randomUUID(),options:[],laneCount:null,loaded:false,busy:false,dirty:false};
 takeForm=state;header();
 const wrap=node('div','stock-entry-wrap'),form=node('form','stock-entry-form stock-take-form');
 const partLabel=node('div','stock-entry-field');partLabel.append(node('span','','Номер запчасти'));
 const partInfo=node('div','stock-take-part-summary');partInfo.append(node('strong','',item.part_number));const available=node('span','stock-quantity');available.innerHTML=cube;const availableText=node('strong','',String(item.stock_quantity));available.append(availableText);available.title='В наличии';partInfo.append(available);partLabel.append(partInfo);
 const qtyField=node('div','stock-entry-field'),qtyLabel=node('label','','Количество'),qty=node('input');qty.id='stockTakeQty';qtyLabel.htmlFor=qty.id;qty.type='number';qty.value='';qty.required=true;qty.inputMode='numeric';qty.min='1';qty.step='1';qty.max=String(receipt?1000000:item.stock_quantity);qty.setAttribute('aria-label','Количество');
 const control=node('div','stock-qty-control'),minus=node('button','stock-qty-step stock-qty-minus'),plus=node('button','stock-qty-step stock-qty-plus');minus.type=plus.type='button';minus.setAttribute('aria-label','Уменьшить количество');plus.setAttribute('aria-label','Увеличить количество');minus.innerHTML=inlineIcon('<path d="M5 12h14"/>');plus.innerHTML=inlineIcon('<path d="M12 5v14M5 12h14"/>');control.append(qty,minus,plus);qtyField.append(qtyLabel,control);
 const inStore=state.center==='STORE',equipField=node(inStore?'div':'label','stock-entry-field',inStore?undefined:'Оборудование'),equip=node(inStore?'input':'select');equip.setAttribute('aria-label',inStore?'Покупатель':'Оборудование');equip.required=true;
 let picker=null;
 if(inStore){const label=node('label','','Покупатель');equip.id='storeCustomer';label.htmlFor=equip.id;equipField.append(label,equip);picker=buyerPicker(equip,equipField,()=>{if(state.loaded&&equip.value)state.dirty=true;status.textContent='';update()})}else equipField.append(equip);
 const hint=node('div','stock-lane-hint'),hintText=node('span','','Количество дорожек ещё не задано.'),config=node('button','stock-lane-link','Настройки');config.type='button';config.onclick=()=>{if(state.dirty&&!window.confirm('Перейти в настройки без сохранения операции?'))return;location.hash='settings'};hint.append(hintText,config);hint.hidden=true;
 const status=node('p','stock-entry-status');status.setAttribute('role','status');const footer=node('div','stock-entry-footer'),save=node('button','stock-entry-save stock-take-save',inStore&&!receipt?'Продать':'Сохранить');save.type='submit';footer.append(save);
 form.append(partLabel,qtyField);if(!receipt)form.append(equipField,hint);form.append(status,footer);wrap.append(form);host.replaceChildren(wrap);host.scrollTop=0;
 const still=()=>takeForm===state&&visible&&selectedCenter===state.center&&identity===state.identity&&!state.controller.signal.aborted;
 function selectedEquipment(){return inStore?picker.value():equip.value}
 function setEquipment(){if(inStore){update();return}const old=equip.value;equip.replaceChildren(new Option('Выбрать',''),...state.options.map(o=>new Option(o.label,o.equipment_id)));equip.value=state.options.some(o=>o.equipment_id===old)?old:'';update()}
 function update(){
  if(!still())return;
  const current=Number(state.item.stock_quantity),limit=receipt?1000000:Math.min(1000000,Math.max(0,current)),n=Number(qty.value),valid=/^\d+$/.test(qty.value)&&Number.isSafeInteger(n)&&n>=1&&n<=limit,chosen=selectedEquipment();
  qty.max=String(limit);availableText.textContent=String(current);hint.hidden=inStore||!state.loaded||state.laneCount!==null;
  qty.disabled=equip.disabled=state.busy||!state.loaded;minus.disabled=state.busy||!state.loaded||!valid||n<=1;plus.disabled=state.busy||!state.loaded||limit<1||Number.isFinite(n)&&n>=limit;
  save.disabled=state.busy||!state.loaded||!valid||(!receipt&&(inStore?(!chosen||chosen.length>160):!state.options.some(o=>o.equipment_id===chosen)));if(inStore)picker.busy(state.busy||!state.loaded);
 }
 function changeQty(delta){if(state.busy||!state.loaded)return;const n=/^\d+$/.test(qty.value)?Number(qty.value):0;const limit=receipt?1000000:Math.min(1000000,Math.max(0,Number(state.item.stock_quantity)));const next=Math.max(1,Math.min(limit,n+delta));qty.value=limit>0?String(next):'';state.dirty=true;status.textContent='';update()}
 minus.onclick=()=>changeQty(-1);plus.onclick=()=>changeQty(1);qty.oninput=()=>{state.dirty=true;status.textContent='';update()};equip.onchange=()=>{state.dirty=true;status.textContent='';update()};
 form.onsubmit=async e=>{
  e.preventDefault();if(!still()||save.disabled)return;
  state.busy=true;status.textContent='';update();header(true);matte(true);
  try{
   const t=await document.getElementById('gameFrame').contentWindow.gameManualToken();if(!t)throw Error('Войдите в аккаунт заново.');
   const r=await fetch(BASE+'/functions/v1/stock-part?action='+(inStore?(receipt?'store-receive':'store-take'):(receipt?'receive':'take')),{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify({club:state.center,part_id:state.item.part_id,quantity:Number(qty.value),...(receipt?{}:inStore?{buyer:selectedEquipment()}:{equipment:selectedEquipment()}),request_id:state.request}),signal:state.controller.signal,cache:'no-store'}),data=await r.json().catch(()=>null);
   if(!r.ok||!data?.ok||!data.part?.part_id)throw Error(data?.message||'Сервер не подтвердил операцию.');
   if(!still())return;const updated={...state.item,...data.part};items=items.map(x=>x.part_id===updated.part_id?updated:x);
   // When navigating back from the detail, refresh the club-wide ledger to include the new record.
   if(returnToClub)returnToClub.refresh=true;
   disposeTake();selected=updated;loadDetail(updated);host.scrollTop=0;
  }catch(e){if(still())status.textContent=e.message||(receipt?'Не удалось добавить запчасть.':'Не удалось списать запчасть.')}
  finally{if(still()){state.busy=false;header();matte(false);update()}}
 };
 setEquipment();matte(true);
 (async()=>{try{
  const t=await document.getElementById('gameFrame').contentWindow.gameManualToken(),signal=state.controller.signal;
  const [settings,options,fresh,directory]=await Promise.all([
   receipt||inStore?Promise.resolve([]):fetchRows(t,'club_lane_settings',{select:'bowling_center,lane_count',bowling_center:'eq.'+state.center},signal),
   receipt?Promise.resolve([]):inStore?fetchRows(t,'store_customers',{select:'customer_key,label',order:'label.asc'},signal):fetchRows(t,'club_equipment_options',{select:'bowling_center,group_code,equipment_id,label,sort_order',bowling_center:'eq.'+state.center,order:'sort_order.asc'},signal),
   fetchRows(t,stockTable(state.center),{select:'part_id,part_number,bowling_center,image_url,stock_quantity,has_own_photo,created_at',bowling_center:'eq.'+state.center,part_id:'eq.'+state.item.part_id},signal),
   inStore&&!receipt?saleDirectory(t,signal):Promise.resolve([])
  ]);
  if(!still())return;const found=fresh.find(x=>x.part_id===state.item.part_id&&x.bowling_center===state.center);if(!found)throw Error('Запчасть больше недоступна.');
  state.item={...state.item,...found};state.laneCount=settings[0]?.lane_count??null;state.options=inStore?options.filter(o=>o.label).map(o=>({...o,sort_order:0})):options.filter(o=>o.bowling_center===state.center&&equipmentGroups[o.group_code]&&!(o.group_code==='pinspotter'&&/^LANE \d+-\d+$/.test(o.equipment_id))).map(o=>o.group_code==='lane_pair'?{...o,label:o.equipment_id,sort_order:o.equipment_id==='LANE 1-'+state.laneCount?1000:o.sort_order}:o);state.loaded=true;
  if(!inStore)state.options.sort((a,b)=>Number(a.sort_order)-Number(b.sort_order));else picker.load(directory,state.options);setEquipment();if(!receipt&&Number(state.item.stock_quantity)<1)status.textContent='Нет в наличии.';
 }catch(e){if(still()){state.loaded=false;status.textContent=e.message||(receipt?'Не удалось загрузить запчасть.':'Не удалось загрузить оборудование.');update()}}
 finally{if(still())matte(false)}})();
}
const dateFormat=new Intl.DateTimeFormat('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Europe/Kyiv'});
const timeFormat=new Intl.DateTimeFormat('ru-RU',{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',timeZone:'Europe/Kyiv'});
const operationNames={'Надходження':'Поступление','Взято':'Взято','Переоблік плюс':'Переучёт +','Переоблік мінус':'Переучёт −'};
const columns=[{key:'date',name:'Дата',asc:'Сначала старые',desc:'Сначала новые'},{key:'type',name:'Операция',asc:'От А до Я',desc:'От Я до А'},{key:'qty',name:'Кол-во',asc:'От меньшего к большему',desc:'От большего к меньшему'},{key:'equipment',name:'Оборудование',asc:'От А до Я',desc:'От Я до А'}];
const partColumn={key:'part',name:'Запчасть',asc:'По номеру ↑',desc:'По номеру ↓'};
const historyColumns=()=>{const list=storeMode?columns.map(c=>c.key==='equipment'?{...c,name:'Покупатель'}:c):columns;return clubHistory?[list[0],partColumn,...list.slice(1)]:list};
const partLabel=row=>String(row.part_number||String(row.part_id||'').split('|').slice(1).join('|')||'—');
const compareText=new Intl.Collator('ru-RU',{numeric:true,sensitivity:'base'});
function compareStock(a,b){const at=Date.parse(a.created_at)||0,bt=Date.parse(b.created_at)||0;return bt-at||compareText.compare(a.part_number,b.part_number)}
const equip=row=>{if(row.bowling_center==='STORE'){const club=buyerClubs.get(row.buyer_directory_id);return club?buyerLabel(club):String(row.buyer||row.equipment_id||'').trim()}const value=String(row.equipment_id||'').trim();if(value==='Оптимизация склада'&&row.buyer)return value+' · '+row.buyer;const m=value.match(/^(?:lane|pinspotter|p\s*\.?\s*s\s*\.?)\s*[-–]?\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?$/i)||value.match(/^(\d{1,3})\s*[-–]\s*(\d{1,3})$/);return m?'LANE '+Number(m[1])+(m[2]?'-'+Number(m[2]):''):value};
const operationLabel=row=>(row.bowling_center==='STORE'||row.equipment_id==='Оптимизация склада'&&row.buyer)&&row.operation_type==='Взято'?'Продажа':operationNames[row.operation_type]||row.operation_type||'—';
const calendarFormat=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Europe/Kyiv'});
function dayKey(row){const d=new Date(row.occurred_at);if(Number.isNaN(d.getTime()))return '';const parts=Object.fromEntries(calendarFormat.formatToParts(d).map(p=>[p.type,p.value]));return parts.year+'-'+parts.month+'-'+parts.day}
const visibleDate=value=>value.split('-').reverse().join('.');
const signedQuantity=row=>Number(row.quantity)*(['Взято','Переоблік мінус'].includes(row.operation_type)?-1:1);
function filteredHistory(rows){
 const filtered=rows.filter(row=>(machineFilter===null||equip(row)===machineFilter)&&(dateFilter===null||dayKey(row)===dateFilter));
 return filtered.sort((a,b)=>{
  let cmp=0;
  if(historySort.key==='date')cmp=new Date(a.occurred_at)-new Date(b.occurred_at);
  else if(historySort.key==='qty')cmp=signedQuantity(a)-signedQuantity(b);
  else if(historySort.key==='part')cmp=compareText.compare(partLabel(a),partLabel(b));
  else if(historySort.key==='type')cmp=compareText.compare(operationLabel(a),operationLabel(b));
  else if(historySort.key==='equipment')cmp=compareText.compare(equip(a),equip(b));
  return cmp*historySort.dir||(new Date(b.occurred_at)-new Date(a.occurred_at))||compareText.compare(String(a.operation_id||''),String(b.operation_id||''));
 });
}
function closeHistoryMenu(){
 const d=sortDialog;if(!d)return;sortDialog=null;if(d.open)d.close();d.remove()
}
function sortGlyph(key){
 const active=historySort.key===key,filter=key==='equipment'&&machineFilter!==null||key==='date'&&dateFilter!==null;
 if(filter)return inlineIcon('<path d="M4 5h16l-6 7v5l-4 2v-7L4 5z"/>');
 return inlineIcon(active?(historySort.dir===1?'<path d="m7 14 5-5 5 5"/>':'<path d="m7 10 5 5 5-5"/>'):'<path d="m8 9 4-4 4 4m-8 6 4 4 4-4"/>');
}
function openHistoryMenu(column,anchor){
 closeHistoryMenu();const d=node('dialog','stock-sort-dialog');sortDialog=d;d.setAttribute('aria-label',column.name+': сортировка и фильтр');
 const header=node('div','stock-sort-title',column.name);d.append(header);
 for(const [dir,label] of [[1,column.asc],[-1,column.desc]]){
  const b=node('button','stock-sort-option');b.type='button';const current=historySort.key===column.key&&historySort.dir===dir;
  b.setAttribute('aria-pressed',String(current));b.classList.toggle('chosen',current);
  b.innerHTML=inlineIcon(dir===1?'<path d="M12 19V5m-5 5 5-5 5 5"/>':'<path d="M12 5v14m-5-5 5 5 5-5"/>');b.append(node('span','',label));b.onclick=()=>{historySort={key:column.key,dir};closeHistoryMenu();drawHistory()};d.append(b);
 }
 if(column.key==='date'){
  const field=node('div','stock-sort-filter'),label=node('label','stock-date-label','Выбрать дату'),input=node('input');input.type='date';input.value=dateFilter||'';input.setAttribute('aria-label','Дата операции');label.append(input);field.append(label);
  const controls=node('div','stock-date-actions'),apply=node('button','stock-date-apply','Применить'),clear=node('button','stock-date-clear','Сбросить');apply.type=clear.type='button';clear.disabled=dateFilter===null;apply.disabled=!input.value;input.oninput=input.onchange=()=>{apply.disabled=!input.value};apply.onclick=()=>{if(!input.value||!input.validity.valid)return;dateFilter=input.value;closeHistoryMenu();drawHistory()};clear.onclick=()=>{dateFilter=null;closeHistoryMenu();drawHistory()};controls.append(clear,apply);field.append(controls);d.append(field);
 }
 if(column.key==='equipment'){
  const field=node('label','stock-sort-filter'),select=node('select');field.append(node('span','',storeMode?'Покупатель':'Машина'));
  const options=[...new Set((historyRows||[]).map(equip))].sort(compareText.compare);
  select.append(new Option(storeMode?'Все покупатели':'Все машины','all'));
  for(const value of options)select.append(new Option(value||(storeMode?'Без покупателя':'Без оборудования'),'value:'+value));
  if(machineFilter!==null&&!options.includes(machineFilter))select.append(new Option(machineFilter||(storeMode?'Без покупателя':'Без оборудования'),'value:'+machineFilter));
  select.value=machineFilter===null?'all':'value:'+machineFilter;select.setAttribute('aria-label',storeMode?'Выбрать покупателя':'Выбрать оборудование');select.onchange=()=>{machineFilter=select.value==='all'?null:select.value.slice(6);closeHistoryMenu();drawHistory()};field.append(select);d.append(field);
 }
 document.body.append(d);d.addEventListener('cancel',e=>{e.preventDefault();closeHistoryMenu()});
 d.addEventListener('close',()=>{if(sortDialog===d){sortDialog=null;d.remove()}});
 d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeHistoryMenu()});
 d.showModal();const a=anchor.getBoundingClientRect(),r=d.getBoundingClientRect(),vw=document.documentElement.clientWidth,vh=window.innerHeight;const left=Math.max(8,Math.min(vw-r.width-8,a.right-r.width)),below=a.bottom+5;d.style.left=left+'px';d.style.top=Math.max(8,Math.min(vh-r.height-8,below+r.height<=vh-8?below:a.top-r.height-5))+'px';
}
function drawHistory(){
 if(!historySection)return;
 const priorScroll=historySection.querySelector('.stock-history-scroll')?.scrollLeft||0;historySection.replaceChildren();
 const rows=Array.isArray(historyRows)?filteredHistory(historyRows):null;
 if(!clubHistory){const top=node('div','stock-history-head');top.append(node('h2','','Операции'));if(rows)top.append(node('span','stock-history-count',machineFilter===null&&dateFilter===null?String(rows.length):rows.length+' / '+historyRows.length));historySection.append(top)}
 if(historyError){historySection.append(node('p','stock-history-error',historyError));return}
 if(!rows)return;
 if(machineFilter!==null||dateFilter!==null){
  const chips=node('div','stock-history-filters');
  function chip(label,title,clear){const button=node('button','stock-history-filter-chip');button.type='button';button.append(node('span','',label));const cross=node('span','stock-filter-close');cross.innerHTML=inlineIcon('<path d="m6 6 12 12M18 6 6 18"/>');button.append(cross);button.title=title;button.onclick=()=>{clear();drawHistory()};chips.append(button)}
  if(dateFilter!==null)chip(visibleDate(dateFilter),'Сбросить фильтр даты',()=>{dateFilter=null});
  if(machineFilter!==null)chip(machineFilter||(storeMode?'Без покупателя':'Без оборудования'),storeMode?'Сбросить фильтр по покупателю':'Сбросить фильтр по оборудованию',()=>{machineFilter=null});
  historySection.append(chips);
 }
 if(historyRows.length)historySection.append(historyTable(rows));
 if(!rows.length)historySection.append(node('p','stock-history-empty',machineFilter===null&&dateFilter===null?'Операций пока нет':'Нет операций по выбранным фильтрам'));
 const scroll=historySection.querySelector('.stock-history-scroll');if(scroll)scroll.scrollLeft=priorScroll;
}
function saleIdentity(source){const a=window.siteAccount?.(),center=source==='store'?'STORE':a?.clubs?.find(c=>c.id===a.active)?.name;return a?.login&&center?String(a.login)+'|'+center:''}
function validSaleReturn(origin){return !!origin&&['store','stock'].includes(origin.source)&&origin.identity===saleIdentity(origin.source)&&window.siteCan?.(origin.source+'.read')&&origin.screen&&['operations','detail','stats'].includes(origin.screen.view)}
function queueSaleReturn(origin,mode='origin'){if(!validSaleReturn(origin))return false;const x=origin.screen,h=x.operationsOrigin;const screen=mode==='list'?{view:'list',scroll:x.listScroll||0,query:x.query||'',search:!!x.listSearch}:mode==='operations'&&h?{...x,view:'operations',scroll:h.scrollTop||0,historyScrollX:h.scrollLeft||0,history:h}:x;saleReturn={identity:origin.identity,source:origin.source,screen};return true}
function openBuyerClub(club){
 const source=storeMode?'store':'stock',screen=capturePage(),origin={source,identity,screen,partLabel:selected?.part_number||''};
 if(!screen||!window.siteCan?.('bowling-centers.read')||!queueSaleReturn(origin)||!window.smbDirectory?.openFromSale(club.id,origin)){saleReturn=null;return}
 location.hash='bowling-centers'
}
function buyerHistoryCell(row){
 const cell=node('td','stock-history-equipment'),club=buyerClubs.get(row.buyer_directory_id);
 if(!club||!window.siteCan?.('bowling-centers.read')){const raw=equip(row);cell.textContent=raw==='LUCKY STRIKE KH'?'LUCKY STRIKE':raw||'—';return cell}
 const wrap=node('div','stock-buyer-cell'),link=node('button','stock-buyer-link');link.type='button';link.append(node('strong','',club.name==='LUCKY STRIKE KH'?'LUCKY STRIKE':club.name));const addr=String(club.address||club.city||'').trim();if(addr)link.append(node('small','',addr));link.setAttribute('aria-label','Открыть боулинг-центр '+club.name+' '+addr);link.onclick=e=>{e.stopPropagation();openBuyerClub(club)};link.onkeydown=e=>e.stopPropagation();wrap.append(link);
 if(addr){const copy=node('button','stock-buyer-copy directory-local-action');copy.type='button';copy.title='Копировать адрес';copy.setAttribute('aria-label','Копировать адрес');copy.innerHTML=inlineIcon('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>');copy.onclick=e=>{e.stopPropagation();window.smbDirectory?.copyAddress(addr,copy)};copy.onkeydown=e=>e.stopPropagation();wrap.append(copy)}cell.append(wrap);return cell
}
function historyTable(rows){
 const scroller=node('div','stock-history-scroll'),table=node('table','stock-history-table'+(clubHistory?' stock-club-history-table':''));table.setAttribute('aria-label',clubHistory?(storeMode?'Операции магазина':'Операции клуба '+selectedCenter):'История операций');
 const thead=node('thead'),title=node('tr');for(const column of historyColumns()){const th=node('th'),b=node('button','stock-sort-heading');b.type='button';th.scope='col';th.setAttribute('aria-sort',historySort.key===column.key?(historySort.dir===1?'ascending':'descending'):'none');b.setAttribute('aria-label',column.name+': сортировка'+(column.key==='equipment'?(storeMode?' и фильтр по покупателю':' и фильтр по машине'):column.key==='date'?' и фильтр по дате':''));b.setAttribute('aria-haspopup','dialog');b.append(node('span','',column.name));const glyph=node('span','stock-sort-glyph');glyph.innerHTML=sortGlyph(column.key);b.append(glyph);b.classList.toggle('active-sort',historySort.key===column.key||column.key==='equipment'&&machineFilter!==null||column.key==='date'&&dateFilter!==null);b.onclick=()=>openHistoryMenu(column,b);th.append(b);title.append(th)}thead.append(title);
 const tbody=node('tbody');
 for(const row of rows){
  const tr=node('tr'),when=node('td','stock-history-date'),d=new Date(row.occurred_at);
  if(Number.isNaN(d.getTime()))when.textContent='—';else{when.append(node('span','',dateFormat.format(d)));if(row.time_known!==false)when.append(node('small','',timeFormat.format(d)))}
  const type=node('td','stock-history-type',operationLabel(row));
  const negative=['Взято','Переоблік мінус'].includes(row.operation_type),positive=['Надходження','Переоблік плюс'].includes(row.operation_type),q=Number(row.quantity);
  const amount=node('td','stock-history-amount '+(negative?'stock-history-out':positive?'stock-history-in':''),Number.isSafeInteger(q)?(negative?'−':positive?'+':'')+q:'—');
  const equipment=buyerHistoryCell(row);tr.append(when);if(clubHistory){tr.append(node('td','stock-history-part',partLabel(row)));tr.classList.add('stock-operation-row');tr.tabIndex=0;tr.setAttribute('aria-label','Открыть запчасть '+partLabel(row));tr.onclick=()=>openOperationPart(row);tr.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openOperationPart(row)}}}tr.append(type,amount,equipment);tbody.append(tr);
 }
 table.append(thead,tbody);scroller.append(table);return scroller;
}
function renderDetail(item,rows,error){
 closeHistoryMenu();const wrap=node('div','stock-detail-wrap'),section=node('section','stock-history');
 historySection=section;historyRows=Array.isArray(rows)?rows:null;historyError=error||null;
 wrap.append(card(item,true),section);host.replaceChildren(wrap);drawHistory();
}
function openOperationPart(row){
 if(!visible||!clubHistory||row.bowling_center!==selectedCenter||!row.part_id)return;
 returnToClub={rows:historyRows,sort:{...historySort},machine:machineFilter,date:dateFilter,scrollTop:host.scrollTop,scrollLeft:historySection.querySelector('.stock-history-scroll')?.scrollLeft||0};
 const item=items.find(x=>x.part_id===row.part_id&&x.bowling_center===selectedCenter)||{part_id:row.part_id,part_number:partLabel(row),bowling_center:selectedCenter,image_url:null,stock_quantity:null};
 clubHistory=false;openDetail(item,true);
}
function openDetail(item,fromClub=false){
 if(!visible||!item||item.bowling_center!==selectedCenter)return;
 if(stockOrderOrigin&&String(item.part_id)!==stockOrderOrigin.partId)stockOrderOrigin=null;
 if(!fromClub){returnToStats=null;returnToClub=null;listScroll=host.scrollTop;listSearchOpen=searchOpen}
 historySort={key:'date',dir:-1};machineFilter=null;dateFilter=null;searchOpen=false;selected=item;grid=null;closeViewer();loadDetail(item);host.scrollTop=0;
}
function backToList(skipClub=false){
 if(stockDeleting||!selected&&!clubHistory)return;
 if(hasOrderOrigin()){returnToOrder('detail');return}
 if(skipClub!==true&&hasStatsOrigin()){returnFromStatsPart();return}returnToStats=null;
 stockOrderOrigin=null;
 cancel();closeHistoryMenu();historySection=null;historyRows=null;historyError=null;closeViewer();
 if(selected&&returnToClub&&skipClub!==true){
  const saved=returnToClub;returnToClub=null;selected=null;clubHistory=true;searchOpen=false;historySort=saved.sort;machineFilter=saved.machine;dateFilter=saved.date;
  if(saved.refresh){const pending=loadClubHistory(),expected=requestId;pending.then(()=>{if(clubHistory&&requestId===expected){host.scrollTop=saved.scrollTop;const scroll=historySection?.querySelector('.stock-history-scroll');if(scroll)scroll.scrollLeft=saved.scrollLeft}});return}renderClubHistory(saved.rows);header();host.scrollTop=saved.scrollTop;const scroll=historySection.querySelector('.stock-history-scroll');if(scroll)scroll.scrollLeft=saved.scrollLeft;return;
 }
 selected=null;clubHistory=false;returnToClub=null;searchOpen=listSearchOpen;
 const wrap=node('div','stock-wrap');grid=node('div','stock-grid');wrap.append(grid);host.replaceChildren(wrap);header();draw();host.scrollTop=listScroll;
}
async function deleteSelected(item){if(window.siteCan&&!window.siteCan((item.bowling_center==='STORE'?'store':'stock')+'.delete'))return;
 if(stockDeleting||!visible||!item||selected?.part_id!==item.part_id||item.bowling_center!==selectedCenter)return;
 if(!window.confirm('Удалить запчасть '+item.part_number+' из '+item.bowling_center+'?\n\nВсе её операции также будут удалены. Отменить это действие нельзя.'))return;
 cancel();closeViewer();closeHistoryMenu();const id=requestId,center=selectedCenter,partId=item.part_id;aborter=new AbortController();const signal=aborter.signal;
 stockDeleting=true;header(true);matte(true);
 const current=()=>visible&&stockDeleting&&id===requestId&&selected?.part_id===partId&&selectedCenter===center&&!signal.aborted;
 try{
  const t=await document.getElementById('gameFrame').contentWindow.gameManualToken();if(!t)throw Error('Войдите в аккаунт заново.');
  const params=new URLSearchParams({club:center,part_id:partId});
  const r=await fetch(BASE+'/functions/v1/stock-part?'+params,{method:'DELETE',headers:{apikey:KEY,Authorization:'Bearer '+t},cache:'no-store',signal});
  const data=await r.json().catch(()=>null);if(!r.ok||!data?.ok)throw Error(data?.message||'Сервер не подтвердил удаление.');
  if(!current())return;
  items=items.filter(x=>!(x.part_id===partId&&x.bowling_center===center));
  if(returnToClub?.rows)returnToClub.rows=returnToClub.rows.filter(x=>!(x.part_id===partId&&x.bowling_center===center));
  const prefix=center+'|'+partId+'|';for(const [key,entry] of protectedPhotos)if(key.startsWith(prefix)){if(entry.url)URL.revokeObjectURL(entry.url);protectedPhotos.delete(key)}
  stockDeleting=false;backToList();
  if(data.photo_cleanup_pending)window.alert('Запчасть и операции удалены. Не удалось очистить собственное фото в Cloudinary.');
 }catch(e){if(current())window.alert('Не удалось удалить запчасть: '+e.message)}
 finally{if(current()){stockDeleting=false;header();matte(false)}}
}
async function loadDetail(item){
 if(stockDeleting||!visible||!item||item.bowling_center!==selectedCenter)return;
 cancel();const id=requestId,center=selectedCenter,partId=item.part_id;aborter=new AbortController();const signal=aborter.signal;
 selected=item;header(true);matte(true);renderDetail(item,null);
 const current=()=>visible&&id===requestId&&selected?.part_id===partId&&selectedCenter===center&&!signal.aborted;
 try{
  const t=await document.getElementById('gameFrame').contentWindow.gameManualToken();if(!t)throw Error('Войдите в аккаунт заново.');
  const filters={part_id:'eq.'+partId,bowling_center:'eq.'+center};
  const [fresh,ledger,prices,clubs,lsPrices]=await Promise.all([
    fetchRows(t,stockTable(center),{select:'part_id,part_number,bowling_center,image_url,stock_quantity,has_own_photo,created_at',...filters},signal),
    fetchRows(t,'part_operations',{select:'operation_id,occurred_at,time_known,part_id,bowling_center,operation_type,quantity,equipment_id,buyer,buyer_directory_id',...filters,order:'occurred_at.desc,operation_id.desc'},signal),readReferencePrices(t,center,signal),historyBuyerClubs(t,center,signal),readStoreCatalogPrices(center,signal)
  ]);
  if(!current())return;referencePrices=prices;storeCatalogPrices=lsPrices;buyerClubs=new Map(clubs.map(c=>[c.id,c]));
  const found=fresh.find(x=>x.part_id===partId&&x.bowling_center===center),operations=ledger.filter(x=>x.part_id===partId&&x.bowling_center===center);
  if(!found){items=items.filter(x=>x.part_id!==partId);selected={...item,stock_quantity:operations.length?operations.reduce((sum,x)=>sum+signedQuantity(x),0):null};renderDetail(selected,operations,operations.length?null:'Запчасть больше недоступна.');return}
  selected={...item,...found};items=items.map(x=>x.part_id===partId?selected:x);
  renderDetail(selected,operations);
 }catch(e){if(current())renderDetail(item,null,'Не удалось получить операции: '+e.message)}
 finally{if(current()){header();matte(false)}}
}
function renderClubHistory(rows,error){
 closeHistoryMenu();const wrap=node('div','stock-detail-wrap stock-club-history-wrap'),section=node('section','stock-history');
 historySection=section;historyRows=Array.isArray(rows)?rows:null;historyError=error||null;
 wrap.append(section);host.replaceChildren(wrap);drawHistory();
}
function openClubHistory(){
 if(!visible||!selectedCenter||selected||clubHistory)return;
 historySort={key:'date',dir:-1};machineFilter=null;dateFilter=null;listScroll=host.scrollTop;listSearchOpen=searchOpen;
 searchOpen=false;clubHistory=true;returnToClub=null;grid=null;closeViewer();host.scrollTop=0;loadClubHistory();
}
async function loadClubHistory(){
 if(!visible||!selectedCenter||!clubHistory)return;
 cancel();const id=requestId,center=selectedCenter;aborter=new AbortController();const signal=aborter.signal;
 header(true);matte(true);renderClubHistory(null);
 const current=()=>visible&&clubHistory&&id===requestId&&selectedCenter===center&&!signal.aborted;
 try{
  const t=await document.getElementById('gameFrame').contentWindow.gameManualToken();if(!t)throw Error('Войдите в аккаунт заново.');
  const [ledger,clubs]=await Promise.all([fetchRows(t,'part_operations',{select:'operation_id,occurred_at,time_known,part_id,bowling_center,operation_type,quantity,equipment_id,buyer,buyer_directory_id',bowling_center:'eq.'+center,order:'occurred_at.desc,operation_id.desc'},signal),historyBuyerClubs(t,center,signal)]);
  if(!current())return;
  buyerClubs=new Map(clubs.map(c=>[c.id,c]));const partNames=new Map(items.map(x=>[x.part_id,x.part_number]));
  renderClubHistory(ledger.filter(x=>x.bowling_center===center).map(x=>({...x,part_number:partNames.get(x.part_id)||partLabel(x)})));
 }catch(e){if(current())renderClubHistory(null,'Не удалось получить операции: '+e.message)}
 finally{if(current()){header();matte(false)}}
}
async function load(){
 if(!visible||!identity||!selectedCenter)return;
 if(newPart||takeForm||storeExport||stockStats||optPage)return;if(clubHistory){loadClubHistory();return}if(selected){loadDetail(selected);return}
 cancel();const id=requestId,center=selectedCenter;aborter=new AbortController();const signal=aborter.signal;grid=null;header(true);matte(true);
 try{
  const t=await document.getElementById('gameFrame').contentWindow.gameManualToken();
  if(!t)throw Error('Войдите в аккаунт заново.');
  const [rows,prices,lsPrices]=await Promise.all([fetchRows(t,stockTable(center),{select:'part_id,part_number,bowling_center,image_url,stock_quantity,has_own_photo,created_at',bowling_center:'eq.'+center,order:'created_at.desc.nullslast,part_number.asc'},signal),readReferencePrices(t,center,signal),readStoreCatalogPrices(center,signal)]);
  // Only use a verified library image of the same part number when the old
  // AppSheet photo has not yet been transferred. Never expose legacy paths.
  // Start visible private thumbnails while the optional library lookup runs.
  for(const row of rows.slice(0,2))if(row.has_own_photo&&row.bowling_center===center)privatePhoto(row,'thumb',t).catch(()=>{});
  if(rows.some(x=>!x.has_own_photo&&!safeImage(x.image_url))){
   try{
    const library=await fetchRows(t,'parts_library',{select:'part_number,image_url',order:'part_number.asc'},signal);
    const exact=new Map(library.map(x=>[String(x.part_number),safeImage(x.image_url)])),known=new Map();
    for(const item of library){const key=normalize(item.part_number),url=safeImage(item.image_url);if(known.has(key)&&known.get(key)!==url)known.set(key,null);else if(!known.has(key))known.set(key,url)}
    for(const row of rows)if(!row.has_own_photo&&!safeImage(row.image_url))row.library_image=exact.get(String(row.part_number))||known.get(normalize(row.part_number))||null;
   }catch(e){if(signal.aborted)throw e}
  }
  if(!visible||id!==requestId||selectedCenter!==center)return;referencePrices=prices;storeCatalogPrices=lsPrices;items=rows.filter(x=>x?.part_number&&x.bowling_center===center).sort(compareStock);
  const wrap=node('div','stock-wrap');grid=node('div','stock-grid');wrap.append(grid);host.replaceChildren(wrap);const restore=schemeReturn?.identity===identity?schemeReturn:null;schemeReturn=null;if(restore){query=String(restore.query||'');searchOpen=!!restore.searchOpen;listSearchOpen=searchOpen;listScroll=Math.max(0,Number(restore.listScroll)||0)}header();draw();host.scrollTop=restore?listScroll:0;
  if(restore?.detail){const match=items.find(p=>String(p.part_id)===String(restore.partId)&&p.bowling_center===center);if(match){stockOrderOrigin=restore.orderOrigin||null;returnToClub=restore.clubOrigin||null;returnToStats=canStockStats()&&restore.statsOrigin?.identity===identity&&restore.statsOrigin?.center===center?restore.statsOrigin:null;historySort=restore.historySort||{key:'date',dir:-1};machineFilter=restore.machineFilter||null;dateFilter=restore.dateFilter||null;searchOpen=false;selected=match;grid=null;closeViewer();const pending=loadDetail(match),expected=requestId;pending.then(()=>{if(visible&&requestId===expected&&selected?.part_id===match.part_id){host.scrollTop=Math.max(0,Number(restore.detailScroll)||0);const s=historySection?.querySelector('.stock-history-scroll');if(s)s.scrollLeft=Math.max(0,Number(restore.historyScrollX)||0)}});return}}
  if(pendingOrderPart&&pendingOrderPart.identity===identity){const target=pendingOrderPart;pendingOrderPart=null;const match=items.find(p=>String(p.part_id)===target.partId&&p.bowling_center===center);if(match){stockOrderOrigin=target.origin;openDetail(match);return}window.alert('Запчасть больше не доступна в выбранном клубе.');}
 }catch(e){if(!visible||id!==requestId||signal.aborted)return;header();host.replaceChildren(message('Не удалось загрузить запчасти',e.message))}
 finally{if(visible&&id===requestId){matte(false);if(grid&&saleReturn?.identity===identity&&saleReturn.source===(storeMode?'store':'stock')){const saved=saleReturn;saleReturn=null;restorePage(saved.screen)}}}
}
function reset(){disposeOpt();buyerClubs.clear();referencePrices=null;storeCatalogPrices=null;stockStats=null;returnToStats=null;disposeStoreExport();window.smbBarcodeScanner?.close();cancel();stockOrderOrigin=null;stockDeleting=false;disposeNewPart();disposeTake();resetPrivatePhotos();closeHistoryMenu();historySection=null;historyRows=null;historyError=null;machineFilter=null;dateFilter=null;historySort={key:'date',dir:-1};closeViewer();items=[];grid=null;selected=null;clubHistory=false;returnToClub=null;listScroll=0;listSearchOpen=false;searchOpen=false;query='';document.body.classList.remove('stock-search-open')}
function openFromOrder(item,origin){
 if(window.siteCan&&!window.siteCan('stock.read'))return false;
 const account=window.siteAccount?.(),center=account?.clubs?.find(c=>c.id===account.active)?.name;if(!account?.login||!item?.part_id||item.bowling_center!==center)return false;
 const target={partId:String(item.part_id),identity:String(account.login)+'|'+center};
 if(origin?.identity===target.identity&&origin?.orderId)target.origin={identity:target.identity,partId:target.partId,orderId:String(origin.orderId),partNumber:String(origin.partNumber||item.part_number||'')};
 if(visible&&identity===target.identity){const found=items.find(p=>String(p.part_id)===target.partId&&p.bowling_center===center);if(found){stockOrderOrigin=target.origin||null;openDetail(found);return true}}
 pendingOrderPart=target;location.hash='stock';return true
}
function validOrderCreation(ctx,account){
 const center=account?.clubs?.find(c=>c.id===account.active)?.name;
 if(!account?.login||!center||!ctx?.orderId||!['receive','edit'].includes(ctx.mode)||ctx.identity!==String(account.login)+'|'+center||ctx.club!==center||!ctx.partNumber||!Number.isSafeInteger(ctx.quantity)||ctx.quantity<1||ctx.quantity>1000000)return false;
 const permission=ctx.mode==='receive'?'orders.receive':'orders.edit';
 return !account.profile||(account.profile.enabled&&(account.profile.owner||account.profile.permissions.includes('orders.read')&&account.profile.permissions.includes(permission)));
}
function hasOrderCreationAccess(account){return validOrderCreation(pendingOrderCreation||newPart?.orderReceipt,account)}
function openOrderCreation(ctx){
 if(location.hash!=='#orders'||!validOrderCreation(ctx,window.siteAccount?.()))return false;
 pendingOrderCreation=ctx;pendingOrderPart=null;location.hash='stock';return true
}
function sync(account,auth,isVisible,isStore=false){
 if(!isVisible){if(location.hash!=='#stock')pendingOrderCreation=null;if(visible){visible=false;identity='';selectedCenter='';reset();host.replaceChildren();crumbs.replaceChildren();actions.replaceChildren()}return}
 visible=true;storeMode=!!isStore;
 if(!auth||auth.checking){if(identity!=='checking'){identity='checking';selectedCenter='';reset();header(false,false);host.replaceChildren();matte(true)}return}
 if(!account?.login){if(identity!=='signed-out'){identity='signed-out';selectedCenter='';reset();header(false,false);const box=message('Войдите в аккаунт','Для просмотра запчастей требуется вход.');const b=node('button','eq-button','Перейти в настройки');b.type='button';b.onclick=()=>{location.hash='settings'};box.append(b);host.replaceChildren(box)}return}
 const center=storeMode?'STORE':account?.clubs?.find(c=>c.id===account.active)?.name;if(!center){if(identity!=='no-center'){identity='no-center';selectedCenter='';reset();header(false,false);host.replaceChildren(message('Клуб не выбран','Выберите клуб в настройках.'))}return}
 const next=String(account.login)+'|'+center;if(identity===next){if(optPage&&!optAllowed()){disposeOpt();load()}if(stockStats&&!canStockStats())closeStockStats();if(returnToStats&&!canStockStats()){returnToStats=null;header()}return}if(pendingOrderPart&&pendingOrderPart.identity!==next)pendingOrderPart=null;if(pendingOrderCreation&&pendingOrderCreation.identity!==next)pendingOrderCreation=null;identity=next;selectedCenter=center;reset();host.replaceChildren();if(pendingOrderCreation){const ctx=pendingOrderCreation;pendingOrderCreation=null;if(validOrderCreation(ctx,account)){openNewPart(ctx);return}}load();
}
document.addEventListener('click',event=>{if(!visible||selected||clubHistory||newPart||takeForm||storeExport||stockStats||optPage||optDialog||!searchOpen||crumbs.querySelector('.eq-top-search')?.contains(event.target)||actions.contains(event.target)||window.smbBarcodeScanner?.isOpen()||event.target.closest?.('.smb-part-card-action,.barcode-scanner-dialog,.stock-opt-add,.stock-opt-entry,.stock-opt-dialog'))return;setTimeout(()=>{if(visible&&searchOpen)toggleSearch(false)},0)},true);

function memoryStats(s){s=s||{};return {year:String(s.year||'all').slice(0,8),month:String(s.month||'all').slice(0,8),equipmentMetric:s.equipmentMetric==='cost'?'cost':'qty',equipmentSelectedKey:storeMode?'all':String(s.equipmentSelectedKey||'all').slice(0,180),expandedGroup:storeMode?null:String(s.expandedGroup||'').slice(0,180)}}
function memoryHistory(s){return {sort:['date','qty','part','type','equipment'].includes(s?.sort?.key)?{key:s.sort.key,dir:s.sort.dir===1?1:-1}:{key:'date',dir:-1},machine:typeof s?.machine==='string'?s.machine.slice(0,180):null,date:/^\d{4}-\d{2}-\d{2}$/.test(s?.date||'')?s.date:null}}
function capturePage(){if(!visible||!identity||!selectedCenter||(!grid&&!selected&&!stockStats&&!clubHistory&&!storeExport&&!optPage))return null;const x={view:optPage?'optimization':stockStats?'stats':storeExport?'export':selected?'detail':clubHistory?'operations':'list',scroll:host.scrollTop,query:String(query||'').slice(0,160),search:!!searchOpen,listScroll,listSearch:listSearchOpen,historyScrollX:historySection?.querySelector('.stock-history-scroll')?.scrollLeft||0};if(stockStats){x.stats=memoryStats(stockStats.settings)}if(selected){x.id=String(selected.part_id);if(hasOrderOrigin())x.orderOrigin={orderId:String(stockOrderOrigin.orderId),partNumber:String(stockOrderOrigin.partNumber||selected.part_number).slice(0,100)};if(hasStatsOrigin())x.statsOrigin={settings:memoryStats(returnToStats.settings),scroll:Number(returnToStats.scrollTop)||0};if(returnToClub)x.operationsOrigin={...memoryHistory(returnToClub),scrollTop:returnToClub.scrollTop,scrollLeft:returnToClub.scrollLeft};}if(selected||clubHistory)x.history=memoryHistory({sort:historySort,machine:machineFilter,date:dateFilter});return x}
function restorePage(x){if(!visible||!identity||!selectedCenter||!grid||document.body.classList.contains('stock-loading'))return false;const top=Math.max(0,Math.min(1000000,Number(x.scroll)||0));query=String(x.query||'').slice(0,160);searchOpen=['operations','detail'].includes(x.view)?!!x.listSearch:!!x.search;header();draw();
 if(x.view==='optimization'&&optAllowed()){openOpt();if(optPage)optPage.restoreScroll=top;return true}
 if(x.view==='stats'&&canStockStats()){openStockStats();if(stockStats){stockStats.settings=memoryStats(x.stats);stockStats.restoreScroll=top}return true}
 if(x.view==='export'&&mayExportStore()){openStoreExport();return true}
 if(x.view==='operations'){openClubHistory();listScroll=Math.max(0,Number(x.listScroll)||0);const h=memoryHistory(x.history);historySort=h.sort;machineFilter=h.machine;dateFilter=h.date;const seq=requestId;const wait=()=>{if(!visible||seq!==requestId||!clubHistory)return;if(document.body.classList.contains('stock-loading')){setTimeout(wait,80);return}host.scrollTop=top;const sc=historySection?.querySelector('.stock-history-scroll');if(sc)sc.scrollLeft=Math.max(0,Number(x.historyScrollX)||0)};setTimeout(wait,80);return true}
 if(x.view==='detail'){const item=items.find(p=>String(p.part_id)===String(x.id)&&p.bowling_center===selectedCenter);if(item){if(x.orderOrigin?.orderId&&!storeMode&&window.siteCan?.("orders.read"))stockOrderOrigin={identity,partId:String(item.part_id),orderId:String(x.orderOrigin.orderId).slice(0,180),partNumber:String(x.orderOrigin.partNumber||item.part_number).slice(0,100)};if(x.statsOrigin&&canStockStats()){returnToStats={identity,center:selectedCenter,settings:memoryStats(x.statsOrigin.settings),scrollTop:Math.max(0,Number(x.statsOrigin.scroll)||0)}}else if(x.operationsOrigin){const h=memoryHistory(x.operationsOrigin);returnToClub={refresh:true,sort:h.sort,machine:h.machine,date:h.date,scrollTop:Math.max(0,Number(x.operationsOrigin.scrollTop)||0),scrollLeft:Math.max(0,Number(x.operationsOrigin.scrollLeft)||0)}}openDetail(item,!!(returnToStats||returnToClub));listScroll=Math.max(0,Number(x.listScroll)||0);const h=memoryHistory(x.history);historySort=h.sort;machineFilter=h.machine;dateFilter=h.date;const seq=requestId;const wait=()=>{if(!visible||seq!==requestId||String(selected?.part_id)!==String(item.part_id))return;if(document.body.classList.contains('stock-loading')){setTimeout(wait,80);return}host.scrollTop=top;const sc=historySection?.querySelector('.stock-history-scroll');if(sc)sc.scrollLeft=Math.max(0,Number(x.historyScrollX)||0)};setTimeout(wait,80);return true}}
 host.scrollTop=top;return true}

window.smbStock={capturePage,restorePage,sync,queueSaleReturn,validSaleReturn,openFromOrder,openOrderCreation,hasOrderCreationAccess,restoreScheme:origin=>{schemeReturn=origin},clearNavigation:()=>{saleReturn=null;pendingOrderPart=null;pendingOrderCreation=null;stockOrderOrigin=null;schemeReturn=null}};
})();
