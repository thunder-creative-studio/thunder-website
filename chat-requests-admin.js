(function(){
  const sb=window.sb,root=document.getElementById("messages-list");if(!sb||!root)return;
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  async function decorate(){
    const cards=[...root.querySelectorAll("[data-message-id]")];
    for(const card of cards){
      if(card.querySelector(".admin-request-tools"))continue;
      const id=card.dataset.messageId;
      const box=document.createElement("section");box.className="admin-request-tools";
      box.innerHTML='<h4>Customer request</h4><form class="admin-request-form"><label>Request title<input name="title" maxlength="120" required placeholder="e.g. Project details"></label><label>Instructions / details<textarea name="summary" rows="2" maxlength="2000" placeholder="Explain what you need from the customer"></textarea></label><label>Items (one per line)<textarea name="items" rows="2" placeholder="Item 1&#10;Item 2"></textarea></label><label>Fields customer can edit (one per line)<textarea name="fields" rows="2" placeholder="Size&#10;Color&#10;Quantity"></textarea></label><button class="btn sm" type="submit">Send request in chat</button><p class="request-admin-status" role="status"></p></form><div class="admin-request-history"></div>';
      card.querySelector(".message-detail")?.append(box);
      box.querySelector("form").addEventListener("submit",async e=>{
        e.preventDefault();const form=e.currentTarget,button=form.querySelector("button"),msg=box.querySelector(".request-admin-status");button.disabled=true;msg.textContent="Sending…";
        const {data:message,error:readErr}=await sb.from("contact_messages").select("user_id").eq("id",id).single();
        if(readErr||!message?.user_id){msg.textContent="Could not identify this customer.";button.disabled=false;return;}
        const lines=s=>s.split("\n").map(x=>x.trim()).filter(Boolean);
        const fields=lines(form.elements.fields.value).map((label,i)=>({key:"field_"+i,label,required:false}));
        const payload={message_id:id,user_id:message.user_id,title:form.elements.title.value.trim(),summary:form.elements.summary.value.trim(),line_items:lines(form.elements.items.value),editable_fields:fields,status:"sent_to_customer"};
        const {error}=await sb.from("chat_requests").insert(payload);
        if(error){msg.textContent="Could not send request: "+error.message;button.disabled=false;return;}
        msg.textContent="Request sent to customer.";form.reset();button.disabled=false;await loadHistory(box,id);
      });
      await loadHistory(box,id);
    }
  }
  async function loadHistory(box,id){
    const {data,error}=await sb.from("chat_requests").select("id,title,summary,line_items,editable_fields,customer_values,attachments,status,created_at").eq("message_id",id).order("created_at",{ascending:false});
    const host=box.querySelector(".admin-request-history");if(error){host.textContent="Could not load requests.";return;}
    host.innerHTML=(data||[]).map(r=>'<article class="admin-request-record"><b>'+esc(r.title)+'</b><small>'+esc(r.status.replaceAll("_"," "))+'</small><p>'+esc(r.summary||"")+'</p>'+(Object.keys(r.customer_values||{}).length?'<pre>'+esc(JSON.stringify(r.customer_values,null,2))+'</pre>':'')+(r.attachments||[]).map(a=>'<button type="button" class="btn ghost sm" data-file-path="'+esc(a.path)+'">'+esc(a.name||"Customer image")+'</button>').join("")+'</article>').join("");
    host.querySelectorAll("[data-file-path]").forEach(btn=>btn.addEventListener("click",async()=>{const {data,error}=await sb.storage.from("chat-request-files").createSignedUrl(btn.dataset.filePath,300);if(error){alert("Could not open image.");return;}window.open(data.signedUrl,"_blank","noopener");}));
  }
  const observer=new MutationObserver(()=>decorate());observer.observe(root,{childList:true,subtree:true});decorate();
  const channel=sb.channel("admin-chat-request-live").on("postgres_changes",{event:"*",schema:"public",table:"chat_requests"},()=>decorate()).subscribe();
  setInterval(decorate,5000);
  const style=document.createElement("style");style.textContent=".admin-request-tools,.admin-request-record{margin-top:14px;padding:14px;border:1px solid var(--line);border-radius:12px;background:rgba(5,14,30,.35)}.admin-request-tools form{display:grid;gap:9px}.admin-request-tools label{display:grid;gap:5px;font-size:.82rem;font-weight:700}.admin-request-tools input,.admin-request-tools textarea{width:100%;padding:9px;border:1px solid var(--line);border-radius:8px;background:var(--bg2);color:var(--text);font:inherit}.admin-request-record small{display:block;color:var(--muted);margin:4px 0}.admin-request-record pre{white-space:pre-wrap;overflow-wrap:anywhere}.customer-chat-request{margin:14px 0;padding:14px;border:1px solid #31516f;border-radius:14px;background:#10243a;color:#f3f7fc}.customer-chat-request h4{margin:10px 0 6px}.customer-chat-request p,.customer-chat-request li{font-size:.84rem;line-height:1.55}.customer-chat-request form{display:grid;gap:9px}.customer-chat-request label{display:grid;gap:5px;font-size:.8rem}.customer-chat-request input{max-width:100%;padding:9px;border:1px solid #39536e;border-radius:8px;background:#09182a;color:#fff}.customer-chat-request button{margin-top:8px}.request-card-head{display:flex;justify-content:space-between;gap:10px;font-size:.8rem}.request-card-head small,.customer-chat-request>small{color:#9fb5cc}.request-submitted{color:#a7d7ff}.request-status{font-size:.8rem;color:#b9d8f4}";
  document.head.append(style);
})();