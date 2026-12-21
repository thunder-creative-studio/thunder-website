(function(){
const $=s=>document.querySelector(s);
const sb=window.sb;
if(!sb)return;
const esc = window.Thunder.escapeHtml;
const say=(el,t,kind)=>{el.textContent=t;el.className="msg"+(kind?" "+kind:"")};
let services=[],editingService=null,orders=[],activeOrder=null;
const tabs=[...document.querySelectorAll("[data-tab]")];
function showTab(id){
 ["overview-panel","projects-panel","services-panel","orders-panel","reviews-panel","customers-panel","analytics-panel","activity-panel","messages-panel","custom-orders-panel","team-panel"].forEach(x=>$("#"+x).hidden=x!==id);
 tabs.forEach(b=>b.className=b.dataset.tab===id?"btn":"btn ghost");
 if(id==="overview-panel")window.dispatchEvent(new Event("admin:dashboard"));
 if(id==="services-panel")loadServices();
 if(id==="orders-panel")loadOrders();
 if(id==="messages-panel")window.dispatchEvent(new Event("admin:messages"));
 window.dispatchEvent(new CustomEvent("admin:tab",{detail:{id}}));
}
tabs.forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.tab)));
document.querySelectorAll("[data-go-tab]").forEach(b=>b.addEventListener("click",()=>{showTab(b.dataset.goTab);if(b.dataset.openEditor==="project")$("#project-editor").open=true;if(b.dataset.openEditor==="service")$("#service-editor").open=true;}));
async function adminCheck(){
 if(localStorage.getItem("thunderRecoveryPending")==="1"){await sb.auth.signOut();localStorage.removeItem("thunderRecoveryPending");location.replace(window.Thunder.route("auth/"));return false;}
 const {data:{session}}=await sb.auth.getSession();
 if(!session)return false
 const {data,error}=await sb.rpc("is_admin");
 if(error||data!==true)return false
 return true;
}
function resetService(){
 editingService=null;$("#service-editor").open=false;$("#sf").reset();$("#scategory").value="design";$("#sactive").checked=true;$("#ssort").value="0";
 $("#stitle").textContent="Add service";$("#ssave").textContent="Save service";$("#scancel").hidden=true;say($("#smsg"),"");
}
$("#scancel").addEventListener("click",resetService);
async function loadServices(){
 const {data,error}=await sb.from("services").select("*").order("sort_order").order("created_at");
 if(error){say($("#smsg"),"Could not load services.","err");return}
 services=data||[];
 const cats=[...new Set(services.map(s=>String(s.category||"").trim()).filter(Boolean))];
 $("#service-categories").innerHTML=cats.map(c=>"<option value=\""+esc(c)+"\">").join("");
 $("#services-list").innerHTML=services.map(s=>'<div class="item"><div class="t"><b>'+esc(s.name)+'</b><small>'+esc(s.category)+' · '+(s.price==null?"Quote-based":esc(s.price)+" EGP")+' · '+(s.active?"Active":"Hidden")+'</small><small>'+esc(s.description)+'</small></div><div class="btns"><button class="btn ghost sm" data-sedit="'+s.id+'">Edit</button><button class="btn ghost sm danger" data-sdel="'+s.id+'">Delete</button></div></div>').join("")||'<p class="msg">No services yet.</p>';
}
$("#sf").addEventListener("submit",async e=>{
 e.preventDefault();const rec={name:$("#sname").value.trim(),description:$("#sdescription").value.trim(),category:$("#scategory").value,price:$("#sprice").value===""?0:Number($("#sprice").value),currency:"EGP",sort_order:Number($("#ssort").value)||0,active:$("#sactive").checked};
 $("#ssave").disabled=true;say($("#smsg"),"Saving...");
 const q=editingService?sb.from("services").update(rec).eq("id",editingService):sb.from("services").insert(rec);
 const {error}=await q;
 $("#ssave").disabled=false;
 if(error){say($("#smsg"),"Could not save service. Check the fields and try again.","err");return}
 if(window.ThunderAdminLog)window.ThunderAdminLog(editingService?"update":"create","service",editingService||"new",rec.name);
 resetService();say($("#smsg"),"Service saved.","ok");loadServices();
});
$("#services-list").addEventListener("click",async e=>{
 const b=e.target.closest("button");if(!b)return;
 if(b.dataset.sedit){
  const s=services.find(x=>x.id===b.dataset.sedit);if(!s)return;editingService=s.id;$("#service-editor").open=true;
  $("#sname").value=s.name;$("#sdescription").value=s.description||"";$("#scategory").value=s.category||"other";$("#sprice").value=s.price??"";$("#ssort").value=s.sort_order||0;$("#sactive").checked=s.active;
  $("#stitle").textContent="Edit service";$("#ssave").textContent="Update service";$("#scancel").hidden=false;scrollTo({top:0,behavior:"smooth"});
 }
 if(b.dataset.sdel){
  const s=services.find(x=>x.id===b.dataset.sdel);if(!s||!(await window.Thunder.adminConfirm('Delete "'+s.name+'" permanently?',{title:"Delete service",confirmText:"Delete"})))return;
  const {error}=await sb.from("services").delete().eq("id",s.id);
  if(error){say($("#smsg"),"Could not delete this service.","err");return}if(window.ThunderAdminLog)window.ThunderAdminLog("delete","service",s.id,s.name);loadServices();
 }
});
async function loadOrders(){
 $("#orders-list").innerHTML='<p class="msg">Loading orders...</p>';
 const {data,error}=await sb.from("orders").select("id,order_number,title,status,customer_budget,total_amount,payment_status,created_at,customer_id").order("created_at",{ascending:false}).limit(5000);
 if(error){$("#orders-list").innerHTML='<p class="msg err">Could not load orders.</p>';return}
 orders=data||[];
 const ids=[...new Set(orders.map(o=>o.customer_id).filter(Boolean))];let profiles=[];
 if(ids.length){const p=await sb.from("customer_profiles").select("user_id,email,full_name").in("user_id",ids);if(!p.error)profiles=p.data||[]}
 window._thunderOrderProfiles=Object.fromEntries(profiles.map(p=>[p.user_id,p]));
 renderOrders();
}
function renderOrders(){
 const byId=window._thunderOrderProfiles||{};
 const term=($("#order-search").value||"").toLowerCase(),status=$("#order-status-filter").value;
 const filtered=orders.filter(o=>{const p=byId[o.customer_id]||{};return (status==="all"||o.status===status)&&[o.order_number,o.title,p.full_name,p.email].some(v=>String(v||"").toLowerCase().includes(term))});
 $("#orders-list").innerHTML=filtered.map(o=>{const p=byId[o.customer_id]||{};return '<div class="item order-item"><input class="order-select" type="checkbox" value="'+esc(o.id)+'" aria-label="Select order"><button type="button" class="admin-order-row" data-review-order="'+esc(o.id)+'"><span class="t"><b>'+esc(o.order_number)+' · '+esc(o.title||"Project request")+'</b><small>'+esc(p.full_name||"Customer")+' · '+esc(o.status.replaceAll("_"," "))+' · '+new Date(o.created_at).toLocaleDateString()+'</small></span><span class="btn ghost sm">Open →</span></button></div>'}).join("")||'<p class="msg">No matching orders.</p>';
 $("#orders-selected-count").textContent=$("#orders-list").querySelectorAll(".order-select:checked").length+" selected";
 $("#orders-select-all").checked=false;
}

function showOrderList(){activeOrder=null;$("#orders-list-view").hidden=false;$("#order-detail-view").hidden=true}
async function reviewOrder(id){
 const {data:o,error}=await sb.from("orders").select("*").eq("id",id).maybeSingle();
 if(error||!o){alert("Could not load this order.");return}
 activeOrder=o;let p={};
 if(o.customer_id){const r=await sb.from("customer_profiles").select("full_name,email,phone,company").eq("user_id",o.customer_id).maybeSingle();if(!r.error)p=r.data||{}}
 $("#orders-list-view").hidden=true;$("#order-detail-view").hidden=false;
 $("#order-heading").textContent=(o.order_number||"Order")+" · "+(o.title||"Project request");
 const fields=[["Customer",p.full_name],["Email",p.email],["Phone",p.phone],["Business / company",p.company]];
 $("#customer-fields").innerHTML=fields.map(([k,v])=>'<div class="review-field"><small>'+k+'</small><b>'+esc(v||"Not provided")+'</b></div>').join("");
   const excluded=new Set(["name","email","phone","brand","service","budget"]); const seenLines=new Set(),seenValues=new Set(); const details=String(o.description||"").split("\n").map(line=>line.trim()).filter(line=>{if(!line)return false;const i=line.indexOf(":");const label=i>0?line.slice(0,i).trim().toLowerCase():"";const value=(i>0?line.slice(i+1):line).trim();if(excluded.has(label)||!value)return false;const normalize=s=>s.toLowerCase().replace(/\s+/g," ").trim();const key=normalize(line),valueKey=normalize(value);if(seenLines.has(key)||seenValues.has(valueKey))return false;seenLines.add(key);seenValues.add(valueKey);return true}).join("\n"); $("#description").textContent=details||"No additional project details provided.";


 $("#budget").textContent=o.customer_budget||"Not specified";$("#created").textContent=new Date(o.created_at).toLocaleString();
 $("#status").value=o.status;$("#total").value=o.total_amount??"";$("#payment-status").value=o.payment_status||"unpaid";$("#review-msg").textContent="";
}
$("#orders-list").addEventListener("click",e=>{const b=e.target.closest("[data-review-order]");if(b)reviewOrder(b.dataset.reviewOrder)});
$("#order-search").addEventListener("input",renderOrders);
$("#order-status-filter").addEventListener("change",renderOrders);
$("#orders-select-all").addEventListener("change",()=>{$("#orders-list").querySelectorAll(".order-select").forEach(x=>x.checked=$("#orders-select-all").checked);$("#orders-selected-count").textContent=$("#orders-list").querySelectorAll(".order-select:checked").length+" selected"});
$("#orders-list").addEventListener("change",e=>{if(e.target.matches(".order-select"))$("#orders-selected-count").textContent=$("#orders-list").querySelectorAll(".order-select:checked").length+" selected"});
$("#orders-export").addEventListener("click",()=>{const rows=orders.map(o=>({order_number:o.order_number,title:o.title,status:o.status,payment_status:o.payment_status,total_amount:o.total_amount,created_at:o.created_at,customer:(window._thunderOrderProfiles||{})[o.customer_id]?.full_name||""}));const q=v=>'"'+String(v??"").replace(/"/g,'""')+'"';const csv=[Object.keys(rows[0]||{}).map(q).join(","),...rows.map(r=>Object.values(r).map(q).join(","))].join("\r\n");const blob=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="thunder-orders.csv";a.click();URL.revokeObjectURL(a.href);if(window.ThunderAdminLog)window.ThunderAdminLog("export","order",null,"Exported orders")});

$("#orders-bulk-apply").addEventListener("click",async()=>{const ids=[...$("#orders-list").querySelectorAll(".order-select:checked")].map(x=>x.value),status=$("#bulk-order-status").value;if(!ids.length||!status){alert("Select orders and a new status first.");return}if(!(await window.Thunder.adminConfirm("Update "+ids.length+" selected orders to the chosen status?",{title:"Update selected orders",confirmText:"Update",danger:false})))return;const {error}=await sb.from("orders").update({status}).in("id",ids);if(error){alert("Could not update selected orders.");return}if(window.ThunderAdminLog)window.ThunderAdminLog("update","order",null,"Bulk updated "+ids.length+" orders to "+status);$("#bulk-order-status").value="";loadOrders()});
$("#back-orders").addEventListener("click",showOrderList);
$("#review-form").addEventListener("submit",async e=>{e.preventDefault();if(!activeOrder)return;$("#save-order").disabled=true;$("#review-msg").textContent="Saving...";const raw=$("#total").value;const {error}=await sb.from("orders").update({status:$("#status").value,total_amount:raw===""?null:Number(raw),payment_status:$("#payment-status").value}).eq("id",activeOrder.id);$("#save-order").disabled=false;if(error){$("#review-msg").textContent="Could not update order.";return}if(window.ThunderAdminLog)window.ThunderAdminLog("update","order",activeOrder.id,"Updated "+activeOrder.order_number+" · "+$("#status").value+" · payment "+$("#payment-status").value);const id=activeOrder.id;await reviewOrder(id);$("#review-msg").textContent="Order saved successfully ✓";$("#review-msg").className="msg ok";loadOrders()});
$("#delete-order").addEventListener("click",async()=>{if(!activeOrder||!(await window.Thunder.adminConfirm("Order "+activeOrder.order_number+" will be permanently deleted. This cannot be undone.",{title:"Delete order",confirmText:"Delete"})))return;const {error}=await sb.from("orders").delete().eq("id",activeOrder.id);if(error){$("#review-msg").textContent="Could not delete order.";return}if(window.ThunderAdminLog)window.ThunderAdminLog("delete","order",activeOrder.id,"Deleted "+activeOrder.order_number);showOrderList();loadOrders()});

adminCheck().then(async ok=>{if(!ok)return;const {data:access}=await sb.rpc("admin_get_my_access");const map={"messages-panel":"messages","orders-panel":"orders","projects-panel":"projects","services-panel":"services","reviews-panel":"reviews","customers-panel":"customers","analytics-panel":"analytics","activity-panel":"activity"};const first=access?.is_primary?"overview-panel":Object.keys(map).find(id=>access.permissions?.[map[id]]===true);if(first)showTab(first);});
})();