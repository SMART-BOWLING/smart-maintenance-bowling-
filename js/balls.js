/* Club-scoped bowling ball inventory. Inventory numbers are labels from physical balls, not generated IDs. */
(()=>{
'use strict';
const BASE='https://gntmfiuqvjyfhgjrqxim.supabase.co',KEY='sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd';
const host=document.getElementById('ballsHost'),refresh=document.getElementById('ballsRefreshButton'),search=document.getElementById('ballsSearchButton'),add=document.getElementById('ballsAddButton'),crumbs=document.getElementById('ballsCrumbs');
const clubs={blockbuster:'BLOCKBUSTER',skymall:'SKYMALL',ls_kh:'LS KH'};
const stages=[['all','Все','all'],['На складі','На складе','stock'],['В грі','В игре','play'],['Списано','Списано','off']];
const node=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=String(txt);return e};
let visible=false,identity='',center='',request=0,controller=null,items=[],query='',filter='all',searchOpen=false,grid=null,field=null,input=null,chips=null,mutation=null,entry=null,view='chart',chartStage='На складі',weightFilter=null,drillFrom=null,detailId=null,tableScroll=0,tableSearchOpen=false;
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
   if(!current())return;entry=null;query='';filter='all';searchOpen=false;tableSearchOpen=false;weightFilter=null;drillFrom=null;view='detail';detailId=added.ball_id;tableScroll=0;search.setAttribute('aria-expanded','false');items=[added,...items.filter(x=>x.ball_id!==added.ball_id)];matte(false);render(added.ball_id);host.scrollTop=0;setControls(false);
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
function showChart(stage){if(mutation||entry)return;view='chart';chartStage=stage;drillFrom=null;weightFilter=null;detailId=null;query='';searchOpen=false;render();host.scrollTop=0}
function showTable(){if(mutation||entry)return;view='table';drillFrom=null;weightFilter=null;filter='all';detailId=null;query='';searchOpen=false;render();host.scrollTop=0}
function drill(stage,weight){if(mutation||entry)return;view='table';filter=stage;weightFilter=weight;drillFrom=stage;query='';searchOpen=false;render();host.scrollTop=0}
function openDetail(row){if(mutation||entry)return;tableScroll=host.scrollTop;tableSearchOpen=searchOpen;searchOpen=false;view='detail';detailId=row.ball_id;render(row.ball_id);host.scrollTop=0}
function returnToTable(){if(mutation||entry)return;view='table';detailId=null;searchOpen=tableSearchOpen;render();host.scrollTop=tableScroll;setControls(false)}
function chart(){
 const rows=items.filter(x=>ballStatus(x)[0]===chartStage),groups=new Map();let unknown=0;
 for(const row of rows){const w=Number(row.weight);if(!Number.isFinite(w)||w<=0){unknown++;continue}groups.set(w,(groups.get(w)||0)+1)}
 const values=[...groups].sort((a,b)=>a[0]-b[0]),tone=stages.find(s=>s[0]===chartStage)?.[2]||'stock',box=node('section','balls-chart-card');
 const head=node('div','balls-chart-header');head.append(node('span','balls-chart-title','Количество шаров'),node('strong','balls-chart-total',rows.length));box.append(head);
 if(!values.length){box.append(message(rows.length?'Вес шаров не указан':'Нет шаров в этом статусе'));grid.append(box);return}
 const peak=Math.max(...values.map(x=>x[1])),step=Math.max(1,Math.ceil(peak/5)),max=Math.ceil(peak/step)*step;
 const scroll=node('div','balls-chart-scroll'),frame=node('div','balls-chart-frame');frame.style.minWidth=Math.max(0,values.length*26+34)+'px';
 const axis=node('div','balls-chart-axis'),plot=node('div','balls-chart-plot'),lines=node('div','balls-chart-lines');plot.style.gridTemplateColumns='repeat('+values.length+',minmax(0,1fr))';
 for(let k=0;k<=max;k+=step){const pos=k/max*100,tick=node('span','balls-chart-tick',k),line=node('span','balls-chart-line');tick.style.bottom=pos+'%';line.style.bottom=pos+'%';axis.append(tick);lines.append(line)}
 plot.append(lines);
 values.forEach(([w,n])=>{const col=node('button','balls-chart-column balls-chart-'+tone);col.type='button';col.setAttribute('aria-label',w+' lbs, '+n+' шаров; открыть таблицу');col.title=w+' lbs · '+n;const bar=node('span','balls-chart-bar'),count=node('span','balls-chart-count',n),weight=node('span','balls-chart-weight',w);bar.style.height=(100*n/max)+'%';bar.append(count);col.append(bar,weight);col.onclick=()=>drill(chartStage,w);plot.append(col)});
 frame.append(axis,plot);scroll.append(frame);box.append(scroll,node('div','balls-chart-caption','Вес (lbs)'));if(unknown)box.append(node('div','balls-chart-note','Вес не указан: '+unknown));grid.append(box);
}
function table(){
 const q=query.trim().toLocaleLowerCase(),rows=items.filter(r=>(filter==='all'||filter===ballStatus(r)[0])&&(weightFilter===null||Number(r.weight)===weightFilter)&&(!q||String(r.inventory_number).toLocaleLowerCase().includes(q)));
 if(drillFrom){const hint=node('div','balls-table-hint');hint.append(node('strong','',stageLabel(drillFrom)+' · '+weightFilter+' lbs'),node('span','',rows.length+' шт.'));grid.append(hint)}
 if(!rows.length){grid.append(message(items.length?'Ничего не найдено':'Шаров пока нет'));return}
 const shell=node('div','balls-table-shell'),table=node('table','balls-table'),thead=node('thead'),heading=node('tr');['Инв. номер','Вес','Статус'].forEach(label=>{const h=node('th','',label);h.scope='col';heading.append(h)});thead.append(heading);const body=node('tbody');
 for(const row of rows){const [state,value]=ballStatus(row),tone=stages.find(s=>s[0]===state)?.[2]||'all',tr=node('tr','balls-table-row');tr.tabIndex=0;tr.setAttribute('aria-label','Открыть шар '+row.inventory_number);const num=node('td','balls-table-number',row.inventory_number),w=node('td','balls-table-weight',Number(row.weight)>0?String(row.weight):'—'),status=node('td','balls-table-status'),badge=node('span','balls-badge balls-'+tone,stageLabel(state));status.append(badge);if(value)status.append(node('time','balls-table-date',date(value)));tr.append(num,w,status);tr.onclick=()=>openDetail(row);tr.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openDetail(row)}};body.append(tr)}
 table.append(thead,body);shell.append(table);grid.append(shell);
}
function draw(openId){if(!grid||mutation)return;grid.replaceChildren();if(view==='chart'){chart();return}if(view==='table'){table();return}const item=items.find(x=>x.ball_id===detailId);if(item){const el=card(item);el.open=true;grid.append(el)}else{view='table';detailId=null;searchOpen=false;render()}}
function toggleSearch(on,openId){if(mutation||entry||!grid||view==='detail')return;if(on&&view==='chart'){view='table';filter='all';weightFilter=null;drillFrom=null;query='';searchOpen=true;render();input?.focus();return}searchOpen=on;if(!on)query='';header();draw(openId);if(on)input?.focus()}
function render(openId){
 if(view==='detail'&&!items.some(x=>x.ball_id===detailId)){view='table';detailId=null;searchOpen=false}
 const wrap=node('div','balls-wrap');header();chips=null;
 if(view!=='detail'&&!drillFrom){chips=node('div','balls-filters');chips.setAttribute('aria-label','Разделы учёта шаров');
  const tabs=[...stages.slice(1),['all','Таблица','all']];
  for(const [id,name,tone] of tabs){const count=id==='all'?items.length:items.filter(x=>ballStatus(x)[0]===id).length,b=node('button','balls-filter balls-filter-'+tone);b.type='button';b.dataset.status=id;const active=view==='chart'?id===chartStage:id==='all';b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));b.append(node('span','',name),node('strong','',count));b.onclick=()=>id==='all'?showTable():showChart(id);chips.append(b)}
  wrap.append(chips);
  const unknown=items.filter(x=>!ballStatus(x)[0]).length;if(unknown&&view==='table')wrap.append(node('div','balls-unknown','Без статуса: '+unknown));
 }
 grid=node('div',view==='detail'?'balls-grid balls-detail-grid':'balls-content');wrap.append(grid);host.replaceChildren(wrap);draw(openId);
}
function matte(on){document.body.classList.toggle('balls-loading',!!on);host.setAttribute('aria-busy',String(!!on))}
function cancel(){request++;controller?.abort();controller=null;matte(false)}
function reset(){cancel();mutation=null;entry=null;items=[];query='';filter='all';searchOpen=false;view='chart';chartStage='На складі';weightFilter=null;drillFrom=null;detailId=null;tableScroll=0;tableSearchOpen=false;grid=field=input=chips=null;header();refresh.disabled=search.disabled=add.disabled=true;search.setAttribute('aria-expanded','false');host.replaceChildren()}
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
 const club=clubs[account.active];if(!club){if(identity!=='no-center'){identity='no-center';center='';reset();host.replaceChildren(message('Клуб не выбран'))}return}
 const next=String(account.login)+'|'+club;if(identity===next)return;identity=next;center=club;reset();load();
}
document.addEventListener('click',event=>{
 if(!visible||!searchOpen||entry||mutation||field?.contains(event.target)||search.contains(event.target))return;
 const card=event.target.closest?.('.balls-card');setTimeout(()=>{if(visible&&searchOpen&&!entry&&!mutation)toggleSearch(false,card?.open?card.dataset.ballId:undefined)},0);
},true);
refresh.onclick=load;search.onclick=()=>toggleSearch(!searchOpen);add.onclick=openEntry;window.smbBalls={sync,isEntry:()=>!!entry||view==='detail',isSearchOpen:()=>searchOpen&&!entry};
})();