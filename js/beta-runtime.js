/* Beta traffic is fail-closed. Never fall back to live writes. */
(()=>{"use strict";
const own=window.__SMB_RELEASE;
let parentRelease=null;try{if(window.parent!==window)parentRelease=window.parent.__SMB_RELEASE}catch{}
if((own||parentRelease)?.mode!=="beta")return;
const BASE="https://gntmfiuqvjyfhgjrqxim.supabase.co";
const native=window.fetch.bind(window);
const tables=new Set(["blockbuster_daily","bowling_balls","club_equipment_options","club_lane_settings","club_parts","club_parts_stock","equipment","equipment_works","instruction_steps","lane_error_category_archive","lane_error_types","lane_errors","lane_frame_history","legacy_drive_photos","maintenance_instructions","maintenance_task_completions","maintenance_task_group_stats","maintenance_tasks","maintenance_videos","manuals","monitoring_users","notebook_notes","notebook_photos","notebook_uploads","part_operation_balances","part_operations","part_order_edits","part_order_receipts","part_orders","parts_library","pinspotter_legacy","scheme_parts","schemes","shopping_items","skymall_daily","smb_billiard_bookings","smb_bowling_directory","store_customers","store_parts","store_parts_stock","user_menu_preferences"]),rpcs=new Set(["stock_optimization","stock_reference_prices","smb_admin_centers","smb_my_profile_row","smb_admin_save_center","smb_admin_save_profile","smb_admin_set_user_enabled","stock_take_part","move_bowling_ball","equipment_delete_entry","store_customer_key","smb_profile_allowed","smb_my_profile","smb_admin_profiles","store_create_part","create_bowling_ball","delete_bowling_ball","save_daily_frames","create_lane_error","delete_instruction_step","delete_maintenance_instruction","stock_receive_order","save_maintenance_task","save_user_menu_order","store_delete_part","store_move_part","delete_daily_frames","complete_maintenance_task","delete_maintenance_task","delete_shopping_item","equipment_create_entry","equipment_update_entry","save_instruction_step","save_maintenance_instruction","shopping_create_entry","stock_create_part","stock_delete_part","stock_edit_order","stock_receive_part","smb_admin_set_center_status","smb_manual_save","smb_scheme_save","smb_manual_delete","smb_scheme_delete","smb_admin_save_profile_with_grants","complete_maintenance_task_early","maintenance_task_checklist","set_maintenance_task_step","complete_maintenance_task_checked"]),edges=new Set(["stock-part","equipment-entry","shopping-entry","smb-billiards-bookings","smb-billiards-analytics","instruction-entry","swift-action","notebook-photo"]);
const readOnly=new Set(["blockbuster_daily","skymall_daily","pinspotter_legacy","legacy_drive_photos"]);
// Personal presentation preferences belong to the account, not the beta operations ledger.
const control=new Set(["beta_access","beta_reset_data","beta_publish_release","smb_release_state","smb_get_my_design_theme","smb_save_my_design_theme","save_user_menu_order"]);
const denied=(message="Эта операция пока недоступна в Beta. Рабочие данные не изменены.")=>Promise.resolve(new Response(JSON.stringify({message,error:message}),{status:403,headers:{"Content-Type":"application/json"}}));
function route(raw,method){
 const url=new URL(raw,location.href);
 if(url.origin!==BASE)return ["GET","HEAD"].includes(method)?url:null;
 if(url.pathname.startsWith("/rest/v1/")){
  const tail=url.pathname.slice(9).split("/");
  if(tail.length===2&&tail[0]==="rpc"){const name=tail[1];if(control.has(name))return url;if(!rpcs.has(name))return null;url.pathname="/rest/v1/rpc/beta_"+name;return url}
  if(tail.length===1&&tail[0]==="user_menu_preferences"&&["GET","HEAD"].includes(method))return url;
  if(tail.length!==1||!tables.has(tail[0])||(readOnly.has(tail[0])&&!["GET","HEAD"].includes(method)))return null;
  url.pathname="/rest/v1/beta_"+tail[0];return url;
 }
 if(url.pathname.startsWith("/functions/v1/")){const name=url.pathname.slice(14);if(name==="beta-release-admin")return url;if(!edges.has(name))return null;url.pathname="/functions/v1/beta-"+name;return url}
 if(url.pathname.startsWith("/storage/v1/object/sign/smb-manual-files/")&&method==="POST"){url.pathname=url.pathname.replace("/smb-manual-files/","/smb-beta-manual-files/");return url} // signed download, no write
 if((url.pathname==="/storage/v1/object/smb-manual-files"||url.pathname.startsWith("/storage/v1/object/smb-manual-files/"))&&["POST","DELETE","PUT","PATCH"].includes(method)){url.pathname=url.pathname.replace("/smb-manual-files","/smb-beta-manual-files");return url}
 if(url.pathname.startsWith("/storage/v1/")&&["GET","HEAD"].includes(method))return url;
 if(url.pathname==="/auth/v1/user"&&method==="GET"||url.pathname==="/auth/v1/settings"&&method==="GET"||url.pathname==="/auth/v1/token"&&method==="POST"&&url.searchParams.get("grant_type")==="refresh_token")return url;
 return null;
}
window.fetch=async(input,init)=>{try{const req=new Request(input,init);const target=route(req.url,req.method);if(!target)return denied();let opts=init;if(input instanceof Request){opts={method:req.method,headers:req.headers,cache:req.cache,signal:req.signal,credentials:req.credentials};if(!["GET","HEAD"].includes(req.method))opts.body=await req.clone().arrayBuffer()}const response=await native(target.href,opts);if(!response.ok&&req.method==="POST"&&req.url.includes("/storage/v1/object/sign/smb-manual-files/"))return native(req.url,opts);return response}catch{return denied("Не удалось безопасно направить запрос Beta.")}};
const io=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(method,url,...rest){const target=route(url,String(method).toUpperCase());if(!target)throw new Error("Beta: запрос заблокирован");return io.call(this,method,target.href,...rest)};try{navigator.sendBeacon=()=>false}catch{};window.smbBeta={route};
})();