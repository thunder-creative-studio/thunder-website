(function(){
  const sb=window.sb,root=document.querySelector("#messages-panel");
  if(!sb||!root)return;
  const $=s=>root.querySelector(s),esc=window.Thunder.escapeHtml;
  let messages=[],replies=[];
  const fmt=v=>v?new Date(v).toLocaleString():"—";
  async function load(openId=null,draft="",restoreFocus=false){
    $("#messages-list").innerHTML='<p class="msg">Loading conversations...</p>';
    const {data,error}=await sb.from("contact_messages").select("id,name,email,subject,message,status,created_at").order("created_at",{ascending:false}).limit(500);
    if(error){$("#messages-list").innerHTML='<p class="msg err">Could not load conversations.</p>';return;}
    messages=data||[];
    const ids=messages.map(m=>m.id);
    replies=[];
    if(ids.length){const r=await sb.from("contact_message_replies").select("id,message_id,sender,body,created_at").in("message_id",ids).order("created_at",{ascending:true});if(!r.error)replies=r.data||[];}
    const unread=messages.filter(m=>m.status==="new").length,count=document.querySelector("#admin-message-count"),nav=document.querySelector('[data-tab="messages-panel"]');
    if(count){count.textContent=unread>99?"99+":String(unread);count.hidden=!unread;}
    if(nav)nav.classList.toggle("admin-nav-has-unread",unread>0);
    render();
    if(openId){const card=[...$("#messages-list").querySelectorAll("[data-message-id]")].find(el=>el.dataset.messageId===openId);if(card){card.open=true;const replyBox=card.querySelector('textarea[name="body"]');if(replyBox){replyBox.value=draft;if(restoreFocus)replyBox.focus({preventScroll:true});}}}
  }
  function render(){
    const term=($("#messages-search").value||"").trim().toLowerCase(),filter=$("#messages-filter").value;
    const rows=messages.filter(m=>(filter==="all"||m.status===filter)&&[m.name,m.email,m.subject,m.message].some(v=>String(v||"").toLowerCase().includes(term)));
    $("#messages-total").textContent=rows.length+" conversations";
    $("#messages-list").innerHTML=rows.map(m=>{
      const thread=replies.filter(r=>r.message_id===m.id);
      return '<details class="item message-card" data-message-id="'+esc(m.id)+'"><summary class="message-card-summary"><span class="message-summary-main"><b>'+esc(m.subject)+'</b><small>'+esc(m.name)+' · '+esc(m.email)+'</small><small>'+fmt(m.created_at)+' · '+thread.length+' replies</small></span><span class="message-summary-side"><span class="message-status '+esc(m.status)+'">'+(m.status==="archived"?"ended":esc(m.status))+'</span>'+(m.status==="new"?'<i class="message-unread-dot" aria-label="Unread"></i>':"")+'<span class="message-open-label">Open conversation ↓</span></span></summary><div class="message-detail"><div class="admin-chat-thread"><div class="admin-chat-bubble customer"><small>Customer</small><p>'+esc(m.message)+'</p><time>'+fmt(m.created_at)+'</time></div>'+thread.map(r=>'<div class="admin-chat-bubble '+(r.sender==="admin"?"admin":"customer")+'"><small>'+(r.sender==="admin"?"You":"Customer")+'</small><p>'+esc(r.body)+'</p><time>'+fmt(r.created_at)+'</time></div>').join("")+'</div><form class="admin-chat-reply"><textarea name="body" required maxlength="5000" rows="2" placeholder="Reply to '+esc(m.name)+'..."></textarea><button class="btn sm" type="submit">Send reply</button></form><div class="message-actions">'+(m.status==="new"?'<button class="btn ghost sm" type="button" data-message-status="read">Mark read</button>':'')+(m.status!=="archived"?'<button class="btn ghost sm danger" type="button" data-end-chat>End chat</button>':'<span class="message-status message-end-status">Chat ended</span>')+'<button class="btn ghost sm danger" type="button" data-message-delete>Delete</button></div></div></details>';
    }).join("")||'<p class="msg">No conversations found.</p>';
  }
  async function update(id,status){const {error}=await sb.from("contact_messages").update({status,updated_at:new Date().toISOString()}).eq("id",id);if(error){alert("Could not update conversation.");return;}await load();}
  $("#messages-list").addEventListener("submit",async e=>{
    const form=e.target.closest(".admin-chat-reply");if(!form)return;e.preventDefault();
    const card=form.closest("[data-message-id]"),id=card.dataset.messageId,body=form.elements.body.value.trim();if(!body)return;
    const button=form.querySelector("button");button.disabled=true;button.textContent="Sending...";
    const {error}=await sb.from("contact_message_replies").insert({message_id:id,sender:"admin",body});
    button.disabled=false;button.textContent="Send reply";
    if(error){alert("Reply could not be sent. Check admin access.");return;}
    const sentAt=new Date().toISOString();
    await sb.from("contact_messages").update({status:"replied",updated_at:sentAt}).eq("id",id);
    if(window.ThunderAdminLog)window.ThunderAdminLog("reply","contact_message",id,"Replied to website chat");
    const thread=card.querySelector(".admin-chat-thread");
    const bubble=document.createElement("div");bubble.className="admin-chat-bubble admin";
    const who=document.createElement("small");who.textContent="You";
    const message=document.createElement("p");message.textContent=body;
    const time=document.createElement("time");time.textContent=fmt(sentAt);
    bubble.append(who,message,time);thread.appendChild(bubble);thread.scrollTop=thread.scrollHeight;
    const summary=card.querySelector(".message-card-summary");
    const replyCount=summary&&summary.querySelectorAll("small")[1];
    if(replyCount)replyCount.textContent=fmt(messages.find(m=>m.id===id)?.created_at)+" · "+(replies.filter(r=>r.message_id===id).length+1)+" replies";
    const statusLabel=card.querySelector(".message-status");if(statusLabel){statusLabel.textContent="replied";statusLabel.className="message-status replied";}
    card.open=true;form.elements.body.value="";message.scrollIntoView({block:"nearest",behavior:"smooth"});form.elements.body.focus();
  });
  $("#messages-list").addEventListener("toggle",async e=>{
    const card=e.target.closest?.("details[data-message-id]");
    if(!card||!card.open)return;
    const row=messages.find(m=>m.id===card.dataset.messageId);
    if(row?.status==="new"){
      const {error}=await sb.from("contact_messages").update({status:"read",updated_at:new Date().toISOString()}).eq("id",row.id);
      if(!error){row.status="read";const label=card.querySelector(".message-status");if(label){label.textContent="read";label.className="message-status read";}card.querySelector(".message-unread-dot")?.remove();const unread=messages.filter(m=>m.status==="new").length;const nav=document.querySelector('[data-tab="messages-panel"]');if(nav)nav.classList.toggle("admin-nav-has-unread",unread>0);}
    }
  },true);
  $("#messages-list").addEventListener("click",async e=>{
    const card=e.target.closest("[data-message-id]");if(!card)return;const id=card.dataset.messageId;
    const end=e.target.closest("[data-end-chat]");
    if(end){if(!(await window.Thunder.adminConfirm("End this conversation? The customer can start it again by sending a new message.",{title:"End chat",confirmText:"End chat"})))return;await update(id,"archived");return;}
    const status=e.target.closest("[data-message-status]");if(status){await update(id,status.dataset.messageStatus);return;}
    if(e.target.closest("[data-message-delete]")){
      if(!(await window.Thunder.adminConfirm("This conversation and its replies will be permanently deleted.",{title:"Delete conversation",confirmText:"Delete"})))return;
      const {error}=await sb.from("contact_messages").delete().eq("id",id);if(error){alert("Could not delete conversation.");return;}await load();
    }
  });
  $("#messages-search").addEventListener("input",render);$("#messages-filter").addEventListener("change",render);$("#messages-refresh").addEventListener("click",load);
  window.addEventListener("admin:messages",load);
  async function badge(){const {data:{session}}=await sb.auth.getSession();if(!session)return;const {data:ok}=await sb.rpc("is_admin");if(ok!==true)return;const {count}=await sb.from("contact_messages").select("id",{count:"exact",head:true}).eq("status","new");const el=document.querySelector("#admin-message-count"),nav=document.querySelector('[data-tab="messages-panel"]');if(el){el.textContent=count>99?"99+":String(count||0);el.hidden=!count;}if(nav)nav.classList.toggle("admin-nav-has-unread",!!count);const list=$("#messages-list");if(!root.hidden&&list&&!list.querySelector("details[open]")){const search=$("#messages-search").value||"",filter=$("#messages-filter").value;if(!search&&filter==="all")await load();}}
  let liveTimer=null;
  const live=sb.channel("admin-chat-live")
    .on("postgres_changes",{event:"*",schema:"public",table:"contact_messages"},()=>syncLive())
    .on("postgres_changes",{event:"*",schema:"public",table:"contact_message_replies"},()=>syncLive())
    .subscribe();
  function syncLive(){
    clearTimeout(liveTimer);
    liveTimer=setTimeout(async()=>{
      const active=document.querySelector("#messages-list details[open]");
      const id=active?.dataset.messageId||null;
      const field=active?.querySelector('textarea[name="body"]');
      const draft=field?.value||"";
      const restoreFocus=!!field&&document.activeElement===field;
      if(!root.hidden)await load(id,draft,restoreFocus);
      else await badge();
    },250);
  }
  badge();
  setInterval(badge,30000);
})();