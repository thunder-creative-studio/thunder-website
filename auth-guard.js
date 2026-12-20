(function(){
const cfg=window.SITE_CONFIG||{};
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY||!window.supabase)return;
const sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);window.sb=sb;
const page=(location.pathname.split("/").pop()||"index.html").toLowerCase();
if(page==="admin.html"||page==="auth.html")return;
sb.auth.getSession().then(async({data:{session}})=>{
 if(!session){if(page==="order.html")location.replace("auth.html?next=order.html");return;}
 if((session.user.email||"").toLowerCase()!=="thunderx.5342@gmail.com")return;
 const {data}=await sb.rpc("is_admin");
 if(data===true)location.replace("admin.html");
});
})();