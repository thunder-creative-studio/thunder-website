(function(){
  const form=document.querySelector("#contact-message-form");
  if(!form)return;
  const status=document.querySelector("#contact-message-status");
  const submit=form.querySelector('button[type="submit"]');

  function getClient(){
    if(window.sb?.from)return window.sb;
    const config=window.SITE_CONFIG;
    const sdk=window.supabase;
    if(config?.SUPABASE_URL&&config?.SUPABASE_ANON_KEY&&sdk?.createClient){
      window.sb=sdk.createClient(config.SUPABASE_URL,config.SUPABASE_ANON_KEY);
      return window.sb;
    }
    return null;
  }
  function showFallback(message){
    status.className="contact-message-status error";
    status.textContent=message+" You can email us directly at ";
    const link=document.createElement("a");
    link.href="mailto:thunderx.5342@gmail.com";
    link.textContent="thunderx.5342@gmail.com";
    link.style.color="var(--bolt)";
    link.style.textDecoration="underline";
    status.append(link);
  }

  form.addEventListener("submit",async event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    const data=new FormData(form);
    if(String(data.get("company_website")||"").trim())return;
    const record={
      name:String(data.get("name")||"").trim(),
      email:String(data.get("email")||"").trim().toLowerCase(),
      subject:String(data.get("subject")||"").trim(),
      message:String(data.get("message")||"").trim()
    };
    const sb=getClient();
    if(!sb){showFallback("The message form couldn't connect.");return;}
    submit.disabled=true;
    submit.textContent="Sending...";
    status.textContent="Sending your message...";
    status.className="contact-message-status";
    try{
      const {error}=await sb.from("contact_messages").insert(record);
      if(error)throw error;
      form.reset();
      status.textContent="Your message has been sent successfully. Thank you!";
      status.className="contact-message-status success";
    }catch(error){
      console.error("Contact message submission failed:",error);
      showFallback("We couldn't send your message right now.");
    }finally{
      submit.disabled=false;
      submit.textContent="Send message";
    }
  });
})();