// Supabase Edge Function: notebook-photo. Never put Cloudinary secrets in the website.
// The caller's JWT and notebook RLS are verified before reading or changing any asset.
const ORIGIN = "https://smart-bowling.github.io";
const CORS = {
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Cache-Control": "private, no-store",
  "Vary": "Origin",
};
const BASE = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CLOUD = Deno.env.get("CLOUDINARY_CLOUD_NAME") || "dplmdnxvk";
const KEY = (Deno.env.get("CLOUDINARY_API_KEY") || "").trim();
const SECRET = (Deno.env.get("CLOUDINARY_API_SECRET") || "").trim();
const endpoint = () => "https://api.cloudinary.com/v1_1/" + encodeURIComponent(CLOUD) + "/image/";
const timestamp = () => String(Math.floor(Date.now() / 1000));
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { ...CORS, "Content-Type": "application/json" },
});
async function signature(fields: Record<string,string>) {
  const payload = Object.keys(fields).sort().map(k => k+"="+fields[k]).join("&")+SECRET;
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload)));
  return Array.from(bytes, b => b.toString(16).padStart(2,"0")).join("");
}
async function cloudForm(action: string, fields: Record<string,string>, file?: File) {
  const form = new FormData();
  for(const [k,v] of Object.entries(fields)) { if(k!=="timestamp") form.set(k,v); }
  if(file) form.set("file",file);
  return fetch(endpoint()+action,{
    method:"POST",headers:{Authorization:"Basic "+btoa(KEY+":"+SECRET)},body:form,
  });
}
function ownAsset(id: unknown, owner: string): id is string {
  if(typeof id!=="string") return false;
  const prefix="BOWLING/smb-notebook-"+owner+"-";
  const legacy="smb-notebook/"+owner+"/";
  return (id.startsWith(prefix)&&/^[a-f0-9-]{36}$/i.test(id.slice(prefix.length))) ||
    (id.startsWith(legacy)&&/^[a-f0-9-]{36}$/i.test(id.slice(legacy.length)));
}
async function destroy(id: string, owner: string) {
  if(!ownAsset(id,owner)) return;
  try{await cloudForm("destroy",{public_id:id,type:"authenticated",invalidate:"true",timestamp:timestamp()});}catch{/* Asset stays protected; no delivery URL was shared. */}
}
// A separate row links each photo to the authenticated note. Only the server can write it.
const serverHeaders={apikey:SERVICE,Authorization:"Bearer "+SERVICE,"Content-Type":"application/json",Prefer:"return=representation"};
const photoSelect="photo_id,note_id,owner_id,photo_public_id,photo_format";
async function clearLegacy(noteId:string,owner:string,id:string){
  const params=new URLSearchParams({note_id:"eq."+noteId,owner_id:"eq."+owner,photo_public_id:"eq."+id});
  await fetch(BASE+"/rest/v1/notebook_notes?"+params,{method:"PATCH",headers:serverHeaders,body:JSON.stringify({photo_public_id:null,photo_format:null,legacy_photo_path:null})}).catch(()=>null);
}
async function removePhoto(row:Record<string,string>,noteId:string,owner:string){
  if(!ownAsset(row.photo_public_id,owner))throw Error("Некорректная привязка фотографии.");
  const params=new URLSearchParams({photo_id:"eq."+row.photo_id,note_id:"eq."+noteId,owner_id:"eq."+owner});
  const r=await fetch(BASE+"/rest/v1/notebook_photos?"+params,{method:"DELETE",headers:serverHeaders});
  const rows=await r.json().catch(()=>null);
  if(!r.ok||!Array.isArray(rows)||rows.length!==1)throw Error("База не подтвердила удаление фото.");
  await clearLegacy(noteId,owner,row.photo_public_id);
  await destroy(row.photo_public_id,owner);
}
async function savePhoto(noteId:string,owner:string,id:string,format:string){
  const params=new URLSearchParams({select:"photo_id,note_id,created_at"});
  const r=await fetch(BASE+"/rest/v1/notebook_photos?"+params,{method:"POST",headers:serverHeaders,body:JSON.stringify({note_id:noteId,owner_id:owner,photo_public_id:id,photo_format:format})});
  const rows=await r.json().catch(()=>null);
  if(!r.ok||!Array.isArray(rows)||rows.length!==1)throw Error("Не удалось сохранить фото в записи.");
  return rows[0];
}

const BUCKET="notebook-staging", MAX=8*1024*1024;
const uuid=(value:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const supported=["image/jpeg","image/png","image/webp","image/heic","image/heif"];
const stagePath=(owner:string,id:string)=>owner+"/"+id;
const stageUrl=(path:string,authenticated=false)=>BASE+"/storage/v1/object/"+(authenticated?"authenticated/":"")+BUCKET+"/"+path.split("/").map(encodeURIComponent).join("/");
const storageHeaders={apikey:SERVICE,Authorization:"Bearer "+SERVICE};
type Job={upload_id:string;note_id:string;owner_id:string;stage_path:string;file_type:string;status:string;attempts:number};
async function srequest(endpoint:string,method="GET",body?:unknown){
 const r=await fetch(BASE+"/rest/v1/"+endpoint,{method,headers:serverHeaders,body:body===undefined?undefined:JSON.stringify(body)});
 const data=await r.json().catch(()=>null);if(!r.ok)throw Error(data?.message||"Supabase HTTP "+r.status);return data;
}
const query=(p:Record<string,string>)=>new URLSearchParams(p).toString();
const jobScope=(job:Job)=>({upload_id:"eq."+job.upload_id,note_id:"eq."+job.note_id,owner_id:"eq."+job.owner_id});
async function getJob(id:string){const rows=await srequest("notebook_uploads?"+query({upload_id:"eq."+id,limit:"1"}));return Array.isArray(rows)?rows[0] as Job|undefined:undefined}
async function getJobs(noteId:string,owner:string){return await srequest("notebook_uploads?"+query({note_id:"eq."+noteId,owner_id:"eq."+owner})) as Job[]}
async function removeStage(path:string){if(!/^[0-9a-f-]{36}\/[0-9a-f-]{36}$/i.test(path))return;try{await fetch(stageUrl(path),{method:"DELETE",headers:storageHeaders})}catch{}}
async function removeJob(job:Job){await srequest("notebook_uploads?"+query(jobScope(job)),"DELETE");await removeStage(job.stage_path)}
function cloudError(asset:any,status:number){
 const raw=String(asset?.error?.message||"").replaceAll(KEY,"[key]").replaceAll(SECRET,"[secret]");
 return "Cloudinary HTTP "+status+(raw?": "+raw.replace(/https?:\/\/[^\s]+/gi,"[url]").replace(/(signature|authorization)\s*[:=].*/gi,"$1 [redacted]").slice(0,170):"");
}
async function uploadCloud(owner:string,uploadId:string,file:File,overwrite=false){
 const name="smb-notebook-"+owner+"-"+uploadId,id="BOWLING/"+name;
 const options={type:"authenticated",format:"jpg",transformation:"c_limit,w_2400,h_2400",overwrite:String(overwrite)};
 let response=await cloudForm("upload",{...options,asset_folder:"BOWLING",public_id:id},file);
 let asset=await response.json().catch(()=>null);
 if(!response.ok&&response.status===400&&/asset.folder|fixed.folder|dynamic.folder/i.test(String(asset?.error?.message||""))){
  response=await cloudForm("upload",{...options,folder:"BOWLING",public_id:name},file);asset=await response.json().catch(()=>null);
 }
 if(!response.ok)throw Error(cloudError(asset,response.status));
 const folder=String(asset?.asset_folder??asset?.folder??"BOWLING");
 if(asset?.public_id!==id||asset?.type!=="authenticated"||folder.toUpperCase()!=="BOWLING"||!["jpg","jpeg","png","webp"].includes(asset?.format)){
  if(asset?.public_id===id&&asset?.type==="authenticated")await destroy(id,owner);
  throw Error("Cloudinary не подтвердил защищённое фото в BOWLING.");
 }
 return {id,format:String(asset.format)};
}
async function photoExists(job:Job){
 const rows=await srequest("notebook_photos?"+query({select:"photo_id,note_id,owner_id",photo_id:"eq."+job.upload_id,note_id:"eq."+job.note_id,owner_id:"eq."+job.owner_id,limit:"1"}));
 return Array.isArray(rows)&&rows.length===1;
}
async function markJob(job:Job,data:Record<string,unknown>){
 await srequest("notebook_uploads?"+query({...jobScope(job),status:"eq.running",attempts:"eq."+job.attempts}),"PATCH",data)
}
async function runJob(job:Job){
 let uploaded:string|null=null;
 try{
  if(job.stage_path!==stagePath(job.owner_id,job.upload_id))throw Error("Неверный путь временного файла");
  if(await photoExists(job)){await markJob(job,{status:"complete",lease_until:null,error_message:null});await removeStage(job.stage_path);return}
  const response=await fetch(stageUrl(job.stage_path,true),{headers:storageHeaders});
  if(!response.ok)throw Error("Временный файл недоступен: HTTP "+response.status);
  const file=new File([await response.arrayBuffer()],"notebook-photo",{type:job.file_type});
  if(!file.size||file.size>MAX||!supported.includes(file.type))throw Error("Некорректный файл");
  const asset=await uploadCloud(job.owner_id,job.upload_id,file,true);uploaded=asset.id;
  const live=await getJob(job.upload_id);
  if(!live||live.owner_id!==job.owner_id||live.note_id!==job.note_id){await destroy(uploaded,job.owner_id);await removeStage(job.stage_path);return}
  if(live.status!=="running"||live.attempts!==job.attempts)return;
  if(!await photoExists(job)){
   try{await srequest("notebook_photos","POST",{photo_id:job.upload_id,note_id:job.note_id,owner_id:job.owner_id,photo_public_id:asset.id,photo_format:asset.format})}
   catch(e){if(!await photoExists(job))throw e}
  }
  await markJob(job,{status:"complete",lease_until:null,error_message:null});await removeStage(job.stage_path);
 }catch(e){
  try{const live=await getJob(job.upload_id);if(!live){if(uploaded)await destroy(uploaded,job.owner_id);await removeStage(job.stage_path);return}
   const error=(e instanceof Error?e.message:"Ошибка отправки фото").slice(0,240);
   const retry=Math.min(900,Math.pow(2,job.attempts)*15);
   await markJob(job,{status:job.attempts>=10?"failed":"retry",next_attempt_at:new Date(Date.now()+retry*1000).toISOString(),lease_until:null,error_message:error});
  }catch{/* Lease expires; the scheduled worker safely retries. */}
 }
}
async function runWorker(max=2){
 for(let i=0;i<max;i++){const rows=await srequest("rpc/claim_notebook_upload","POST",{});const job=Array.isArray(rows)?rows[0] as Job:undefined;if(!job)return;await runJob(job)}
}
function wakeWorker(){
 const runtime=(globalThis as any).EdgeRuntime;
 if(runtime?.waitUntil)runtime.waitUntil(runWorker(2).catch(()=>{}));
}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:CORS});
 const url=new URL(req.url);
 try{
  if(url.searchParams.get("worker")==="1"){
   if(req.method!=="POST"||!BASE||!SERVICE)return json({message:"Forbidden"},403);
   const candidate=req.headers.get("x-notebook-worker-key")||"";
   if(candidate.length<60||candidate.length>100)return json({message:"Forbidden"},403);
   const permitted=await srequest("rpc/notebook_worker_authorized","POST",{candidate});
   if(permitted!==true)return json({message:"Forbidden"},403);
   const runtime=(globalThis as any).EdgeRuntime;if(runtime?.waitUntil){wakeWorker();return json({ok:true})}await runWorker(2);return json({ok:true});
  }
  if(req.headers.get("origin")&&req.headers.get("origin")!==ORIGIN)return json({message:"Forbidden origin"},403);
  if(!["GET","POST","DELETE"].includes(req.method))return json({message:"Method not allowed"},405);
  const auth=req.headers.get("authorization")||"";
  if(!/^Bearer\s+\S+$/i.test(auth))return json({message:"Войдите в аккаунт."},401);
  if(!BASE||!ANON||!SERVICE)return json({message:"Настройки Supabase отсутствуют."},503);
  const headers={apikey:ANON,Authorization:auth};
  const u=await fetch(BASE+"/auth/v1/user",{headers}),user=await u.json().catch(()=>null);
  if(!u.ok||!user?.id||!uuid(user.id))return json({message:"Войдите в аккаунт заново."},401);
  const noteId=url.searchParams.get("note_id")||"",photoId=url.searchParams.get("photo_id"),uploadId=url.searchParams.get("upload_id");
  if(!/^[a-zA-Z0-9_-]{1,64}$/.test(noteId)||photoId&&!uuid(photoId)||uploadId&&!uuid(uploadId))return json({message:"Некорректная запись."},400);
  const p=query({select:"note_id,owner_id",note_id:"eq."+noteId,owner_id:"eq."+user.id,limit:"1"});
  const lookup=await fetch(BASE+"/rest/v1/notebook_notes?"+p,{headers}),notes=await lookup.json().catch(()=>null);
  if(!lookup.ok)return json({message:"Не удалось проверить права доступа."},403);
  if(!Array.isArray(notes)||notes[0]?.owner_id!==user.id)return json({message:"Запись не найдена."},404);
  if(!KEY||!SECRET)return json({message:"Cloudinary ещё не настроен."},503);
  const q=query({select:photoSelect,note_id:"eq."+noteId,owner_id:"eq."+user.id,order:"created_at.asc"});
  const read=await fetch(BASE+"/rest/v1/notebook_photos?"+q,{headers}),rows=await read.json().catch(()=>null);
  if(!read.ok||!Array.isArray(rows))return json({message:"Не удалось загрузить список фото."},502);
  const row=photoId?rows.find(r=>r.photo_id===photoId):rows[0];
  if(req.method==="GET"){
   if(!row||!ownAsset(row.photo_public_id,user.id)||!["jpg","jpeg","png","webp"].includes(row.photo_format))return json({message:"Фото не найдено."},404);
   const fields={public_id:row.photo_public_id,format:row.photo_format,type:"authenticated",timestamp:timestamp(),expires_at:String(Math.floor(Date.now()/1000)+60)};
   const signed=new URLSearchParams({...fields,api_key:KEY,signature:await signature(fields)});
   const media=await fetch(endpoint()+"download?"+signed);
   if(!media.ok||!media.body)return json({message:"Фото недоступно."},502);
   const mime=row.photo_format==="png"?"image/png":row.photo_format==="webp"?"image/webp":"image/jpeg";
   return new Response(media.body,{headers:{...CORS,"Content-Type":mime,"X-Content-Type-Options":"nosniff"}});
  }
  const jobs=await getJobs(noteId,user.id);
  if(req.method==="DELETE"){
   if(url.searchParams.get("all")==="1"){for(const j of jobs)await removeJob(j);for(const item of rows)await removePhoto(item,noteId,user.id);return json({ok:true})}
   if(uploadId){const job=jobs.find(j=>j.upload_id===uploadId);if(job)await removeJob(job);const existing=rows.find(r=>r.photo_id===uploadId);if(existing)await removePhoto(existing,noteId,user.id);return json({ok:true})}
   if(!row)return json({message:"Фото не найдено."},404);
   const job=jobs.find(j=>j.upload_id===row.photo_id);if(job)await removeJob(job);await removePhoto(row,noteId,user.id);return json({ok:true});
  }
  if(uploadId){
   const ready=rows.find(r=>r.photo_id===uploadId);if(ready)return json({ok:true,accepted:true,upload_id:uploadId,photo:ready});
   const existing=await getJob(uploadId);
   if(existing&&(existing.owner_id!==user.id||existing.note_id!==noteId))return json({message:"Недопустимый идентификатор загрузки."},409);
   if(existing){
    if(url.searchParams.get("retry")==="1"&&existing.status==="failed")await srequest("notebook_uploads?"+query({...jobScope(existing),status:"eq.failed"}),"PATCH",{status:"queued",attempts:0,next_attempt_at:new Date().toISOString(),error_message:null,lease_until:null});
    if(existing.status!=="complete")wakeWorker();return json({ok:true,accepted:true,upload_id:uploadId},202)
   }
   if(url.searchParams.get("retry")==="1")return json({message:"Загрузка не найдена."},404);
  }
  const savedIds=new Set(rows.map(r=>r.photo_id));
  if(rows.length+jobs.filter(j=>j.status!=="complete"&&!savedIds.has(j.upload_id)).length>=10)return json({message:"В одной записи максимум 10 фото."},400);
  const size=Number(req.headers.get("content-length")||0);
  if(size>9*1024*1024)return json({message:"Максимальный размер фото 8 МБ."},413);
  const form=await req.formData(),file=form.get("file");
  if(!(file instanceof File)||!file.size||file.size>MAX)return json({message:"Выберите фото до 8 МБ."},400);
  if(!supported.includes(file.type.toLowerCase()))return json({message:"Поддерживаются JPG, PNG, WEBP и HEIC."},400);
  if(!uploadId){
   // Compatibility with the old client while the new website version is rolling out.
   const asset=await uploadCloud(user.id,crypto.randomUUID(),file);
   try{return json({ok:true,photo:await savePhoto(noteId,user.id,asset.id,asset.format)})}catch(e){await destroy(asset.id,user.id);throw e}
  }
  const path=stagePath(user.id,uploadId);
  let stageError="";
  try{
   const stageForm=new FormData();stageForm.set("cacheControl","0");stageForm.set("file",file);
   const staged=await fetch(stageUrl(path),{method:"POST",headers:{...storageHeaders,"x-upsert":"true"},body:stageForm});
   if(!staged.ok){const detail=await staged.json().catch(()=>null);throw Error("Storage HTTP "+staged.status+": "+String(detail?.message||detail?.error||"").slice(0,140))}
   try{await srequest("notebook_uploads","POST",{upload_id:uploadId,note_id:noteId,owner_id:user.id,stage_path:path,file_type:file.type})}
   catch(e){const existing=await getJob(uploadId);if(!existing||existing.owner_id!==user.id||existing.note_id!==noteId)throw e}
   wakeWorker();return json({ok:true,accepted:true,upload_id:uploadId},202);
  }catch(e){
   // If storage is temporarily unavailable, deliver directly with the SAME deterministic ID.
   // The browser keeps the file until this response is confirmed; a retry cannot duplicate the image.
   stageError=e instanceof Error?e.message:"Ошибка временной очереди";
   const job=await getJob(uploadId);
   if(job&&job.owner_id===user.id&&job.note_id===noteId){wakeWorker();return json({ok:true,accepted:true,upload_id:uploadId},202)}
   const existing=rows.find(r=>r.photo_id===uploadId);if(existing)return json({ok:true,accepted:true,upload_id:uploadId,photo:existing});
   try{
    const asset=await uploadCloud(user.id,uploadId,file,true);
    const payload={photo_id:uploadId,note_id:noteId,owner_id:user.id,photo_public_id:asset.id,photo_format:asset.format};
    let saved;
    try{const created=await srequest("notebook_photos","POST",payload);saved=Array.isArray(created)?created[0]:null}
    catch(e){const matches=await srequest("notebook_photos?"+query({photo_id:"eq."+uploadId,note_id:"eq."+noteId,owner_id:"eq."+user.id,limit:"1"}));saved=Array.isArray(matches)?matches[0]:null;if(!saved)throw e}
    if(!saved)throw Error("База не подтвердила сохранение.");
    await removeStage(path);return json({ok:true,accepted:true,upload_id:uploadId,photo:{photo_id:saved.photo_id,note_id:noteId,created_at:saved.created_at}});
   }catch(err){return json({message:stageError+"; прямая отправка: "+(err instanceof Error?err.message:"ошибка")},502)}
  }
 }catch(e){return json({message:e instanceof Error?e.message:"Ошибка обработки фотографии."},500)}
});
