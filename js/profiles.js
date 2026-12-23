(()=>{"use strict";
const BASE="https://gntmfiuqvjyfhgjrqxim.supabase.co",KEY="sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd",OWNER="bowlingblock.b@gmail.com";
const modules={"game":["read"],"manuals":["read","create","edit","delete"],"parts":["read"],"stock":["read","create","receive","take","delete"],"store":["read","create","receive","take","delete"],"orders":["read","create","edit","receive","delete"],"equipment":["read","create","edit","delete","work-create","work-edit","work-delete"],"shopping":["read","create","delete"],"balls":["read","create","play","write-off","delete"],"frames":["read","create","edit","delete"],"lanes":["read","create"],"instructions":["read","create","edit","delete"],"tasks":["read","complete"],"all-tasks":["read","create","edit","delete"],"videos":["read"],"notebook":["read","create","edit","delete"],"settings":["lanes"]},names={"game":"Игры","manuals":"Мануалы и схемы","parts":"Библиотека запчастей","stock":"Запчасти","store":"Магазин","orders":"Заказ запчастей","equipment":"Техника","shopping":"Покупки","balls":"Учёт шаров","frames":"Фреймы","lanes":"Дорожки","instructions":"Инструкции","tasks":"Задачи","all-tasks":"Все задачи","videos":"Видеомануалы","notebook":"Личный блокнот","settings":"Настройки клуба"},actions={"read":"Просмотр","create":"Добавление","edit":"Редактирование","delete":"Удаление","receive":"Приёмка / добавление","take":"Взятие","complete":"Выполнение","play":"Ввод в игру","write-off":"Списание","work-create":"Добавить ремонт","work-edit":"Изменить ремонт","work-delete":"Удалить ремонт","lanes":"Количество дорожек"},centers=["BLOCKBUSTER","SKYMALL","LS KH"];
const menu={game:"gameButton",manuals:"manualButton",parts:"partsButton",stock:"stockButton",store:"storeButton",orders:"ordersButton",equipment:"equipmentButton",shopping:"shoppingButton",balls:"ballsButton",frames:"framesButton",lanes:"lanesButton",instructions:"instructionsButton",tasks:"tasksButton","all-tasks":"allTasksButton",videos:"videoButton",notebook:"noteButton"};
const $=id=>document.getElementById(id),node=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n},button=(txt,fn,cls="profile-secondary")=>{const b=node("button",cls,txt);b.type="button";b.onclick=fn;return b};
let setup="",recovery="",recoveryError="",fragment=new URLSearchParams(location.hash.slice(1));if(fragment.get("setup"))setup=fragment.get("setup");if(fragment.get("type")==="recovery")recovery=fragment.get("access_token")||"";if(fragment.get("error"))recoveryError="Ссылка восстановления недействительна или истекла.";
if(setup||recovery||recoveryError)history.replaceState(null,"",location.pathname+location.search+"#settings");
let personalSession=null,personalData=null,personalPending=false,personalError="",personalRefresh=null,personalLoading=false,personalEpoch=0;
const SESSION_KEY="smb_personal_session_v1";
function savedPersonal(){try{return JSON.parse(localStorage.getItem(SESSION_KEY)||"null")}catch{return null}}
function persistPersonal(session){personalSession=session;try{if(session)localStorage.setItem(SESSION_KEY,JSON.stringify(session));else localStorage.removeItem(SESSION_KEY)}catch{}}
function asSession(d,email){return {access_token:d.access_token,refresh_token:d.refresh_token,expires_at:Number(d.expires_at)||Math.floor(Date.now()/1000)+Number(d.expires_in||3600),login:email,local_id:crypto.randomUUID()}}
async function personalToken(){if(!personalSession)throw Error("Войдите в аккаунт");
 if(personalSession.expires_at*1000>Date.now()+60000)return personalSession.access_token;
 if(personalRefresh)return personalRefresh;const epoch=personalEpoch;
 const work=async()=>{const latest=savedPersonal();if(latest?.login===personalSession.login&&latest.expires_at*1000>Date.now()+60000){personalSession=latest;return latest.access_token}
 const d=await request("/auth/v1/token?grant_type=refresh_token",{refresh_token:(latest||personalSession).refresh_token},null);if(epoch!==personalEpoch)throw Error("Сеанс завершён");const refreshed=asSession(d,personalSession.login);persistPersonal(refreshed);return refreshed.access_token};
 personalRefresh=(navigator.locks?.request?navigator.locks.request("smb-personal-refresh",work):work()).finally(()=>personalRefresh=null);return personalRefresh;
}
async function readPersonal(token){const r=await fetch(BASE+"/rest/v1/monitoring_users?select=access_role,profile_payload&active=eq.true&limit=1",{headers:{apikey:KEY,Authorization:"Bearer "+token}});if(!r.ok)throw Error("Сервер не подтвердил права доступа.");
 const result=await r.json(),row=Array.isArray(result)?result[0]:result;let p=row?.profile_payload;if(typeof p==="string")try{p=JSON.parse(p)}catch{}
 if(!p?.personal){const q=await request("/rest/v1/rpc/smb_my_profile_row",{},token);p=Array.isArray(q)?q[0]:q}
 if(!p?.personal||!p.enabled)throw Error("Администратор не предоставил доступ или доступ заблокирован.");
 return p;
}
function personalAccount(){if(!personalData||!personalSession)return null;const clubs=personalData.clubs.map(name=>({id:{SKYMALL:"skymall",BLOCKBUSTER:"blockbuster","LS KH":"ls_kh"}[name],name})).filter(c=>c.id);return {login:personalSession.login,active:clubs[0]?.id||null,clubs,profile:personalData}}
function personalAuthState(){return personalSession||personalPending?{ready:!!personalData,checking:personalPending,busy:personalPending,message:personalError,error:!!personalError}:null}
function adopt(){if(personalData&&personalSession){try{frame?.contentWindow?.gameAdoptPersonal?.(personalSession,personalData)}catch{}}resync?.()}
async function loginPersonal(email,password){const epoch=++personalEpoch;personalPending=true;personalError="";resync?.();try{
 const d=await request("/auth/v1/token?grant_type=password",{email,password},null);const s=asSession(d,email),profile=await readPersonal(s.access_token);if(epoch!==personalEpoch)return;personalData=profile;persistPersonal(s);adopt();
 }catch(e){if(epoch===personalEpoch){personalData=null;persistPersonal(null);personalError=e.message;throw e}}finally{if(epoch===personalEpoch){personalPending=false;resync?.()}}}
async function restorePersonal(){const s=savedPersonal();if(!s?.access_token||!s.refresh_token||!s.login)return;const epoch=++personalEpoch;personalPending=true;personalSession=s;try{const data=await readPersonal(await personalToken());if(epoch!==personalEpoch)return;personalData=data;adopt()}catch(e){if(epoch===personalEpoch){personalData=null;persistPersonal(null);personalError=e.message}}finally{if(epoch===personalEpoch){personalPending=false;resync?.()}}}
async function logoutPersonal(){const old=personalSession;personalEpoch++;personalPending=false;personalData=null;persistPersonal(null);personalError="";try{frame?.contentWindow?.gameClearPersonal?.()}catch{}resync?.();if(old?.access_token)try{await request("/auth/v1/logout?scope=local",{},old.access_token)}catch{}}
async function refreshPersonal(){if(!personalSession||!personalData||personalPending||personalLoading)return;personalLoading=true;const epoch=personalEpoch;try{const p=await readPersonal(await personalToken());if(epoch===personalEpoch&&JSON.stringify(p)!==JSON.stringify(personalData)){personalData=p;adopt()}}catch(e){if(epoch===personalEpoch){if(/доступ|права/i.test(e.message))await logoutPersonal()}}finally{personalLoading=false}}
let frame=null,resync=null,mode=setup?"register":recovery?"reset":"identifier",busy=false,dialog=null,account=null,signature="",autoLogout=false;
const emailOK=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)&&v.length<=254;
const legacyOK=v=>/^[a-z0-9][a-z0-9_-]{0,39}$/i.test(v)||/^[a-z0-9][a-z0-9_-]{0,39}@pinspotter\.example\.com$/i.test(v);
function message(text,error=false){const el=$("profileMessage");if(!el)return;el.hidden=!text;el.textContent=text;el.classList.toggle("profile-error",error)}
function setMode(next,focus=false){mode=next;const email=$("siteLoginName"),pw=$("sitePassword"),form=$("siteLogin"),btn=$("siteLoginButton");if(!email||!pw||!form)return;
 const title=form.querySelector("h2");title.textContent=next==="register"?"Первый вход":next==="forgot"?"Восстановление пароля":next==="reset"?"Новый пароль":"Вход в аккаунт";
 btn.textContent=next==="identifier"?"Далее":next==="register"?"Создать пароль":next==="forgot"?"Отправить ссылку":next==="reset"?"Сохранить пароль":"Войти";
 const passwordVisible=["login","register","reset"].includes(next);email.parentElement.hidden=next==="reset";email.required=next!=="reset";email.readOnly=next!=="identifier";pw.parentElement.hidden=!passwordVisible;pw.required=passwordVisible;pw.autocomplete=next==="register"||next==="reset"?"new-password":"current-password";pw.value="";
 $("profilePasswordLabel").textContent=next==="register"?"Придумайте пароль":next==="reset"?"Новый пароль":"Пароль";
 $("profileFirst").hidden=next==="identifier"||next==="reset";$("profileFirst").textContent=next==="forgot"?"Вернуться ко входу":legacyOK(email.value)?"Изменить логин":"Изменить email";
 $("profileForgot").hidden=next!=="login"||legacyOK(email.value);
 $("profileLoginLinks").hidden=$("profileFirst").hidden&&$("profileForgot").hidden;
 if(setup&&next==="register")email.value=OWNER;message("");
 if(focus)requestAnimationFrame(()=>{if(mode===next)(passwordVisible?pw:email).focus()});
}
async function request(path,body,token,method="POST"){const headers={apikey:KEY,"Content-Type":"application/json"};if(token)headers.Authorization="Bearer "+token;const r=await fetch(BASE+path,{method,headers,body:JSON.stringify(body)}),data=await r.json().catch(()=>null);if(!r.ok)throw Error(data?.message||data?.msg||data?.error_description||"Не удалось выполнить запрос.");return data;}
async function rpc(name,data={}){const token=personalData?await personalToken():await frame.contentWindow.gameManualToken();return request("/rest/v1/rpc/"+name,data,token);}
function handleSubmit(){
 if(busy)return true;const emailInput=$("siteLoginName"),email=emailInput.value.trim().toLowerCase(),pw=$("sitePassword").value,btn=$("siteLoginButton"),current=mode;
 if(current==="login"&&legacyOK(email))return false;
 if(current==="identifier"){
  if(legacyOK(email)){emailInput.value=email;setMode("login",true);return true}
  if(!emailOK(email)){message("Введите корректный email или старый логин.",true);return true}
  emailInput.value=email;emailInput.readOnly=true;busy=true;btn.classList.add("profile-busy");message("");
  (async()=>{try{const result=await request("/functions/v1/smb-register",{mode:"lookup",email,owner_code:email===OWNER?setup:null},null);
   if(result?.mode!=="login"&&result?.mode!=="register")throw Error("Не удалось проверить доступ.");
   if(mode==="identifier"&&emailInput.value===email)setMode(result.mode,true);
  }catch(e){if(mode==="identifier")message(e.message||"Не удалось проверить email.",true)}
  finally{busy=false;btn.classList.remove("profile-busy");emailInput.readOnly=mode!=="identifier";resync?.()}})();return true
 }
 if(current!=="reset"&&!emailOK(email)){message("Введите действующий email.",true);return true}
 if((current==="register"||current==="reset")&&(pw.length<10||new TextEncoder().encode(pw).length>72)){message("Пароль должен содержать не менее 10 символов (максимум 72 байта).",true);return true}
 if(current==="login"&&!pw){message("Введите пароль.",true);return true}
 busy=true;btn.classList.add("profile-busy");message("");
 (async()=>{try{
 if(current==="register"){await request("/functions/v1/smb-register",{email,password:pw,owner_code:email===OWNER?setup:null},null);setup="";setMode("login");await loginPersonal(email,pw);}
 else if(current==="login"){await loginPersonal(email,pw);}
 else if(current==="forgot"){const target=location.origin+location.pathname;await request("/auth/v1/recover?redirect_to="+encodeURIComponent(target),{email},null);message("Если аккаунт зарегистрирован, на его почту будет отправлена ссылка.");}
 else if(current==="reset"){await request("/auth/v1/user",{password:pw},recovery,"PUT");try{await request("/auth/v1/logout?scope=global",{},recovery)}catch{}recovery="";setMode("identifier");message("Пароль изменён. Войдите заново.");}
 }catch(e){message(e.message||"Не удалось выполнить запрос.",true)}finally{busy=false;btn.classList.remove("profile-busy");$("sitePassword").value="";resync?.()}})();return true
}
function install(host,gameFrame,sync){frame=gameFrame;resync=sync;$("profileFirst").onclick=()=>{if(!busy)setMode(mode==="forgot"?"login":"identifier",true)};$("profileForgot").onclick=()=>{if(!busy)setMode("forgot")};$("profileManage").onclick=openAdmin;
 $("profileOwnerSetupButton").onclick=()=>{if(personalSession)logoutPersonal();else frame.contentWindow.gameLogout();setMode("register");resync?.()};setMode(mode);if(recoveryError)message(recoveryError,true);
 frame.addEventListener("load",()=>{if(personalData)adopt()});
 if(recovery){const old=savedPersonal();persistPersonal(null);if(old?.access_token)request("/auth/v1/logout?scope=local",{},old.access_token).catch(()=>{})}else restorePersonal();
 setInterval(refreshPersonal,15000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshPersonal()});}
function allowed(a,key){return !a?.profile||a.profile.enabled&&(a.profile.owner||a.profile.permissions.includes(key))}
function pageAllowed(a,page){if(page==="settings")return true;if(!a?.login)return false;if(page==="game"&&a.active==="ls_kh")return false;if(!a.profile)return true;return allowed(a,page+".read")&&(a.clubs.length>0||["parts","videos","notebook"].includes(page))}
function guardRoute(a,route,origin){if(!a?.login||!a.profile)return false;if(route==="instructions"&&origin&&((origin.source==="tasks"&&allowed(a,"tasks.read"))||(origin.source==="all-tasks"&&allowed(a,"all-tasks.read"))))return false;if(!pageAllowed(a,route)){location.hash="settings";return true}return false}
function sync(a,auth,active){const wasLogged=!!account?.login;account=a;if(!$("profileManage"))return;if(wasLogged&&!a?.login&&!setup&&!recovery&&!busy){$("siteLoginName").value="";setMode("identifier");}
 $("profileAdminSettings").hidden=!a?.profile?.owner||!a.profile.enabled;$("profileOwnerSetup").hidden=!setup||!a?.login||a.profile?.owner;
 if(recovery&&a?.login&&!autoLogout){autoLogout=true;if(personalSession)logoutPersonal();else frame.contentWindow.gameLogout();setMode("reset");return}
 if(!a?.login&&auth&&!auth.busy&&!auth.checking&&location.hash!=="#settings"){location.hash="settings";return}
 if(dialog&&(!a?.profile?.owner||!a.profile.enabled)){dialog.close();dialog.remove();dialog=null}
 for(const [page,id] of Object.entries(menu))$(id)?.classList.toggle("profile-hidden",!a?.login||!!a?.profile&&!pageAllowed(a,page));
 const s=JSON.stringify([a?.login,a?.profile,a?.active,location.hash]);if(s!==signature){signature=s;document.body.classList.toggle("profile-restricted",!!a?.profile&&!a.profile.owner);document.body.dataset.profilePermissions=(a?.profile?.permissions||[]).join(" ");document.body.dataset.profilePage=location.hash.slice(1);scheduleControlUpdate();}
}
function makeStatus(text){return text?node("p","profile-status",text):node("p","profile-status")}
function closeAdmin(){if(dialog){dialog.close();dialog.remove();dialog=null}}
async function openAdmin(){if(!account?.profile?.owner)return;closeAdmin();dialog=node("dialog","profile-admin-dialog");dialog.setAttribute("aria-label","Пользователи");dialog.addEventListener("cancel",e=>{e.preventDefault();closeAdmin()});document.body.append(dialog);dialog.showModal();await listAdmin();}
function squareIcon(kind,label,fn,add=false){const b=button("",fn,"profile-square"+(add?" profile-primary":""));const glyph={back:'<path d="m15 18-6-6 6-6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',add:'<path d="M12 5v14M5 12h14"/>'};b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+glyph[kind]+'</svg>';b.setAttribute("aria-label",label);b.title=label;return b}
function pageHead(title,back,extra){const header=node("header","profile-admin-head");header.append(squareIcon(back?"back":"close",back?"Назад":"Закрыть",back||closeAdmin),node("strong","",title));if(extra)header.append(extra);dialog.replaceChildren(header);const body=node("div","profile-admin-body");dialog.append(body);return body}
async function listAdmin(){if(!dialog)return;const d=dialog,body=pageHead("Пользователи",null,squareIcon("add","Новый пользователь",()=>editAdmin(null),true));body.append(makeStatus("Загрузка…"));try{const rows=await rpc("smb_admin_profiles");if(dialog!==d)return;body.replaceChildren();for(const row of rows){const b=button(" ",()=>row.owner?null:editAdmin(row),"profile-user-card");b.replaceChildren();const title=node("strong","",row.email);const status=node("span","profile-badge "+(row.enabled?"profile-green":"profile-red"),row.owner?"Главный профиль":row.enabled?row.registered?"Активен":"Ожидает входа":"Заблокирован");b.append(title,status);if(row.comment)b.append(node("small","profile-user-comment",row.comment));b.append(node("small","profile-user-centers",row.clubs.join(" • ")||"Нет доступных клубов"));if(row.owner)b.disabled=true;body.append(b)}}catch(e){body.replaceChildren(makeStatus(e.message))}}
function check(text,value,checked){const label=node("label","profile-check"),i=node("input");i.type="checkbox";i.value=value;i.checked=checked;label.append(i,node("span","",text));return label}
function editAdmin(row){if(!dialog)return;const d=dialog,body=pageHead(row?"Права пользователя":"Новый пользователь",listAdmin);const form=node("form","profile-form"),email=node("input"),comment=node("textarea"),enabled=node("input"),status=makeStatus("");
 email.type="email";email.required=true;email.maxLength=254;email.placeholder="name@example.com";email.value=row?.email||"";email.readOnly=!!row;email.autocapitalize="none";comment.placeholder="Например, механик SKYMALL";comment.value=row?.comment||"";comment.maxLength=1000;comment.rows=2;enabled.type="checkbox";enabled.checked=row?.enabled??true;
 const field=(label,input)=>{const l=node("label","profile-field",label);l.append(input);return l};
 form.append(field("Email",email),field("Личный комментарий (только для тебя)",comment));const active=node("label","profile-check profile-enabled");active.append(enabled,node("span","","Доступ разрешён"));form.append(active,node("h3","","Боулинг-центры"));
 const clubBox=node("div","profile-clubs");for(const center of centers)clubBox.append(check(center,center,row?.clubs.includes(center)||false));form.append(clubBox,node("h3","","Страницы и функции"));
 const permissions=node("div","profile-permissions"),chosen=new Set(row?.permissions||[]);
 for(const [name,keys] of Object.entries(modules)){const block=node("section","profile-permission-card");const title=node("strong","",names[name]);block.append(title);const list=node("div","profile-permission-options");let read=null;
 for(const k of keys){const key=name+"."+k,l=check((name==="stock"||name==="store"?({create:"Создание позиции",receive:"Пополнение количества",take:"Взятие"})[k]:name==="orders"?({create:"Создание заявки",receive:"Приёмка заказа"})[k]:null)||actions[k]||k,key,chosen.has(key)),i=l.firstChild;if(k==="read")read=i;list.append(l);i.onchange=()=>{if(k==="read"&&!i.checked){for(const box of list.querySelectorAll("input"))box.checked=false;}else if(k!=="read"&&i.checked&&read)read.checked=true;}}block.append(list);permissions.append(block)}
 form.append(permissions,status);const save=node("button","profile-primary profile-save","Сохранить");save.type="submit";form.append(save);body.append(form);
 form.onsubmit=async e=>{e.preventDefault();save.disabled=true;status.textContent="";try{await rpc("smb_admin_save_profile",{p_email:email.value.trim().toLowerCase(),p_comment:comment.value,p_clubs:[...clubBox.querySelectorAll("input:checked")].map(e=>e.value),p_permissions:[...permissions.querySelectorAll("input:checked")].map(e=>e.value),p_enabled:enabled.checked});if(dialog===d)await listAdmin()}catch(err){status.textContent=err.message;save.disabled=false}};
}
let controlQueued=false;function scheduleControlUpdate(){if(controlQueued)return;controlQueued=true;requestAnimationFrame(()=>{controlQueued=false;updateControls()})}
function updateControls(){if(!account?.profile||account.profile.owner){for(const b of document.querySelectorAll(".profile-action-hidden"))b.classList.remove("profile-action-hidden");return}const route=location.hash.slice(1);for(const b of document.querySelectorAll("button:not(.profile-square):not(.profile-primary):not(.profile-secondary)")){let label=(b.getAttribute("aria-label")||b.title||b.textContent||"").trim(),p=null;
 if(route==="stock"||route==="store"){if(b.dataset.stockPermission)p=b.dataset.stockPermission;else if(b.classList.contains("stock-new-button"))p=route+".create";else if(/^Добавить запчасть$/.test(label))p=route+".receive";else if(/^(Взять запчасть|Продать запчасть)$/.test(label))p=route+".take";else if(/^Удалить запчасть/.test(label))p=route+".delete";else if(/^(Найти на схеме|Схема|Открыть схему)/.test(label))p="manuals.read"}
 else if(route==="tasks"){if(b.classList.contains("tasks-complete"))p="tasks.complete";else if(/Все задачи/.test(label))p="all-tasks.read"}
 else if(route==="all-tasks"&&/^(Добавить задачу|Новая задача|Создать задачу)$/.test(label))p="all-tasks.create";
 else if(route==="instructions"){if(/^Добавить (инструкцию|пункт)|^Новая инструкция/.test(label))p="instructions.create";else if(/^Редактировать (инструкцию|пункт)/.test(label))p="instructions.edit";else if(/^Удалить (инструкцию|пункт)/.test(label))p="instructions.delete"}
 else if(route==="equipment"){if(/^Добавить ремонт|^Добавить работу/.test(label))p="equipment.work-create";else if(/^Редактировать (работу|ремонт)/.test(label))p="equipment.work-edit";else if(/^Удалить (работу|ремонт)/.test(label))p="equipment.work-delete";else if(/^Добавить технику/.test(label))p="equipment.create";else if(/^Редактировать технику/.test(label))p="equipment.edit";else if(/^Удалить технику/.test(label))p="equipment.delete"}
 else if(route==="orders"){if(b.id==="orderEditButton"||/^Оформить заказ/.test(label))p="orders.edit";else if(b.id==="orderDeleteButton")p="orders.delete";else if(/^Принять запчасти/.test(label))p="orders.receive"}
 else if(route==="balls"){if(b.id==="ballsAddButton")p="balls.create";else if(/^(Ввести в игру|Ввод в игру)/.test(label))p="balls.play";else if(/^Списать/.test(label))p="balls.write-off";else if(/^Удалить шар/.test(label))p="balls.delete"}
 else if(route==="shopping"&&b.id==="shoppingAddButton")p="shopping.create";
 else if(route==="notebook"){if(b.id==="noteAddButton")p="notebook.create";else if(/^Редактировать запись/.test(label))p="notebook.edit";else if(/^Удалить запись/.test(label))p="notebook.delete"}
 else if(route==="parts"&&/схем/i.test(label))p="manuals.read";
 let hidden=p&&!allowed(account,p);if(b.id==="framesAddButton")hidden=!allowed(account,"frames.create")&&!allowed(account,"frames.edit");b.classList.toggle("profile-action-hidden",!!hidden);}
}
new MutationObserver(records=>{if(records.some(r=>r.type==="childList"))scheduleControlUpdate()}).observe(document.body,{subtree:true,childList:true});
window.smbProfiles={install,sync,guardRoute,pageAllowed,handleSubmit,personalAccount,personalAuthState,personalToken,logoutPersonal,isPersonal:()=>!!personalData};
})();