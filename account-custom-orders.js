(function(){
 const sb=window.sb;if(!sb?.auth)return;
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 let uid=null,loading=false;
 const root=document.getElementById("custom-order-center");if(!root)return;
 const note=(msg,bad=false)=>{const el=root.querySelector("[data-custom-status]");if(el){el.textContent=msg;el.className="msg"+(bad?" err":"");}};
 const style=document.createElement("style");style.textContent=`
 #custom-order-center{margin-top:24px;padding-top:20px;border-top:1px solid var(--line)}
 .custom-order-intro{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
 .custom-order-card{margin:12px 0;padding:18px;border:1px solid var(--line);border-radius:14px;background:rgba(5,14,30,.3)}
 .custom-order-card .form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
 .custom-order-card label{display:grid;gap:6px;margin:0;font-size:.86rem}
 .custom-order-card input,.custom-order-card textarea,.custom-order-card select{width:100%;padding:11px;border:1px solid var(--line);border-radius:9px;background:var(--bg2);color:var(--text);font:inherit}
 .custom-order-card textarea{min-height:100px}.custom-order-card .full{grid-column:1/-1}
 .custom-order-card .form-actions{display:flex;justify-content:flex-end;margin-top:14px}
 @media(max-width:650px){.custom-order-card .form-grid{grid-template-columns:1fr}.custom-order-card .full{grid-column:auto}}
 `;document.head.append(style);
 async function load(){
  if(!uid||loading)return;loading=true;
  const [r,b]=await Promise.all([
   sb.from("custom_order_requests").select("id,title,instructions,questions,status,answers,order_id,order_number,created_at").eq("customer_id",uid).order("created_at",{ascending:false}),
   sb.rpc("get_my_customer_access_ban")
  ]);loading=false;
  if(r.error){note("Could not load custom order requests.",true);return;}
  const ban=b.data||{},siteBanned=ban.scope==="site"&&(!ban.expires_at||new Date(ban.expires_at)>new Date());
  const requests=r.data||[];
  root.querySelector("[data-custom-list]").innerHTML=requests.map(x=>{
   const questions=Array.isArray(x.questions)?x.questions:[];
   const form=x.status==="form_ready"?'<form class="custom-order-form" data-request="'+esc(x.id)+'"><div class="form-grid">'+questions.map((q,i)=>{
    const key=q.key||("q_"+i),required=q.required?"required":"";
    let input=q.type==="textarea"?'<textarea name="'+esc(key)+'" '+required+'></textarea>':q.type==="select"?'<select name="'+esc(key)+'" '+required+'><option value="">Choose an option</option>'+(q.options||[]).map(o=>'<option value="'+esc(o)+'">'+esc(o)+'</option>').join("")+'</select>':'<input name="'+esc(key)+'" type="'+(["number","date"].includes(q.type)?q.type:"text")+'" '+required+'>';
    return '<label class="'+(q.type==="textarea"?"full":"")+'"><span>'+esc(q.label)+(q.required?' <em>*</em>':'')+'</span>'+input+'</label>';
   }).join("")+'</div><div class="form-actions"><button class="btn" type="submit">Submit custom order</button></div><p class="msg" data-form-status></p></form>':x.status==="submitted"?'<p class="msg">Submitted successfully. Order reference: <b>'+esc(x.order_number||"Created")+'</b>. You can track it in My Orders.</p>':x.status==="awaiting_admin"?'<p class="msg">Your request was sent. Our team is preparing the details we need from you.</p>':'<p class="msg">'+esc(x.status.replaceAll("_"," "))+'</p>';
   return '<article class="custom-order-card"><div class="order-row"><span><b>'+esc(x.title)+'</b><small>'+new Date(x.created_at).toLocaleDateString()+'</small></span><span class="status">'+esc(x.status.replaceAll("_"," "))+'</span></div><p>'+esc(x.instructions||"")+'</p>'+form+'</article>';
  }).join("")||'<p class="msg">No custom order requests yet.</p>';
  root.querySelector("[data-new-custom]").disabled=siteBanned;
  root.querySelector("[data-new-custom]").textContent=siteBanned?"Website access restricted":"Request a custom order";
  if(siteBanned){root.hidden=true;note("Your website access is restricted"+(ban.expires_at?" until "+new Date(ban.expires_at).toLocaleString():" permanently")+".",true);}
  root.querySelectorAll(".custom-order-form").forEach(form=>form.addEventListener("submit",async e=>{
   e.preventDefault();const button=form.querySelector("button"),status=form.querySelector("[data-form-status]"),values={};
   const req=requests.find(x=>x.id===form.dataset.request);
   (req.questions||[]).forEach((q,i)=>{const key=q.key||("q_"+i);values[key]=form.elements[key]?.value?.trim()||"";});
   button.disabled=true;status.textContent="Submitting…";
   const result=await sb.rpc("submit_custom_order_request",{p_request_id:req.id,p_answers:values});
   button.disabled=false;
   if(result.error){status.textContent=result.error.message||"Could not submit your order.";return;}
   status.textContent="Order submitted. Reference: "+result.data.order_number;
   await load();
   window.dispatchEvent(new Event("customer:orders-refresh"));
  }));
 }
 root.querySelector("[data-new-custom]").addEventListener("click",async()=>{
  const button=root.querySelector("[data-new-custom]");button.disabled=true;
  const {data:{session}}=await sb.auth.getSession();if(!session){note("Please sign in to continue.",true);button.disabled=false;return;}
  const {error}=await sb.from("custom_order_requests").insert({customer_id:uid,title:"Custom order request",status:"awaiting_admin"});
  button.disabled=false;if(error){note("Could not create your request. Please try again.",true);return;}note("Request sent. We’ll prepare a form for you.");await load();
 });
 async function start(){const {data:{session}}=await sb.auth.getSession();uid=session?.user?.id||null;if(uid)await load();}
 sb.auth.onAuthStateChange(()=>setTimeout(start,0));start();
 setInterval(()=>{if(uid)load()},15000);
})();