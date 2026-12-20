(function(){
const $=s=>document.querySelector(s);
const box=$("#reviews-section"),list=$("#public-reviews");
if(!box||!list||!window.supabase||!window.SITE_CONFIG)return;
const sb=window.supabase.createClient(SITE_CONFIG.SUPABASE_URL,SITE_CONFIG.SUPABASE_ANON_KEY);
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
async function load(){
 try{
  const feature=await sb.from("site_features").select("enabled").eq("feature_key","reviews_visible").maybeSingle();
  if(feature.error||feature.data?.enabled!==true){box.hidden=true;return}
  const {data,error}=await sb.from("reviews").select("id,display_name,rating,title,body,created_at").order("created_at",{ascending:false}).limit(6);
  if(error)throw error;
  box.hidden=false;
  list.innerHTML=(data||[]).map(r=>'<article class="review-public-card"><div class="review-stars" aria-label="'+r.rating+' out of 5 stars">'+("★".repeat(r.rating))+("☆".repeat(5-r.rating))+'</div><h3>'+esc(r.title)+'</h3><p>'+esc(r.body)+'</p><div class="review-public-meta"><b>'+esc(r.display_name)+'</b><time datetime="'+esc(r.created_at)+'">'+new Date(r.created_at).toLocaleDateString()+'</time></div></article>').join("")||'<p class="msg">No reviews yet. Be the first to share your experience.</p>';
 }catch(e){box.hidden=true}
}
load();
})();