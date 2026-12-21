(function(){
 const sb=window.sb,thread=document.getElementById("account-chat-thread"),form=document.getElementById("account-chat-reply"),status=document.getElementById("account-chat-status");
 if(!sb?.auth||!thread||!form)return;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 let session=null,poll=null,channel=null,timer=null,sending=false,chatBanned=false,siteBanned=false;
 const fmt=v=>v?new Date(v).toLocaleString():"";
 function customFormMarkup(r){
   const questions=Array.isArray(r.questions)?r.questions:[];
   let html='<div class="chat-custom-order"><div class="chat-custom-order-head"><span>✧ Custom order form</span><b>'+esc(r.title)+'</b></div>'+(r.instructions?'<p>'+esc(r.instructions)+'</p>':'')+'<form class="chat-custom-form" data-request="'+esc(r.id)+'">';
   let sectionOpen=false;
   questions.forEach((q,i)=>{
     if(q.kind==="section"){
       if(sectionOpen)html+='</section>';
       html+='<section class="chat-form-section"><h4>'+esc(q.title||"Details")+'</h4>'+(q.description?'<p>'+esc(q.description)+'</p>':'');
       sectionOpen=true;return;
     }
     const key=q.key||"q_"+i,required=q.required?"required":"",req=q.required?'<em>*</em>':"";
     let field="";
     if(q.type==="textarea")field='<textarea name="'+esc(key)+'" '+required+'></textarea>';
     else if(q.type==="select")field='<select name="'+esc(key)+'" '+required+'><option value="">Choose an option</option>'+(q.options||[]).map(o=>'<option value="'+esc(o)+'">'+esc(o)+'</option>').join("")+'</select>';
     else field='<input name="'+esc(key)+'" type="'+(["number","date"].includes(q.type)?q.type:"text")+'" '+required+'>';
     html+='<label class="chat-form-question"><span>'+esc(q.label)+' '+req+'</span>'+field+'</label>';
   });
   if(sectionOpen)html+='</section>';
   html+='<button class="btn" type="submit">Submit answers</button><p class="chat-form-status" role="status"></p></form></div>';
   return html;
 }
 async function render(rows){
   if(!rows?.length){thread.innerHTML='<p class="account-chat-empty">No messages yet. Send a message below to start chatting.</p>';return;}
   const ids=rows.map(x=>{const m=String(x.body||"").match(/^\\[\\[CUSTOM_ORDER_FORM:([0-9a-f-]+)\\]\\]$/i);return m?m[1]:null;}).filter(Boolean);
   let requests=[];
   if(ids.length){const r=await sb.from("custom_order_requests").select("id,title,instructions,questions,status,order_number").in("id",ids);if(!r.error)requests=r.data||[];}
   thread.innerHTML=rows.map(m=>{
     const marker=String(m.body||"").match(/^\\[\\[CUSTOM_ORDER_FORM:([0-9a-f-]+)\\]\\]$/i);
     if(marker){const req=requests.find(x=>x.id===marker[1]);if(!req)return '<div class="account-chat-bubble staff"><small>Our team</small><p>Custom order form is no longer available.</p><time>'+fmt(m.sent_at)+'</time></div>';
       const content=req.status==="form_ready"?customFormMarkup(req):req.status==="submitted"?'<div class="chat-custom-order"><b>✓ Answers submitted</b><p>Your answers were received. Order reference: <strong>'+esc(req.order_number||"Created")+'</strong>. You can track it in My Orders.</p></div>':'<div class="chat-custom-order"><b>'+esc(req.title)+'</b><p>Form status: '+esc(req.status.replaceAll("_"," "))+'</p></div>';
       return '<div class="account-chat-bubble staff"><small>Our team · Custom order</small>'+content+'<time>'+fmt(m.sent_at)+'</time></div>';
     }
     return '<div class="account-chat-bubble '+(m.sender==="admin"?"staff":"customer")+'"><small>'+(m.sender==="admin"?"Our team":"You")+'</small><p>'+esc(m.body)+'</p><time>'+fmt(m.sent_at)+'</time></div>';
   }).join("");
   thread.scrollTop=thread.scrollHeight;
 }
 async function refresh(){
   if(!session)return;
   const [chat,banRes,accessRes]=await Promise.all([sb.rpc("get_contact_chat"),sb.rpc("get_my_chat_ban"),sb.rpc("get_my_customer_access_ban")]);
   if(chat.error){status.textContent="Couldn't load messages. Please try again.";return;}
   status.textContent="";await render(chat.data||[]);
   const ban=banRes.data?.[0]||null,access=accessRes.data||{};
   siteBanned=!!access.scope&&(!access.expires_at||new Date(access.expires_at)>new Date())&&access.scope==="site";
   chatBanned=!!ban?.is_banned||(!!access.scope&&(!access.expires_at||new Date(access.expires_at)>new Date())&&["chat","site"].includes(access.scope));
   const field=form.elements.body,button=form.querySelector("button[type=submit]");
   field.disabled=chatBanned;button.disabled=chatBanned;
   field.placeholder=chatBanned?"Chat access restricted":"Write a message…";
   if(chatBanned)status.textContent=(siteBanned?"Website access is restricted. ":"Chat access is restricted. ")+(access.reason||ban?.reason||"Please contact support.");
 }
 async function start(){
   const {data:{session:current}}=await sb.auth.getSession();session=current;
   if(!session){thread.innerHTML='<p class="msg">Please sign in to use chat.</p>';form.hidden=true;return;}
   const {data:isAdmin}=await sb.rpc("is_admin");if(isAdmin===true){location.replace(window.Thunder?.route("admin/")||"../admin/");return;}
   form.hidden=false;
   if(channel)sb.removeChannel(channel);
   channel=sb.channel("customer-full-chat-"+session.user.id)
    .on("postgres_changes",{event:"*",schema:"public",table:"contact_messages",filter:"user_id=eq."+session.user.id},schedule)
    .on("postgres_changes",{event:"*",schema:"public",table:"contact_message_replies"},schedule)
    .on("postgres_changes",{event:"*",schema:"public",table:"custom_order_requests",filter:"customer_id=eq."+session.user.id},schedule)
    .on("postgres_changes",{event:"*",schema:"public",table:"customer_access_bans",filter:"user_id=eq."+session.user.id},schedule)
    .subscribe();
   await refresh();clearInterval(poll);poll=setInterval(refresh,5000);
 }
 function schedule(){clearTimeout(timer);timer=setTimeout(refresh,150);}
 form.addEventListener("submit",async e=>{
   e.preventDefault();if(!session||sending||chatBanned)return;
   const field=form.elements.body,body=field.value.trim();if(!body)return;
   sending=true;const button=form.querySelector("button[type=submit]");button.disabled=true;button.textContent="Sending…";
   const {error}=await sb.rpc("send_contact_chat_message",{p_body:body});
   sending=false;button.disabled=chatBanned;button.textContent="Send message";
   if(error){status.textContent="Message wasn't sent. Please try again.";return;}
   field.value="";status.textContent="";await refresh();
 });
 thread.addEventListener("submit",async e=>{
   const formEl=e.target.closest(".chat-custom-form");if(!formEl)return;e.preventDefault();
   const reqId=formEl.dataset.request,button=formEl.querySelector("button[type=submit]"),note=formEl.querySelector(".chat-form-status");
   const {data:req,error:loadErr}=await sb.from("custom_order_requests").select("id,questions,status").eq("id",reqId).maybeSingle();
   if(loadErr||!req){note.textContent="This form is no longer available.";return;}
   const answers={};(req.questions||[]).forEach((q,i)=>{if(q.kind==="section")return;const key=q.key||"q_"+i;answers[key]=formEl.elements[key]?.value?.trim()||"";});
   button.disabled=true;note.textContent="Submitting…";
   const result=await sb.rpc("submit_custom_order_request",{p_request_id:reqId,p_answers:answers});
   button.disabled=false;
   if(result.error){note.textContent=result.error.message||"Could not submit your answers.";return;}
   note.textContent="Submitted successfully. Order "+(result.data?.order_number||"created")+".";
   await refresh();window.dispatchEvent(new Event("customer:orders-refresh"));
 });
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh()});
 sb.auth.onAuthStateChange(()=>setTimeout(start,0));start();
})();