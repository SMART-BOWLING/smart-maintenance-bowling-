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
// Authenticated, explicitly authorized reservation CRUD. Supabase is the source of truth.
const ORIGIN="https://smart-bowling.github.io",KEY="sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd",BASE=Deno.env.get("SUPABASE_URL")!;
const H={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Vary":"Origin","Cache-Control":"no-store"};
const reply=(v:unknown,status=200)=>new Response(JSON.stringify(v),{status,headers:{...H,"Content-Type":"application/json; charset=utf-8"}});
const dateOk=(d:any)=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+"T00:00:00Z"))&&new Date(d+"T00:00:00Z").toISOString().slice(0,10)===d;
const uuid=(v:any)=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const format=(r:any)=>({id:r.id,date:r.date,table:r.table_no,start:r.start_min,end:r.end_min,name:r.name,phone:r.phone,comment:r.comment,status:r.status,updated_at:r.updated_at});
const path="/rest/v1/smb_billiard_bookings";
betaServe(async(req:Request)=>{
 const origin=req.headers.get("origin");if(origin&&origin!==ORIGIN)return reply({error:"Доступ запрещён."},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:H});if(req.method!=="POST")return reply({error:"Метод не поддерживается."},405);
 const authorization=req.headers.get("authorization");if(!authorization?.startsWith("Bearer "))return reply({error:"Войдите в SMB."},401);
 const headers={apikey:KEY,Authorization:authorization,"Content-Type":"application/json"};
 try{
 const auth=await fetch(BASE+"/rest/v1/rpc/smb_my_profile_row",{method:"POST",headers,body:"{}",signal:AbortSignal.timeout(12000)});const arr=await auth.json().catch(()=>null),profile=Array.isArray(arr)?arr[0]:arr;const can=(permission:string)=>!!profile?.personal&&profile.enabled===true&&(profile.owner===true||Array.isArray(profile.clubs)&&profile.clubs.includes("LUCKY STRIKE KH")&&Array.isArray(profile.permissions)&&profile.permissions.includes("reserve.read")&&profile.permissions.includes("reserve."+permission));if(!auth.ok||!can("read"))return reply({error:"Нет доступа к бронированию бильярда."},403);
 const raw=await req.text();if(raw.length>16000)return reply({error:"Слишком длинный запрос."},400);let b:any;try{b=JSON.parse(raw)}catch{return reply({error:"Некорректный запрос."},400)}
 if(!b||!["get","create","create_batch","update","cancel"].includes(b.action))return reply({error:"Некорректное действие."},400);
 const right=b.action==="get"?"read":b.action==="cancel"?"delete":b.action==="update"?"edit":"create";if(!can(right))return reply({error:"Нет права на это действие."},403);
 if(b.action==="get"){if(!dateOk(b.date))return reply({error:"Некорректная дата."},400);const rows:any[]=[];for(let offset=0;;offset+=500){const q=new URLSearchParams({select:"id,date,table_no,start_min,end_min,name,phone,comment,status,updated_at",date:"eq."+b.date,deleted:"eq.false",order:"table_no,start_min,id",limit:"500",offset:String(offset)});const r=await fetch(BASE+path+"?"+q,{headers,signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error("read");const page=await r.json();rows.push(...page);if(page.length<500)break}return reply({bookings:rows.map(format)})}
 if(b.action==="create_batch"){
  if(!Array.isArray(b.ranges)||b.ranges.length<1||b.ranges.length>128)return reply({error:"Выберите от 1 до 128 интервалов."},400);
  for(const [k,max] of [["name",200],["phone",80],["comment",4000]] as const){if(typeof b[k]!=="string"||b[k].length>max)return reply({error:"Проверьте длину полей."},400)}
  if(!b.name.trim())return reply({error:"Укажите имя гостя."},400);
  const ranges=b.ranges;
  if(ranges.some((v:any)=>!v||!dateOk(v.date)||v.date!==ranges[0].date||!Number.isInteger(v.table)||v.table<1||v.table>12||!Number.isInteger(v.start)||!Number.isInteger(v.end)||v.start<660||v.end>1320||v.start>=v.end||v.start%15||v.end%15))return reply({error:"Проверьте столы, дату и время."},400);
  if(ranges.some((x:any,i:number)=>ranges.some((y:any,j:number)=>j<i&&x.table===y.table&&x.start<y.end&&y.start<x.end)))return reply({error:"Выбранные интервалы пересекаются."},409);
  // A single PostgREST insert is atomic. RLS and overlap constraints run on every row.
  const rows=ranges.map((v:any)=>({date:v.date,table_no:v.table,start_min:v.start,end_min:v.end,name:b.name.trim(),phone:b.phone.trim(),comment:b.comment.trim(),status:"pending"}));
  const r=await fetch(BASE+path,{method:"POST",headers:{...headers,Prefer:"return=representation"},body:JSON.stringify(rows),signal:AbortSignal.timeout(15000)});const data=await r.json().catch(()=>null);
  if(!r.ok){if(data?.code==="23P01")return reply({error:"Один из выбранных столов уже забронирован. Ни одна бронь не сохранена."},409);return reply({error:"Не удалось сохранить брони."},r.status===401||r.status===403?403:400)}
  if(!Array.isArray(data)||data.length!==rows.length)return reply({error:"Обновите расписание и проверьте сохранённые брони."},502);
  return reply({bookings:data.map(format)},201);
 }
 let payload:any={},query=new URLSearchParams(),method="POST";
 if(b.action!=="create"){if(!uuid(b.id)||typeof b.updated_at!=="string"||!Number.isFinite(Date.parse(b.updated_at)))return reply({error:"Обновите бронь перед редактированием."},400);query.set("id","eq."+b.id);query.set("updated_at","eq."+b.updated_at);query.set("deleted","eq.false");method="PATCH"}
 if(b.action==="cancel")payload={deleted:true};else{
 const t=b.table,s=b.start,e=b.end;
 if(!dateOk(b.date)||!Number.isInteger(t)||t<1||t>12||!Number.isInteger(s)||!Number.isInteger(e)||s<660||e>1320||s>=e||s%15||e%15||!["pending","visited","missed"].includes(b.status))return reply({error:"Проверьте стол, дату и время."},400);
 for(const [k,max] of [["name",200],["phone",80],["comment",4000]] as const){if(typeof b[k]!=="string"||b[k].length>max)return reply({error:"Проверьте длину полей."},400)}
 if(!b.name.trim())return reply({error:"Укажите имя гостя."},400);
 payload={date:b.date,table_no:t,start_min:s,end_min:e,name:b.name.trim(),phone:b.phone.trim(),comment:b.comment.trim(),status:b.status};
 }
 const r=await fetch(BASE+path+"?"+query,{method,headers:{...headers,Prefer:"return=representation"},body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)});const data=await r.json().catch(()=>null);
 if(!r.ok){if(data?.code==="23P01")return reply({error:"Стол уже забронирован на это время."},409);return reply({error:"Не удалось сохранить бронь."},r.status===401||r.status===403?403:400)}
 if(!Array.isArray(data)||data.length!==1)return reply({error:"Бронь уже изменена. Обновите расписание."},409);
 return reply({booking:format(data[0])},b.action==="create"?201:200);
 }catch{return reply({error:"Не удалось связаться с базой бронирований. Обновите расписание."},502)}
});