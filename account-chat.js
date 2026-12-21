(function () {
  const sb = window.sb;
  if (!sb || !sb.auth) return;
  if (location.pathname.includes("/admin")) return;

  // Remove any previous chat UI so only the message-only chat remains.
  document.getElementById("thunder-chat-launcher")?.remove();
  document.getElementById("thunder-chat-panel")?.remove();

  const launcher = document.createElement("button");
  launcher.id = "thunder-chat-launcher";
  launcher.type = "button";
  launcher.setAttribute("aria-label", "Open chat");
  launcher.setAttribute("aria-expanded", "false");
  launcher.innerHTML = '<span aria-hidden="true">✦</span><span>Chat</span><i class="thunder-chat-unread" hidden></i>';

  const panel = document.createElement("section");
  panel.id = "thunder-chat-panel";
  panel.className = "thunder-chat-panel";
  panel.hidden = true;
  panel.setAttribute("aria-label", "Chat with Thunder");
  panel.innerHTML = `
    <header class="thunder-chat-head">
      <div><b>Chat with Thunder</b><small>Send us a message</small></div>
      <div class="thunder-chat-head-actions"><button type="button" class="thunder-chat-end">End chat</button><button type="button" class="thunder-chat-close" aria-label="Close chat">×</button></div>
    </header>
    <div class="thunder-chat-content">
      <div class="thunder-chat-thread" id="thunder-chat-thread">
        <p class="thunder-chat-empty">Loading conversation…</p>
      </div>
      <form id="thunder-chat-reply" class="thunder-chat-reply">
        <textarea name="body" required maxlength="5000" rows="2" placeholder="Write a message…" aria-label="Message"></textarea>
        <button class="btn" type="submit" aria-label="Send message">➤</button>
      </form>
      <p class="thunder-chat-status" role="status" aria-live="polite"></p>
    </div>`;

  const $ = (selector) => panel.querySelector(selector);
  const thread = $("#thunder-chat-thread");
  const form = $("#thunder-chat-reply");
  const status = $(".thunder-chat-status");
  let session = null;
  let poll = null;
  let liveChannel = null;
  let liveUserId = null;
  let liveTimer = null;
  let sending = false;
  let chatEnded = false;
  let chatBanned = false;
  let chatBanReason = "";\n  let siteBanned = false;
  const unreadDot = launcher.querySelector(".thunder-chat-unread");
  const seenKey = () => "thunder-chat-seen-" + (session?.user?.id || "guest");
  function updateUnread(lastAdminAt) {
    const seen = localStorage.getItem(seenKey()) || "";
    const unread = !!lastAdminAt && (!seen || new Date(lastAdminAt).getTime() > new Date(seen).getTime());
    unreadDot.hidden = !unread || !panel.hidden;
  }

  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));

  function render(messages) {
    if (!messages || !messages.length) {
      thread.innerHTML = '<p class="thunder-chat-empty">No messages yet. Send us a message to start chatting.</p>';
      return;
    }
    thread.innerHTML = messages.map((m) => `
      <div class="thunder-chat-bubble ${m.sender === "admin" ? "staff" : "visitor"}">
        <small>${m.sender === "admin" ? "Thunder team" : "You"}</small>
        <p>${escapeHtml(m.body)}</p>
        <time>${new Date(m.created_at).toLocaleString()}</time>
      </div>`).join("");
    requestAnimationFrame(() => { thread.scrollTop = thread.scrollHeight; });
  }

  async function refresh() {
    if (!session) return;
    const { data, error } = await sb.rpc("get_contact_chat");
    if (error) {
      console.error("Chat load error:", error);
      status.textContent = "Couldn't load messages. Please try again.";
      return;
    }
    status.textContent = "";
    render(data || []);
    const banResult = await sb.rpc("get_my_chat_ban");
    const ban = banResult.data?.[0] || null;
    const accessResult = await sb.rpc("get_my_customer_access_ban");
    const accessBan = accessResult.data || {};
    const activeAccessBan = !!accessBan.scope && (!accessBan.expires_at || new Date(accessBan.expires_at) > new Date());
    siteBanned = activeAccessBan && accessBan.scope === "site";
    chatBanned = !!ban?.is_banned || (activeAccessBan && ["chat","site"].includes(accessBan.scope));
    chatBanReason = accessBan.reason || ban?.reason || "";
    const stateResult = await sb.rpc("get_contact_chat_state");
    const state = stateResult.data?.[0] || null;
    chatEnded = state?.status === "archived";
    const endButton = $(".thunder-chat-end");
    if(endButton){endButton.disabled=chatEnded;endButton.textContent=chatEnded?"Chat ended":"End chat";}
    form.hidden = false;
    const messageField=form.elements.body;
    const sendButton=form.querySelector('button[type="submit"]');
    if(chatBanned){
      status.textContent = (siteBanned?"Website access is restricted. ":"Chat access is restricted. ")+(chatBanReason?" "+chatBanReason:" Please contact support.");
      messageField.placeholder="Chat access restricted";
      sendButton.disabled=true;messageField.disabled=true;
    }else{
      messageField.disabled=false;sendButton.disabled=false;
      if(chatEnded){status.textContent = "This chat has ended. Send a message to start a new conversation.";messageField.placeholder="Write a message to start a new chat…";sendButton.textContent="↻";sendButton.setAttribute("aria-label","Start new chat");}
      else{messageField.placeholder="Write a message…";sendButton.textContent="➤";sendButton.setAttribute("aria-label","Send message");}
    }
    if(!panel.hidden && state?.last_admin_at) localStorage.setItem(seenKey(),state.last_admin_at);
    updateUnread(state?.last_admin_at);
  }

  async function checkAccess() {
    const { data: { session: current } } = await sb.auth.getSession();
    session = current;
    if (!session) {
      clearInterval(poll);poll=null;
      if(liveChannel){sb.removeChannel(liveChannel);liveChannel=null;liveUserId=null;}
      launcher.remove();panel.remove();return;
    }
    const { data: isAdmin, error } = await sb.rpc("is_admin");
    if (!error && isAdmin === true) {
      clearInterval(poll);poll=null;
      if(liveChannel){sb.removeChannel(liveChannel);liveChannel=null;liveUserId=null;}
      launcher.remove();panel.remove();return;
    }
    if (!launcher.isConnected) document.body.append(launcher, panel);
    if(!liveChannel || liveUserId!==session.user.id){
      if(liveChannel)sb.removeChannel(liveChannel);
      liveUserId=session.user.id;
      liveChannel=sb.channel("customer-chat-live-"+liveUserId)
        .on("postgres_changes",{event:"*",schema:"public",table:"contact_messages",filter:"user_id=eq."+liveUserId},()=>{
          clearTimeout(liveTimer);
          liveTimer=setTimeout(()=>{if(session)refresh();},50);
        })
        // Admin replies are stored in a separate table. The customer SELECT
        // policy limits these events to replies belonging to this account.
        .on("postgres_changes",{event:"INSERT",schema:"public",table:"contact_message_replies"},()=>{
          clearTimeout(liveTimer);
          liveTimer=setTimeout(()=>{if(session)refresh();},80);
        })
        .on("postgres_changes",{event:"*",schema:"public",table:"customer_access_bans",filter:"user_id=eq."+liveUserId},()=>{\n          clearTimeout(liveTimer);\n          liveTimer=setTimeout(()=>{if(session)refresh();},50);\n        })\n        .on("postgres_changes",{event:"*",schema:"public",table:"customer_chat_bans",filter:"user_id=eq."+liveUserId},()=>{
          clearTimeout(liveTimer);
          liveTimer=setTimeout(()=>{if(session)refresh();},50);
        })
        .subscribe((status,error)=>{
          if(status==="CHANNEL_ERROR"||status==="TIMED_OUT")console.warn("Customer chat realtime:",status,error||"");
        });
    }
    await refresh();
    if (!poll) poll = setInterval(() => { if (session) refresh(); }, 5000);
  }

  launcher.addEventListener("click", async () => {
    panel.hidden = !panel.hidden;
    launcher.setAttribute("aria-expanded", String(!panel.hidden));
    if (!panel.hidden) {
      await refresh();
      if(!chatEnded) form.elements.body.focus();
    }
  });
  $(".thunder-chat-close").addEventListener("click", () => {
    panel.hidden = true;
    launcher.setAttribute("aria-expanded", "false");
  });
  $(".thunder-chat-end").addEventListener("click", async () => {
    if(chatEnded)return;
    if(!confirm("End this conversation? You can reopen it later by sending a new message."))return;
    const {error}=await sb.rpc("end_contact_chat");
    if(error){status.textContent="Couldn\'t end this chat. Please try again.";return;}
    await refresh();
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!session || sending || chatBanned) return;
    const field = form.elements.body;
    const body = field.value.trim();
    if (!body) return;
    sending = true;
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    const { error } = await sb.rpc("send_contact_chat_message", { p_body: body });
    sending = false;
    button.disabled = false;
    if (error) {
      console.error("Chat send error:", error);
      status.textContent = "Message wasn't sent. Please try again.";
      return;
    }
    field.value = "";
    status.textContent = "";
    await refresh();
  });

  checkAccess();
  sb.auth.onAuthStateChange(() => setTimeout(checkAccess, 0));
})();