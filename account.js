(function(){
const $=s=>document.querySelector(s);
const sb=window.sb;
if(!sb)return;
const esc = window.Thunder.escapeHtml;
let user=null,orders=[];
const note=(id,t,bad=false)=>{const el=$(id);el.textContent=t;el.className="msg"+(bad?" err":"")};
function profileForm(p){$("#full-name").value=p?(p.full_name||""):(user.user_metadata?.full_name||"");$("#phone").value=p?.phone||"";$("#company").value=p?.company||"";$("#email").value=user.email||""}
async function start(){if(localStorage.getItem("thunderRecoveryPending")==="1"){await sb.auth.signOut();localStorage.removeItem("thunderRecoveryPending");location.replace(window.Thunder.route("auth/"));return}const {data:{session}}=await sb.auth.getSession();if(!session){location.replace(window.Thunder.route("auth/?next=account%2F"));return}user=session.user;const {data:admin}=await sb.rpc("is_admin");if(admin===true){location.replace(window.Thunder.route("admin/"));return}const {data:restriction}=await sb.rpc("get_my_customer_access_ban");if(restriction?.scope==="site"&&(!restriction.expires_at||new Date(restriction.expires_at)>new Date())){$("#customer-access-block").hidden=false;$("#customer-access-reason").textContent="Website access is restricted"+(restriction.expires_at?" until "+new Date(restriction.expires_at).toLocaleString():" permanently")+(restriction.reason?": "+restriction.reason:"")+". Contact support if you believe this is a mistake.";$ (".account-tabs").hidden=true;document.querySelectorAll(".account-view").forEach(v=>v.hidden=true);$("#restricted-sign-out").addEventListener("click",async()=>{await sb.auth.signOut();location.replace(window.Thunder.route(""))});return}$("#account-email-label").textContent=user.email||"";const {data:p}=await sb.from("customer_profiles").select("*").eq("user_id",user.id).maybeSingle();profileForm(p);await loadOrders()}
$("#profile-form").addEventListener("submit",async e=>{e.preventDefault();const rec={user_id:user.id,email:user.email,full_name:$("#full-name").value.trim(),phone:$("#phone").value.trim(),company:$("#company").value.trim(),updated_at:new Date().toISOString()};const {error}=await sb.from("customer_profiles").upsert(rec,{onConflict:"user_id"});note("#profile-msg",error?"Could not save your information. Please try again.":"Your information has been saved.",!!error)});
const resetDialog=$("#reset-confirm");
$("#clear-profile").addEventListener("click",()=>resetDialog.classList.add("open"));
$("#cancel-reset").addEventListener("click",()=>resetDialog.classList.remove("open"));
$("#confirm-reset").addEventListener("click",async()=>{const button=$("#confirm-reset");button.disabled=true;const rec={user_id:user.id,email:user.email,full_name:"",phone:"",company:"",updated_at:new Date().toISOString()};const {error}=await sb.from("customer_profiles").upsert(rec,{onConflict:"user_id"});button.disabled=false;resetDialog.classList.remove("open");if(error){note("#profile-msg","Could not reset your saved details.",true);return}profileForm(rec);note("#profile-msg","Your details have been reset.")});
resetDialog.addEventListener("click",e=>{if(e.target===resetDialog)resetDialog.classList.remove("open")});
function showCustomerOrders(){$("#customer-orders-list").hidden=false;$("#customer-order-detail").hidden=true}
function cleanProjectDetails(description){const excluded=new Set(["name","email","phone","brand","service","budget"]);const seen=new Set();return String(description||"").split("\n").map(line=>line.trim()).filter(line=>{if(!line)return false;const i=line.indexOf(":");if(i>0&&excluded.has(line.slice(0,i).trim().toLowerCase()))return false;const key=line.toLowerCase();if(seen.has(key))return false;seen.add(key);return true}).join("\n")||"No additional project details provided."}
async function loadOrders(){
 const {data,error}=await sb.from("orders").select("id,order_number,title,description,customer_budget,status,total_amount,currency,created_at").eq("customer_id",user.id).order("created_at",{ascending:false});
 if(error){$("#orders-list").innerHTML='<p class="msg err">Could not load your orders.</p>';return}
 orders=data||[];
 $("#orders-list").innerHTML=orders.map(o=>'<button type="button" class="order-card order-row" data-open-order="'+esc(o.id)+'"><span><b>'+esc(o.title||"Project request")+'</b><small>'+esc(o.order_number)+' · '+new Date(o.created_at).toLocaleDateString()+'</small></span><span class="status">'+esc(o.status.replaceAll("_"," "))+' →</span></button>').join("")||'<p class="msg">You have no orders yet. <a href="'+window.Thunder.route("order/")+'">Start a project</a>.</p>';
 showCustomerOrders();
 const requestedOrder=new URLSearchParams(location.search).get("order");
 if(requestedOrder){const match=orders.find(o=>o.id===requestedOrder);if(match)openCustomerOrder(match.id);}
}
window.addEventListener("customer:orders-refresh",loadOrders);\nfunction openCustomerOrder(id){
 const o=orders.find(x=>x.id===id);if(!o)return;
 $("#customer-orders-list").hidden=true;$("#customer-order-detail").hidden=false;
 $("#customer-order-title").textContent=o.title||"Project request";$("#customer-order-title").dataset.id=o.id;
 $("#customer-order-meta").textContent=(o.order_number||"Order")+" · "+new Date(o.created_at).toLocaleString();
 $("#customer-order-summary").innerHTML='<p><b>Status:</b> '+esc(o.status.replaceAll("_"," "))+'</p><p><b>Total:</b> '+(o.total_amount==null?"Not set":esc(o.total_amount)+" "+esc(o.currency||"EGP"))+'</p><p><b>Budget:</b> '+esc(o.customer_budget||"Not specified")+'</p>';
 $("#customer-order-description").textContent=cleanProjectDetails(o.description);
 const editable=o.status==="pending_review";
 $("#customer-order-edit").innerHTML=editable?'<div class="order-body"><label>Project title<input id="edit-order-title" value="'+esc(o.title||"")+'"></label><label>Project details<textarea id="edit-order-description">'+esc(o.description||"")+'</textarea></label><label>Budget<input id="edit-order-budget" value="'+esc(o.customer_budget||"")+'"></label><div class="account-actions"><button class="btn" type="button" id="save-customer-order">Save changes</button><button class="btn ghost danger" type="button" id="delete-customer-order">Delete order</button></div><p class="msg" id="customer-order-message"></p></div>':'<p class="msg">This order is being processed. Its details can no longer be changed.</p>';
}
$("#orders-list").addEventListener("click",e=>{const b=e.target.closest("[data-open-order]");if(b)openCustomerOrder(b.dataset.openOrder)});
$("#back-customer-orders").addEventListener("click",showCustomerOrders);
$("#customer-order-edit").addEventListener("click",async e=>{
 const id=$("#customer-order-title").dataset.id;
 if(e.target.closest("#save-customer-order")){const button=$("#save-customer-order");button.disabled=true;const {error}=await sb.from("orders").update({title:$("#edit-order-title").value.trim(),description:$("#edit-order-description").value.trim(),customer_budget:$("#edit-order-budget").value.trim()||null}).eq("id",id).eq("status","pending_review");button.disabled=false;if(error){$("#customer-order-message").textContent="Could not update this order.";return}await loadOrders();openCustomerOrder(id)}
 if(e.target.closest("#delete-customer-order")){const current=orders.find(x=>x.id===id);if(!current||!confirm("Delete order "+current.order_number+"?"))return;const {error}=await sb.from("orders").delete().eq("id",id).eq("status","pending_review");if(error){$("#customer-order-message").textContent="This order can no longer be deleted.";return}await loadOrders()}
});
$("#sign-out").onclick=async()=>{await sb.auth.signOut();location.replace(window.Thunder.route(""))};sb.auth.onAuthStateChange(event=>{if(event==="SIGNED_OUT")location.replace(window.Thunder.route(localStorage.getItem("thunderRecoveryPending")==="1"?"auth/":""))});start();
})();