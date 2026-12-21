/* Shared navigation and lightweight hero interactions. */
(function () {
  const menu = document.getElementById("menu");
  const links = document.querySelector(".links");

  if (menu && links) {
    menu.addEventListener("click", () => {
      const isOpen = links.classList.toggle("open");
      menu.setAttribute("aria-expanded", String(isOpen));
    });

    links.addEventListener("click", (event) => {
      if (!event.target.closest("a")) return;
      links.classList.remove("open");
      menu.setAttribute("aria-expanded", "false");
    });
  }


  // Account-only live chat. The signed-in Supabase account identifies the customer.
  (function(){
    if(location.pathname.startsWith("/admin/")||document.getElementById("thunder-chat-launcher"))return;
    const launcher=document.createElement("button");
    launcher.id="thunder-chat-launcher";launcher.type="button";launcher.setAttribute("aria-label","Open chat");launcher.setAttribute("aria-expanded","false");
    launcher.innerHTML='<span class="thunder-chat-launch-icon">✦</span><span>Chat</span>';
    const panel=document.createElement("section");panel.id="thunder-chat-panel";panel.className="thunder-chat-panel";panel.hidden=true;panel.setAttribute("aria-label","Website chat");
    panel.innerHTML='<header class="thunder-chat-head"><div><b>Chat with Thunder</b><small>We usually reply as soon as possible</small></div><button type="button" class="thunder-chat-close" aria-label="Close chat">×</button></header><div class="thunder-chat-content"><div class="thunder-chat-thread" id="thunder-chat-thread"><p class="thunder-chat-empty">Loading your conversation…</p></div><form id="thunder-chat-reply" class="thunder-chat-reply"><textarea name="body" required maxlength="5000" rows="2" placeholder="Write a message…" aria-label="Your message"></textarea><button class="btn" type="submit" aria-label="Send message">➤</button></form><p class="thunder-chat-status" role="status" aria-live="polite"></p></div>';
    const $=s=>panel.querySelector(s),thread=$("#thunder-chat-thread"),reply=$("#thunder-chat-reply"),status=panel.querySelector(".thunder-chat-status");
    const escape=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    let client=window.sb||null,session=null,isAdmin=false,busy=false,poll=null;
    const setStatus=t=>{status.textContent=t||"";};
    function draw(rows){
      if(!rows?.length){thread.innerHTML='<p class="thunder-chat-empty">Send us a message to start your conversation.</p>';return;}
      thread.innerHTML=rows.map(m=>'<div class="thunder-chat-bubble '+(m.sender==="admin"?"staff":"visitor")+'"><small>'+(m.sender==="admin"?"Thunder team":"You")+'</small><p>'+escape(m.body)+'</p><time>'+new Date(m.created_at).toLocaleString()+'</time></div>').join("");
      thread.scrollTop=thread.scrollHeight;
    }
    async function refresh(){
      if(!session||!client)return;
      const {data,error}=await client.rpc("get_contact_chat");
      if(error){console.warn("Chat refresh failed",error);setStatus("Couldn't load the chat. Please refresh the page.");return;}
      draw(data||[]);
    }
    async function syncAccess(){
      if(!client?.auth){launcher.remove();panel.remove();return;}
      const {data:{session:current}}=await client.auth.getSession();
      session=current;
      if(!session){clearInterval(poll);poll=null;panel.hidden=true;launcher.hidden=true;return;}
      const {data:admin,error}=await client.rpc("is_admin");
      isAdmin=!error&&admin===true;
      if(isAdmin){clearInterval(poll);poll=null;panel.remove();launcher.remove();return;}
      if(!launcher.isConnected)document.body.append(launcher,panel);
      launcher.hidden=false;
      await refresh();
      if(!poll)poll=setInterval(()=>{if(session&&!panel.hidden)refresh();},12000);
    }
    launcher.addEventListener("click",async()=>{panel.hidden=!panel.hidden;launcher.setAttribute("aria-expanded",String(!panel.hidden));if(!panel.hidden){await refresh();reply.elements.body.focus();}});
    $(".thunder-chat-close").addEventListener("click",()=>{panel.hidden=true;launcher.setAttribute("aria-expanded","false");});
    reply.addEventListener("submit",async e=>{
      e.preventDefault();if(busy||!session)return;
      const field=reply.elements.body,body=field.value.trim();if(!body)return;
      busy=true;const button=reply.querySelector("button");button.disabled=true;
      const {error}=await client.rpc("send_contact_chat_message",{p_body:body});
      busy=false;button.disabled=false;
      if(error){console.error("Chat send failed",error);setStatus("Message not sent. Please try again.");return;}
      field.value="";setStatus("");await refresh();
    });
    syncAccess();
    client?.auth?.onAuthStateChange(()=>setTimeout(syncAccess,0));
  })();

  const hero = document.getElementById("hero");
  const bolt = document.getElementById("bolt");
  if (!hero || !bolt) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let frame = 0;
  let pointer = null;

  hero.addEventListener("pointermove", (event) => {
    if (reduceMotion) return;
    pointer = { x: event.clientX, y: event.clientY };
    if (frame) return;

    frame = requestAnimationFrame(() => {
      const bounds = hero.getBoundingClientRect();
      const x = pointer.x - bounds.left;
      const y = pointer.y - bounds.top;

      hero.style.setProperty("--mx", x + "px");
      hero.style.setProperty("--my", y + "px");
      bolt.style.setProperty("--bx", ((x / bounds.width - .5) * -26) + "px");
      bolt.style.setProperty("--by", ((y / bounds.height - .5) * -18) + "px");
      frame = 0;
    });
  });

  const strike = bolt.firstElementChild;
  const flash = document.getElementById("flash");
  if (!strike || !flash) return;

  hero.addEventListener("click", (event) => {
    if (event.target.closest("a, button")) return;
    if (typeof strike.animate === "function") {
      strike.animate([
        { opacity: 0, transform: "translateY(-60px) scale(.95)" },
        { opacity: 1, offset: .3 },
        { opacity: .35, offset: .45 },
        { opacity: 1, offset: .6 },
        { opacity: 1, transform: "none" }
      ], { duration: 800, easing: "cubic-bezier(.2,.9,.2,1)" });
    }
    if (typeof flash.animate === "function") {
      flash.animate([
        { opacity: reduceMotion ? .15 : .5 },
        { opacity: 0 }
      ], { duration: reduceMotion ? 120 : 450 });
    }
  });
})();
