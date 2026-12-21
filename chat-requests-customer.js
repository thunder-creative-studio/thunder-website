(function(){
  const sb=window.sb;if(!sb?.auth)return;
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let uid=null,channel=null,timer=null,seen=new Set();
  async function load(){
    if(!uid)return;
    const {data,error}=await sb.from("chat_requests").select("id,title,summary,line_items,editable_fields,customer_values,attachments,status,created_at").eq("user_id",uid).order("created_at",{ascending:true});
    if(error){console.warn("Chat requests:",error.message);return;}
    const thread=document.getElementById("thunder-chat-thread");if(!thread)return;
    thread.querySelectorAll(".customer-chat-request").forEach(n=>n.remove());
    (data||[]).forEach(r=>{
      const card=document.createElement("article");card.className="customer-chat-request";card.dataset.requestId=r.id;
      const items=Array.isArray(r.line_items)?r.line_items:[];
      const fields=Array.isArray(r.editable_fields)?r.editable_fields:[];
      const values=r.customer_values||{};
      const fieldsHtml=fields.map((f,i)=>{const key=String(f.key||("field_"+i));return '<label>'+esc(f.label||key)+(f.required?' *':'')+'<input name="'+esc(key)+'" value="'+esc(values[key]??f.value??"")+'" '+(f.required?'required':'')+' maxlength="500" '+(r.status!=="sent_to_customer"?'disabled':'')+'></label>';}).join("");
      const files=(r.attachments||[]).map(a=>'<span class="request-file">'+esc(a.name||"Uploaded image")+'</span>').join("");
      card.innerHTML='<div class="request-card-head"><b>Request from our team</b><small>'+esc(r.status.replaceAll("_"," "))+'</small></div><h4>'+esc(r.title)+'</h4><p>'+esc(r.summary||"")+'</p>'+(items.length?'<ul>'+items.map(x=>'<li>'+esc(typeof x==="string"?x:(x.label||x.name||JSON.stringify(x)))+'</li>').join("")+'</ul>':'')+
        (r.status==="sent_to_customer"?'<form class="customer-request-form">'+fieldsHtml+'<label>Add photos<input type="file" name="photos" accept="image/jpeg,image/png,image/webp,image/gif" multiple></label><small>Up to 5 images, 10 MB each.</small><button class="btn" type="submit">Submit details</button><p class="request-status" role="status"></p></form>': '<p class="request-submitted"> '+(r.status==="customer_submitted"?"Your details were submitted. Our team will review them.":r.status==="reviewed"?"Reviewed by our team.":"This request is no longer active.")+'</p>')+
        (files?'<div class="request-files">'+files+'</div>':"");
      thread.append(card);
      const form=card.querySelector("form");if(!form)return;
      form.addEventListener("submit",async e=>{
        e.preventDefault();const button=form.querySelector("button"),msg=form.querySelector(".request-status");button.disabled=true;msg.textContent="Uploading and submitting…";
        const values={};fields.forEach((f,i)=>{const key=String(f.key||("field_"+i));values[key]=form.elements[key]?.value?.trim()||"";});
        const chosen=[...(form.elements.photos.files||[])];if(chosen.length>5){msg.textContent="Please choose no more than 5 images.";button.disabled=false;return;}
        const attachments=[];
        for(const file of chosen){
          if(file.size>10*1024*1024){msg.textContent="Each image must be 10 MB or less.";button.disabled=false;return;}
          const path=uid+"/"+r.id+"/"+crypto.randomUUID()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
          const up=await sb.storage.from("chat-request-files").upload(path,file,{contentType:file.type,upsert:false});
          if(up.error){msg.textContent="Could not upload an image: "+up.error.message;button.disabled=false;return;}
          attachments.push({path,name:file.name,type:file.type});
        }
        const result=await sb.rpc("submit_chat_request",{p_request_id:r.id,p_customer_values:values,p_attachments:attachments});
        if(result.error||result.data!==true){msg.textContent="Could not submit. Please try again.";button.disabled=false;return;}
        msg.textContent="Submitted successfully.";await load();
      });
    });
    thread.scrollTop=thread.scrollHeight;
  }
  async function start(){
    const {data:{session}}=await sb.auth.getSession();uid=session?.user?.id||null;if(!uid)return;
    await load();
    if(channel)sb.removeChannel(channel);
    channel=sb.channel("customer-chat-requests-"+uid).on("postgres_changes",{event:"*",schema:"public",table:"chat_requests",filter:"user_id=eq."+uid},()=>{clearTimeout(timer);timer=setTimeout(load,80);}).subscribe();
    const thread=document.getElementById("thunder-chat-thread");
    if(thread&&!thread.dataset.requestObserver){thread.dataset.requestObserver="1";new MutationObserver(()=>{if(!seen.has("render")){seen.add("render");load();setTimeout(()=>seen.delete("render"),150);}}).observe(thread,{childList:true});}
  }
  sb.auth.onAuthStateChange(()=>setTimeout(start,0));start();
  setInterval(()=>{if(uid)load();},10000);
})();