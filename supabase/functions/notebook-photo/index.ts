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
const KEY = Deno.env.get("CLOUDINARY_API_KEY") || "";
const SECRET = Deno.env.get("CLOUDINARY_API_SECRET") || "";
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
  for(const [k,v] of Object.entries(fields)) form.set(k,v);
  form.set("api_key",KEY);
  form.set("signature",await signature(fields));
  if(file) form.set("file",file);
  return fetch(endpoint()+action,{method:"POST",body:form});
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
async function updatePhoto(noteId: string, owner: string, oldId: string | null, next: string | null, format: string | null) {
  const params = new URLSearchParams({
    note_id:"eq."+noteId,owner_id:"eq."+owner,
    photo_public_id:oldId ? "eq."+oldId : "is.null",
  });
  const r=await fetch(BASE+"/rest/v1/notebook_notes?"+params,{
    method:"PATCH",headers:{apikey:SERVICE,Authorization:"Bearer "+SERVICE,"Content-Type":"application/json",Prefer:"return=representation"},
    body:JSON.stringify({photo_public_id:next,photo_format:format,legacy_photo_path:null,updated_at:new Date().toISOString()}),
  });
  const rows=await r.json().catch(()=>null);
  if(!r.ok || !Array.isArray(rows) || rows.length!==1) throw new Error("Не удалось сохранить фото в записи. Обновите блокнот и попробуйте снова.");
}
Deno.serve(async(req: Request)=>{
  if(req.method==="OPTIONS") return new Response(null,{status:204,headers:CORS});
  if(req.headers.get("origin") && req.headers.get("origin")!==ORIGIN) return json({message:"Forbidden origin"},403);
  if(!["GET","POST","DELETE"].includes(req.method)) return json({message:"Method not allowed"},405);
  const auth=req.headers.get("authorization")||"";
  if(!/^Bearer\s+\S+$/i.test(auth)) return json({message:"Войдите в аккаунт."},401);
  if(!BASE||!ANON||!SERVICE) return json({message:"Настройки Supabase отсутствуют."},503);
  const headers={apikey:ANON,Authorization:auth};
  try{
    const u=await fetch(BASE+"/auth/v1/user",{headers});
    const user=await u.json().catch(()=>null);
    if(!u.ok||!user?.id) return json({message:"Войдите в аккаунт заново."},401);
    const noteId=new URL(req.url).searchParams.get("note_id")||"";
    if(!/^[a-zA-Z0-9_-]{1,64}$/.test(noteId)) return json({message:"Некорректная запись."},400);
    const params=new URLSearchParams({select:"note_id,owner_id,photo_public_id,photo_format",note_id:"eq."+noteId,owner_id:"eq."+user.id,limit:"1"});
    const lookup=await fetch(BASE+"/rest/v1/notebook_notes?"+params,{headers});
    const rows=await lookup.json().catch(()=>null);
    if(!lookup.ok) return json({message:"Не удалось проверить права доступа."},403);
    const note=Array.isArray(rows)?rows[0]:null;
    if(!note||note.owner_id!==user.id) return json({message:"Запись не найдена."},404);
    if(!KEY||!SECRET) return json({message:"Cloudinary ещё не настроен."},503);
    const oldId=note.photo_public_id||null;
    if(oldId&&!ownAsset(oldId,user.id)) return json({message:"Некорректная привязка фотографии."},409);
    if(req.method==="GET"){
      if(!oldId||!["jpg","jpeg","png","webp"].includes(note.photo_format)) return json({message:"Фото не найдено."},404);
      const fields={public_id:oldId,format:note.photo_format,type:"authenticated",timestamp:timestamp(),expires_at:String(Math.floor(Date.now()/1000)+60)};
      const signed=new URLSearchParams({...fields,api_key:KEY,signature:await signature(fields)});
      const media=await fetch(endpoint()+"download?"+signed);
      if(!media.ok||!media.body) return json({message:"Фото недоступно."},502);
      const mime=note.photo_format==="png"?"image/png":note.photo_format==="webp"?"image/webp":"image/jpeg";
      return new Response(media.body,{headers:{...CORS,"Content-Type":mime,"X-Content-Type-Options":"nosniff"}});
    }
    if(req.method==="DELETE"){
      await updatePhoto(noteId,user.id,oldId,null,null);
      if(oldId) await destroy(oldId,user.id);
      return json({ok:true});
    }
    const size=Number(req.headers.get("content-length")||0);
    if(size>9*1024*1024) return json({message:"Максимальный размер фото 8 МБ."},413);
    const form=await req.formData();
    const file=form.get("file");
    if(!(file instanceof File)||!file.size||file.size>8*1024*1024) return json({message:"Выберите фото до 8 МБ."},400);
    if(!["image/jpeg","image/png","image/webp","image/heic","image/heif"].includes(file.type.toLowerCase())) return json({message:"Поддерживаются JPG, PNG, WEBP и HEIC."},400);
    const name="smb-notebook-"+user.id+"-"+crypto.randomUUID();
    const id="BOWLING/"+name;
    // 'folder' sets the console folder and prefixes public_id in both Cloudinary folder modes.
    const fields={folder:"BOWLING",public_id:name,type:"authenticated",format:"jpg",transformation:"c_limit,w_2400,h_2400",overwrite:"false",timestamp:timestamp()};
    const response=await cloudForm("upload",fields,file);
    const asset=await response.json().catch(()=>null);
    if(!response.ok||asset?.public_id!==id||asset?.type!=="authenticated"||asset?.format!=="jpg"){
      if(asset?.public_id===id) await destroy(id,user.id);
      return json({message:"Cloudinary не подтвердил защищённую загрузку."},502);
    }
    try{await updatePhoto(noteId,user.id,oldId,id,"jpg")}catch(e){await destroy(id,user.id);throw e}
    if(oldId) await destroy(oldId,user.id);
    return json({ok:true});
  }catch(e){return json({message:e instanceof Error?e.message:"Ошибка обработки фотографии."},500)}
});
