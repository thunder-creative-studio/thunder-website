/* Projects are managed from the private admin panel. */
(function(){
 const cfg=window.SITE_CONFIG||{};
 const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
 const card=p=>'<figure><div class="im"><img loading="lazy" src="'+esc(String(p.image_url||p.image||"").replace(/ /g,"%20"))+'" alt="'+esc(p.name)+' - '+esc(p.info||"")+'"></div><figcaption><b>'+esc(p.name)+(p.real?' <span class="badge">⚡ Real</span>':'')+'</b>'+esc(p.info||"")+' · '+(p.real?"Real project":"Concept")+'</figcaption></figure>';
 function fill(sel,list){const box=document.querySelector(sel);if(!box)return;const sec=box.closest("[data-section]");if(sec)sec.hidden=!list.length;box.innerHTML=list.map(card).join("")}
 function render(rows){
  const sorted=rows.slice().sort((a,b)=>(Number(b.real)-Number(a.real))||((a.sort||0)-(b.sort||0)));
  fill("#home-work",sorted.slice(0,3));
  const categories=document.querySelector("#work-categories");
  if(categories){
   const groups=new Map();
   sorted.forEach(p=>{const name=(p.category|| (p.type==="web"?"Website":"Design")).trim()||"Other";if(!groups.has(name))groups.set(name,[]);groups.get(name).push(p)});
   categories.innerHTML=[...groups.entries()].map(([name,items])=>'<section class="work-category"><div class="wrap"><p class="tag">Selected work</p><h2>'+esc(name)+'</h2><div class="work">'+items.map(card).join("")+'</div></div></section>').join("");
   const empty=document.querySelector("#empty-work");if(empty)empty.hidden=rows.length>0;
  }
  dispatchEvent(new Event("projects:rendered"));
 }
 if(!cfg.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY)return render([]);
 const sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
 sb.from("projects").select("name,info,image_url,type,category,real,sort").order("real",{ascending:false}).order("sort").order("created_at",{ascending:false})
 .then(({data,error})=>render(error?[]:(data||[])));
})();