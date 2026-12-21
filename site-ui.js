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


  // Floating website chat
  (function(){
    if(location.pathname.startsWith("/admin/")||document.getElementById("thunder-chat-launcher"))return;
    const styleVersion="20261221-livechat";
    const launcher=document.createElement("button");
    launcher.id="thunder-chat-launcher";launcher.type="button";launcher.setAttribute("aria-label","Open chat");launcher.innerHTML='<span class="thunder-chat-launch-icon">✦</span><span>Chat with us</span>';
    const panel=document.createElement("section");panel.id="thunder-chat-panel";panel.className="thunder-chat-panel";panel.hidden=true;panel.setAttribute("aria-label","Website chat");
    panel.innerHTML='<header class="thunder-chat-head"><div><b>Let’s talk</b><small>Continue your conversation here</small></div><button type="button" class="thunder-chat-close" aria-label="Close chat">×</button></header><div class="thunder-chat-content"><div class="thunder-chat-intro">Have a question? Send us a message and continue the conversation here.</div><div class="thunder-chat-thread" id="thunder-chat-thread"></div><form id="thunder-chat-start" class="thunder-chat-form"><label>Your name<input name="name" autocomplete="name" required maxlength="100" placeholder="Your name"></label><label>Email address<input name="email" type="email" autocomplete="email" required maxlength="254" placeholder="you@example.com"></label><label>Subject<input name="subject" required maxlength="120" placeholder="What is this about?"></label><label>Message<textarea name="message" required minlength="2" maxlength="5000" rows="3" placeholder="Type your message..."></textarea></label><button class="btn" type="submit">Start chat</button><p class="thunder-chat-status" role="status"></p></form><form id="thunder-chat-reply" class="thunder-chat-reply" hidden><textarea name="body" required maxlength="5000" rows="2" placeholder="Write a message..."></textarea><button class="btn" type="submit" aria-label="Send message">➤</button></form></div>';
    document.body.append(launcher,panel);
    const $=s=>panel.querySelector(s),start=$("#thunder-chat-start"),reply=$("#thunder-chat-reply"),thread=$("#thunder-chat-thread"),status=panel.querySelector(".thunder-chat-status");
    const key="thunder_live_chat_token_v1";
    let token=localStorage.getItem(key)||"",busy=false;
    const sb=()=>window.sb?.from?window.sb:(window.SITE_CONFIG&&window.supabase?.createClient?(window.sb=window.supabase.createClient(window.SITE_CONFIG.SUPABASE_URL,window.SITE_CONFIG.SUPABASE_ANON_KEY)):null);
    const escape=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    const setStatus=t=>{status.textContent=t;};
    function draw(rows){
      thread.innerHTML=(rows||[]).map(m=>'<div class="thunder-chat-bubble '+(m.sender==="admin"?"staff":"visitor")+'"><small>'+(m.sender==="admin"?"Our team":"You")+'</small><p>'+escape(m.body)+'</p><time>'+new Date(m.created_at).toLocaleString()+'</time></div>').join("");
      thread.scrollTop=thread.scrollHeight;
    }
    async function refresh(){
      if(!token)return;
      const client=sb();if(!client)return;
      const {data,error}=await client.rpc("get_contact_chat",{p_token:token});
      if(error){console.warn("Chat refresh failed",error);return;}
      draw(data||[]);
    }
    async function loadConversation(){
      if(!token){start.hidden=false;reply.hidden=true;thread.innerHTML="";return;}
      const client=sb();if(!client){setStatus("Chat is temporarily unavailable.");return;}
      const {data,error}=await client.rpc("get_contact_chat",{p_token:token});
      if(error){localStorage.removeItem(key);token="";start.hidden=false;reply.hidden=true;setStatus("Start a new conversation.");return;}
      start.hidden=true;reply.hidden=false;draw(data||[]);
    }
    launcher.addEventListener("click",()=>{panel.hidden=!panel.hidden;if(!panel.hidden){loadConversation();launcher.setAttribute("aria-expanded","true");}else launcher.setAttribute("aria-expanded","false");});
    $(".thunder-chat-close").addEventListener("click",()=>{panel.hidden=true;launcher.setAttribute("aria-expanded","false");});
    start.addEventListener("submit",async e=>{
      e.preventDefault();if(busy||!start.reportValidity())return;
      const client=sb();if(!client){setStatus("Chat is unavailable. Please try again later.");return;}
      const f=new FormData(start);const newToken=crypto.randomUUID();
      const record={name:String(f.get("name")).trim(),email:String(f.get("email")).trim().toLowerCase(),subject:String(f.get("subject")).trim(),message:String(f.get("message")).trim(),conversation_token:newToken};
      busy=true;const button=start.querySelector("button[type=submit]");button.disabled=true;button.textContent="Sending...";
      const {error}=await client.from("contact_messages").insert(record);
      busy=false;button.disabled=false;button.textContent="Start chat";
      if(error){console.error("Chat start failed",error);setStatus("Couldn't send your message. Please try again.");return;}
      token=newToken;localStorage.setItem(key,token);setStatus("");await loadConversation();
    });
    reply.addEventListener("submit",async e=>{
      e.preventDefault();if(busy||!reply.reportValidity())return;
      const client=sb();if(!client)return;
      const field=reply.elements.body;const body=field.value.trim();if(!body)return;
      busy=true;const button=reply.querySelector("button");button.disabled=true;
      const {error}=await client.rpc("send_contact_chat_message",{p_token:token,p_body:body});
      busy=false;button.disabled=false;
      if(error){setStatus("Message not sent. Please try again.");return;}
      field.value="";setStatus("");await refresh();
    });
    if(token)setInterval(()=>{if(!panel.hidden)refresh();},12000);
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
