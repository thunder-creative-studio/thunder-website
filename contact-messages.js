(function(){
  const form=document.querySelector("#contact-message-form");
  if(!form)return;
  const status=document.querySelector("#contact-message-status");
  const submit=form.querySelector('button[type="submit"]');
  const sb=window.sb;
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    if(!sb){status.textContent="Message service is unavailable. Please email us directly.";status.className="contact-message-status error";return;}
    const data=new FormData(form);
    if(String(data.get("company_website")||"").trim())return;
    const record={
      name:String(data.get("name")||"").trim(),
      email:String(data.get("email")||"").trim().toLowerCase(),
      subject:String(data.get("subject")||"").trim(),
      message:String(data.get("message")||"").trim()
    };
    submit.disabled=true;status.textContent="Sending your message...";status.className="contact-message-status";
    const {error}=await sb.from("contact_messages").insert(record);
    submit.disabled=false;
    if(error){status.textContent="We couldn't send your message. Please try again or email us directly.";status.className="contact-message-status error";return;}
    form.reset();status.textContent="Your message has been sent. Thank you!";status.className="contact-message-status success";
  });
})();