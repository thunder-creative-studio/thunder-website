(function(){
const cfg=window.SITE_CONFIG||{};
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY||!window.supabase)return;
const sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);window.sb=sb;
const page=(location.pathname.split("/").pop()||"index.html").toLowerCase();
if(page==="admin.html"||page==="auth.html"||page==="account.html")return;
let routed=false;
async function check(){
 if(routed)return;
 const {data:{session}}=await sb.auth.getSession();
 if(!session)return;
 const {data,error}=await sb.rpc("is_admin");
 if(!error&&data===true){routed=true;location.replace("admin.html")}
}
check();
sb.auth.onAuthStateChange((event)=>{if(event==="SIGNED_IN"||event==="TOKEN_REFRESHED")setTimeout(check,0)});
})();