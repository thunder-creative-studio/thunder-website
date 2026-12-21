(function(){
 const sb=window.sb,host=document.getElementById("customers-list");if(!sb||!host)return;
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const activeBan=b=>b&&(b.expires_at==null||new Date(b.expires_at)>new Date());
 const style=document.createElement("style");
 style.textContent=`
 .customer-tools{margin:14px 0 4px;padding:16px;border:1px solid var(--line);border-radius:14px;background:rgba(7,18,38,.55)}
 .customer-tools h4{margin:0 0 10px}.customer-tools .tool-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
 .customer-tools label{display:grid;gap:5px;font-size:.8rem;color:var(--muted);font-weight:700}
 .customer-tools input,.customer-tools select,.customer-tools textarea{width:100%;min-width:0;padding:10px;border:1px solid var(--line);border-radius:9px;background:var(--bg2);color:var(--text);font:inherit}
 .customer-tools .tool-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
 .customer-tools .question-row{display:grid;grid-template-columns:1.4fr 1fr 1.2fr auto;gap:7px;align-items:center;margin:8px 0}
 .customer-tools .request-row{padding:12px;margin:10px 0;border:1px solid var(--line);border-radius:10px}
 .customer-tools .request-row small{color:var(--muted)}
 .customer-tools .tool-status{font-size:.82rem;color:var(--muted);margin-top:8px}
 @media(max-width:650px){.customer-tools .tool-grid{grid-template-columns:1fr}.customer-tools .question-row{grid-template-columns:1fr 1fr}.customer-tools .question-row input:first-child{grid-column:1/-1}}
 `;
 document.head.append(style);
 const decorated=new WeakSet();
 async function build(card){
  if(decorated.has(card))return;decorated.add(card);
  const uid=card.dataset.customerId;if(!uid)return;
  const panel=document.createElement("section");panel.className="customer-tools";
  panel.innerHTML='<h4>Customer account controls</h4><div class="tool-grid"><label>Restriction type<select data-scope><option value="chat">Chat only</option><option value="site">Entire website</option></select></label><label>Duration<select data-duration><option value="1h">1 hour</option><option value="24h">24 hours</option><option value="7d">7 days</option><option value="30d">30 days</option><option value="permanent">Permanent</option><option value="custom">Choose end date</option></select></label><label data-expiry-wrap hidden>Ban ends at<input type="datetime-local" data-expiry></label><label>Reason<input data-reason maxlength="300" placeholder="Reason for restriction"></label></div><div class="tool-actions"><button class="btn danger sm" type="button" data-ban>Apply restriction</button><button class="btn ghost sm" type="button" data-unban>Remove restriction</button></div><p class="tool-status" data-ban-status>Loading restriction status…</p><hr style="border:0;border-top:1px solid var(--line);margin:16px 0"><h4>Custom order requests</h4><div data-requests>Loading requests…</div>';
  card.querySelector(".customer-detail")?.append(panel);
  const duration=panel.querySelector("[data-duration]"),expiryWrap=panel.querySelector("[data-expiry-wrap]");
  duration.addEventListener("change",()=>expiryWrap.hidden=duration.value!=="custom");
  async function refresh(){
   const [banRes,reqRes]=await Promise.all([
    sb.from("customer_access_bans").select("scope,reason,expires_at").eq("user_id",uid).maybeSingle(),
    sb.from("custom_order_requests").select("id,title,instructions,questions,status,created_at").eq("customer_id",uid).order("created_at",{ascending:false})
   ]);
   const ban=banRes.data,banLive=activeBan(ban);
   panel.querySelector("[data-ban-status]").textContent=banLive?((ban.scope==="site"?"Entire website":"Chat only")+" restriction active"+(ban.expires_at?" until "+new Date(ban.expires_at).toLocaleString():" · permanent")+(ban.reason?" · "+ban.reason:"")):"No active restriction";
   const requests=panel.querySelector("[data-requests]");
   if(reqRes.error){requests.textContent="Could not load custom requests.";return;}
   requests.innerHTML=(reqRes.data||[]).map(r=>'<article class="request-row" data-request="'+esc(r.id)+'"><b>'+esc(r.title)+'</b><small> · '+esc(r.status.replaceAll("_"," "))+'</small><p>'+esc(r.instructions||"")+'</p>'+(r.status==="awaiting_admin"?'<button class="btn sm" type="button" data-build>Build customer form</button>':"")+'</article>').join("")||'<p class="tool-status">No custom requests yet.</p>';
   requests.querySelectorAll("[data-build]").forEach(btn=>btn.addEventListener("click",()=>openBuilder(btn.closest("[data-request]").dataset.request,reqRes.data.find(x=>x.id===btn.closest("[data-request]").dataset.request))));
  }
  panel.refresh=refresh;
  panel.querySelector("[data-ban]").addEventListener("click",async()=>{
   const scope=panel.querySelector("[data-scope]").value,d=duration.value;let expires=null;
   if(d==="custom"){const raw=panel.querySelector("[data-expiry]").value;if(!raw){alert("Choose an end date and time.");return;}expires=new Date(raw).toISOString();if(new Date(expires)<=new Date()){alert("The end time must be in the future.");return;}}
   else if(d!=="permanent"){const ms={"1h":3600000,"24h":86400000,"7d":604800000,"30d":2592000000}[d];expires=new Date(Date.now()+ms).toISOString();}
   const {data:{session}}=await sb.auth.getSession();
   const {error}=await sb.from("customer_access_bans").upsert({user_id:uid,scope,reason:panel.querySelector("[data-reason]").value.trim(),expires_at:expires,banned_by:session?.user?.id||null,updated_at:new Date().toISOString()},{onConflict:"user_id"});
   if(error){alert("Could not apply restriction: "+error.message);return;}
   window.ThunderAdminLog?.("update","customer",uid,"Applied "+scope+" restriction"+(expires?" until "+expires:" permanently"));await refresh();
  });
  panel.querySelector("[data-unban]").addEventListener("click",async()=>{
   if(!await window.Thunder.adminConfirm("Remove this customer's active restriction?",{title:"Remove restriction",confirmText:"Remove"}))return;
   const {error}=await sb.from("customer_access_bans").delete().eq("user_id",uid);
   if(error){alert("Could not remove restriction.");return;}window.ThunderAdminLog?.("update","customer",uid,"Removed customer restriction");await refresh();
  });
  await refresh();
  async function openBuilder(requestId,request){
   const old=panel.querySelector(".custom-form-builder");old?.remove();
   const builder=document.createElement("div");builder.className="custom-form-builder request-row";
   builder.innerHTML='<h4>Build the customer form</h4><label>Order title<input data-title maxlength="120" value="'+esc(request.title)+'"></label><label>Instructions<textarea data-instructions rows="2" maxlength="1200">'+esc(request.instructions||"")+'</textarea></label><div data-question-list></div><div class="tool-actions"><button type="button" class="btn ghost sm" data-add-question>+ Add question</button><button type="button" class="btn sm" data-publish>Send form to customer</button></div><p class="tool-status" data-builder-status></p>';
   panel.querySelector("[data-requests]").prepend(builder);
   const qlist=builder.querySelector("[data-question-list]");
   let questions=Array.isArray(request.questions)?request.questions.map(q=>({...q})): [];
   function draw(){qlist.innerHTML=questions.map((q,i)=>'<div class="question-row" data-q="'+i+'"><input data-label placeholder="Question label" value="'+esc(q.label||"")+'"><select data-type><option value="text">Short answer</option><option value="textarea">Long answer</option><option value="number">Number</option><option value="date">Date</option><option value="select">Choose one</option></select><input data-options placeholder="Options (comma separated)" value="'+esc((q.options||[]).join(", "))+'"><label style="display:flex;align-items:center;gap:5px"><input type="checkbox" data-required '+(q.required?"checked":"")+'> Required</label><button type="button" class="btn ghost danger sm" data-remove>×</button></div>').join("");qlist.querySelectorAll("[data-q]").forEach(row=>{const i=Number(row.dataset.q);row.querySelector("[data-type]").value=questions[i].type||"text";row.querySelector("[data-remove]").addEventListener("click",()=>{questions.splice(i,1);draw()});});}
   draw();
   builder.querySelector("[data-add-question]").addEventListener("click",()=>{questions.push({key:"q_"+crypto.randomUUID().replaceAll("-","").slice(0,8),label:"",type:"text",required:true,options:[]});draw()});
   builder.querySelector("[data-publish]").addEventListener("click",async()=>{
    const rows=[...qlist.querySelectorAll("[data-q]")];
    questions=rows.map(row=>{const i=Number(row.dataset.q),label=row.querySelector("[data-label]").value.trim(),type=row.querySelector("[data-type]").value,options=row.querySelector("[data-options]").value.split(",").map(x=>x.trim()).filter(Boolean);return {...questions[i],label,type,required:row.querySelector("[data-required]").checked,options:type==="select"?options:[]};});
    if(!questions.length||questions.some(q=>!q.label)){builder.querySelector("[data-builder-status]").textContent="Add at least one question and give each a label.";return;}
    if(questions.some(q=>q.type==="select"&&q.options.length<2)){builder.querySelector("[data-builder-status]").textContent="Choice questions need at least two options.";return;}
    const keys=new Set();questions.forEach((q,i)=>{q.key="q_"+i;keys.add(q.key)});
    const button=builder.querySelector("[data-publish]");button.disabled=true;
    const {error}=await sb.from("custom_order_requests").update({title:builder.querySelector("[data-title]").value.trim(),instructions:builder.querySelector("[data-instructions]").value.trim(),questions,status:"form_ready",updated_at:new Date().toISOString()}).eq("id",requestId).eq("customer_id",uid);
    button.disabled=false;
    if(error){builder.querySelector("[data-builder-status]").textContent="Could not publish form: "+error.message;return;}
    window.ThunderAdminLog?.("update","custom_order_request",requestId,"Published customer custom order form");builder.remove();await refresh();
   });
  }
 }
 const observer=new MutationObserver(()=>host.querySelectorAll(".customer-row[data-customer-id]").forEach(build));
 observer.observe(host,{childList:true,subtree:true});host.querySelectorAll(".customer-row[data-customer-id]").forEach(build);
 window.addEventListener("admin:tab",e=>{if(e.detail?.id==="customers-panel")host.querySelectorAll(".customer-row[data-customer-id]").forEach(build)});
 setInterval(()=>host.querySelectorAll(".customer-tools").forEach(panel=>panel.refresh?.()),10000);
})();