(function(){
const cfg=window.SITE_CONFIG||{},$=s=>document.querySelector(s);
const sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let user=null,orders=[];
const note=(id,t,bad=false)=>{const el=$(id);el.textContent=t;el.className="msg"+(bad?" err":"")};
function profileForm(p){
 $("#full-name").value=p ? (p.full_name||"") : (user.user_metadata?.full_name||"");
 $("#phone").value=p?.phone||"";$("#address").value=p?.address||"";$("#city").value=p?.city||"";
 $("#postal-code").value=p?.postal_code||"";$("#company").value=p?.company||"";$("#email").value=user.email||"";
}
async function start(){
 const {data:{session}}=await sb.auth.getSession();
 if(!session){location.replace("auth.html?next=account.html");return}
 user=session.user;const {data:admin}=await sb.rpc("is_admin");
 if(admin===true){location.replace("admin.html");return}
 $("#account-email-label").textContent=user.email||"";
 const {data:p}=await sb.from("customer_profiles").select("*").eq("user_id",user.id).maybeSingle();
 profileForm(p);await loadOrders();
}
$("#profile-form").addEventListener("submit",async e=>{
 e.preventDefault();const rec={user_id:user.id,email:user.email,full_name:$("#full-name").value.trim(),phone:$("#phone").value.trim(),address:$("#address").value.trim(),city:$("#city").value.trim(),postal_code:$("#postal-code").value.trim(),company:$("#company").value.trim(),updated_at:new Date().toISOString()};
 const {error}=await sb.from("customer_profiles").upsert(rec,{onConflict:"user_id"});
 note("#profile-msg",error?"Could not save your information. Please try again.":"Your information has been saved.",!!error);
});
$("#clear-profile").addEventListener("click",async()=>{
 if(!confirm("Clear your saved name, phone, address and company details? Your email and orders will stay."))return;
 const rec={user_id:user.id,email:user.email,full_name:"",phone:"",address:"",city:"",postal_code:"",company:"",updated_at:new Date().toISOString()};
 const {error}=await sb.from("customer_profiles").upsert(rec,{onConflict:"user_id"});
 if(error){note("#profile-msg","Could not clear your saved details.",true);return}
 profileForm(rec);note("#profile-msg","Your saved details were cleared.");
});
async function loadOrders(){
 const {data,error}=await sb.from("orders").select("id,order_number,title,description,customer_budget,status,total_amount,currency,created_at").eq("customer_id",user.id).order("created_at",{ascending:false});
 if(error){$("#orders-list").innerHTML='<p class="msg err">Could not load your orders.</p>';return}
 orders=data||[];
 $("#orders-list").innerHTML=orders.map(o=>{
  const editable=o.status==="pending_review";
  return '<details class="order-card"><summary><span><b>'+esc(o.title||"Project request")+'</b><small>'+esc(o.order_number)+' · '+new Date(o.created_at).toLocaleDateString()+'</small></span><span class="status">'+esc(o.status.replaceAll("_"," "))+'</span></summary><div class="order-body"><p><b>Order number:</b> '+esc(o.order_number)+'</p><p><b>Total:</b> '+(o.total_amount==null?"Not set":esc(o.total_amount)+" "+esc(o.currency||"EGP"))+'</p><label>Project title<input data-title="'+o.id+'" value="'+esc(o.title||"")+'" '+(!editable?"disabled":"")+'></label><label>Project details<textarea data-description="'+o.id+'" '+(!editable?"disabled":"")+'>'+esc(o.description||"")+'</textarea></label><label>Budget<input data-budget="'+o.id+'" value="'+esc(o.customer_budget||"")+'" '+(!editable?"disabled":"")+'></label>'+(editable?'<div class="row"><button class="btn sm" type="button" data-save="'+o.id+'">Save changes</button><button class="btn ghost sm danger" type="button" data-delete="'+o.id+'">Delete order</button></div>':'<p class="msg">This order is being processed. Its details can no longer be changed.</p>')+'</div></details>'
 }).join("")||'<p class="msg">You have no orders yet. <a href="order.html">Start a project</a>.</p>';
}
$("#orders-list").addEventListener("click",async e=>{
 const b=e.target.closest("button");if(!b)return;
 if(b.dataset.save){const id=b.dataset.save;const {error}=await sb.from("orders").update({title:$('[data-title="'+id+'"]').value.trim(),description:$('[data-description="'+id+'"]').value.trim(),customer_budget:$('[data-budget="'+id+'"]').value.trim()||null}).eq("id",id).eq("status","pending_review");if(error){alert("Could not update this order.");return}await loadOrders()}
 if(b.dataset.delete){const o=orders.find(x=>x.id===b.dataset.delete);if(!o||!confirm("Delete order "+o.order_number+"?"))return;const {error}=await sb.from("orders").delete().eq("id",o.id).eq("status","pending_review");if(error){alert("This order can no longer be deleted.");return}await loadOrders()}
});
$("#sign-out").onclick=async()=>{await sb.auth.signOut();location.replace("index.html")};
sb.auth.onAuthStateChange(event=>{if(event==="SIGNED_OUT")location.replace("index.html")});
start();
})();