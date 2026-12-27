/* Club-scoped bowling ball inventory. Inventory numbers are labels from physical balls, not generated IDs. */
(()=>{
'use strict';
const BASE='https://gntmfiuqvjyfhgjrqxim.supabase.co',KEY='sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd';
const host=document.getElementById('ballsHost'),refresh=document.getElementById('ballsRefreshButton'),search=document.getElementById('ballsSearchButton'),add=document.getElementById('ballsAddButton'),crumbs=document.getElementById('ballsCrumbs');
const clubs={blockbuster:'BLOCKBUSTER',skymall:'SKYMALL',ls_kh:'LUCKY STRIKE KH'};
const stages=[['all','Все','all'],['На складі','На складе','stock'],['В грі','В игре','play'],['Списано','Списано','off']];
const node=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=String(txt);return e};
let visible=false,identity='',center='',request=0,controller=null,items=[],query='',filter='all',searchOpen=false,grid=null,field=null,input=null,chips=null,mutation=null,entry=null,view='chart',chartStage='На складі',weightFilter=null,drillFrom=null,detailId=null,tableScroll=0,tableSearchOpen=false,tableSort=null,tableWeight=null,tableStatus=null,statusDate=null,sortDialog=null;
const canAnalytics=()=>!window.siteCan||window.siteCan('balls.analytics');
function message(title,detail){const box=node('div','parts-state');box.append(node('strong','',title));if(detail)box.append(node('p','',detail));return box}
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v.split('-').reverse().join('.'):'—';
// Keep the native calendar, but render its value independently of Safari's date-input alignment.
function dateControl(input,label){
 const box=node('div','balls-calendar'),value=node('span','balls-calendar-value'),icon=node('span','balls-calendar-icon');
 value.setAttribute('aria-hidden','true');icon.setAttribute('aria-hidden','true');icon.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>';
 input.setAttribute('aria-label',label);const update=()=>{value.textContent=input.value?date(input.value):'Выбрать дату'};
 input.addEventListener('input',update);input.addEventListener('change',update);
 input.addEventListener('click',()=>{if(typeof input.showPicker==='function'&&!input.disabled)try{input.showPicker()}catch{}});
 box.append(value,icon,input);update();return box;
}
function ballStatus(row){
 if(row.written_off_date)return ['Списано',row.written_off_date];
 if(row.in_play_date)return ['В грі',row.in_play_date];
 if(row.received_date)return ['На складі',row.received_date];
 return ['',null];
}
function todayKyiv(){const a=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const p=Object.fromEntries(a.map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day}
function setControls(busy){refresh.disabled=search.disabled=add.disabled=!!busy;if(input)input.disabled=!!busy;if(chips)for(const b of chips.children)b.disabled=!!busy;}
function header(){
 field=input=null;
 if(!visible){crumbs.hidden=true;search.hidden=add.hidden=refresh.hidden=true;return}
 crumbs.hidden=false;search.hidden=!!entry||view==='detail';add.hidden=refresh.hidden=!!entry||searchOpen||view==='detail';
 const searchIcon='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/></svg>',closeIcon='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>';
 search.innerHTML=searchOpen&&!entry?closeIcon:searchIcon;search.setAttribute('aria-expanded',String(searchOpen&&!entry));search.setAttribute('aria-label',searchOpen?'Закрыть поиск':'Поиск шара');search.title=searchOpen?'Закрыть поиск':'Поиск';
 if(!entry){if(!searchOpen&&(drillFrom||view==='detail')){const root=node('button','eq-crumb-link','Учёт шаров');root.type='button';root.onclick=()=>drillFrom?showChart(drillFrom):showTable();const sep=node('span','eq-crumb-sep','›');if(view==='detail'){const ball=items.find(x=>x.ball_id===detailId);const back=node('button','eq-crumb-link',drillFrom?String(weightFilter)+' lbs':'Таблица');back.type='button';back.onclick=returnToTable;crumbs.replaceChildren(root,sep,back,node('span','eq-crumb-sep','›'),node('span','eq-crumb-current',ball?.inventory_number||'Шар'));return}crumbs.replaceChildren(root,sep,node('span','eq-crumb-current',stageLabel(drillFrom)+' · '+weightFilter+' lbs'));return}const title=node('span',searchOpen?'eq-crumb-root eq-search-title':'eq-crumb-root','Учёт шаров');if(!searchOpen){crumbs.replaceChildren(title);return}field=node('label','eq-top-search');input=node('input');input.type='search';input.placeholder='Инвентарный номер';input.setAttribute('aria-label','Поиск по инвентарному номеру');input.value=query;input.disabled=Boolean(mutation);input.oninput=()=>{query=input.value;draw()};input.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();toggleSearch(false)}};field.append(input);crumbs.replaceChildren(title,field);return}
 const root=node('button','eq-crumb-link','Учёт шаров');root.type='button';root.disabled=entry.busy;root.onclick=closeEntry;
 const current=node('span','eq-crumb-current','Новый шар');current.setAttribute('aria-current','page');crumbs.replaceChildren(root,node('span','eq-crumb-sep','›'),current)
}
function closeEntry(){if(!entry||entry.busy)return;const scroll=entry.scrollTop;entry=null;header();render();host.scrollTop=scroll;setControls(false)}
function openEntry(){
 if(!visible||!center||!grid||mutation||entry)return;
 const state={identity,center,request,requestId:crypto.randomUUID(),scrollTop:host.scrollTop,busy:false};entry=state;header();
 const wrap=node('div','stock-entry-wrap'),form=node('form','stock-entry-form');
 const numberField=node('label','stock-entry-field','Инвентарный номер'),number=node('input');number.type='text';number.maxLength=160;number.required=true;number.autocomplete='off';number.autocapitalize='characters';numberField.append(number);
 const erasedLabel=node('label','stock-entry-own'),erased=node('input');erased.type='checkbox';erasedLabel.append(node('span','balls-erased-label','Номер стёрт'),erased);
 const weightField=node('label','stock-entry-field','Вес (lbs)'),weight=node('input');weight.type='number';weight.inputMode='decimal';weight.min='1';weight.max='16';weight.step='any';weight.required=true;weightField.append(weight);
 const dayField=node('label','stock-entry-field','Дата поступления'),day=node('input');day.type='date';day.max=todayKyiv();day.value=day.max;day.required=true;dayField.append(dateControl(day,'Дата поступления'));
 const error=node('p','stock-entry-status');error.setAttribute('role','alert');const footer=node('div','stock-entry-footer'),save=node('button','stock-entry-save','Сохранить');save.type='submit';footer.append(save);form.append(numberField,erasedLabel,weightField,dayField,error,footer);wrap.append(form);host.replaceChildren(wrap);host.scrollTop=0;
 const valid=()=>Boolean((erased.checked||number.value.trim())&&weight.value&&Number(weight.value)>=1&&Number(weight.value)<=16&&day.value&&day.value<=day.max);
 const update=()=>{save.disabled=state.busy||!valid()};let manual='';
 erased.onchange=()=>{if(erased.checked){manual=number.value;number.value='Номер стерт';number.readOnly=true}else{number.value=manual;number.readOnly=false}update()};
 number.oninput=weight.oninput=day.oninput=update;update();
 form.onsubmit=async e=>{
  e.preventDefault();if(state.busy||!valid()||!form.checkValidity())return;
  const payload={p_request_id:state.requestId,p_center:state.center,p_number:erased.checked?'Номер стерт':number.value.trim(),p_weight:Number(weight.value),p_received_date:day.value};
  state.busy=true;header();for(const control of [number,erased,weight,day,save])control.disabled=true;error.textContent='';matte(true);
  const current=()=>visible&&entry===state&&identity===state.identity&&center===state.center&&request===state.request;
  try{
   const token=await document.getElementById('gameFrame').contentWindow.gameManualToken();if(!token)throw Error('Войдите повторно');if(!current())return;
   const response=await fetch(BASE+'/rest/v1/rpc/create_bowling_ball',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(payload)});
   const result=await response.json().catch(()=>null);if(!response.ok)throw Error(result?.message||'Не удалось сохранить. Можно повторить.');
   const added=Array.isArray(result)?result[0]:result;if(!added||added.ball_id!==state.requestId||added.bowling_center!==state.center||ballStatus(added)[0]!=='На складі')throw Error('Не удалось подтвердить сохранение. Обновите страницу.');
   if(!current())return;entry=null;resetSort();query='';filter='all';searchOpen=false;tableSearchOpen=false;weightFilter=null;drillFrom=null;view='detail';detailId=added.ball_id;tableScroll=0;search.setAttribute('aria-expanded','false');items=[added,...items.filter(x=>x.ball_id!==added.ball_id)];matte(false);render(added.ball_id);host.scrollTop=0;setControls(false);
  }catch(err){if(current())error.textContent=err.message||'Не удалось сохранить. Можно повторить.'}
  finally{if(current()){state.busy=false;for(const control of [number,erased,weight,day])control.disabled=false;matte(false);header();update()}}
 };
}
function actionPanel(row,state){
 const canMove=state==='На складі'||state==='В грі',play=state==='На складі',label=play?'Ввести в игру':'Списать',action=play?'play':'write_off';
 const panel=node('div','balls-action-panel'),bar=node('div','balls-action-bar'),button=node('button','balls-transition '+(play?'balls-transition-play':'balls-transition-off'),label),trash=node('button','balls-delete-icon');
 button.type=trash.type='button';trash.title='Удалить шар';trash.setAttribute('aria-label','Удалить шар '+row.inventory_number);trash.innerHTML='<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2m3 0-1 15H6L5 6m5 4v7m4-7v7"/></svg>';
 if(canMove)bar.append(button);bar.append(trash);panel.append(bar);
 trash.onclick=()=>{
  if(mutation)return;
  const confirm=node('div','balls-delete-confirm'),text=node('div','balls-delete-text','Удалить шар «'+row.inventory_number+'»? Все даты будут удалены.'),actions=node('div','balls-transition-buttons'),cancelButton=node('button','balls-transition-cancel','Отмена'),remove=node('button','balls-transition balls-transition-off','Удалить'),error=node('div','balls-transition-error');
  cancelButton.type=remove.type='button';error.setAttribute('role','alert');actions.append(cancelButton,remove);confirm.append(text,actions,error);panel.replaceChildren(confirm);
  cancelButton.onclick=()=>{if(!mutation)panel.replaceChildren(bar)};
  remove.onclick=async()=>{
   if(mutation)return;const op={identity,center,request,rowId:row.ball_id};mutation=op;setControls(true);remove.disabled=cancelButton.disabled=true;error.textContent='';confirm.setAttribute('aria-busy','true');
   const current=()=>visible&&identity===op.identity&&center===op.center&&request===op.request&&mutation===op;
   try{
    const token=await document.getElementById('gameFrame').contentWindow.gameManualToken();if(!token)throw Error('Войдите повторно');if(!current())return;
    const response=await fetch(BASE+'/rest/v1/rpc/delete_bowling_ball',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({p_ball_id:row.ball_id,p_center:op.center})});
    const result=await response.json().catch(()=>null);if(!response.ok)throw Error(result?.message||'Не удалось удалить. Можно повторить.');if(result!==true)throw Error('Не удалось подтвердить удаление. Обновите страницу.');if(!current())return;
    items=items.filter(x=>x.ball_id!==row.ball_id);const pos=host.scrollTop;mutation=null;render();host.scrollTop=pos;setControls(false);
   }catch(err){if(current())error.textContent=err.message||'Не удалось удалить. Можно повторить.'}
   finally{if(mutation===op){mutation=null;if(visible&&identity===op.identity&&request===op.request){remove.disabled=cancelButton.disabled=false;confirm.setAttribute('aria-busy','false');setControls(false)}}}
  };
 };
 if(!canMove)return panel;
 button.onclick=()=>{
  if(mutation)return;const form=node('form','balls-transition-form'),field=node('label','balls-transition-field',play?'Дата ввода в игру':'Дата списания'),day=node('input');day.type='date';day.required=true;day.max=todayKyiv();day.min=play?row.received_date:row.in_play_date;day.value=day.max;field.append(dateControl(day,play?'Дата ввода в игру':'Дата списания'));
  const actions=node('div','balls-transition-buttons'),cancelButton=node('button','balls-transition-cancel','Отмена'),save=node('button','balls-transition '+(play?'balls-transition-play':'balls-transition-off'),label);
  cancelButton.type='button';save.type='submit';actions.append(cancelButton,save);const error=node('div','balls-transition-error');error.setAttribute('role','alert');form.append(field,actions,error);panel.replaceChildren(form);
  cancelButton.onclick=()=>{if(!mutation)panel.replaceChildren(bar)};
  form.onsubmit=async e=>{
   e.preventDefault();if(mutation||!day.value||!day.checkValidity())return;
   const op={identity,center,request,rowId:row.ball_id};mutation=op;setControls(true);day.disabled=save.disabled=cancelButton.disabled=true;error.textContent='';form.setAttribute('aria-busy','true');
   const current=()=>visible&&identity===op.identity&&center===op.center&&request===op.request&&mutation===op;
   try{
    const token=await document.getElementById('gameFrame').contentWindow.gameManualToken();
    if(!token)throw Error('Войдите повторно');if(!current())return;
    const response=await fetch(BASE+'/rest/v1/rpc/move_bowling_ball',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({p_ball_id:row.ball_id,p_center:op.center,p_action:action,p_date:day.value})});
    const result=await response.json().catch(()=>null);if(!response.ok)throw Error(result?.message||'Не удалось сохранить. Можно повторить.');
    const updated=Array.isArray(result)?result[0]:result;
    if(!updated||updated.ball_id!==row.ball_id||updated.bowling_center!==op.center||ballStatus(updated)[0]!== (play?'В грі':'Списано'))throw Error('Не удалось подтвердить изменение. Обновите страницу.');
    if(!current())return;
    items=items.map(x=>x.ball_id===updated.ball_id?updated:x);const pos=host.scrollTop;
    mutation=null;render(updated.ball_id);host.scrollTop=pos;setControls(false);
   }catch(err){if(current())error.textContent=err.message||'Не удалось сохранить. Можно повторить.'}
   finally{if(mutation===op){mutation=null;if(visible&&identity===op.identity&&request===op.request){day.disabled=save.disabled=cancelButton.disabled=false;form.setAttribute('aria-busy','false');setControls(false)}}}
  };
 };
 return panel;
}
function card(row){
 const [state,value]=ballStatus(row),status=stages.find(s=>s[0]===state)||['','Не указан','all'];
 const card=node('details','balls-card');card.dataset.ballId=row.ball_id;const head=node('summary','balls-head'),left=node('div','balls-number');
 const number=String(row.inventory_number??'').trim()||'—';
 const weight=String(row.weight??'').trim();
 left.append(node('strong','',number),node('span','balls-weight',weight&&Number(weight)!==0?(/^\d+(?:[.,]\d+)?$/.test(weight)?weight+' lbs':weight):'Вес не указан'));
 const right=node('div','balls-right'),meta=node('div','balls-meta'),time=node('time','balls-status-date',date(value));if(value)time.dateTime=value;
 const chevron=node('span','balls-chevron');chevron.setAttribute('aria-hidden','true');chevron.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
 meta.append(node('span','balls-badge balls-'+status[2],status[1]),time);right.append(meta,chevron);head.append(left,right);
 const timeline=node('div','balls-dates');
 for(const [label,value] of [['Поступление',row.received_date],['Ввод в игру',row.in_play_date],['Списание',row.written_off_date]]){
  const group=node('div','balls-date');group.append(node('span','balls-label',label));const time=node('time','',date(value));if(value)time.dateTime=value;group.append(time);timeline.append(group);
 }
 card.append(head,timeline);const panel=actionPanel(row,state);if(panel)card.append(panel);return card;
}
function stageLabel(stage){return stages.find(s=>s[0]===stage)?.[1]||'Не указан'}
function showChart(stage){if(mutation||entry)return;resetSort();if(!canAnalytics()){view='table';filter=stage;drillFrom=null;weightFilter=null;detailId=null;query='';searchOpen=false;render();host.scrollTop=0;return}view='chart';chartStage=stage;drillFrom=null;weightFilter=null;detailId=null;query='';searchOpen=false;render();host.scrollTop=0}
function showTable(){if(mutation||entry)return;resetSort();view='table';drillFrom=null;weightFilter=null;filter='all';detailId=null;query='';searchOpen=false;render();host.scrollTop=0}
function drill(stage,weight){if(mutation||entry)return;resetSort();view='table';filter=stage;weightFilter=weight;drillFrom=stage;query='';searchOpen=false;render();host.scrollTop=0}
function openDetail(row){if(mutation||entry)return;closeSort();tableScroll=host.scrollTop;tableSearchOpen=searchOpen;searchOpen=false;view='detail';detailId=row.ball_id;render(row.ball_id);host.scrollTop=0}
function returnToTable(){if(mutation||entry)return;view='table';detailId=null;searchOpen=tableSearchOpen;render();host.scrollTop=tableScroll;setControls(false)}
function chart(){
 const rows=items.filter(x=>ballStatus(x)[0]===chartStage),groups=new Map();let unknown=0;
 for(const row of rows){const w=Number(row.weight);if(!Number.isFinite(w)||w<=0){unknown++;continue}groups.set(w,(groups.get(w)||0)+1)}
 const values=[...groups].sort((a,b)=>a[0]-b[0]),tone=stages.find(s=>s[0]===chartStage)?.[2]||'stock',box=node('section','balls-chart-card smb-analytics-card');
 const head=node('div','balls-chart-header');head.append(node('h2','smb-analytics-title','Количество шаров'),node('strong','balls-chart-total',rows.length));box.append(head);
 if(!values.length){box.append(message(rows.length?'Вес шаров не указан':'Нет шаров в этом статусе'));grid.append(box);return}
 const A=window.smbAnalytics,colors={stock:A.colors.green,play:A.colors.amber,off:A.colors.rose},plot=A.bar({labels:values.map(([w])=>String(w)),accessibleLabels:values.map(([w,n])=>w+' lbs, '+n+' шаров; открыть таблицу'),values:values.map(([,n])=>n),aria:'Количество шаров по весу',color:colors[tone]||A.colors.green,container:grid,onSelect:i=>drill(chartStage,values[i][0])});
 const scroll=node('div','smb-analytics-bars');if(values.length>14){plot.style.minWidth=(values.length*22+56)+'px';scroll.style.overflowX='auto'}scroll.append(plot);box.append(scroll,node('div','balls-chart-caption smb-analytics-note','Вес (lbs)'));if(unknown)box.append(node('div','balls-chart-note smb-analytics-note','Вес не указан: '+unknown));grid.append(box);
}
const textCompare=new Intl.Collator('ru',{numeric:true,sensitivity:'base'});
const icon=path=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';
function closeSort(){if(!sortDialog)return;const d=sortDialog;sortDialog=null;if(d.open)d.close();d.remove()}
function resetSort(){closeSort();tableSort=tableWeight=tableStatus=statusDate=null}
function baseTableRows(){return items.filter(r=>(filter==='all'||filter===ballStatus(r)[0])&&(weightFilter===null||Number(r.weight)===weightFilter))}
function statusDateISO(value){const v=String(value||'').trim();if(!v)return null;let a=v.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})$/),iso;if(a)iso=a[3]+'-'+a[2].padStart(2,'0')+'-'+a[1].padStart(2,'0');else if(/^\d{4}-\d{2}-\d{2}$/.test(v))iso=v;else return false;const check=new Date(iso+'T00:00:00Z');return !Number.isNaN(check.valueOf())&&check.toISOString().slice(0,10)===iso?iso:false}
function matchingTableRows(){
 const q=query.trim().toLocaleLowerCase(),rows=baseTableRows().filter(r=>(tableWeight===null||Number(r.weight)===tableWeight)&&(tableStatus===null||ballStatus(r)[0]===tableStatus)&&(statusDate===null||ballStatus(r)[1]===statusDate)&&(!q||String(r.inventory_number).toLocaleLowerCase().includes(q)));
 if(!tableSort)return rows;
 const {key,dir}=tableSort;
 return rows.sort((a,b)=>{
  let v=0;
  if(key==='number')v=textCompare.compare(a.inventory_number,b.inventory_number);
  if(key==='weight')v=Number(a.weight)-Number(b.weight);
  if(key==='status')v=textCompare.compare(stageLabel(ballStatus(a)[0]),stageLabel(ballStatus(b)[0]));
  if(key==='statusDate'){const ad=ballStatus(a)[1],bd=ballStatus(b)[1];if(!ad||!bd)return !ad&&!bd?textCompare.compare(a.inventory_number,b.inventory_number):!ad?1:-1;v=ad.localeCompare(bd)}
  return v*dir||textCompare.compare(a.inventory_number,b.inventory_number);
 });
}
function openTableSort(key,anchor){
 if(view!=='table'||mutation||entry)return;closeSort();
 const title={number:'Инвентарный номер',weight:'Вес',status:'Статус и дата'}[key],d=node('dialog','stock-sort-dialog balls-sort-dialog');sortDialog=d;
 d.setAttribute('aria-label',title+': сортировка и фильтр');d.append(node('div','stock-sort-title',title));
 const options=key==='number'?[['number',1,'От А до Я'],['number',-1,'От Я до А']]:key==='weight'?[['weight',1,'От меньшего к большему'],['weight',-1,'От большего к меньшему']]:[['status',1,'Статус: от А до Я'],['status',-1,'Статус: от Я до А'],['statusDate',-1,'Сначала новые'],['statusDate',1,'Сначала старые']];
 for(const [sortKey,dir,label] of options){const b=node('button','stock-sort-option');b.type='button';const selected=tableSort?.key===sortKey&&tableSort.dir===dir;b.setAttribute('aria-pressed',String(selected));b.classList.toggle('chosen',selected);b.innerHTML=icon(dir===1?'<path d="M12 19V5m-5 5 5-5 5 5"/>':'<path d="M12 5v14m-5-5 5 5 5-5"/>');b.append(node('span','',label));b.onclick=()=>{tableSort={key:sortKey,dir};closeSort();draw()};d.append(b)}
 if(key==='weight'){const field=node('label','stock-sort-filter','Выбрать вес'),select=node('select');select.append(new Option('Любой вес','all'));for(const w of [...new Set(baseTableRows().map(r=>Number(r.weight)))].sort((a,b)=>a-b))select.append(new Option(w>0?w+' lbs':'Не указан',String(w)));select.value=tableWeight===null?'all':String(tableWeight);select.onchange=()=>{tableWeight=select.value==='all'?null:Number(select.value);closeSort();draw()};field.append(select);d.append(field)}
 if(key==='status'){
  const field=node('div','stock-sort-filter'),label=node('label','balls-sort-label','Выбрать статус'),select=node('select');select.append(new Option('Все статусы','all'));const allowed=drillFrom?[drillFrom]:['На складі','В грі','Списано',''];for(const s of allowed)select.append(new Option(stageLabel(s),'value:'+s));select.value=tableStatus===null?'all':'value:'+tableStatus;label.append(select);
  const dateLabel=node('div','balls-sort-label','Дата статуса'),dateBox=node('div','balls-sort-date-box'),typed=node('input');typed.type='text';typed.inputMode='numeric';typed.maxLength=10;typed.placeholder='ДД.ММ.ГГГГ';typed.value=statusDate?date(statusDate):'';typed.setAttribute('aria-label','Дата статуса ДД.ММ.ГГГГ');
  const calendar=node('span','balls-sort-calendar'),native=node('input');native.type='date';native.value=statusDate||'';native.setAttribute('aria-label','Выбрать дату статуса в календаре');calendar.innerHTML=icon('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>');calendar.append(native);
  native.oninput=native.onchange=()=>{typed.value=native.value?date(native.value):'';update()};
  native.onclick=()=>{if(typeof native.showPicker==='function')try{native.showPicker()}catch{}};
  const controls=node('div','stock-date-actions'),clear=node('button','stock-date-clear','Сбросить'),apply=node('button','stock-date-apply','Применить'),error=node('div','balls-transition-error');clear.type=apply.type='button';error.setAttribute('role','alert');controls.append(clear,apply);
  function update(){const iso=statusDateISO(typed.value);apply.disabled=iso===false;error.textContent=iso===false?'Введите дату в формате ДД.ММ.ГГГГ':'';if(iso!==false)native.value=iso||''}
  typed.oninput=()=>{if(/^[0-9.]*$/.test(typed.value)){const digits=typed.value.replace(/\D/g,'').slice(0,8);typed.value=[digits.slice(0,2),digits.slice(2,4),digits.slice(4)].filter(Boolean).join('.')}update()};typed.onkeydown=e=>{if(e.key==='Enter'&&!apply.disabled){e.preventDefault();apply.onclick()}};
  clear.onclick=()=>{tableStatus=statusDate=null;closeSort();draw()};apply.onclick=()=>{const iso=statusDateISO(typed.value);if(iso===false)return;tableStatus=select.value==='all'?null:select.value.slice(6);statusDate=iso;closeSort();draw()};
  dateBox.append(typed,calendar);dateLabel.append(dateBox);field.append(label,dateLabel,error,controls);d.append(field);update();
 }
 document.body.append(d);d.addEventListener('cancel',e=>{e.preventDefault();closeSort()});d.addEventListener('close',()=>{if(sortDialog===d){sortDialog=null;d.remove()}});d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeSort()});
 d.showModal();const a=anchor.getBoundingClientRect(),r=d.getBoundingClientRect(),vw=document.documentElement.clientWidth,vh=window.innerHeight;d.style.left=Math.max(8,Math.min(vw-r.width-8,a.right-r.width))+'px';const below=a.bottom+5;d.style.top=Math.max(8,Math.min(vh-r.height-8,below+r.height<=vh-8?below:a.top-r.height-5))+'px';
}
function table(){
 const rows=matchingTableRows();
 if(drillFrom){const hint=node('div','balls-table-hint');hint.append(node('strong','',stageLabel(drillFrom)+' · '+weightFilter+' lbs'),node('span','',rows.length+' шт.'));grid.append(hint)}
 if(tableWeight!==null||tableStatus!==null||statusDate!==null){const chips=node('div','stock-history-filters balls-active-filters');function chip(label,clear){const b=node('button','stock-history-filter-chip');b.type='button';b.append(node('span','',label));const x=node('span');x.innerHTML=icon('<path d="m6 6 12 12M18 6 6 18"/>');b.append(x);b.onclick=()=>{clear();draw()};chips.append(b)}if(tableWeight!==null)chip(tableWeight>0?tableWeight+' lbs':'Вес не указан',()=>tableWeight=null);if(tableStatus!==null)chip(stageLabel(tableStatus),()=>tableStatus=null);if(statusDate!==null)chip(date(statusDate),()=>statusDate=null);grid.append(chips)}
 const shell=node('div','balls-table-shell'),table=node('table','balls-table'),thead=node('thead'),heading=node('tr');
 for(const [key,label] of [['number','Инв. номер'],['weight','Вес'],['status','Статус']]){
  const h=node('th'),b=node('button','stock-sort-heading');h.scope='col';b.type='button';b.setAttribute('aria-label',label+': сортировка и фильтр');b.setAttribute('aria-haspopup','dialog');const active=tableSort&&(tableSort.key===key||key==='status'&&tableSort.key==='statusDate'),filtered=key==='weight'&&tableWeight!==null||key==='status'&&(tableStatus!==null||statusDate!==null);h.setAttribute('aria-sort',active?tableSort.dir===1?'ascending':'descending':'none');b.classList.toggle('active-sort',Boolean(active||filtered));const glyph=node('span','stock-sort-glyph');glyph.innerHTML=icon(filtered?'<path d="M4 5h16l-6 7v5l-4 2v-7L4 5z"/>':active?tableSort.dir===1?'<path d="m7 14 5-5 5 5"/>':'<path d="m7 10 5 5 5-5"/>':'<path d="m8 9 4-4 4 4m-8 6 4 4 4-4"/>');b.append(node('span','',label),glyph);b.onclick=()=>openTableSort(key,b);h.append(b);heading.append(h)
 }
 thead.append(heading);const body=node('tbody');
 if(!rows.length){const tr=node('tr'),td=node('td','balls-table-empty',items.length?'Ничего не найдено':'Шаров пока нет');td.colSpan=3;tr.append(td);body.append(tr)}
 for(const row of rows){const [state,value]=ballStatus(row),tone=stages.find(s=>s[0]===state)?.[2]||'all',tr=node('tr','balls-table-row');tr.tabIndex=0;tr.setAttribute('aria-label','Открыть шар '+row.inventory_number);const num=node('td','balls-table-number',row.inventory_number),w=node('td','balls-table-weight',Number(row.weight)>0?String(row.weight):'—'),status=node('td','balls-table-status'),badge=node('span','balls-badge balls-'+tone,stageLabel(state));status.append(badge);if(value)status.append(node('time','balls-table-date',date(value)));tr.append(num,w,status);tr.onclick=()=>openDetail(row);tr.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openDetail(row)}};body.append(tr)}
 table.append(thead,body);shell.append(table);grid.append(shell);
}
function draw(openId){if(!grid||mutation)return;grid.replaceChildren();if(view==='chart'){if(canAnalytics()){chart();return}view='table';filter='all';render();return}if(view==='table'){table();return}const item=items.find(x=>x.ball_id===detailId);if(item){const el=card(item);el.open=true;grid.append(el)}else{view='table';detailId=null;searchOpen=false;render()}}
function toggleSearch(on,openId){if(mutation||entry||!grid||view==='detail')return;if(on&&view==='chart'){view='table';filter='all';weightFilter=null;drillFrom=null;query='';searchOpen=true;render();input?.focus();return}searchOpen=on;if(!on)query='';header();draw(openId);if(on)input?.focus()}
function render(openId){
 if(view==='detail'&&!items.some(x=>x.ball_id===detailId)){view='table';detailId=null;searchOpen=false}
 const wrap=node('div','balls-wrap');header();chips=null;
 if(view!=='detail'&&!drillFrom){chips=node('div','balls-filters');chips.setAttribute('aria-label','Разделы учёта шаров');
  const tabs=[...stages.slice(1),['all','Таблица','all']];
  for(const [id,name,tone] of tabs){const count=id==='all'?items.length:items.filter(x=>ballStatus(x)[0]===id).length,b=node('button','balls-filter balls-filter-'+tone);b.type='button';b.dataset.status=id;const active=view==='chart'?id===chartStage:canAnalytics()?id==='all':id===filter;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));b.append(node('span','',name));if(canAnalytics())b.append(node('strong','',count));b.onclick=()=>id==='all'?showTable():showChart(id);chips.append(b)}
  wrap.append(chips);
  const unknown=items.filter(x=>!ballStatus(x)[0]).length;if(unknown&&view==='table')wrap.append(node('div','balls-unknown','Без статуса: '+unknown));
 }
 grid=node('div',view==='detail'?'balls-grid balls-detail-grid':'balls-content');wrap.append(grid);host.replaceChildren(wrap);draw(openId);
}
function matte(on){document.body.classList.toggle('balls-loading',!!on);host.setAttribute('aria-busy',String(!!on))}
function cancel(){request++;controller?.abort();controller=null;matte(false)}
function reset(){cancel();resetSort();mutation=null;entry=null;items=[];query='';filter='all';searchOpen=false;view=canAnalytics()?'chart':'table';chartStage='На складі';weightFilter=null;drillFrom=null;detailId=null;tableScroll=0;tableSearchOpen=false;grid=field=input=chips=null;header();refresh.disabled=search.disabled=add.disabled=true;search.setAttribute('aria-expanded','false');host.replaceChildren()}
async function load(){if(!visible||!center||mutation||entry)return;cancel();const current=request,club=center;controller=new AbortController();const signal=controller.signal;refresh.disabled=search.disabled=add.disabled=true;matte(true);
 try{const token=await document.getElementById('gameFrame').contentWindow.gameManualToken();if(!token||signal.aborted)throw Error('Войдите повторно');const data=[];
  for(let offset=0;;offset+=500){const p=new URLSearchParams({select:'ball_id,bowling_center,inventory_number,weight,status,received_date,in_play_date,written_off_date',bowling_center:'eq.'+club,order:'received_date.desc.nullslast,created_at.desc,ball_id.asc',limit:'500',offset:String(offset)});const res=await fetch(BASE+'/rest/v1/bowling_balls?'+p,{headers:{apikey:KEY,Authorization:'Bearer '+token,Accept:'application/json'},cache:'no-store',signal});const rows=await res.json().catch(()=>null);if(!res.ok||!Array.isArray(rows))throw Error('Не удалось получить записи');data.push(...rows.filter(r=>r.bowling_center===club));if(rows.length<500)break}
  if(!visible||current!==request||center!==club)return;items=data;render();host.scrollTop=0;
 }catch(e){if(visible&&current===request&&!signal.aborted){grid=field=input=chips=null;host.replaceChildren(message('Не удалось загрузить учёт шаров',e.message))}}
 finally{if(visible&&current===request){refresh.disabled=false;search.disabled=add.disabled=!grid;matte(false)}}
}
function sync(account,auth,show){if(!show){if(visible){visible=false;identity=center='';reset()}return}visible=true;
 if(!auth||auth.checking){if(identity!=='checking'){identity='checking';center='';reset();matte(true)}return}
 if(!account?.login){if(identity!=='signed-out'){identity='signed-out';center='';reset();const b=message('Войдите в аккаунт'),link=node('button','eq-button','Перейти в настройки');link.type='button';link.onclick=()=>location.hash='settings';b.append(link);host.replaceChildren(b)}return}
 const club=account?.clubs?.find(c=>c.id===account.active)?.name;if(!club){if(identity!=='no-center'){identity='no-center';center='';reset();host.replaceChildren(message('Клуб не выбран'))}return}
 const next=String(account.login)+'|'+club+'|'+String(canAnalytics());if(identity===next)return;identity=next;center=club;reset();load();
}
document.addEventListener('click',event=>{
 if(!visible||!searchOpen||entry||mutation||sortDialog||field?.contains(event.target)||search.contains(event.target))return;
 const card=event.target.closest?.('.balls-card');setTimeout(()=>{if(visible&&searchOpen&&!entry&&!mutation&&!sortDialog)toggleSearch(false,card?.open?card.dataset.ballId:undefined)},0);
},true);
refresh.onclick=load;search.onclick=()=>toggleSearch(!searchOpen);add.onclick=openEntry;
function capturePage(){if(!visible||!grid||refresh.disabled)return null;return {view,chartStage,filter,weightFilter,drillFrom,id:detailId,scroll:host.scrollTop,tableScroll,query:query.slice(0,160),search:searchOpen}}
function restorePage(x){if(!visible||!grid||refresh.disabled)return false;const stage=v=>stages.some(s=>s[0]===v);chartStage=stage(x.chartStage)&&x.chartStage!=='all'?x.chartStage:'На складі';filter=stage(x.filter)?x.filter:'all';weightFilter=Number.isFinite(x.weightFilter)&&x.weightFilter>0?x.weightFilter:null;drillFrom=canAnalytics()&&stage(x.drillFrom)&&x.drillFrom!=='all'?x.drillFrom:null;detailId=items.some(r=>r.ball_id===x.id)?x.id:null;view=x.view==='detail'&&detailId?'detail':x.view==='chart'&&canAnalytics()?'chart':'table';tableScroll=Math.max(0,Number(x.tableScroll)||0);searchOpen=view==='table'&&!!x.search;query=searchOpen?String(x.query||'').slice(0,160):'';render(detailId);host.scrollTop=Math.max(0,Number(x.scroll)||0);return true}

window.smbBalls={capturePage,restorePage,sync,isEntry:()=>!!entry||view==='detail',isSearchOpen:()=>searchOpen&&!entry};
})();