(function(){
const cfg=window.SITE_CONFIG||{},$=s=>document.querySelector(s),emailAdmin="thunderx.5342@gmail.com";
if(!cfg.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY){$("#message").textContent="Account service is not configured.";return}
const sb=supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
let mode="in";
const msg=(t,c="")=>{$("#message").textContent=t;$("#message").className="auth-msg "+c};
const safeNext=()=>{const n=new URLSearchParams(location.search).get("next");return n&&/^([a-z0-9_-]+\.html)(\?.*)?$/i.test(n)&&n!=="admin.html"?"./"+n:"./index.html"};
async function route(){
 const {data:{session}}=await sb.auth.getSession();
 if(!session){$("#auth-form").hidden=false;$("#signed-in").hidden=true;return}
 const isAdmin=session.user.email?.toLowerCase()===emailAdmin && (await sb.rpc("is_admin")).data===true;
 if(isAdmin){location.replace("admin.html");return}
 const next=new URLSearchParams(location.search).get("next");if(next){location.replace(safeNext());return}
 $("#auth-form").hidden=true;$("#signed-in").hidden=false;$("#account-email").textContent="Signed in as "+session.user.email;
}
function setMode(m){mode=m;$("#heading").textContent=m==="in"?"Sign in":"Create your account";$("#submit").textContent=m==="in"?"Sign in":"Create account";$("#name-row").hidden=m==="in";$("#full-name").required=m==="up";$("#tab-in").className=m==="in"?"btn":"btn ghost";$("#tab-up").className=m==="up"?"btn":"btn ghost";$("#password").autocomplete=m==="in"?"current-password":"new-password";msg("")}
$("#tab-in").onclick=()=>setMode("in");$("#tab-up").onclick=()=>setMode("up");
$("#form").addEventListener("submit",async e=>{
 e.preventDefault();const email=$("#email").value.trim().toLowerCase(),password=$("#password").value;
 $("#submit").disabled=true;msg(mode==="in"?"Signing in...":"Creating account...");
 try{
  if(mode==="in"){
   const {error}=await sb.auth.signInWithPassword({email,password});if(error)throw error;
   await route();
  }else{
   if(email===emailAdmin){throw new Error("This email is reserved for the administrator. Please sign in instead.")}
   const {data,error}=await sb.auth.signUp({email,password,options:{data:{full_name:$("#full-name").value.trim()},emailRedirectTo:location.origin+location.pathname+location.search}});
   if(error)throw error;
   if(data.session){msg("Account created. You're signed in.","ok");await route()}
   else msg("Account created. Check your email to confirm it, then sign in.","ok");
  }
 }catch(err){msg(err.message||"Something went wrong.","err")}
 finally{$("#submit").disabled=false}
});
$("#sign-out").onclick=async()=>{await sb.auth.signOut();location.reload()};
sb.auth.onAuthStateChange(()=>{setTimeout(route,0)});
route();
})();