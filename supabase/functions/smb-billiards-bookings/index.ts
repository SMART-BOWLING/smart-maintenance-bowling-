// Authenticated, explicitly authorized reservation CRUD. Supabase is the source of truth.
const ORIGIN="https://smart-bowling.github.io",KEY="sb_publishable_KQoT4zIA2JnrmUBaCJ15Qw_teZx82cd",BASE=Deno.env.get("SUPABASE_URL")!;
const H={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Vary":"Origin","Cache-Control":"no-store"};
const reply=(v:unknown,status=200)=>new Response(JSON.stringify(v),{status,headers:{...H,"Content-Type":"application/json; charset=utf-8"}});
const dateOk=(d:any)=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+"T00:00:00Z"))&&new Date(d+"T00:00:00Z").toISOString().slice(0,10)===d;
const uuid=(v:any)=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const format=(r:any)=>({id:r.id,date:r.date,table:r.table_no,start:r.start_min,end:r.end_min,name:r.name,phone:r.phone,comment:r.comment,status:r.status,updated_at:r.updated_at});
const path="/rest/v1/smb_billiard_bookings";
Deno.serve(async(req:Request)=>{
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