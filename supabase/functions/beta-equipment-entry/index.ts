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
// Equipment creation and protected photo delivery. No Cloudinary secrets leave the server.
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
function canClub(role,center){return ["BLOCKBUSTER","SKYMALL","LUCKY STRIKE KH"].includes(center)&&(role==="ceo"||role==="bb"&&center==="BLOCKBUSTER"||role==="sm"&&center==="SKYMALL")}
async function request(path,method="GET",body){
 const r=await fetch(BASE+"/rest/v1/"+path,{method,headers:serviceHeaders,body:body===undefined?undefined:JSON.stringify(body)});
 const data=await r.json().catch(()=>null);
 if(!r.ok){const e=new Error(String(data?.message||"Ошибка базы данных"));e.httpStatus=r.status;throw e}return data;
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
 const name="smb-equipment-"+id,publicId="BOWLING/"+name;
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
async function cdnPhoto(id,format,thumb){
 const path=(thumb?"c_limit,h_640,q_75,w_640/":"")+id+"."+(thumb?"jpg":format);
 const bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(path+SECRET)));
 const sig=btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").slice(0,8);
 return fetch("https://res.cloudinary.com/"+encodeURIComponent(CLOUD)+"/image/authenticated/s--"+sig+"--/"+path);
}
function imageResponse(r){return r?.ok&&r.body&&/^image\/(jpeg|png|webp)(?:;|$)/i.test(r.headers.get("content-type")||"")}

async function authUser(req){
 const auth=req.headers.get("authorization")||"";if(!/^Bearer\s+\S+$/i.test(auth))return null;
 const headers={apikey:ANON,Authorization:auth};
 const u=await fetch(BASE+"/auth/v1/user",{headers}),data=await u.json().catch(()=>null);
 if(!u.ok||!uuid(data?.id))return null;
 const a=await fetch(BASE+"/rest/v1/monitoring_users?"+query({select:"access_role",user_id:"eq."+data.id,active:"eq.true",limit:"1"}),{headers}),rows=await a.json().catch(()=>null);
 if(!a.ok||!rows?.[0]?.access_role)return null;
 return {id:data.id,role:rows[0].access_role,headers};
}
async function previous(requestId,user,center,name,withPhoto){
 const rows=await request("equipment?"+query({select:"*",create_request_id:"eq."+requestId,limit:"1"})),row=rows?.[0];
 if(!row)return null;
 if(row.created_by!==user||row.bowling_center!==center||row.name!==name||Boolean(row.photo_public_id)!==withPhoto)throw Error("Недопустимый идентификатор запроса.");
 return row;
}
async function cleanupPhoto(id){
 if(!id||!KEY||!SECRET||!String(id).startsWith("BOWLING/smb-equipment-")||!uuid(String(id).slice("BOWLING/smb-equipment-".length)))return true;
 try{const rows=await request("equipment?"+query({select:"equipment_id",photo_public_id:"eq."+id,limit:"1"}));if(rows?.length)return true;const r=await cloudForm("destroy",{public_id:id,type:"authenticated",invalidate:"true"}),a=await r.json().catch(()=>null);return r.ok&&["ok","not found"].includes(a?.result)}catch{return false}
}
async function profileAllowed(headers,center,permission){const r=await fetch(BASE+"/rest/v1/rpc/smb_profile_allowed",{method:"POST",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify({p_center:center,p_permission:permission})});return r.ok&&(await r.json())===true;}
betaServe(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:CORS});
 if(req.headers.get("origin")&&req.headers.get("origin")!==ORIGIN)return json({message:"Forbidden origin"},403);
 if(!["GET","POST","DELETE"].includes(req.method))return json({message:"Method not allowed"},405);
 if(!BASE||!ANON||!SERVICE)return json({message:"Сервер не настроен."},503);
 try{
  const user=await authUser(req);if(!user)return json({message:"Войдите в аккаунт."},401);
  if(req.method==="DELETE"){
   const u=new URL(req.url),center=u.searchParams.get("club")||"",id=u.searchParams.get("equipment_id")||"";
   if(!await profileAllowed(user.headers,center,"equipment.delete")||!id||id.length>160)return json({message:"Нет доступа."},403);
   const result=await request("rpc/equipment_delete_entry","POST",{p_user:user.id,p_center:center,p_id:id});
   if(!result?.ok||result.equipment_id!==id)return json({message:"База не подтвердила удаление."},502);
   const cleaned=await cleanupPhoto(result.old_photo);return json({ok:true,equipment_id:id,removed_works:result.removed_works,photo_cleanup_pending:!cleaned});
  }
  if(req.method==="GET"){
   const u=new URL(req.url),center=u.searchParams.get("club")||"",id=u.searchParams.get("equipment_id")||"",thumb=u.searchParams.get("size")==="thumb";
   if(!await profileAllowed(user.headers,center,"equipment.read")||!id||id.length>160)return json({message:"Нет доступа."},403);
   const r=await fetch(BASE+"/rest/v1/equipment?"+query({select:"photo_public_id,photo_format",equipment_id:"eq."+id,bowling_center:"eq."+center,limit:"1"}),{headers:user.headers}),rows=await r.json().catch(()=>null),row=rows?.[0];
   if(!r.ok||!row||!String(row.photo_public_id||"").startsWith("BOWLING/smb-equipment-")||!uuid(String(row.photo_public_id).slice("BOWLING/smb-equipment-".length))||!formats.includes(row.photo_format))return json({message:"Фото не найдено."},404);
   if(!KEY||!SECRET)return json({message:"Cloudinary не настроен."},503);
   let media=null;try{media=await cdnPhoto(row.photo_public_id,row.photo_format,thumb)}catch{}
   if(!imageResponse(media)){try{await media?.body?.cancel()}catch{}media=await download(row.photo_public_id,row.photo_format)}
   if(!media.ok||!media.body)return json({message:"Фото недоступно."},502);
   return new Response(media.body,{headers:{...CORS,"Cache-Control":"private, max-age=180","Vary":"Origin, Authorization, apikey","Content-Type":/^image\/(jpeg|png|webp)(?:;|$)/i.test(media.headers.get("content-type")||"")?media.headers.get("content-type"):(row.photo_format==="png"?"image/png":row.photo_format==="webp"?"image/webp":"image/jpeg"),"X-Content-Type-Options":"nosniff"}});
  }
  if(Number(req.headers.get("content-length")||0)>9*1024*1024)return json({message:"Фото не должно превышать 8 МБ."},413);
  const form=await req.formData(),center=String(form.get("club")||""),name=String(form.get("name")||"").trim(),requestId=String(form.get("request_id")||""),file=form.get("file");
  if(!await profileAllowed(user.headers,center,new URL(req.url).searchParams.get("action")==="edit"?"equipment.edit":"equipment.create"))return json({message:"Нет доступа к клубу."},403);
  if(!name||name.length>200||!uuid(requestId))return json({message:"Введите название техники."},400);
  if(file!==null&&(!(file instanceof File)||!file.size||file.size>8*1024*1024||!supported.includes(file.type.toLowerCase())))return json({message:"Выберите фото JPG, PNG, WEBP или HEIC до 8 МБ."},400);
  if(new URL(req.url).searchParams.get("action")==="edit"){
   const id=String(form.get("equipment_id")||""),action=String(form.get("photo_action")||"keep");
   if(!id||id.length>160||!["keep","remove","replace"].includes(action)||(action==="replace")!==Boolean(file))return json({message:"Проверьте данные техники."},400);
   const rows=await request("equipment?"+query({select:"equipment_id,last_edit_request_id,last_edited_by,name,photo_public_id,photo_format",equipment_id:"eq."+id,bowling_center:"eq."+center,limit:"1"})),current=rows?.[0];
   if(!current)return json({message:"Техника не найдена."},404);
   let photo=null;
   try{
    if(file){if(!KEY||!SECRET)return json({message:"Cloudinary не настроен."},503);if(current.last_edit_request_id===requestId&&current.last_edited_by===user.id&&current.photo_public_id==="BOWLING/smb-equipment-"+requestId)photo={id:current.photo_public_id,format:current.photo_format};else photo=await upload(user.id,requestId,file)}
    const result=await request("rpc/equipment_update_entry","POST",{p_user:user.id,p_center:center,p_id:id,p_name:name,p_request:requestId,p_action:action,p_photo_id:photo?.id||null,p_photo_format:photo?.format||null});
    if(!result?.equipment?.equipment_id)return json({message:"База не подтвердила сохранение."},502);
    const cleaned=await cleanupPhoto(result.old_photo);return json({ok:true,equipment:result.equipment,photo_cleanup_pending:!cleaned});
   }catch(e){return json({message:e instanceof Error?e.message:"Не удалось сохранить технику."},400)}
  }
  const old=await previous(requestId,user.id,center,name,Boolean(file));if(old)return json({ok:true,equipment:old});
  let photo=null;
  try{
   if(file){if(!KEY||!SECRET)return json({message:"Cloudinary не настроен."},503);photo=await upload(user.id,requestId,file)}
   const result=await request("rpc/equipment_create_entry","POST",{p_user:user.id,p_center:center,p_name:name,p_request:requestId,p_photo_id:photo?.id||null,p_photo_format:photo?.format||null});
   if(!result?.equipment_id)throw Error("База не подтвердила сохранение.");return json({ok:true,equipment:result});
  }catch(e){try{const done=await previous(requestId,user.id,center,name,Boolean(file));if(done)return json({ok:true,equipment:done});}catch{}return json({message:e instanceof Error?e.message:"Не удалось сохранить технику."},400)}
 }catch(e){return json({message:e instanceof Error?e.message:"Не удалось обработать запрос."},502)}
});
