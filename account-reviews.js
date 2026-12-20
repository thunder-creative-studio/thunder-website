(function(){
const $=s=>document.querySelector(s),cfg=window.SITE_CONFIG||{};
if(!$("#customer-review-form")||!window.supabase||!cfg.SUPABASE_URL)return;
const sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let user=null,editing=null,rows=[];
const say=t=>$("#customer-review-msg").textContent=t;
function reset(){editing=null;$("#customer-review-form").reset();$("#review-rating").value="5";$("#review-save").textContent="Publish review";$("#review-cancel").hidden=true}
async function load(){
 const {data,error}=await sb.from("reviews") .select("id,display_name,rating,title,body,created_at,updated_at").eq("user_id",user.id).order("created_at",{ascending:false});
 if(error){$("#customer-reviews-list").textContent="Could not load your reviews.";return}
 rows=data||[];
 $("#customer-reviews-list").innerHTML=rows.map(r=>'<article class="review-public-card"><div class="review-stars">'+("★".repeat(r.rating))+("☆".repeat(5-r.rating))+'</div><h3>'+esc(r.title)+'</h3><p>'+esc(r.body)+'</p><div class="review-public-meta"><time>'+new Date(r.created_at).toLocaleDateString()+'</time><span><button class="btn ghost sm" type="button" data-edit-review="'+r.id+'">Edit</button> <button class="btn ghost sm danger" type="button" data-delete-review="'+r.id+'">Delete</button></span></div></article>').join("")||'<p class="msg">You have not written any reviews yet.</p>';
}
async function init(){
 const {data:{session}}=await sb.auth.getSession();
 if(!session){location.replace("auth.html?next=account.html%3Fview%3Dreviews");return}
 user=session.user;
 const {data:p}=await sb.from("customer_profiles").select("full_name").eq("user_id",user.id).maybeSingle();
 $("#review-name").value=p?.full_name||user.user_metadata?.full_name||"";
 await load();
}
$("#customer-review-form").addEventListener("submit",async e=>{
 e.preventDefault();const button=$("#review-save");button.disabled=true;say("Saving...");
 const rec={display_name:$("#review-name").value.trim(),rating:Number($("#review-rating").value),title:$("#review-title").value.trim(),body:$("#review-body").value.trim(),updated_at:new Date().toISOString()};
 const result=editing?await sb.from("reviews").update(rec).eq("id",editing).eq("user_id",user.id):await sb.from("reviews").insert({...rec,user_id:user.id});
 button.disabled=false;
 if(result.error){say("Could not save your review. Please check the fields and try again.");return}
 reset();say("Your review is now published.");await load();
});
$("#review-cancel").addEventListener("click",reset);
$("#customer-reviews-list").addEventListener("click",async e=>{
 const edit=e.target.closest("[data-edit-review]"),del=e.target.closest("[data-delete-review]");
 if(edit){const r=rows.find(x=>x.id===edit.dataset.editReview);if(!r)return;editing=r.id;$("#review-name").value=r.display_name;$("#review-rating").value=String(r.rating);$("#review-title").value=r.title;$("#review-body").value=r.body;$("#review-save").textContent="Save changes";$("#review-cancel").hidden=false;$("#review-title").focus()}
 if(del){const r=rows.find(x=>x.id===del.dataset.deleteReview);if(!r||!confirm("Delete this review?"))return;const {error}=await sb.from("reviews").delete().eq("id",r.id).eq("user_id",user.id);if(error){say("Could not delete this review.");return}say("Review deleted.");await load()}
});
init();
})();