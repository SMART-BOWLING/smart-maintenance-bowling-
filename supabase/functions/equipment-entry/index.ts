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
Deno.serve(async req=>{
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
