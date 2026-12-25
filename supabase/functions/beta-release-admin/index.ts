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

async function betaItems(bucket:string,prefix=""):Promise<string[]>{
 const output:string[]=[];for(let offset=0;;offset+=100){const r=await betaNativeFetch(betaBase+"/storage/v1/object/list/"+bucket,{method:"POST",headers:{...betaHeaders,"Content-Type":"application/json"},body:JSON.stringify({prefix,limit:100,offset,sortBy:{column:"name",order:"asc"}})});if(!r.ok)throw Error("Не удалось проверить тестовые файлы");const rows=await r.json();for(const x of rows){const path=prefix?prefix+"/"+x.name:x.name;if(x.id==null)output.push(...await betaItems(bucket,path));else output.push(path)}if(rows.length<100)break}return output}
async function clearBetaBucket(bucket:string){await betaEnsureBucket(bucket);const items=await betaItems(bucket);for(let i=0;i<items.length;i+=100){const r=await betaNativeFetch(betaBase+"/storage/v1/object/"+bucket,{method:"DELETE",headers:{...betaHeaders,"Content-Type":"application/json"},body:JSON.stringify({prefixes:items.slice(i,i+100)})});if(!r.ok)throw Error("Не удалось очистить тестовые файлы")}}
Deno.serve(async(req:Request)=>{
 const cors={"Access-Control-Allow-Origin":betaOrigin,"Access-Control-Allow-Methods":"POST,OPTIONS","Access-Control-Allow-Headers":"authorization,apikey,content-type","Cache-Control":"no-store"};
 const reply=(v:unknown,status=200)=>new Response(JSON.stringify(v),{status,headers:{...cors,"Content-Type":"application/json"}});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST"||!await betaOwner(req))return reply({message:"Beta доступна только владельцу"},403);
 try{const {action}=await req.json();if(action==="prepare"){await betaEnsureBucket(betaManualBucket);await betaEnsureBucket(betaMediaBucket);return reply({ok:true})}
 if(action==="reset"){const r=await betaNativeFetch(betaBase+"/rest/v1/rpc/beta_reset_data",{method:"POST",headers:{apikey:betaAnon,Authorization:req.headers.get("authorization")!,"Content-Type":"application/json"},body:"{}"});if(!r.ok)throw Error("Не удалось сбросить тестовые записи");await clearBetaBucket(betaMediaBucket);await clearBetaBucket(betaManualBucket);return reply({ok:true})}
 return reply({message:"Некорректное действие"},400)}catch(e){return reply({message:String(e instanceof Error?e.message:"Ошибка Beta")},500)}
});