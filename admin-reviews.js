(function(){
const $=s=>document.querySelector(s);
if(!$("#reviews-panel"))return;
const sb=window.sb;
if(!sb)return;
const esc = window.Thunder.escapeHtml;
let user=null,rows=[],editing=null,ready=false;
function say(t){$("#admin-review-msg").textContent=t}
function reset(){editing=null;$("#review-editor").open=false;$("#admin-review-form").reset();$("#admin-review-heading").textContent="Add a review";$("#admin-review-save").textContent="Add review";$("#admin-review-cancel").hidden=true}
async function load(){
 const {data,error}=await sb.from("reviews").select("id,display_name,rating,title,body,created_at,updated_at").order("created_at",{ascending:false});
 if(error){$("#admin-reviews-list").textContent="Could not load reviews.";return}
 rows=data||[];
 $("#admin-reviews-list").innerHTML=rows.map(r=>'<details class="admin-review-row"><summary><span><b>'+esc(r.title)+'</b><small>'+esc(r.display_name)+' · '+("★".repeat(r.rating))+("☆".repeat(5-r.rating))+' · '+new Date(r.created_at).toLocaleDateString()+'</small></span></summary><div class="admin-review-body"><p>'+esc(r.body)+'</p><div class="review-public-meta"><button class="btn ghost sm" type="button" data-admin-edit="'+r.id+'">Edit</button><button class="btn ghost sm danger" type="button" data-admin-delete="'+r.id+'">Delete</button></div></div></details>').join("")||'<p class="msg">No reviews have been submitted yet.</p>';
}
async function loadFeature(){
 const {data,error}=await sb.from("site_features").select("enabled").eq("feature_key","reviews_visible").maybeSingle();
 if(!error)$("#reviews-visible").checked=data?.enabled===true;
}
async function init(){
 const {data:{session}}=await sb.auth.getSession();if(!session)return;
 const {data,error}=await sb.rpc("is_admin");if(error||data!==true)return;
 user=session.user;ready=true;await Promise.all([load(),loadFeature()]);
}
document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>{
 const active=b.dataset.tab==="reviews-panel";
 $("#reviews-panel").hidden=!active;
 if(active&&ready)load();
}));
$("#reviews-visible").addEventListener("change",async()=>{
 const enabled=$("#reviews-visible").checked;
 const {error}=await sb.from("site_features").update({enabled,updated_at:new Date().toISOString()}).eq("feature_key","reviews_visible");
 $("#reviews-setting-msg").textContent=error?"Could not update the website setting.":"Website Reviews section "+(enabled?"shown.":"hidden.");
 if(!error&&window.ThunderAdminLog)window.ThunderAdminLog(enabled?"publish":"hide","setting","reviews_visible","Reviews section "+(enabled?"shown":"hidden"));
 if(error)$("#reviews-visible").checked=!enabled;
});
$("#admin-review-form").addEventListener("submit",async e=>{
 e.preventDefault();if(!user)return;
 const button=$("#admin-review-save");button.disabled=true;say("Saving...");
 const rec={display_name:$("#admin-review-name").value.trim(),rating:Number($("#admin-review-rating").value),title:$("#admin-review-title").value.trim(),body:$("#admin-review-body").value.trim(),updated_at:new Date().toISOString()};
 const action=editing?"update":"create", entityId=editing||"new";
 const result=editing?await sb.from("reviews").update(rec).eq("id",editing):await sb.from("reviews").insert({...rec,user_id:user.id});
 button.disabled=false;
 if(result.error){say("Could not save review.");return}
 if(window.ThunderAdminLog)window.ThunderAdminLog(action,"review",entityId,rec.title);
 reset();say("Review saved.");await load();
});
$("#admin-review-cancel").addEventListener("click",reset);
$("#admin-reviews-list").addEventListener("click",async e=>{
 const edit=e.target.closest("[data-admin-edit]"),del=e.target.closest("[data-admin-delete]");
 if(edit){const r=rows.find(x=>x.id===edit.dataset.adminEdit);if(!r)return;editing=r.id;$("#review-editor").open=true;$("#admin-review-name").value=r.display_name;$("#admin-review-rating").value=String(r.rating);$("#admin-review-title").value=r.title;$("#admin-review-body").value=r.body;$("#admin-review-heading").textContent="Edit review";$("#admin-review-save").textContent="Save changes";$("#admin-review-cancel").hidden=false;$("#admin-review-title").focus()}
 if(del){const r=rows.find(x=>x.id===del.dataset.adminDelete);if(!r||!(await window.Thunder.adminConfirm("This review will be permanently deleted. This cannot be undone.",{title:"Delete review",confirmText:"Delete"})))return;const {error}=await sb.from("reviews").delete().eq("id",r.id);if(error){say("Could not delete review.");return}if(window.ThunderAdminLog)window.ThunderAdminLog("delete","review",r.id,r.title);say("Review deleted.");await load()}
});
sb.auth.onAuthStateChange((event)=>{if(event==="SIGNED_IN"||event==="TOKEN_REFRESHED")init()});
init();
})();