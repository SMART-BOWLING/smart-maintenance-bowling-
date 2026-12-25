// Beta-only transport: production database paths cannot be used by handlers.
const betaNativeFetch=globalThis.fetch.bind(globalThis);
const betaBase=Deno.env.get("SUPABASE_URL")!;
const betaAnon=Deno.env.get("SUPABASE_ANON_KEY")!;
const betaService=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const betaOrigin="https://smart-bowling.github.io";
const betaTables=new Set(["blockbuster_daily","bowling_balls","club_equipment_options","club_lane_settings","club_parts","club_parts_stock","equipment","equipment_works","instruction_steps","lane_error_category_archive","lane_error_types","lane_errors","lane_frame_history","legacy_drive_photos","maintenance_instructions","maintenance_task_completions","maintenance_task_group_stats","maintenance_tasks","maintenance_videos","manuals","monitoring_users","notebook_notes","notebook_photos","notebook_uploads","part_operation_balances","part_operations","part_order_edits","part_order_receipts","part_orders","parts_library","pinspotter_legacy","scheme_parts","schemes","shopping_items","skymall_daily","smb_billiard_bookings","smb_bowling_directory","store_customers","store_parts","store_parts_stock","user_menu_preferences"]),betaRpcs=new Set(["claim_notebook_upload","smb_admin_centers","notebook_worker_authorized","smb_my_profile_row","smb_admin_save_center","smb_admin_save_profile","smb_admin_set_user_enabled","stock_take_part","move_bowling_ball","equipment_delete_entry","part_orders_before_update","store_customer_key","smb_profile_allowed","smb_enrollment_claim","smb_my_profile","smb_admin_profiles","derive_bowling_ball_status","store_create_part","create_bowling_ball","delete_bowling_ball","save_daily_frames","create_lane_error","delete_instruction_step","delete_maintenance_instruction","stock_receive_order","save_maintenance_task","save_user_menu_order","store_delete_part","store_move_part","delete_daily_frames","smb_enrollment_status","smb_admin_recovery_allowed","complete_maintenance_task","delete_maintenance_task","delete_shopping_item","equipment_create_entry","equipment_update_entry","save_instruction_step","save_maintenance_instruction","shopping_create_entry","stock_create_part","stock_delete_part","stock_edit_order","stock_receive_part","smb_admin_set_center_status","smb_manual_save","smb_scheme_save","smb_manual_delete","smb_scheme_delete","smb_admin_save_profile_with_grants","smb_staff_context","smb_staff_save_employee","complete_maintenance_task_early"]);
const betaHeaders={Authorization:"Bearer "+betaService,apikey:betaService};
const betaMediaBucket="smb-beta-media";
const betaManualBucket="smb-beta-manual-files";
const betaObject=(bucket:string,id:string)=>betaBase+"/storage/v1/object/"+bucket+"/"+id.split("/").map(encodeURIComponent).join("/");
const betaJson=(v:unknown,status=200)=>new Response(JSON.stringify(v),{status,headers:{"Content-Type":"application/json","Access-Control-Allow-Origin":betaOrigin,"Cache-Control":"no-store"}});
const betaDeny=(msg="Операция недоступна в Beta. Рабочие данные не изменены.")=>betaJson({message:msg,error:{message:msg}},403);
async function betaOwner(req:Request){const authorization=req.headers.get("authorization")||"";if(!authorization.startsWith("Bearer "))return false;try{const r=await betaNativeFetch(betaBase+"/rest/v1/rpc/beta_access",{method:"POST",headers:{apikey:betaAnon,Authorization:authorization,"Content-Type":"application/json"},body:"{}"});return r.ok&&(await r.json())===true}catch{return false}}
async function betaEnsureBucket(bucket:string){if(![betaMediaBucket,betaManualBucket].includes(bucket))throw Error("Beta bucket");let r=await betaNativeFetch(betaBase+"/storage/v1/bucket/"+bucket,{headers:betaHeaders});if(r.ok)return;
 const data={id:bucket,name:bucket,public:false,file_size_limit:bucket===betaMediaBucket?8*1024*1024:15*1024*1024};r=await betaNativeFetch(betaBase+"/storage/v1/bucket",{method:"POST",headers:{...betaHeaders,"Content-Type":"application/json"},body:JSON.stringify(data)});if(!r.ok){const check=await betaNativeFetch(betaBase+"/storage/v1/bucket/"+bucket,{headers:betaHeaders});if(!check.ok)throw Error("Не удалось создать тестовое хранилище")}}
function betaSafeId(id:string){return /^BOWLING\/smb-[a-zA-Z0-9_-]{3,160}$/.test(id)||/^smb-notebook\/[a-zA-Z0-9_/-]{3,160}$/.test(id)}
async function betaReadMedia(id:string){if(!betaSafeId(id))return null;try{const path=betaObject(betaMediaBucket,id).replace("/object/","/object/authenticated/");const r=await betaNativeFetch(path,{headers:betaHeaders});return r.ok?r:null}catch{return null}}
async function betaCloud(url:URL,init?:RequestInit){const method=(init?.method||"GET").toUpperCase();
 if(url.hostname==="api.cloudinary.com"&&method==="POST"){
  const form=init?.body;if(!(form instanceof FormData))return betaDeny();
  const op=url.pathname.split("/").at(-1),id=String(form.get("public_id")||"");
  if(!betaSafeId(id))return betaDeny();
  if(op==="destroy"){try{await betaNativeFetch(betaObject(betaMediaBucket,id),{method:"DELETE",headers:betaHeaders})}catch{}return betaJson({result:"ok"})}
  if(op!=="upload")return betaDeny();
  const file=form.get("file");if(!(file instanceof File)||file.size>8*1024*1024||file.size<=0||!file.type.startsWith("image/"))return betaJson({error:{message:"Beta: выберите изображение до 8 МБ"}},400);
  await betaEnsureBucket(betaMediaBucket);
  // Test objects are separate; an existing live object is never overwritten.
  const upload=await betaNativeFetch(betaObject(betaMediaBucket,id),{method:"POST",headers:{...betaHeaders,"Content-Type":file.type,"x-upsert":"false"},body:file});
  if(!upload.ok){const existing=await betaReadMedia(id);if(!existing)return betaJson({error:{message:"Beta: тестовое хранилище не приняло файл"}},400);return betaJson({existing:true,public_id:id,type:"authenticated",format:"jpg",asset_folder:"BOWLING"})}
  const format=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";return betaJson({public_id:id,type:"authenticated",format,asset_folder:"BOWLING"});
 }
 if(method!=="GET"&&method!=="HEAD")return betaDeny();
 let id=url.searchParams.get("public_id")||"";
 if(!id&&url.hostname==="res.cloudinary.com"){const m=url.pathname.match(/\/image\/authenticated\/(?:s--[^/]+--\/)?(.+)\.(?:jpg|jpeg|png|webp)$/i);if(m)id=decodeURIComponent(m[1])}
 if(id){const test=await betaReadMedia(id);if(test)return test}
 return betaNativeFetch(url,init);
}
function betaServe(handler:(req:Request)=>Response|Promise<Response>){return Deno.serve(async(req:Request)=>{if(req.method==="OPTIONS")return handler(req);if(req.headers.get("origin")&&req.headers.get("origin")!==betaOrigin)return betaDeny();if(!await betaOwner(req))return betaDeny("Beta доступна только владельцу.");if(new URL(req.url).searchParams.get("worker")==="1")return betaDeny();return handler(req)})}
globalThis.fetch=async(input:RequestInfo|URL,init?:RequestInit)=>{
 const url=new URL(input instanceof Request?input.url:String(input));const method=(init?.method||(input instanceof Request?input.method:"GET")).toUpperCase();
 if(url.origin===new URL(betaBase).origin){
  if(url.pathname.startsWith("/rest/v1/")){
   const tail=url.pathname.slice(9).split("/");
   if(tail.length===2&&tail[0]==="rpc"&&betaRpcs.has(tail[1]))url.pathname="/rest/v1/rpc/beta_"+tail[1];
   else if(tail.length===1&&betaTables.has(tail[0]))url.pathname="/rest/v1/beta_"+tail[0];
   else return betaDeny();
   return betaNativeFetch(url,init);
  }
  if(url.pathname==="/auth/v1/user"&&method==="GET")return betaNativeFetch(url,init);
  // No original storage writes or workers. Notebook falls back to direct test-media upload.
  return betaDeny();
 }
 if(["api.cloudinary.com","res.cloudinary.com"].includes(url.hostname))return betaCloud(url,init);
 return method==="GET"||method==="HEAD"?betaNativeFetch(url,init):betaDeny();
};
// Stock catalog creation and protected own-photo delivery. No Cloudinary secrets leave the server.
const ORIGIN="https://smart-bowling.github.io";
const CORS={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Methods":"GET, POST, DELETE, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Cache-Control":"private, no-store","Vary":"Origin"};
const BASE=Deno.env.get("SUPABASE_URL")||"",ANON=Deno.env.get("SUPABASE_ANON_KEY")||"",SERVICE=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
const CLOUD=Deno.env.get("CLOUDINARY_CLOUD_NAME")||"dplmdnxvk",KEY=(Deno.env.get("CLOUDINARY_API_KEY")||"").trim(),SECRET=(Deno.env.get("CLOUDINARY_API_SECRET")||"").trim();
const uuid=v=>typeof v==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
const supported=["image/jpeg","image/png","image/webp","image/heic","image/heif"];
const formats=["jpg","jpeg","png","webp"];
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{...CORS,"Content-Type":"application/json"}});
const query=p=>new URLSearchParams(p).toString(),stamp=()=>String(Math.floor(Date.now()/1000));
const endpoint=()=> "https://api.cloudinary.com/v1_1/"+encodeURIComponent(CLOUD)+"/image/";
const serviceHeaders={apikey:SERVICE,Authorization:"Bearer "+SERVICE,"Content-Type":"application/json",Prefer:"return=representation"};
const normalize=s=>String(s||"").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
function validClubCode(center){return typeof center==="string"&&center.length>0&&center.length<=70&&center===center.trim()&&!/[|\x00-\x1f]/.test(center)&&center!=="STORE"&&center!=="PAPASHON LVIV"}
function canStore(role){return ["ceo","bb","sm"].includes(role)}
function canClub(role,center){return ["BLOCKBUSTER","SKYMALL","LUCKY STRIKE KH"].includes(center)&&(role==="ceo"||role==="bb"&&center==="BLOCKBUSTER"||role==="sm"&&center==="SKYMALL")}
async function request(path,method="GET",body){
 const r=await fetch(BASE+"/rest/v1/"+path,{method,headers:serviceHeaders,body:body===undefined?undefined:JSON.stringify(body)});
 const data=await r.json().catch(()=>null);
 if(!r.ok){const e=new Error(String(data?.message||"Ошибка базы данных"));e.httpStatus=r.status;throw e}return data;
}
async function lookupRequest(id,user,center){
 const rows=await request((center==="STORE"?"store_parts":"club_parts")+"?"+query({select:"part_id,bowling_center,created_by",create_request_id:"eq."+id,limit:"1"}));
 if(!rows?.length)return null;
 const row=rows[0];if(row.created_by!==user||row.bowling_center!==center)throw Error("Недопустимый идентификатор запроса.");
 const result=await request((center==="STORE"?"store_parts_stock":"club_parts_stock")+"?"+query({part_id:"eq."+row.part_id,bowling_center:"eq."+center,limit:"1"}));
 return result?.[0]||null;
}
async function signature(fields){
 const bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(Object.keys(fields).sort().map(k=>k+"="+fields[k]).join("&")+SECRET)));
 return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
}
async function cloudForm(action,fields,file){
 const form=new FormData();for(const[k,v]of Object.entries(fields))form.set(k,String(v));if(file)form.set("file",file);
 return fetch(endpoint()+action,{method:"POST",headers:{Authorization:"Basic "+btoa(KEY+":"+SECRET)},body:form});
}
async function download(id,format){
 const fields={public_id:id,format,type:"authenticated",timestamp:stamp(),expires_at:String(Math.floor(Date.now()/1000)+60)};
 return fetch(endpoint()+"download?"+query({...fields,api_key:KEY,signature:await signature(fields)}));
}
function cloudError(asset,status){
 const s=String(asset?.error?.message||"").replaceAll(KEY,"[key]").replaceAll(SECRET,"[secret]").replace(/https?:\/\/[^\s]+/gi,"[url]").replace(/(signature|authorization)\s*[:=].*/gi,"$1 [redacted]").slice(0,160);
 return "Cloudinary HTTP "+status+(s?": "+s:"");
}
async function upload(user,id,file){
 const name="smb-stock-"+user+"-"+id,publicId="BOWLING/"+name;
 const options={type:"authenticated",format:"jpg",transformation:"c_limit,w_2400,h_2400",overwrite:"false"};
 let response=await cloudForm("upload",{...options,asset_folder:"BOWLING",public_id:publicId},file),asset=await response.json().catch(()=>null);
 if(!response.ok&&response.status===400&&/asset.folder|fixed.folder|dynamic.folder/i.test(String(asset?.error?.message||""))){
  response=await cloudForm("upload",{...options,folder:"BOWLING",public_id:name},file);asset=await response.json().catch(()=>null);
 }
 if(response.ok&&asset?.public_id===publicId&&asset.type==="authenticated"&&formats.includes(asset.format)&&String(asset.asset_folder??asset.folder??"BOWLING").toUpperCase()==="BOWLING")return {id:publicId,format:String(asset.format)};
 // Repeat after an interrupted connection: validate the existing *authenticated* object without creating a duplicate.
 if((response.ok&&asset?.existing===true)||(!response.ok&&(response.status===409||/already exists/i.test(String(asset?.error?.message||""))))){
  const check=await download(publicId,"jpg");if(check.ok){await check.body?.cancel().catch(()=>{});return {id:publicId,format:"jpg"}}
 }
 if(!response.ok)throw Error(cloudError(asset,response.status));
 throw Error("Cloudinary не подтвердил защищённую загрузку.");
}
async function removeUnused(photo){
 if(!photo)return true;
 if(!KEY||!SECRET||!/^BOWLING\/smb-(?:stock-[a-f0-9-]{36}-[a-f0-9-]{36}|store-legacy-[a-f0-9]{32})$/i.test(photo.id))return false;
 try{
  const [clubRows,storeRows]=await Promise.all(["club_parts","store_parts"].map(table=>request(table+"?"+query({select:"part_id",photo_public_id:"eq."+photo.id,limit:"1"}))));
  if(clubRows?.length||storeRows?.length)return true; // Never destroy a photo still referenced by another row.
  const response=await cloudForm("destroy",{public_id:photo.id,type:"authenticated",invalidate:"true"});
  const data=await response.json().catch(()=>null);
  return response.ok&&["ok","not found"].includes(data?.result);
 }catch{return false}
}
// A signed delivery URL stays on the Edge server and can benefit from Cloudinary's CDN.
// Exact delivery path signing: https://cloudinary.com/documentation/delivery_url_signatures
async function cdnPhoto(id,format,thumb){
 const path=(thumb?"c_limit,h_640,q_75,w_640/":"")+id+"."+(thumb?"jpg":format);
 const bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(path+SECRET)));
 const sig=btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").slice(0,8);
 return fetch("https://res.cloudinary.com/"+encodeURIComponent(CLOUD)+"/image/authenticated/s--"+sig+"--/"+path);
}
function imageResponse(r){return r?.ok&&r.body&&/^image\/(jpeg|png|webp)(?:;|$)/i.test(r.headers.get("content-type")||"")}
async function readPhoto(req,headers){
 const start=Date.now(),url=new URL(req.url),center=url.searchParams.get("club")||"",partId=url.searchParams.get("part_id")||"",thumb=url.searchParams.get("size")==="thumb";
 if(!(center==="STORE"||validClubCode(center))||!partId||partId.length>160||!partId.startsWith(center+"|"))return json({message:"Некорректная запчасть."},400);
 // Both calls use the caller's JWT: user verification and RLS authorization happen
 // in parallel. The table policy already checks active membership for this club.
 const [u,r]=await Promise.all([fetch(BASE+"/auth/v1/user",{headers}),fetch(BASE+"/rest/v1/"+(center==="STORE"?"store_parts":"club_parts")+"?"+query({select:"photo_public_id,photo_format,created_by",part_id:"eq."+partId,bowling_center:"eq."+center,limit:"1"}),{headers})]);
 const [user,rows]=await Promise.all([u.json().catch(()=>null),r.json().catch(()=>null)]),row=rows?.[0];
 if(!u.ok||!uuid(user?.id))return json({message:"Войдите в аккаунт заново."},401);
 const photoId=String(row?.photo_public_id||"");const owned=uuid(row?.created_by)&&photoId.startsWith("BOWLING/smb-stock-"+row.created_by+"-")&&/^BOWLING\/smb-stock-[a-f0-9-]{36}-[a-f0-9-]{36}$/i.test(photoId),legacy=center==="STORE"&&/^BOWLING\/smb-store-legacy-[a-f0-9]{32}$/i.test(photoId);
 if(!r.ok||!row||(!owned&&!legacy)||!formats.includes(row.photo_format))return json({message:"Фото не найдено."},404);
 if(!KEY||!SECRET)return json({message:"Cloudinary не настроен."},503);
 const verified=Date.now();let media=null;
 try{media=await cdnPhoto(row.photo_public_id,row.photo_format,thumb)}catch{}
 // The prior private-download method is a safe fallback if the CDN transform is unavailable.
 if(!imageResponse(media)){try{await media?.body?.cancel()}catch{}media=await download(row.photo_public_id,row.photo_format)}
 if(!media.ok||!media.body)return json({message:"Фото недоступно."},502);
 const contentType=/^image\/(jpeg|png|webp)(?:;|$)/i.test(media.headers.get("content-type")||"")?media.headers.get("content-type"):(row.photo_format==="png"?"image/png":row.photo_format==="webp"?"image/webp":"image/jpeg");
 // Private browser cache partitioned by the exact authorization header, never shared/CDN cached.
 return new Response(media.body,{headers:{...CORS,"Cache-Control":"private, max-age=180","Vary":"Origin, Authorization, apikey","Content-Type":contentType,"X-Content-Type-Options":"nosniff","Server-Timing":"auth;dur="+(verified-start)+", media;dur="+(Date.now()-verified)}});
}
function receiptArgs(data,user,role,center){
 const orderId=String(data?.order_id||""),revision=Number(data?.revision),quantity=Number(data?.quantity),requestId=String(data?.request_id||""),receivedAt=String(data?.received_at||"");
 if(!validClubCode(center))throw Error("Нет доступа к клубу.");
 if(!orderId||orderId.length>160||data?.revision===null||data?.revision===undefined||String(data.revision)===""||!Number.isSafeInteger(revision)||revision<0||!Number.isSafeInteger(quantity)||quantity<1||quantity>1000000||!uuid(requestId)||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(receivedAt))throw Error("Проверьте заказ, количество и дату приёмки.");
 return {p_user:user,p_center:center,p_order_id:orderId,p_revision:revision,p_quantity:quantity,p_request:requestId,p_received_at:receivedAt};
}
async function orderReceipt(args,create=false,photo=null){
 const result=await request("rpc/stock_receive_order","POST",{...args,p_create:create,p_photo_id:photo?.id||null,p_photo_format:photo?.format||null});
 if(result?.needs_part&&!create)return result;
 if(!result?.ok||!result?.order?.order_id||!result?.part?.part_id)throw Error("База не подтвердила приёмку.");
 return result;
}

function orderEditArgs(data,user,role,center){
 const orderId=String(data?.order_id||""),revision=Number(data?.revision),requestId=String(data?.request_id||""),patch=data?.patch;
 if(!validClubCode(center))throw Error("Нет доступа к клубу.");
 if(!orderId||orderId.length>160||data?.revision===null||data?.revision===undefined||String(data.revision)===""||!Number.isSafeInteger(revision)||revision<0||!uuid(requestId)||!patch||typeof patch!=="object"||Array.isArray(patch))throw Error("Проверьте данные заказа.");
 return {p_user:user,p_center:center,p_order_id:orderId,p_revision:revision,p_request:requestId,p_patch:patch};
}
async function orderEdit(args,create=false,photo=null){
 const result=await request("rpc/stock_edit_order","POST",{...args,p_create:create,p_photo_id:photo?.id||null,p_photo_format:photo?.format||null});
 if(result?.needs_part&&!create)return result;
 if(!result?.ok||!result?.order?.order_id)throw Error("База не подтвердила редактирование заказа.");
 return result;
}

async function profileAllowed(headers,center,permission){const r=await fetch(BASE+"/rest/v1/rpc/smb_profile_allowed",{method:"POST",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify({p_center:center,p_permission:permission})});return r.ok&&(await r.json())===true;}
betaServe(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:CORS});
 if(req.headers.get("origin")&&req.headers.get("origin")!==ORIGIN)return json({message:"Forbidden origin"},403);
 if(!["GET","POST","DELETE"].includes(req.method))return json({message:"Method not allowed"},405);
 if(!BASE||!ANON||!SERVICE)return json({message:"Настройки сервера отсутствуют."},503);
 const auth=req.headers.get("authorization")||"";if(!/^Bearer\s+\S+$/i.test(auth))return json({message:"Войдите в аккаунт."},401);
 const headers={apikey:ANON,Authorization:auth};let user=null,role=null;
 try{
  if(req.method==="GET")return await readPhoto(req,headers);
  const u=await fetch(BASE+"/auth/v1/user",{headers}),data=await u.json().catch(()=>null);
  if(!u.ok||!uuid(data?.id))return json({message:"Войдите в аккаунт заново."},401);user=data.id;
  const access=await fetch(BASE+"/rest/v1/monitoring_users?"+query({select:"access_role",user_id:"eq."+user,active:"eq.true",limit:"1"}),{headers}),rows=await access.json().catch(()=>null);
  if(!access.ok||!rows?.[0]?.access_role)return json({message:"Нет доступа к складу."},403);role=rows[0].access_role;
  if(req.method==="DELETE"){
   const url=new URL(req.url),center=url.searchParams.get("club")||"",partId=url.searchParams.get("part_id")||"";
   if(!await profileAllowed(headers,center,center==="STORE"?"store.delete":"stock.delete"))return json({message:"Нет доступа к складу."},403);
   if(!partId||partId.length>160||!partId.startsWith(center+"|"))return json({message:"Некорректная запчасть."},400);
   const result=await request(center==="STORE"?"rpc/store_delete_part":"rpc/stock_delete_part","POST",{p_user:user,...(center==="STORE"?{}:{p_center:center}),p_part_id:partId});
   if(!result?.ok)throw Error("База не подтвердила удаление.");
   // Database removal is atomic; remove only the previously linked, now unused
   // protected Cloudinary photo. Photos from the shared library are untouched.
   const cleaned=result.photo_id?await removeUnused({id:result.photo_id}):true;
   return json({ok:true,removed_parts:result.removed_parts,removed_operations:result.removed_operations,photo_cleanup_pending:!cleaned});
  }
  const action=new URL(req.url).searchParams.get("action");
  if(req.method==="POST"&&action==="order-receive"){
   if(Number(req.headers.get("content-length")||0)>16384)return json({message:"Некорректный запрос."},413);
   const data=await req.json().catch(()=>null),center=String(data?.club||"");
   if(!await profileAllowed(headers,center,"orders.receive"))return json({message:"Нет доступа к клубу."},403);
   try{const args=receiptArgs(data,user,role,center);return json(await orderReceipt(args))}
   catch(e){return json({message:e instanceof Error?e.message:"Не удалось провести приёмку."},e.httpStatus>=500?502:400)}
  }

  if(req.method==="POST"&&action==="order-edit"){
   if(Number(req.headers.get("content-length")||0)>16384)return json({message:"Некорректный запрос."},413);
   const data=await req.json().catch(()=>null),center=String(data?.club||"");
   if(!await profileAllowed(headers,center,"orders.edit"))return json({message:"Нет доступа к клубу."},403);
   try{const args=orderEditArgs(data,user,role,center);return json(await orderEdit(args))}
   catch(e){return json({message:e instanceof Error?e.message:"Не удалось исправить заказ."},e.httpStatus>=500?502:400)}
  }
  if(req.method==="POST"&&(action==="store-take"||action==="store-receive")){
   if(!await profileAllowed(headers,"STORE",action==="store-take"?"store.take":"store.receive"))return json({message:"Нет доступа к магазину."},403);
   if(Number(req.headers.get("content-length")||0)>16384)return json({message:"Некорректный запрос."},413);
   const data=await req.json().catch(()=>null),partId=String(data?.part_id||""),qty=data?.quantity,requestId=data?.request_id,buyer=String(data?.buyer||"").trim(),sale=action==="store-take";
   if(data?.club!=="STORE"||!partId.startsWith("STORE|")||partId.length>160||!uuid(requestId)||!Number.isSafeInteger(qty)||qty<1||qty>1000000||(sale&&(!buyer||buyer.length>160)))return json({message:"Проверьте количество и покупателя."},400);
   try{const part=await request("rpc/store_move_part","POST",{p_user:user,p_part_id:partId,p_quantity:qty,p_request:requestId,p_action:sale?"take":"receive",p_buyer:sale?buyer:null});if(!part?.part_id)return json({message:"База не подтвердила операцию."},502);return json({ok:true,part})}catch(e){return json({message:e.message||"Не удалось сохранить операцию."},e.httpStatus>=400&&e.httpStatus<500?400:502)}
  }
  if(req.method==="POST"&&(action==="take"||action==="receive")){
   const receipt=action==="receive";
   if(Number(req.headers.get("content-length")||0)>16384)return json({message:"Некорректный запрос."},413);
   const data=await req.json().catch(()=>null),center=String(data?.club||""),partId=String(data?.part_id||""),equipment=String(data?.equipment||""),quantity=data?.quantity,requestId=data?.request_id;
   if(!await profileAllowed(headers,center,receipt?"stock.receive":"stock.take"))return json({message:"Нет доступа к клубу."},403);
   if(!partId.startsWith(center+"|")||partId.length>160||!uuid(requestId)||!Number.isSafeInteger(quantity)||quantity<1||quantity>1000000||(!receipt&&(!equipment||equipment.length>100)))return json({message:receipt?"Проверьте количество.":"Проверьте количество и оборудование."},400);
   try{
    const part=await request(receipt?"rpc/stock_receive_part":"rpc/stock_take_part","POST",{p_user:user,p_center:center,p_part_id:partId,p_quantity:quantity,...(receipt?{}:{p_equipment:equipment}),p_request:requestId});
    if(!part?.part_id)return json({message:"База не подтвердила операцию."},502);
    return json({ok:true,part});
   }catch(e){return json({message:e instanceof Error?e.message:(receipt?"Не удалось добавить запчасть.":"Не удалось списать запчасть.")},e.httpStatus>=400&&e.httpStatus<500?400:502)}
  }
  const length=Number(req.headers.get("content-length")||0);if(length>9*1024*1024)return json({message:"Фото не должно превышать 8 МБ."},413);
  const form=await req.formData(),center=String(form.get("club")||""),number=String(form.get("part_number")||"").trim(),quantityText=String(form.get("quantity")??""),requestId=String(form.get("request_id")||""),file=form.get("file");
  const isStore=action==="store-create";if(isStore?center!=="STORE"||!await profileAllowed(headers,center,"store.create"):!validClubCode(center)||!await profileAllowed(headers,center,action==="order-receive-create"?"orders.receive":action==="order-edit-create"?"orders.edit":"stock.create"))return json({message:"Нет доступа к складу."},403);
  if(action==="order-receive-create"||action==="order-edit-create"){
   const correction=action==="order-edit-create",runner=correction?orderEdit:orderReceipt;
   let args;try{const context={order_id:form.get("order_id"),revision:form.get("revision"),quantity:quantityText,request_id:requestId,received_at:form.get("received_at"),patch:correction?JSON.parse(String(form.get("patch")||"null")):null};args=correction?orderEditArgs(context,user,role,center):receiptArgs(context,user,role,center)}
   catch(e){return json({message:e.message},400)}
   if(file!==null&&(!(file instanceof File)||!file.size||file.size>8*1024*1024||!supported.includes(file.type.toLowerCase())))return json({message:"Выберите фото JPG, PNG, WEBP или HEIC до 8 МБ."},400);
   let photo=null;
   try{
    const pending=await runner(args);
    if(pending.ok)return json(pending);
    if(!normalize(number)||normalize(number)!==normalize(pending.part_number)||Number(quantityText)!==Number(pending.quantity))return json({message:"Номер или количество не совпадает с заказом."},400);
    if(file){if(!KEY||!SECRET)return json({message:"Cloudinary не настроен."},503);photo=await upload(user,requestId,file)}
    const saved=await runner(args,true,photo);
    if(photo&&!saved.part_created)await removeUnused(photo);
    return json(saved,201);
   }catch(e){
    // On a confirmed DB rejection remove only an unused protected upload. On an
    // uncertain response keep it available for the same idempotent retry.
    if(photo&&e.httpStatus>=400&&e.httpStatus<500)await removeUnused(photo);
    return json({message:e instanceof Error?e.message:"Не удалось сохранить приёмку."},e.httpStatus>=500?502:400)
   }
  }
  if(!uuid(requestId)||number.length>100||number.includes("|")||!normalize(number)||!/^[0-9]+$/.test(quantityText)||Number(quantityText)>1000000)return json({message:"Проверьте номер и количество."},400);
  if(file!==null&&(!(file instanceof File)||!file.size||file.size>8*1024*1024||!supported.includes(file.type.toLowerCase())))return json({message:"Выберите фото JPG, PNG, WEBP или HEIC до 8 МБ."},400);
  const done=await lookupRequest(requestId,user,center);if(done)return json({ok:true,part:done});
  // Avoid uploading an image for a duplicate. The database repeats this check under a lock.
  const list=await request((isStore?"store_parts_stock":"club_parts_stock")+"?"+query({select:"part_number",bowling_center:"eq."+center,limit:"1000"}));
  if(list?.some(x=>normalize(x.part_number)===normalize(number)))return json({message:"Такая запчасть уже есть в клубе. Откройте её карточку."},409);
  let photo=null;
  if(file){if(!KEY||!SECRET)return json({message:"Cloudinary не настроен."},503);photo=await upload(user,requestId,file)}
  try{
   const saved=await request(isStore?"rpc/store_create_part":"rpc/stock_create_part","POST",{p_user:user,...(isStore?{}:{p_center:center}),p_number:number,p_quantity:Number(quantityText),p_request:requestId,p_photo_id:photo?.id||null,p_photo_format:photo?.format||null});
   if(!saved?.part_id)throw Error("База не подтвердила запись.");
   return json({ok:true,part:saved},201);
  }catch(e){
   try{const saved=await lookupRequest(requestId,user,center);if(saved)return json({ok:true,part:saved});
    if(e.httpStatus>=400&&e.httpStatus<500)await removeUnused(photo);
   }catch{/* Keep authenticated asset for a safe retry if confirmation is unavailable. */}
   return json({message:e.message||"Не удалось сохранить запчасть."},e.httpStatus>=400&&e.httpStatus<500?400:502);
  }
 }catch(e){return json({message:e instanceof Error?e.message:"Не удалось обработать запрос."},502)}
});