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
// Permission-scoped aggregate analytics from Supabase; historical source totals retained.
const ORIGIN="https://smart-bowling.github.io",KEY="sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd",BASE=Deno.env.get("SUPABASE_URL");
const H={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Vary":"Origin","Cache-Control":"no-store"};
const reply=(x:any,status=200)=>new Response(JSON.stringify(x),{status,headers:{...H,"Content-Type":"application/json; charset=utf-8"}});
const historic:Record<string,number[]>={"2025-09":[29,17],"2025-10":[46,28],"2025-11":[58,38],"2025-12":[68,73],"2026-01":[119,59],"2026-02":[149,71],"2026-03":[119,83],"2026-04":[98,62],"2026-05":[75,54],"2026-06":[50,49],"2026-07":[85,61],"2026-08":[77,41],"2026-09":[56,36],"2026-10":[84,60],"2026-11":[118,124]};
const round=(x:number)=>Math.round(x*100)/100,dt=(d:string)=>Date.parse(d+"T00:00:00Z"),dayMs=86400000,iso=(ms:number)=>new Date(ms).toISOString().slice(0,10),monthKey=(ms:number)=>iso(ms).slice(0,7);
const validDate=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(dt(d))&&iso(dt(d))===d;
function parseCSV(s:string){const rows:string[][]=[];let row:string[]=[],cell="",q=false;for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'){if(q&&s[i+1]==='"'){cell+='"';i++}else q=!q}else if(!q&&c===","){row.push(cell);cell=""}else if(!q&&(c==="\n"||c==="\r")){if(c==="\r"&&s[i+1]==="\n")i++;row.push(cell);if(row.some(Boolean))rows.push(row);row=[];cell=""}else cell+=c}row.push(cell);if(row.some(Boolean))rows.push(row);return rows}
function csvDate(s:string){const v=s.trim(),m=v.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);return m?m[3]+"-"+m[2].padStart(2,"0")+"-"+m[1].padStart(2,"0"):v}
function phone(v:any){let p=String(v??"").replace(/\D/g,"");if(p.length===9)p="0"+p;if(p.length===12&&p.startsWith("38"))p=p.slice(2);return p.length>=9&&p.length<=15&&!/^(\d)\1+$/.test(p)?p:null}
function status(v:any){return v===true||String(v).toLowerCase()==="да"?"visited":v===false||String(v).toLowerCase()==="нет"?"missed":"pending"}
function normalize(raw:any[]){return raw.filter(x=>x&&!x.deleted).map(x=>({date:String(x.date),table:Number(x.table),start:Math.round(Number(x.start)*60),end:Math.round(Number(x.end)*60),status:status(x.confirmed),phone:phone(x.phone)})).filter(x=>validDate(x.date)&&Number.isInteger(x.table)&&x.table>=1&&x.table<=12&&Number.isFinite(x.start)&&Number.isFinite(x.end)&&x.start>=660&&x.end<=1320&&x.start<x.end&&x.start%15===0&&x.end%15===0)}
type Row=ReturnType<typeof normalize>[number];
const monthNext=(m:string)=>{const [y,n]=m.split("-").map(Number);return new Date(Date.UTC(y,n,1)).toISOString().slice(0,10)};
function period(rows:Row[],from:string,to:string,today:string,first:string,onlyMonth?:string){
 const list=rows.filter(x=>x.date>=from&&x.date<to&&(!onlyMonth||x.date.slice(5,7)===onlyMonth)),past=list.filter(x=>x.date<today),visited=past.filter(x=>x.status==="visited").length,missed=past.filter(x=>x.status==="missed").length,unknown=past.length-visited-missed;
 const table=Array.from({length:12},(_,i)=>({table:i+1,count:0,hours:0})),guests=new Map<string,Set<string>>();let hours=0,phoneBookings=0;
 for(const r of list){const h=(r.end-r.start)/60;hours+=h;table[r.table-1].count++;table[r.table-1].hours+=h;if(r.phone){phoneBookings++;if(!guests.has(r.phone))guests.set(r.phone,new Set());guests.get(r.phone)!.add(r.date)}}
 const begin=Math.max(dt(from),dt(first)),end=Math.min(dt(to),dt(today)),weekdayDays=Array(7).fill(0),heat=Array.from({length:7},()=>Array(11).fill(0)),seen=new Set<string>();
 for(let d=begin;d<end;d+=dayMs){if(!onlyMonth||iso(d).slice(5,7)===onlyMonth)weekdayDays[(new Date(d).getUTCDay()+6)%7]++}const days=weekdayDays.reduce((a,b)=>a+b,0);
 for(const r of past){if(dt(r.date)<begin||dt(r.date)>=end)continue;const weekday=(new Date(dt(r.date)).getUTCDay()+6)%7;for(let m=r.start;m<r.end;m+=15){const k=r.date+"/"+r.table+"/"+m;if(seen.has(k))continue;seen.add(k);heat[weekday][Math.floor((m-660)/60)]++}}
 const percent=heat.map((row,i)=>row.map(n=>weekdayDays[i]?round(n/(weekdayDays[i]*12*4)*100):null));let peak:any=null;for(let d=0;d<7;d++)for(let h=0;h<11;h++){const v=percent[d][h];if(v!=null&&v>0&&(!peak||v>peak.percent))peak={weekday:d,hour:h+11,percent:v}}
 return {bookings:list.length,hours:round(hours),average:list.length?round(hours/list.length):null,visited,missed,unknown,attendance:visited+missed?round(visited/(visited+missed)*100):null,coverage:past.length?round((visited+missed)/past.length*100):null,utilization:days?round(seen.size/(days*12*44)*100):null,days,table:table.map(x=>({...x,hours:round(x.hours)})),heat:percent,peak,uniqueGuests:guests.size,repeatGuests:[...guests.values()].filter(s=>s.size>1).length,phoneBookings}
}
function aggregate(active:Row[],csv:string[][],today:string){
 const raw:Record<string,number>={};for(const row of csv.slice(1)){const d=csvDate(row[0]||"");if(validDate(d)){const m=d.slice(0,7);raw[m]=(raw[m]||0)+1}}
 const months:Record<string,{count:number,hours:number,visited:number,missed:number,unknown:number}>={};for(const r of active){const m=r.date.slice(0,7),g=months[m]??={count:0,hours:0,visited:0,missed:0,unknown:0};g.count++;g.hours+=(r.end-r.start)/60;if(r.status==="visited")g.visited++;else if(r.status==="missed")g.missed++;else g.unknown++}
 const monthStarts=[...new Set([...Object.keys(raw),...Object.keys(months),today.slice(0,7)])].sort(),first=active.map(x=>x.date).sort()[0]||today,last=monthStarts.at(-1)||today.slice(0,7);
 const startMonth=monthStarts[0]||today.slice(0,7),startSeason=Math.min(2025,Number(startMonth.slice(0,4))-(Number(startMonth.slice(5,7))<9?1:0)),lastSeason=Number(last.slice(0,4))-(Number(last.slice(5,7))<9?1:0);
 const seasons=[];for(let year=2025;year<=Math.max(2026,lastSeason);year++)seasons.push(year);
 const report:Record<string,{website:number|null,system:number|null,hall:number|null}>={},monthly:Record<string,any>={},stats:Record<string,any>={};
 let cursor=dt(startMonth+"-01"),finish=dt(monthNext(last));while(cursor<finish){const m=monthKey(cursor),g=months[m];monthly[m]={count:g?.count||0,hours:round(g?.hours||0),visited:g?.visited||0,missed:g?.missed||0,unknown:g?.unknown||0};stats["month:"+m]=period(active,m+"-01",monthNext(m),today,first);cursor=dt(monthNext(m))}
 for(const y of seasons){const from=y+"-09-01",to=(y+1)+"-09-01";stats["season:"+y]=period(active,from,to,today,first);for(let m=dt(from);m<dt(to);){const k=monthKey(m),h=historic[k],known=k<=today.slice(0,7)||k in raw;report[k]={website:h?.[0]??null,system:known?(raw[k]||0):null,hall:h?.[1]??null};m=dt(monthNext(k))}}
 stats.all=period(active,startMonth+"-01",monthNext(last),today,first);
 const firstYear=Number([...monthStarts,...Object.keys(historic)].sort()[0].slice(0,4)),lastYear=Number(last.slice(0,4)),calendarYears:number[]=[],daily:Record<string,number>={};
 for(const r of active)daily[r.date]=(daily[r.date]||0)+1;
 for(let y=firstYear;y<=lastYear;y++){
  calendarYears.push(y);stats["year:"+y]=period(active,y+"-01-01",(y+1)+"-01-01",today,first);
  for(let n=1;n<=12;n++){
   const mm=String(n).padStart(2,"0"),k=y+"-"+mm,h=historic[k],known=k>=startMonth&&(k<=today.slice(0,7)||k in raw);
   report[k]={website:h?.[0]??null,system:known?(raw[k]||0):null,hall:h?.[1]??null};
   stats["month:"+k]??=period(active,k+"-01",monthNext(k),today,first);
  }
 }
 for(let n=1;n<=12;n++){const mm=String(n).padStart(2,"0");stats["calendar:"+mm]=period(active,startMonth+"-01",monthNext(last),today,first,mm)}
 return {today,seasons,calendarYears,daily,monthly,report,stats,updatedAt:new Date().toISOString(),first,latest:last}
}
betaServe(async(req:Request)=>{
 const origin=req.headers.get("origin");if(origin&&origin!==ORIGIN)return reply({error:"Доступ запрещён."},403);if(req.method==="OPTIONS")return new Response(null,{status:204,headers:H});if(req.method!=="POST")return reply({error:"Метод не поддерживается."},405);
 const authorization=req.headers.get("authorization");if(!authorization?.startsWith("Bearer "))return reply({error:"Войдите в SMB."},401);
 try{const auth=await fetch(BASE+"/rest/v1/rpc/smb_my_profile_row",{method:"POST",headers:{apikey:KEY,Authorization:authorization,"Content-Type":"application/json"},body:"{}",signal:AbortSignal.timeout(12000)});const arr=await auth.json().catch(()=>null),p=Array.isArray(arr)?arr[0]:arr;if(!auth.ok||!p?.personal||p.enabled!==true||!(p.owner===true||Array.isArray(p.clubs)&&p.clubs.includes("LUCKY STRIKE KH")&&Array.isArray(p.permissions)&&p.permissions.includes("reserve.read")&&p.permissions.includes("reserve.analytics")))return reply({error:"Нет доступа к статистике бильярда."},403);
 const headers={apikey:KEY,Authorization:authorization};const rows:any[]=[];
 for(let offset=0;;offset+=500){const r=await fetch(BASE+"/rest/v1/smb_billiard_bookings?select=id,date,table_no,start_min,end_min,status,deleted,phone&order=id.asc&limit=500&offset="+offset,{headers,signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error("database unavailable");const page=await r.json();if(!Array.isArray(page))throw Error("invalid page");rows.push(...page);if(page.length<500)break}
 const active:Row[]=rows.filter(x=>!x.deleted).map(x=>({date:x.date,table:x.table_no,start:x.start_min,end:x.end_min,status:x.status,phone:phone(x.phone)}));
 const raw=[["ДАТА"],...rows.map(x=>[x.date])];
 const parts=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Kyiv",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(x=>[x.type,x.value]));const today=parts.year+"-"+parts.month+"-"+parts.day;
 return reply(aggregate(active,raw,today));
 }catch{return reply({error:"Не удалось рассчитать статистику. Обновите позже."},502)}
});