(function(){
const cfg=window.SITE_CONFIG||{};
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY||!window.supabase)return;
const sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const categoryLabel=c=>({design:"Visual design",presentation:"Slide design",web:"Digital experience",other:"Creative service"}[c]||"Creative service");
async function load(){
 const {data,error}=await sb.from("services").select("name,description,category,price,currency,active,sort_order").eq("active",true).order("sort_order");
 if(error)return;
 const rows=data||[];
 const cards=rows.map(s=>'<article class="card"><p class="k">'+esc(categoryLabel(s.category))+'</p><h3>'+esc(s.name)+'</h3><p>'+esc(s.description)+'</p>'+(s.price>0?'<p class="note">From '+esc(s.price)+' '+esc(s.currency||"EGP")+'</p>':'')+'<a class="btn" href="order.html?service='+encodeURIComponent(s.name)+'">Order this service</a></article>').join("")||'<p class="note">Our services are being updated. Please check back soon.</p>';
 const box=document.querySelector("#service-list");if(box)box.innerHTML=cards;
 const home=document.querySelector("#home-service-list");
 if(home)home.innerHTML=rows.map(s=>'<article class="card"><p class="k">'+esc(categoryLabel(s.category))+'</p><h3>'+esc(s.name)+'</h3><p>'+esc(s.description)+'</p><a class="btn ghost" href="services.html">Details</a></article>').join("")||'<p class="note">Services will be announced soon.</p>';
 const select=document.querySelector("#svc");
 if(select){
  const chosen=new URLSearchParams(location.search).get("service")||select.value;
  const names=rows.map(s=>s.name);
  select.innerHTML='<option value="">Choose a service</option>'+rows.map(s=>'<option value="'+esc(s.name)+'">'+esc(s.name)+'</option>').join("");
  if(names.includes(chosen))select.value=chosen;
  select.dispatchEvent(new Event("change"));
 }
}
load();
})();