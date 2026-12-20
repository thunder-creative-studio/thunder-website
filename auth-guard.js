(function(){
const sb=window.sb;
if(!sb)return;
const parts=location.pathname.split("/").filter(Boolean);
const page=(parts[parts.length-1]||"").toLowerCase().replace(/[.]html$/,"");
if(parts.includes("admin")||["auth","account"].includes(page))return;
let routed=false;
async function check(){
 if(routed)return;
 if(localStorage.getItem("thunderRecoveryPending")==="1"){routed=true;await sb.auth.signOut();localStorage.removeItem("thunderRecoveryPending");location.replace(window.Thunder.route("auth/"));return;}
 const {data:{session}}=await sb.auth.getSession();
 if(!session)return;
 const {data,error}=await sb.rpc("is_admin");
 if(!error&&data===true){routed=true;location.replace(window.Thunder.route("admin/"))}
}
check();
sb.auth.onAuthStateChange((event)=>{if(event==="SIGNED_IN"||event==="TOKEN_REFRESHED")setTimeout(check,0)});
})();