/* Private Ukraine bowling directory, independent of SMB account centres. */
(()=>{'use strict';
const BASE='https://gntmfiuqvjyfhgjrqxim.supabase.co',KEY='sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd',TABLE='/rest/v1/smb_bowling_directory';
const $=id=>document.getElementById(id),host=$('directoryHost'),crumbs=$('directoryCrumbs'),actions=$('directoryActions');
const node=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=String(txt);return e};
const icons={external:'<path d="M13 5h6v6M19 5l-8 8M19 13v6H5V5h6"/>',add:'<path d="M12 5v14M5 12h14"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',refresh:'<path d="M20 11a8 8 0 1 0-2.3 6M20 4v7h-7"/>',edit:'<path d="m15 5 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15z"/>',trash:'<path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 10v7m4-7v7"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',back:'<path d="m15 18-6-6 6-6"/>',pin:'<path d="M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',phone:'<path d="M22 16.9V20a2 2 0 0 1-2.2 2 18 18 0 0 1-8-2.8 18 18 0 0 1-5.5-5.5 18 18 0 0 1-2.8-8A2 2 0 0 1 5.5 3h3a2 2 0 0 1 2 1.7l.7 3a2 2 0 0 1-.6 2.1l-1.3 1.3a14 14 0 0 0 4.6 4.6l1.3-1.3a2 2 0 0 1 2.1-.6l3 .7a2 2 0 0 1 1.7 2.4Z"/>',viber:'<path d="M20 14c0 3-3.5 5-8 5h-2l-4 3v-4c-2-1-3-3-3-6V8c0-3 3-5 8-5s10 2 10 5v3"/><path d="M8 8c.4 3.3 2.7 5.5 6 6l1.4-1.4-2.3-1.6-1 1a7 7 0 0 1-2.2-2.3l1-1L9.4 6.7 8 8Z"/><path d="M15 6c1.6.3 2.5 1.3 2.8 2.8M15 3c3 .5 5 2.5 5.5 5.5"/>',telegram:'<path d="m3 11 18-8-4 18-6-5-3 3 1-5 9-8-11 7-4-2Z"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',check:'<path d="m5 12 4 4L19 6"/>',alert:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5m0 4h.01"/>'};
const icon=k=>'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>';
const btn=(label,fn,cls='directory-button')=>{const b=node('button',cls,label);b.type='button';b.onclick=fn;return b};
const act=(kind,label,fn,tone='search')=>{const b=btn('',fn,'smb-header-action eq-tone-'+tone);b.innerHTML=icon(kind);b.title=label;b.setAttribute('aria-label',label);return b};
const allowed=a=>!!a?.login&&a.profile?.enabled===true&&(a.profile.owner===true||a.profile.permissions.includes('bowling-centers.read'));const can=k=>!!window.siteCan?.('bowling-centers.'+k);
const maps=()=>window.smbProfiles?.centerMaps;
const clean=s=>String(s??'').trim();
const directoryAddress=row=>{const address=clean(row.address),city=clean(row.city);return address&&city&&!address.toLocaleLowerCase().includes(city.toLocaleLowerCase())?city+' · '+address:address||city};
function normalizeInstagram(raw){
 const v=clean(raw);if(!v)return '';
 if(/^@?[A-Za-z0-9._]{1,30}$/.test(v))return 'https://www.instagram.com/'+v.replace(/^@/,'')+'/';
 const m=v.match(/^(?:https?:\/\/)?(?:(?:www|m)\.)?instagram\.com\/([^?#]*)(?:[?#].*)?$/i);if(!m)return null;
 const p=m[1].replace(/^\/+|\/+$/g,'');if(!p||!(/^[A-Za-z0-9._%/-]+$/.test(p))||p.split('/').some(part=>!part||part==='.'||part==='..'))return null;
 const url='https://www.instagram.com/'+p+'/';return url.length<=500?url:null;
}
function instagramRow(raw){const url=normalizeInstagram(raw);if(!url)return null;const x=node('div','directory-info-row directory-instagram-row'),label=node('small','','Instagram'),link=node('a','directory-instagram-link');link.href=url;link.target='_blank';link.rel='noopener noreferrer';const path=url.slice('https://www.instagram.com/'.length).replace(/\/$/,'');const external=node('span','directory-instagram-arrow');external.innerHTML=icon('external');link.append(node('span','',path.includes('/')?'Открыть Instagram':'@'+path),external);x.append(label,link);return x}

const laneText=n=>n==null?'Дорожки не указаны':n+' '+(n%100>=11&&n%100<=14?'дорожек':n%10===1?'дорожка':n%10>=2&&n%10<=4?'дорожки':'дорожек');
function normalizeWebsite(raw){const v=clean(raw);if(!v)return '';if(v.length>1000)return null;try{const u=new URL(/^[a-z][a-z0-9+.-]*:/i.test(v)?v:'https://'+v);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||!u.hostname.includes('.')||/\s/.test(v))return null;return u.href.length<=1000?u.href:null}catch{return null}}
function websiteRow(raw){const url=normalizeWebsite(raw);if(!url)return null;const x=node('div','directory-info-row'),link=node('a','directory-instagram-link');link.href=url;link.target='_blank';link.rel='noopener noreferrer';const arrow=node('span','directory-instagram-arrow');arrow.innerHTML=icon('external');link.append(node('span','',new URL(url).hostname.replace(/^www\./,'')),arrow);x.append(node('small','','Сайт'),link);return x}
function publicPhoneRow(raw){const phone=clean(raw),href=phoneHref(phone);if(!href)return null;const x=node('div','directory-info-row'),line=node('div','directory-public-phone'),controls=node('div','directory-contact-actions'),call=node('a','directory-local-action add'),copy=btn('',()=>copyPhone(phone,copy),'directory-local-action');call.href=href;call.innerHTML=icon('phone');call.setAttribute('aria-label','Позвонить в боулинг-центр');copy.innerHTML=icon('copy');copy.setAttribute('aria-label','Копировать общий телефон');controls.append(call);appendMessengerActions(controls,phone);controls.append(copy);line.append(node('strong','directory-phone',phone),controls);x.append(node('small','','Телефон боулинг-центра'),line);return x}
const marker=r=>({code:r.name,latitude:r.latitude,longitude:r.longitude,enabled:r.is_open,id:r.id});

const cityAliases={'киев':'київ','kiev':'київ','kyiv':'київ','харьков':'харків','kharkov':'харків','kharkiv':'харків','одесса':'одеса','odessa':'одеса','odesa':'одеса','львов':'львів','lviv':'львів','lvov':'львів','днепр':'дніпро','днепропетровск':'дніпро','dnipro':'дніпро','dnepr':'дніпро','запорожье':'запоріжжя','zaporizhzhia':'запоріжжя','николаев':'миколаїв','mykolaiv':'миколаїв','чернигов':'чернігів','тернополь':'тернопіль','ровно':'рівне','луцк':'луцьк','винница':'вінниця','хмельницкий':'хмельницький','ивано-франковск':'івано-франківськ','кропивницкий':'кропивницький','черновцы':'чернівці',"бровары":"бровари","черкассы":"черкаси","славское":"славсько","смела":"сміла","бердичев":"бердичів","каменец":"кам'янець","подольский":"подільський","сумы":"суми","кривой":"кривий","рог":"ріг","белая":"біла","церковь":"церква","чернигов":"чернігів","черниговская":"чернігівська","винницкая":"вінницька","киевская":"київська"};
function searchText(value){return String(value??'').normalize('NFKC').toLocaleLowerCase().replace(/[а-яёіїєґa-z]+(?:-[а-яёіїєґa-z]+)*/gu,w=>cityAliases[w]||w).replace(/[ё]/g,'е').replace(/[ії]/g,'и').replace(/є/g,'е').replace(/ґ/g,'г').replace(/ь/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
const latinMap={а:'a',б:'b',в:'v',г:'h',д:'d',е:'e',ж:'zh',з:'z',и:'i',й:'i',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ы:'y',э:'e',ю:'iu',я:'ia'};
const latin=s=>s.replace(/[а-я]/g,x=>latinMap[x]||x);
// Alternative name spellings are search-only; stored club names never change.
const directoryNameAliases={"ASTRO BOWLING":"астро боулинг астро боулінг","BLOCKBUSTER":"блокбастер блок бастер блокбустер","BOWLING RESPUBLIKA":"республика республіка боулинг республика боулінг республіка republica respublika republika","BROOKLYN":"бруклин бруклін бруклин клуб","CHILI BAR":"чили бар чілі бар чилі бар чилли бар","CITY BOWLING":"сити боулинг сіті боулінг сити боуллинг","COSMOS BOWLING":"космос боулинг космос боулінг cosmos kosmos","ENERGY":"энерджи енерджи енерджі энергия енергія","FANTASY TOWN":"фэнтези таун фентези таун фентезі таун фантази таун фантазі таун депот депо","FLASHBOWL":"флешбол флэшбол флешбоул флэшбоул флеш боул флеш бол flash bowl","FUN PARK":"фан парк фанпарк фун парк фън парк","GANZ":"ганз ганц ґанц","GEORGE'S CLUB":"джордж клуб джорджес клуб джорджс клуб джорджіз клуб джорджиз клуб джордж george georges","GRAND PARK":"гранд парк грандпарк ґранд парк","GULLIVER BOWLING":"гулливер гулівер гуливер ґулівер боулинг боулінг","HIGH FIVE":"хай файв хайфайв хай фаєв хай файф","HUTIR BOWLING":"хутор хутір хутир боулинг боулінг khutir khutor","Liberty Hall":"либерти холл ліберті хол ліберті холл либерти хол либерти холл","LOUNGE BOWLING CLUB":"лаунж боулинг лаундж боулинг лаунж боулінг лаундж боулінг лонж лаундж клуб","LUCKY STRIKE":"лаки страйк лэки страйк лакі страйк ліккі страйк лакистрайк лакістрайк","LUCKY STRIKE KH":"лаки страйк лакі страйк лакистрайк лакістрайк харьков харків","MAXIMYM":"максимум максімум maximym maximum","NIKAS":"никас нікас","ORANGE BOWLING":"оранж орандж орендж ориндж оранже боулинг боулінг","PANORAMA CLUB":"панорама клуб панорама боулинг панорама боулінг","PAPASHON":"папашон папашён папашен папашон боулинг Papashon","SILVER":"сильвер сілвер сільвер силвер","SKYMALL BOWLING":"скаймолл скаймол скай молл скай мол скаймалл скаймал sky mall боулинг боулінг","STRIKE CITY":"страйк сити страйк сіті страйксити страйксіті","THE BIG LEBOWSKI":"большой лебовски великій лебовськи великий лебовські биг лебовски біг лебовські лебовски лебовский","V&P":"в и п в та п ви пи ві енд пі в энд п v p вип","VELVET":"велвет вельвет велвэт","VINTAGE":"винтаж вінтаж винтидж вінтедж","WHITE BALL":"вайт бол вайт болл вайтбол вайтболл белый шар біла куля вайт бал","АВАТАР":"avatar аватар","Анастасія":"анастасия анастасія anastasiya anastasia","БАЗИС":"базіс bazis basis","Боулінг-клуб 24":"боулинг клуб 24 боулінг 24 bowling 24 bowling club 24","ГАЛАКТИКА":"галактика galaktika galaxy","Галерея Бальзак":"галерея бальзак gallery balzac galereya balzak","Готель «Україна»":"отель украина гостиница украина готель україна hotel ukraine hotel ukraina","ДЕСЯТКА":"десятка desyatka desiatka","ІРИС — Деренівська Купіль":"ирис ірис дереновская купель деренівська купіль деренивская купель деренівська купель iris derenivska kupil","Капіталіст":"капиталист капіталіст capitalist kapitalist","ЛАВИНА":"лавина лавіна lavina lavyna","ЛЮДИ FUSION PLACE":"люди фьюжн плейс люди фюжн плейс люди ф'южн плейс люди ф’южн плейс людi фьюжн fusion place","МАГНІТ":"магнит магніт magnit mahnit","МІСТО":"мисто місто мисто misto","ПАНОРАМА":"панорама panorama","ПРАГА":"прага praha praga","СФЕРА СВ":"сфера св сфера sphere sv sfera","ТЕРМІНАЛ":"терминал термінал terminal","ТРІУМФ":"триумф тріумф triumph triumf","ТУРБІНА":"турбина турбіна turbina turbine","У Миколи Беліка":"у николая белика у миколы белика у миколи беліка микола белик николай белик","Фа-Соль":"фасоль фа соль фа-соль fa sol fasol","Цивілізація":"цивилизация цивілізація civilization civilizatsiya","ШТОРМ":"шторм storm shtorm"};
const nameKey=value=>searchText(value).replace(/\s+/g,'');
const aliasIndex=new Map(Object.entries(directoryNameAliases).map(([name,variants])=>[nameKey(name),variants]));
const commonNameWords={bowling:'боулінг боулинг',club:'клуб',park:'парк',hall:'хол холл зал',city:'сіті сити',strike:'страйк',bowl:'боул бол',mall:'мол молл',hotel:'готель отель'};
function nameVariants(name){const base=searchText(name),words=base.split(/\s+/).map(w=>commonNameWords[w]||'').join(' ');return [name,aliasIndex.get(nameKey(name))||'',words].join(' ')}

// Ukrainian telephone forms are equivalent for exact directory searches.
function directoryPhoneKey(raw){
 const v=clean(raw).normalize('NFKC');
 if(!/^\+?[\d\s().\-\u2010-\u2015]+$/.test(v))return '';
 const n=v.replace(/\D/g,'');
 if(/^380\d{9}$/.test(n))return n;
 if(/^00380\d{9}$/.test(n))return n.slice(2);
 if(v.startsWith('+'))return '';
 if(/^80\d{9}$/.test(n))return '3'+n;
 if(/^0\d{9}$/.test(n))return '38'+n;
 return '';
}
function directoryContactPhones(row){
 return [row.public_phone,...(Array.isArray(row.contacts)?row.contacts:[]).filter(c=>c&&typeof c==='object').map(c=>c.phone)];
}
function matches(row,q){const phone=directoryPhoneKey(q);if(phone)return directoryContactPhones(row).some(v=>directoryPhoneKey(v)===phone);const tokens=searchText(q).split(/\s+/).filter(Boolean);if(!tokens.length)return true;const people=(Array.isArray(row.contacts)?row.contacts:[]).filter(c=>c&&typeof c==='object').flatMap(c=>[c.name,c.role,c.phone,String(c.phone||'').replace(/\D/g,'')]);const text=searchText([nameVariants(row.name),row.city,row.address,row.equipment,equipmentLabel(row.equipment),row.instagram_url,row.website_url,row.public_phone,String(row.public_phone||'').replace(/\D/g,''),...people].join(' '));const transliterated=latin(text);return tokens.every(t=>text.includes(t)||transliterated.includes(latin(t)))}

// Equipment analytics use one mutually exclusive group per club; AMF and QubicaAMF are the same group.
const equipmentGroups=[['Brunswick','Brunswick'],['AMF','AMF'],['VPS','VPS / VIA'],['other','Другое'],['mixed','Смешанное'],['unknown','Не указано']];
function equipmentGroup(value){
 const raw=clean(value).normalize('NFKC').toLocaleLowerCase();
 if(!raw||/^(?:[-—–]+|не указано|неизвестно|unknown|n\/a)$/.test(raw))return 'unknown';
 const names=[];
 if(/\bbrunswick\b|брунсвик|брансуик|брансвик|брансвик/.test(raw))names.push('Brunswick');
 if(/amf|(?:^|[^а-яё])амф(?:$|[^а-яё])/.test(raw))names.push('AMF');
 if(/\b(?:vps|via|switch)\b|(?:^|[^а-яё])(?:впс|виа|свич|свитч)(?:$|[^а-яё])/.test(raw))names.push('VPS');
 return names.length>1?'mixed':names[0]||'other';
}
function equipmentLabel(value){
 const group=equipmentGroup(value);
 if(group==='unknown')return '';
 if(group==='other'||group==='mixed')return clean(value);
 return equipmentGroups.find(([key])=>key===group)?.[1]||clean(value);
}
// Keep specific existing models when an unrelated field is edited; new choices use the directory's manufacturer groups.
function equipmentSelect(raw){
 const original=clean(raw),group=equipmentGroup(original);
 const select=node('select'),choices=[['','Не указано'],['Brunswick','Brunswick'],['AMF','AMF'],['VPS / VIA','VPS / VIA']];
 const initial=equipmentLabel(original);
 if(initial&&!choices.some(([value])=>value===initial))choices.push([initial,initial]);
 for(const [value,label] of choices){const option=node('option','',label);option.value=value;select.append(option)}
 select.value=initial;select.setAttribute('aria-label','Оборудование');
 const result=()=>select.value===initial&&original&&group!=='unknown'?(group==='Brunswick'&&/^(?:брунсвик|брансвик|брансвик|брунзвик)$/i.test(original)?'Brunswick':original):select.value;
 return {select,result};
}
function equipmentSummary(items){
 const stats=new Map(equipmentGroups.map(([key,label])=>[key,{key,label,clubs:0,open:0}]));
 for(const row of items){const group=stats.get(equipmentGroup(row.equipment));group.clubs++;if(row.is_open)group.open++}
 return [...stats.values()].filter(x=>x.clubs>0||['Brunswick','AMF','VPS','unknown'].includes(x.key));
}
const clubsText=n=>n+' '+(n%100>=11&&n%100<=14?'клубов':n%10===1?'клуб':n%10>=2&&n%10<=4?'клуба':'клубов');
function drawEquipment(){
 if(!equipmentBox)return;
 const stats=equipmentSummary(rows.filter(r=>matches(r,query)));
 const grid=node('div','directory-equipment-grid'),head=node('div','directory-equipment-head');
 head.append(node('strong','','Оборудование'));
 if(equipmentFilter)head.append(btn('Сбросить',()=>chooseEquipment(''),'directory-equipment-reset'));
 for(const s of stats){
  const b=btn('',()=>chooseEquipment(s.key),'directory-equipment-stat'+(equipmentFilter===s.key?' selected':''));
  b.setAttribute('aria-pressed',String(equipmentFilter===s.key));
  b.append(node('span','directory-equipment-stat-name',s.label),node('strong','',clubsText(s.clubs)),node('small','directory-equipment-open','Открыто: '+s.open));
  grid.append(b);
 }
 equipmentBox.replaceChildren(head,grid);
}
function chooseEquipment(key){equipmentFilter=equipmentFilter===key?'':key;drawList();updateMapFilter()}

function filteredRows(){return rows.filter(r=>matches(r,query)&&(!equipmentFilter||equipmentGroup(r.equipment)===equipmentFilter)).sort((a,b)=>Number(b.is_open)-Number(a.is_open)||a.name.localeCompare(b.name,'ru'))}
function updateMapFilter(){if(!mapRef||screen!=='list')return;const pts=filteredRows().map(marker);mapRef.smbFilteredRows=pts;mapRef.smbFilterActive=!!query.trim()||!!equipmentFilter;clearTimeout(mapTimer);const map=mapRef;mapTimer=setTimeout(()=>{if(active&&screen==='list'&&map===mapRef)map.smbUpdateMarkers?.(pts,map.smbFilterActive)},100)}
function toggleSearch(on){if(!active||screen!=='list'||loading||busy)return;searchOpen=!!on;if(!on)query='';header();drawList();updateMapFilter();if(on)searchInput?.focus()}

let pendingSale=null,saleOrigin=null;
let active=false,identity='',rows=[],screen='list',selected=null,editRow=null,epoch=0,controller=null,busy=false,loading=false,searchOpen=false,query='',equipmentFilter='',mapRef=null,cancelAddress=null,listBox=null,countBox=null,equipmentBox=null,entryStatus=null,searchField=null,searchInput=null,searchButton=null,mapTimer=null;
function stopMap(){clearTimeout(mapTimer);mapTimer=null;cancelAddress?.();cancelAddress=null;if(mapRef){maps()?.clear();mapRef=null}}
function clear(){pendingSale=saleOrigin=null;epoch++;controller?.abort();controller=null;stopMap();rows=[];selected=editRow=null;screen='list';busy=false;loading=false;searchOpen=false;query='';equipmentFilter='';listBox=null;countBox=null;equipmentBox=null;host.replaceChildren();crumbs.replaceChildren();actions.replaceChildren();host.classList.remove('directory-loading')}
function sync(account,auth,on){const next=!!on&&allowed(account),id=next?String(account.login)+'|'+['create','edit','delete'].map(k=>Number(can(k))).join(''):'';if(next&&active&&identity===id)return;if(active||identity)clear();active=next;identity=id;if(!active)return;load()}
function resetScreen(s){stopMap();screen=s;host.replaceChildren();host.scrollTop=0;listBox=null;countBox=null;equipmentBox=null;entryStatus=null;header()}
function wrap(){const w=node('div','directory-wrap');host.append(w);return w}
function card(cls=''){return node('section',('directory-card '+cls).trim())}
function returnSale(mode='origin'){if(!saleOrigin||!window.smbStock?.queueSaleReturn(saleOrigin,mode))return;const source=saleOrigin.source;saleOrigin=null;location.hash=source}
function openFromSale(id,origin){if(!window.smbStock?.validSaleReturn(origin)||!can('read')||!id||location.hash!=='#'+origin.source)return false;pendingSale={id,origin};return true}
function saleCrumbs(){if(!saleOrigin||!window.smbStock?.validSaleReturn(saleOrigin))return;
 const sep=()=>node('span','eq-crumb-sep','›'),o=saleOrigin;crumbs.append(btn(o.source==='store'?'Магазин':'Запчасти',()=>returnSale('list'),'eq-crumb-link'),sep());
 if(o.screen.operationsOrigin)crumbs.append(btn('Операции',()=>returnSale('operations'),'eq-crumb-link'),sep());
 const title=o.screen.view==='operations'?'Операции':o.screen.view==='stats'?'Статистика':o.partLabel||'Запчасть';crumbs.append(btn(title,()=>returnSale('origin'),'eq-crumb-link'),sep())
}
function header(){
 searchField=searchInput=searchButton=null;crumbs.replaceChildren();actions.replaceChildren();if(!active)return;saleCrumbs();
 if(screen==='list'){
 const title=node('span',searchOpen?'eq-crumb-root eq-search-title':'eq-crumb-root','Боулинг-центры');crumbs.append(title);
 if(searchOpen){searchField=node('label','eq-top-search');searchInput=node('input');searchInput.type='search';searchInput.placeholder='Клуб или телефон';searchInput.setAttribute('aria-label','Поиск боулинг-центров по названию или телефону');searchInput.value=query;searchInput.autocomplete='off';searchInput.enterKeyHint='search';searchInput.oninput=()=>{query=searchInput.value;if(directoryPhoneKey(query))equipmentFilter='';drawList();updateMapFilter()};searchInput.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();toggleSearch(false)}else if(e.key==='Enter'){e.preventDefault();const hits=directoryPhoneKey(query)?filteredRows():[];searchInput.blur();if(hits.length===1)showDetail(hits[0])}};searchField.append(searchInput);crumbs.append(searchField)}
 searchButton=act(searchOpen?'close':'search',searchOpen?'Закрыть поиск':'Поиск центра',()=>toggleSearch(!searchOpen));searchButton.setAttribute('aria-expanded',String(searchOpen));actions.append(searchButton);
 if(!searchOpen){if(can('create'))actions.append(act('add','Добавить боулинг-центр',()=>showForm(null),'add'));actions.append(act('refresh','Обновить справочник',()=>load(),'refresh'))}
 }
 else{crumbs.append(btn('Боулинг-центры',()=>{if(!busy)showList()},'eq-crumb-link'),node('span','eq-crumb-sep','›'),node('span','eq-crumb-current',screen==='edit'?(editRow?'Редактирование':'Новый центр'):(selected?.name||'Центр')));if(screen==='detail'){if(can('edit'))actions.append(act('edit','Редактировать центр',()=>showForm(selected)));if(can('delete'))actions.append(act('trash','Удалить центр',deleteCenter,'delete'))}else actions.append(act('close','Отменить',()=>{if(!busy)editRow?showDetail(editRow):showList()}))}
 for(const b of actions.querySelectorAll('button'))b.disabled=busy||loading;
}
async function request(path,opts={}){
 const actor=identity,gen=epoch,token=await window.smbProfiles.personalToken();if(!active||actor!==identity||gen!==epoch||!token)throw Error('Войдите в аккаунт администратора.');
 const response=await fetch(BASE+TABLE+path,{...opts,headers:{apikey:KEY,Authorization:'Bearer '+token,'Content-Type':'application/json',Prefer:'return=representation',...(opts.headers||{})},cache:'no-store'});
 const result=await response.json().catch(()=>null);if(!response.ok)throw Error(result?.message||'Не удалось сохранить данные. Попробуйте ещё раз.');return result;
}
async function load(){
 if(!active||busy||loading)return;loading=true;const gen=++epoch;controller?.abort();const local=new AbortController();controller=local;resetScreen('list');host.classList.add('directory-loading');const w=wrap();w.append(card('directory-placeholder'));for(let i=0;i<2;i++)w.append(card('directory-placeholder short'));
 try{const all=[];for(let offset=0;;offset+=500){const result=await request('?select=id,name,city,address,latitude,longitude,lane_count,equipment,instagram_url,website_url,public_phone,contacts,is_open,updated_at&order=name.asc,id.asc&limit=500&offset='+offset,{signal:local.signal});if(!Array.isArray(result))throw Error('Справочник недоступен.');all.push(...result);if(result.length<500)break}if(!active||gen!==epoch)return;rows=all;const target=pendingSale;pendingSale=null;if(target&&window.smbStock?.validSaleReturn(target.origin)){const row=rows.find(r=>r.id===target.id);if(row){saleOrigin=target.origin;showDetail(row)}else showList()}else showList()}catch(e){if(gen!==epoch||!active||local.signal.aborted)return;resetScreen('list');const w=wrap();w.append(node('div','directory-error',e.message),btn('Повторить',load,'directory-button'))}finally{if(gen===epoch){loading=false;host.classList.remove('directory-loading');header()}}
}
function showList(){
 if(!active)return;selected=editRow=null;resetScreen('list');const w=wrap(),mapCard=card('directory-map-card'),map=node('div','smb-centers-map directory-map');mapCard.append(map);w.append(mapCard);mapRef=map;
 map.smbFilteredRows=filteredRows().map(marker);map.smbFilterActive=!!query.trim()||!!equipmentFilter;maps()?.draw(map,map.smbFilteredRows,c=>{const row=rows.find(r=>r.id===c.id);if(row)showDetail(row)},null,{ukraine:true,liveFilter:true,pinShape:'drop'});
 countBox=node('div','directory-status-counts');countBox.setAttribute('aria-label','Статус боулинг-центров');w.append(countBox);equipmentBox=card('directory-equipment-summary');w.append(equipmentBox);listBox=node('div','directory-list');w.append(listBox);drawList();
}
function drawList(){if(!listBox)return;drawEquipment();listBox.replaceChildren();const q=query.trim(),items=filteredRows();if(countBox){const opened=items.filter(r=>r.is_open).length;const status=(label,num,closed)=>{const s=node('div','directory-status-count'+(closed?' closed':''));s.append(node('span','directory-status-dot'),node('span','',label),node('strong','',num));return s};countBox.replaceChildren(status('Открыто',opened,false),status('Закрыто',items.length-opened,true))}
 if(!items.length){const c=card('directory-empty');c.append(node('strong','',q||equipmentFilter?'Ничего не найдено':'Пока нет боулинг-центров'));if(!q&&!equipmentFilter&&can('create'))c.append(node('p','','Нажмите плюс, чтобы добавить первый центр.'));listBox.append(c);return}
 for(const row of items){const b=btn('',()=>showDetail(row),'directory-list-card'+(!row.is_open?' directory-closed':'')),top=node('div','directory-list-top'),name=node('strong','',row.name),badge=node('span','directory-badge'+(!row.is_open?' closed':''),row.is_open?'Открыто':'Закрыто');top.append(name,badge);b.append(top);const location=directoryAddress(row);if(location)b.append(node('small','',location));const equipment=equipmentLabel(row.equipment);if(equipment)b.append(node('small','directory-equipment',equipment));listBox.append(b)}
}
function phoneHref(s){const v=String(s??'').replace(/[^\d+]/g,'');return /^\+?\d{5,20}$/.test(v)?'tel:'+v:null}
/* Open a chat only on user tap. Normalize Ukrainian local numbers and international E.164. */
function messengerPhone(raw){
 const v=clean(raw);if(!/^\+?[\d\s().-]+$/.test(v))return '';
 let n=v.replace(/\D/g,'');if(v.startsWith('+')){if(!/^[1-9]\d{6,14}$/.test(n))return ''}
 else if(n.startsWith('00'))n=n.slice(2);
 else if(/^0\d{9}$/.test(n))n='38'+n;
 else if(!/^380\d{9}$/.test(n))return '';
 if(!/^[1-9]\d{6,14}$/.test(n))return '';
 // Do not offer unsupported chat actions for Ukrainian fixed-line numbers.
 if(n.startsWith('380')&&!/^380(?:39|50|63|66|67|68|73|75|77|89|91|92|93|94|95|96|97|98|99)\d{7}$/.test(n))return '';
 return n;
}
function appendMessengerActions(controls,phone){
 const number=messengerPhone(phone);if(!number)return;
 for(const [service,label,href] of [
  ['viber','Открыть Viber','viber://chat?number='+encodeURIComponent('+'+number)],
  ['telegram','Открыть Telegram','https://t.me/+'+number]
 ]){
  const link=node('a','directory-local-action directory-messenger-'+service);link.href=href;link.rel='noreferrer';link.innerHTML=icon(service);link.title=label;link.setAttribute('aria-label',label);controls.append(link);
 }
}

let copyToastTimer=null;
function showPhoneCopyToast(message,success){let t=document.getElementById('directoryCopyToast');if(!t){t=node('div','directory-copy-toast');t.id='directoryCopyToast';t.setAttribute('role','status');t.setAttribute('aria-live','polite');document.body.append(t)}t.textContent=message;t.classList.toggle('failed',!success);t.hidden=false;clearTimeout(copyToastTimer);copyToastTimer=setTimeout(()=>{t.hidden=true},1800)}
function legacyCopyPhone(value){const t=node('textarea');t.value=value;t.readOnly=true;t.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;opacity:0.01;font-size:16px;pointer-events:none';const before=document.activeElement,selection=document.getSelection?.(),ranges=[];try{if(selection)for(let i=0;i<selection.rangeCount;i++)ranges.push(selection.getRangeAt(i).cloneRange())}catch{}document.body.append(t);let success=false;try{t.focus({preventScroll:true});t.select();t.setSelectionRange(0,value.length);success=!!document.execCommand?.('copy')}catch{}finally{t.remove();try{if(selection){selection.removeAllRanges();for(const range of ranges)selection.addRange(range)}before?.focus?.({preventScroll:true})}catch{}}return success}
async function copyDirectoryText(value,b,kind='phone'){if(b.dataset.copyPending==='1')return;const text=clean(value);if(!text)return;clearTimeout(b._copyTimer);b.dataset.copyPending='1';const original=b.dataset.copyLabel||b.getAttribute('aria-label')||(kind==='address'?'Копировать адрес':'Копировать телефон');b.dataset.copyLabel=original;let success=false;try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);success=true}}catch{}
 if(!success)success=legacyCopyPhone(text);b.dataset.copyPending='0';b.classList.toggle('directory-copy-ok',success);b.classList.toggle('directory-copy-failed',!success);b.innerHTML=icon(success?'check':'alert');b.title=success?'Скопировано':'Не удалось скопировать';b.setAttribute('aria-label',b.title);showPhoneCopyToast(kind==='address'?(success?'Адрес скопирован':'Не удалось скопировать адрес'):(success?'Номер скопирован':'Не удалось скопировать номер'),success);b._copyTimer=setTimeout(()=>{b.classList.remove('directory-copy-ok','directory-copy-failed');b.innerHTML=icon('copy');b.title=original;b.setAttribute('aria-label',original)},1600)}
function copyPhone(value,b){return copyDirectoryText(value,b,'phone')}
function copyAddress(value,b){return copyDirectoryText(value,b,'address')}
function showDetail(row){if(!active)return;selected=row;editRow=null;resetScreen('detail');const w=wrap(),loc=card('directory-detail'),top=node('div','directory-detail-top');top.append(node('strong','directory-detail-name',row.name),node('span','directory-badge'+(!row.is_open?' closed':''),row.is_open?'Открыто':'Закрыто'));loc.append(top);const line=node('div','directory-location'),address=directoryAddress(row),copy=btn('',()=>copyAddress(address,copy),'directory-local-action');copy.innerHTML=icon('copy');copy.title='Копировать адрес';copy.setAttribute('aria-label',copy.title);copy.disabled=!address;const v=node('div','directory-location-text');v.append(node('small','','Адрес'),node('span','',address||'Точка на карте'));line.append(copy,v);loc.append(line);w.append(loc);
 const mapCard=card('directory-map-card'),map=node('div','smb-centers-map directory-detail-map');mapCard.append(map);w.append(mapCard);mapRef=map;maps()?.draw(map,[marker(row)],null,null,{pinShape:'drop'});
 const details=card('directory-info');details.append(infoRow('Количество дорожек',row.lane_count==null?'—':row.lane_count),infoRow('Оборудование',equipmentLabel(row.equipment)||'Не указано'));const instagram=instagramRow(row.instagram_url);if(instagram)details.append(instagram);const website=websiteRow(row.website_url),phone=publicPhoneRow(row.public_phone);if(website)details.append(website);if(phone)details.append(phone);w.append(details);
 const people=card('directory-contacts'),head=node('div','directory-section-head');head.append(node('strong','','Ключевые сотрудники'));if(can('edit')){const add=btn('',()=>showForm(row,null,true),'directory-local-action add');add.innerHTML=icon('add');add.setAttribute('aria-label','Добавить контакт');head.append(add)}people.append(head);
 const contacts=Array.isArray(row.contacts)?row.contacts:[];if(!contacts.length)people.append(node('p','directory-subtle','Сотрудники не добавлены'));
 for(const c of contacts){if(!c||typeof c!=='object')continue;const line=node('div','directory-contact-row'),left=node('div','directory-contact-info'),name=clean(c.name),role=clean(c.role),phone=clean(c.phone);left.append(node('strong','',name||role||'Контакт'));if(name&&role)left.append(node('small','',role));if(phone)left.append(node('span','directory-phone',phone));const buttons=node('div','directory-contact-actions'),href=phoneHref(phone);if(href){const link=node('a','directory-local-action add');link.href=href;link.innerHTML=icon('phone');link.setAttribute('aria-label','Позвонить');buttons.append(link);appendMessengerActions(buttons,phone)}if(phone){const b=btn('',()=>copyPhone(phone,b),'directory-local-action');b.innerHTML=icon('copy');b.setAttribute('aria-label','Копировать телефон');buttons.append(b)}line.append(left,buttons);people.append(line)}w.append(people);
}
function infoRow(label,value){const x=node('div','directory-info-row');x.append(node('small','',label),node('strong','',value));return x}
function input(label,placeholder,value='',opts={}){const x=node('input');x.type=opts.type||'text';x.value=value??'';x.placeholder=placeholder||'';if(opts.max)x.maxLength=opts.max;if(opts.required)x.required=true;if(opts.inputMode)x.inputMode=opts.inputMode;if(opts.type==='number'){x.min='1';x.max='200';x.step='1'}const field=node('label','directory-field',label);field.append(x);return [field,x]}
function showForm(row,point,addContact=false){
 if(!active||busy||loading||!can(row?'edit':'create'))return;selected=row;editRow=row;resetScreen('edit');const w=wrap(),form=node('form','directory-form'),base=card('directory-form-card');form.noValidate=true;
 const [nameField,name]=input('Название','Название клуба',row?.name,{required:true,max:160}),[addrField,address]=input('Адрес','Адрес, ТРЦ или название места',row?.address,{max:500}),[laneField,lanes]=input('Количество дорожек','',row?.lane_count,{type:'number',inputMode:'numeric'});
 const suggestions=node('div','smb-address-suggestions');suggestions.id='directory-address-results';suggestions.setAttribute('role','listbox');suggestions.hidden=true;addrField.append(suggestions);
 const [instField,instagram]=input('Instagram','https://instagram.com/...',row?.instagram_url,{max:500,inputMode:'url'});instagram.autocapitalize='none';instagram.spellcheck=false;const [siteField,website]=input('Сайт','https://...',row?.website_url,{max:1000,inputMode:'url'}),[phoneField,publicPhone]=input('Телефон боулинг-центра','+380 ...',row?.public_phone,{type:'tel',inputMode:'tel',max:40});website.autocapitalize='none';website.spellcheck=false;base.append(nameField,addrField,instField,siteField,phoneField);form.append(base);
 const mapCard=card('directory-map-card'),map=node('div','smb-centers-map smb-center-edit-map directory-edit-map'),lat={value:row?.latitude??point?.[0]??''},lng={value:row?.longitude??point?.[1]??''},mapState=node('p','directory-subtle',lat.value!==''?'Точка выбрана':'Нажмите на карту или выберите адрес.');mapCard.append(map,mapState);form.append(mapCard);mapRef=map;
 if(point)map.smbPoint=[point[0],point[1],12];cancelAddress=maps()?.wireAddress(address,suggestions,map,lat,lng);
 maps()?.draw(map,row?[marker(row)]:[],null,(a,b)=>{lat.value=String(a);lng.value=String(b);mapState.textContent='Точка выбрана'},{pinShape:'drop'});
 const dataCard=card('directory-form-card'),equipField=node('label','directory-field','Оборудование'),equipment=equipmentSelect(row?.equipment);equipField.append(equipment.select);const openLabel=node('label','directory-toggle-row'),open=node('input');open.type='checkbox';open.checked=row?.is_open!==false;const switchTrack=node('span','directory-switch');openLabel.append(node('strong','','Работает'),open,switchTrack);dataCard.append(laneField,equipField,openLabel);form.append(dataCard);
 const contactsCard=card('directory-form-card'),contactsHead=node('div','directory-section-head'),add=btn('',()=>appendContact({}),'directory-local-action add');add.innerHTML=icon('add');add.setAttribute('aria-label','Добавить контакт');contactsHead.append(node('strong','','Ключевые сотрудники'),add);contactsCard.append(contactsHead);const contactList=node('div','directory-contact-edit-list');contactsCard.append(contactList);form.append(contactsCard);
 const editors=[];function appendContact(c){if(editors.length>=50)return;const box=node('div','directory-contact-editor'),top=node('div','directory-contact-editor-head'),remove=btn('',()=>{const i=editors.findIndex(x=>x.box===box);if(i>=0)editors.splice(i,1);box.remove();renumber()},'directory-local-action delete');remove.innerHTML=icon('trash');remove.setAttribute('aria-label','Убрать контакт');top.append(node('strong','','Контакт'),remove);const [nf,n]=input('Имя','Имя сотрудника',c.name,{max:160}),[rf,r]=input('Должность','Например: управляющий',c.role,{max:160}),[pf,p]=input('Телефон','+380 ...',c.phone,{type:'tel',inputMode:'tel',max:40});box.append(top,nf,rf,pf);contactList.append(box);editors.push({box,n,r,p});renumber()}
 function renumber(){editors.forEach((e,i)=>e.box.querySelector('strong').textContent='Контакт '+(i+1));add.disabled=editors.length>=50}
 for(const c of row?.contacts||[])if(c&&typeof c==='object')appendContact(c);if(addContact)appendContact({});
 const status=node('p','directory-error');status.setAttribute('role','alert');entryStatus=status;const save=btn('Сохранить',()=>{},'directory-save');save.type='submit';save.onclick=null;form.append(status,save);w.append(form);if(addContact)requestAnimationFrame(()=>{if(active&&screen==='edit'&&contactList.isConnected)contactList.lastElementChild?.scrollIntoView({block:'center'})});
 form.onsubmit=async e=>{e.preventDefault();if(busy||!active||!can(row?'edit':'create'))return;status.textContent='';const nm=clean(name.value),ln=clean(lanes.value),a=lat.value===''?NaN:Number(lat.value),b=lng.value===''?NaN:Number(lng.value);if(!nm){status.textContent='Укажите название центра.';name.focus();return}if(!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a)>85.051129||Math.abs(b)>180){status.textContent='Отметьте местоположение на карте.';map.scrollIntoView({block:'center'});return}if(ln&&(!/^\d+$/.test(ln)||+ln<1||+ln>200)){status.textContent='Количество дорожек должно быть от 1 до 200.';lanes.focus();return}
 const contacts=[];for(const ed of editors){const c={name:clean(ed.n.value),role:clean(ed.r.value),phone:clean(ed.p.value)};if(!c.name&&!c.role&&!c.phone)continue;if(!phoneHref(c.phone)){status.textContent='Проверьте номер телефона контакта.';ed.p.focus();return}contacts.push(c)}
 if(contacts.length>50){status.textContent='Слишком много контактов.';return}
 const instagramUrl=normalizeInstagram(instagram.value);if(instagramUrl===null){status.textContent='Вставьте корректную ссылку Instagram.';instagram.focus();return}const websiteUrl=normalizeWebsite(website.value),venuePhone=clean(publicPhone.value);if(websiteUrl===null){status.textContent='Вставьте корректную ссылку сайта.';website.focus();return}if(venuePhone&&(!phoneHref(venuePhone)||!/^\+?\d[\d ().-]*$/.test(venuePhone))){status.textContent='Проверьте общий телефон боулинг-центра.';publicPhone.focus();return}const payload={name:nm,instagram_url:instagramUrl,website_url:websiteUrl,public_phone:venuePhone,address:clean(address.value),latitude:a,longitude:b,lane_count:ln?+ln:null,equipment:clean(equipment.result()),contacts,is_open:open.checked},gen=epoch,old=row;cancelAddress?.();busy=true;save.disabled=true;header();try{const filter=old?'?id=eq.'+encodeURIComponent(old.id)+'&updated_at=eq.'+encodeURIComponent(old.updated_at):'',result=await request(filter,{method:old?'PATCH':'POST',body:JSON.stringify(payload)});if(!active||gen!==epoch)return;const saved=Array.isArray(result)?result[0]:null;if(!saved?.id)throw Error('Запись изменилась или была удалена. Обновите справочник.');rows=rows.filter(r=>r.id!==saved.id);rows.push(saved);busy=false;showDetail(saved)}catch(err){if(active&&gen===epoch)status.textContent=err.message}finally{if(active&&gen===epoch){busy=false;save.disabled=false;header()}}}
}
async function deleteCenter(){if(!active||busy||!selected||!can('delete'))return;const row=selected,gen=epoch,yes=await window.smbConfirmDelete?.({title:'Удалить боулинг-центр?',detail:row.name,subtext:'Удалится только запись из справочника и её контакты. Доступ к SMB не изменится.'});if(!yes||!active||gen!==epoch||selected?.id!==row.id||!can('delete'))return;busy=true;header();try{const rs=await request('?id=eq.'+encodeURIComponent(row.id)+'&updated_at=eq.'+encodeURIComponent(row.updated_at),{method:'DELETE'});if(!active||gen!==epoch)return;if(!Array.isArray(rs)||!rs.length)throw Error('Запись уже изменилась. Обновите справочник.');rows=rows.filter(r=>r.id!==row.id);busy=false;showList()}catch(e){if(active&&gen===epoch)host.prepend(node('div','directory-error',e.message))}finally{if(active&&gen===epoch){busy=false;header()}}}
document.addEventListener('click',e=>{if(!active||screen!=='list'||!searchOpen||searchField?.contains(e.target)||searchButton?.contains(e.target)||equipmentBox?.contains(e.target)||mapRef?.parentElement?.contains(e.target))return;setTimeout(()=>{if(active&&screen==='list'&&searchOpen)toggleSearch(false)},0)},true);

function capturePage(){if(!active||loading||(!listBox&&!selected))return null;return {id:selected?.id||null,query:query.slice(0,160),search:searchOpen,equipment:equipmentFilter,scroll:host.scrollTop,...(saleOrigin&&window.smbStock?.validSaleReturn(saleOrigin)?{saleOrigin}:{})}}
function restorePage(x){if(!active||loading||(!listBox&&!selected))return false;if(x.saleOrigin&&window.smbStock?.validSaleReturn(x.saleOrigin)){saleOrigin=x.saleOrigin;window.smbStock.queueSaleReturn(saleOrigin)}query=String(x.query||'').slice(0,160);searchOpen=!!x.search;equipmentFilter=['VIA','Switch'].includes(x.equipment)?'VPS':equipmentGroups.some(([key])=>key===x.equipment)?x.equipment:'';const row=rows.find(r=>r.id===x.id);if(row)showDetail(row);else showList();host.scrollTop=Math.max(0,Number(x.scroll)||0);return true}

// Map engines sometimes consume wheel events even when wheel zoom is disabled.
function directoryWheel(e){
 if(!active||!e.target?.closest?.('.smb-centers-map')||e.ctrlKey||e.metaKey||!e.deltaY||host.scrollHeight<=host.clientHeight)return;
 if(!window.matchMedia('(hover: hover) and (pointer: fine)').matches)return;
 const scale=e.deltaMode===1?16:e.deltaMode===2?host.clientHeight:1;
 e.preventDefault();e.stopPropagation();host.scrollTop+=e.deltaY*scale
}
host.addEventListener('wheel',directoryWheel,{capture:true,passive:false});
window.smbDirectory={capturePage,restorePage,sync,matches,phoneKey:directoryPhoneKey,openFromSale,copyAddress};
})();