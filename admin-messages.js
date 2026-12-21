(function(){
  const sb=window.sb;
  const root=document.querySelector("#messages-panel");
  if(!sb||!root)return;
  const $=s=>root.querySelector(s);
  const esc=window.Thunder.escapeHtml;
  let messages=[];
  const fmtDate=v=>v?new Date(v).toLocaleString():"—";
  const say=(el,msg,kind)=>{if(!el)return;el.textContent=msg;el.className="msg"+(kind?" "+kind:"");};
  async function load(){
    $("#messages-list").innerHTML='<p class="msg">Loading messages...</p>';
    const {data,error}=await sb.from("contact_messages").select("id,name,email,subject,message,status,created_at").order("created_at",{ascending:false}).limit(500);
    if(error){$("#messages-list").innerHTML='<p class="msg err">Could not load messages. Check admin permissions.</p>';return;}
    messages=data||[];
    const unread=messages.filter(m=>m.status==="new").length;
    const count=document.querySelector("#admin-message-count");
    if(count){count.textContent=unread>99?"99+":String(unread);count.hidden=unread===0;}
    render();
  }
  function render(){
    const term=($("#messages-search").value||"").trim().toLowerCase();
    const filter=$("#messages-filter").value;
    const rows=messages.filter(m=>(filter==="all"||m.status===filter)&&[m.name,m.email,m.subject,m.message].some(v=>String(v||"").toLowerCase().includes(term)));
    $("#messages-total").textContent=rows.length+" messages";
    $("#messages-list").innerHTML=rows.map(m=>'<article class="item message-card" data-message-id="'+esc(m.id)+'"><div class="message-card-head"><div><b>'+esc(m.subject)+'</b><small>'+esc(m.name)+' · '+esc(m.email)+'</small><small>'+fmtDate(m.created_at)+'</small></div><span class="message-status '+esc(m.status)+'">'+esc(m.status)+'</span></div><p class="message-body">'+esc(m.message)+'</p><div class="message-actions"><a class="btn sm" href="mailto:'+encodeURIComponent(m.email)+'?subject='+encodeURIComponent("Re: "+m.subject)+'">Reply by email</a>'+(m.status==="new"?'<button class="btn ghost sm" type="button" data-message-status="read">Mark read</button>':'')+(m.status!=="replied"?'<button class="btn ghost sm" type="button" data-message-status="replied">Mark replied</button>':'')+(m.status!=="archived"?'<button class="btn ghost sm" type="button" data-message-status="archived">Archive</button>':'<button class="btn ghost sm" type="button" data-message-status="new">Restore</button>')+'<button class="btn ghost sm danger" type="button" data-message-delete>Delete</button></div></article>').join("")||'<p class="msg">No messages found.</p>';
  }
  async function update(id,status){
    const {error}=await sb.from("contact_messages").update({status}).eq("id",id);
    if(error){alert("Could not update this message.");return;}
    if(window.ThunderAdminLog)window.ThunderAdminLog("update","contact_message",id,"Changed message status to "+status);
    await load();
  }
  $("#messages-list").addEventListener("click",async e=>{
    const card=e.target.closest("[data-message-id]");if(!card)return;
    const id=card.dataset.messageId;
    const status=e.target.closest("[data-message-status]");
    if(status){await update(id,status.dataset.messageStatus);return;}
    if(e.target.closest("[data-message-delete]")){
      if(!(await window.Thunder.adminConfirm("This contact message will be permanently deleted.",{title:"Delete message",confirmText:"Delete"})))return;
      const {error}=await sb.from("contact_messages").delete().eq("id",id);
      if(error){alert("Could not delete this message.");return;}
      if(window.ThunderAdminLog)window.ThunderAdminLog("delete","contact_message",id,"Deleted a contact message");
      await load();
    }
  });
  $("#messages-search").addEventListener("input",render);
  $("#messages-filter").addEventListener("change",render);
  $("#messages-refresh").addEventListener("click",load);
  document.addEventListener("admin:messages",load);
  async function refreshBadge(){
    const {data:{session}}=await sb.auth.getSession();
    if(!session)return;
    const {data:allowed}=await sb.rpc("is_admin");
    if(allowed!==true)return;
    const {count,error}=await sb.from("contact_messages").select("id",{count:"exact",head:true}).eq("status","new");
    if(error)return;
    const badge=document.querySelector("#admin-message-count");
    if(badge){badge.textContent=count>99?"99+":String(count||0);badge.hidden=!count;}
  }
  refreshBadge();
})();