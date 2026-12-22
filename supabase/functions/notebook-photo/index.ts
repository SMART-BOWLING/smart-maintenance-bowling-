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
Deno.serve(async(req:Request)=>{
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:CORS});
  if(req.headers.get("origin")&&req.headers.get("origin")!==ORIGIN)return json({message:"Forbidden origin"},403);
  if(!["GET","POST","DELETE"].includes(req.method))return json({message:"Method not allowed"},405);
  const auth=req.headers.get("authorization")||"";
  if(!/^Bearer\s+\S+$/i.test(auth))return json({message:"Войдите в аккаунт."},401);
  if(!BASE||!ANON||!SERVICE)return json({message:"Настройки Supabase отсутствуют."},503);
  const headers={apikey:ANON,Authorization:auth};
  try{
    const u=await fetch(BASE+"/auth/v1/user",{headers}),user=await u.json().catch(()=>null);
    if(!u.ok||!user?.id)return json({message:"Войдите в аккаунт заново."},401);
    const url=new URL(req.url),noteId=url.searchParams.get("note_id")||"",photoId=url.searchParams.get("photo_id");
    if(!/^[a-zA-Z0-9_-]{1,64}$/.test(noteId))return json({message:"Некорректная запись."},400);
    if(photoId&&!/^[0-9a-f-]{36}$/i.test(photoId))return json({message:"Некорректная фотография."},400);
    const p=new URLSearchParams({select:"note_id,owner_id",note_id:"eq."+noteId,owner_id:"eq."+user.id,limit:"1"});
    const lookup=await fetch(BASE+"/rest/v1/notebook_notes?"+p,{headers}),notes=await lookup.json().catch(()=>null);
    if(!lookup.ok)return json({message:"Не удалось проверить права доступа."},403);
    if(!Array.isArray(notes)||notes[0]?.owner_id!==user.id)return json({message:"Запись не найдена."},404);
    if(!KEY||!SECRET)return json({message:"Cloudinary ещё не настроен."},503);
    const q=new URLSearchParams({select:photoSelect,note_id:"eq."+noteId,owner_id:"eq."+user.id,order:"created_at.asc"});
    const read=await fetch(BASE+"/rest/v1/notebook_photos?"+q,{headers}),rows=await read.json().catch(()=>null);
    if(!read.ok||!Array.isArray(rows))return json({message:"Не удалось загрузить список фото. "+(rows?.message||"")},502);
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
    if(req.method==="DELETE"){
      if(url.searchParams.get("all")==="1"){for(const item of rows)await removePhoto(item,noteId,user.id);return json({ok:true})}
      if(!row)return json({message:"Фото не найдено."},404);
      await removePhoto(row,noteId,user.id);return json({ok:true});
    }
    if(rows.length>=10)return json({message:"В одной записи максимум 10 фото."},400);
    const size=Number(req.headers.get("content-length")||0);
    if(size>9*1024*1024) return json({message:"Максимальный размер фото 8 МБ."},413);
    const form=await req.formData();
    const file=form.get("file");
    if(!(file instanceof File)||!file.size||file.size>8*1024*1024) return json({message:"Выберите фото до 8 МБ."},400);
    if(!["image/jpeg","image/png","image/webp","image/heic","image/heif"].includes(file.type.toLowerCase())) return json({message:"Поддерживаются JPG, PNG, WEBP и HEIC."},400);
    const name="smb-notebook-"+user.id+"-"+crypto.randomUUID();
    const id="BOWLING/"+name;
    // The modern Cloudinary API uses asset_folder for visible folders in the Media Library.
    const options={type:"authenticated",format:"jpg",transformation:"c_limit,w_2400,h_2400",overwrite:"false"};
    let response=await cloudForm("upload",{...options,asset_folder:"BOWLING",public_id:id},file);
    let asset=await response.json().catch(()=>null);
    // Older product environments use fixed folders; retry only an explicit folder-mode rejection.
    if(!response.ok && response.status===400 && /asset.folder|fixed.folder|dynamic.folder/i.test(String(asset?.error?.message||""))){
      response=await cloudForm("upload",{...options,folder:"BOWLING",public_id:name},file);
      asset=await response.json().catch(()=>null);
    }
    if(!response.ok){
      const raw=String(asset?.error?.message||"").replaceAll(KEY,"[key]").replaceAll(SECRET,"[secret]");
      const safe=raw.replace(/https?:\/\/[^\s]+/gi,"[url]").replace(/(signature|authorization)\s*[:=].*/gi,"$1 [redacted]").slice(0,220);
      return json({message:"Cloudinary HTTP "+response.status+(safe?": "+safe:"")},502);
    }
    const folder=String(asset?.asset_folder??asset?.folder??"BOWLING");
    if(asset?.public_id!==id||asset?.type!=="authenticated"||folder.toUpperCase()!=="BOWLING"||!["jpg","jpeg","png","webp"].includes(asset?.format)){
      if(asset?.public_id===id && asset?.type==="authenticated") await destroy(id,user.id);
      return json({message:"Cloudinary принял файл, но не подтвердил ID, приватный тип, формат или папку BOWLING."},502);
    }
    let saved;
    try{saved=await savePhoto(noteId,user.id,id,asset.format)}catch(e){await destroy(id,user.id);throw e}
    return json({ok:true,photo:saved});
  }catch(e){return json({message:e instanceof Error?e.message:"Ошибка обработки фотографии."},500)}
});
