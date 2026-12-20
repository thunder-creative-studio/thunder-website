(function(){
const cfg=window.SITE_CONFIG||{},$=s=>document.querySelector(s);
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY||!window.supabase)return;
const sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const say=(el,t,kind)=>{el.textContent=t;el.className="msg"+(kind?" "+kind:"")};
let services=[],editingService=null,orders=[];
const tabs=[...document.querySelectorAll("[data-tab]")];
function showTab(id){
 ["projects-panel","services-panel","orders-panel"].forEach(x=>$("#"+x).hidden=x!==id);
 tabs.forEach(b=>b.className=b.dataset.tab===id?"btn":"btn ghost");
 if(id==="services-panel")loadServices();
 if(id==="orders-panel")loadOrders();
}
tabs.forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.tab)));
async function adminCheck(){
 const {data:{session}}=await sb.auth.getSession();
 if(!session)return false
 const {data,error}=await sb.rpc("is_admin");
 if(error||data!==true)return false
 return true;
}
function resetService(){
 editingService=null;$("#sf").reset();$("#scategory").value="design";$("#sactive").checked=true;$("#ssort").value="0";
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
 resetService();say($("#smsg"),"Service saved.","ok");loadServices();
});
$("#services-list").addEventListener("click",async e=>{
 const b=e.target.closest("button");if(!b)return;
 if(b.dataset.sedit){
  const s=services.find(x=>x.id===b.dataset.sedit);if(!s)return;editingService=s.id;
  $("#sname").value=s.name;$("#sdescription").value=s.description||"";$("#scategory").value=s.category||"other";$("#sprice").value=s.price??"";$("#ssort").value=s.sort_order||0;$("#sactive").checked=s.active;
  $("#stitle").textContent="Edit service";$("#ssave").textContent="Update service";$("#scancel").hidden=false;scrollTo({top:0,behavior:"smooth"});
 }
 if(b.dataset.sdel){
  const s=services.find(x=>x.id===b.dataset.sdel);if(!s||!confirm('Delete "'+s.name+'"?'))return;
  const {error}=await sb.from("services").delete().eq("id",s.id);
  if(error){say($("#smsg"),"Could not delete this service.","err");return}loadServices();
 }
});
async function loadOrders(){
 $("#orders-list").innerHTML='<p class="msg">Loading orders...</p>';
 const {data,error}=await sb.from("orders").select("id,order_number,title,status,customer_budget,total_amount,created_at,customer_id").order("created_at",{ascending:false});
 if(error){$("#orders-list").innerHTML='<p class="msg err">Could not load orders.</p>';return}
 orders=data||[];
 const ids=[...new Set(orders.map(o=>o.customer_id).filter(Boolean))];let profiles=[];
 if(ids.length){const p=await sb.from("customer_profiles").select("user_id,email,full_name").in("user_id",ids);if(!p.error)profiles=p.data||[]}
 const byId=Object.fromEntries(profiles.map(p=>[p.user_id,p]));
 $("#orders-list").innerHTML=orders.map(o=>{const p=byId[o.customer_id]||{};return '<a class="item admin-order-row" target="_blank" rel="noopener" href="admin-order.html?id='+encodeURIComponent(o.id)+'"><div class="t"><b>'+esc(o.order_number)+' · '+esc(o.title||"Project request")+'</b><small>'+esc(p.full_name||"Customer")+' · '+esc(o.status.replaceAll("_"," "))+' · '+new Date(o.created_at).toLocaleDateString()+'</small></div><span class="btn ghost sm">Review order ↗</span></a>'}).join("")||'<p class="msg">No customer requests yet.</p>';
}
adminCheck().then(ok=>{if(ok)showTab("projects-panel")});
})();