const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;

/* ---------- scroll progress + back to top ---------- */
const prog = $("#prog"), up = $("#up");
addEventListener("scroll", () => {
  const h = document.documentElement, max = h.scrollHeight - h.clientHeight;
  prog.style.transform = "scaleX(" + (max > 0 ? h.scrollTop / max : 0) + ")";
  up.classList.toggle("on", h.scrollTop > 600);
}, { passive: true });
up.onclick = () => scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });

/* ---------- reveal on scroll ---------- */
let io=null;
if("IntersectionObserver" in window){
  io=new IntersectionObserver(es=>es.forEach(x=>{
    if(x.isIntersecting){x.target.classList.add("in");io.unobserve(x.target);}
  }),{threshold:.12});
}
function observeReveal(root=document){
  root.querySelectorAll(".card,.step,figure,details").forEach(el=>{
    if(el.classList.contains("rv"))return;
    el.classList.add("rv");
    if(io)io.observe(el);else el.classList.add("in");
  });
}
observeReveal();
addEventListener("projects:rendered",()=>observeReveal());
addEventListener("services:rendered",()=>observeReveal());

/* ---------- card spotlight ---------- */
document.addEventListener("pointermove",e=>{
  const c=e.target.closest(".card");if(!c)return;
  const r=c.getBoundingClientRect();
  c.style.setProperty("--x",(e.clientX-r.left)+"px");
  c.style.setProperty("--y",(e.clientY-r.top)+"px");
},{passive:true});

/* ---------- lightbox ---------- */
const lb = $("#lb"), lbi = lb.firstElementChild;
document.addEventListener("click",e=>{
  const i=e.target.closest("figure img");if(!i)return;
  lbi.src=i.currentSrc||i.src;lbi.alt=i.alt;lb.classList.add("on");
});
lb.onclick=()=>lb.classList.remove("on");
addEventListener("keydown", e => { if (e.key === "Escape") lb.classList.remove("on"); });

/* ---------- FAQ: one open at a time ---------- */
$$("details").forEach(d => d.addEventListener("toggle", () => {
  if (d.open) $$("details").forEach(o => { if (o !== d) o.open = false; });
}));

/* ---------- contact: service-specific form ---------- */
const form = $("#f");
if (form) {
  const STYLE = ["Bold", "Clean", "Premium", "Minimal"];
  // s = dropdown, t = text, r = pick one, c = pick several
  const FIELDS = {
    "Graphic design": [
      ["Design type", "s", ["Social media design", "Advertisement / offer", "Flyer", "Poster", "Announcement", "Other"]],
      ["Number of designs", "t"],
      ["Platform / format", "s", ["Instagram post", "Instagram story", "Facebook", "LinkedIn", "Print", "Custom size", "Not sure yet"]],
      ["Main goal", "r", ["Launch", "Promote", "Announce", "Brand content"]],
      ["Preferred style", "r", STYLE],
      ["What do you already have?", "c", ["Logo", "Brand colors", "Text / copy"]]],
    "Presentation design": [
      ["Presentation type", "s", ["Business presentation", "Pitch deck", "Academic presentation", "Company profile", "Sales presentation", "Other"]],
      ["Approx. number of slides", "t"],
      ["Preferred format", "s", ["PowerPoint", "Google Slides", "PDF", "PowerPoint + PDF", "Not sure yet"]],
      ["Who will see it?", "s", ["Clients", "Investors", "Students / teachers", "Internal team", "General audience", "Other"]],
      ["Main goal", "r", ["Pitch", "Explain", "Sell", "Present"]],
      ["Preferred style", "r", STYLE],
      ["Is your content ready?", "r", ["Ready", "Partly ready", "Need help"]],
      ["What do you already have?", "c", ["Logo", "Brand colors", "Images / assets"]]],
    "Website development": [
      ["Website type", "s", ["Business website", "Portfolio website", "Landing page", "Restaurant website", "Personal brand website", "Other"]],
      ["Approx. number of pages", "t"],
      ["Main goal", "r", ["Get leads", "Showcase", "Sell", "Inform"]],
      ["Preferred style", "r", STYLE],
      ["Features you may need", "c", ["Contact form", "Gallery", "Booking", "Menu / services", "Other"]],
      ["Is your website content ready?", "r", ["Ready", "Partly ready", "Not ready"]],
      ["What do you already have?", "c", ["Logo", "Brand colors", "Images / content"]],
      ["Domain & hosting", "r", ["Have both", "Have one", "Need help"]]]
  };


  // Reuse the customer's saved account information in the project form.
  (async()=>{
    const client=window.sb;if(!client)return;
    const {data:{session}}=await client.auth.getSession();if(!session)return;
    const {data:p}=await client.from("customer_profiles").select("full_name,phone,company,email").eq("user_id",session.user.id).maybeSingle();
    const fill=(name,value)=>{const field=form.querySelector('[name="'+name+'"]');if(field&&value&&!field.value)field.value=value};
    fill("Name",p?.full_name||session.user.user_metadata?.full_name||"");
    fill("Email",p?.email||session.user.email||"");
    fill("Phone",p?.phone||"");
    fill("Brand",p?.company||"");
  })();

  const svc = $("#svc"), extra = $("#extra");
  const render = () => {
    if (!svc.value) { extra.innerHTML = ""; return; }
    const questions = FIELDS[svc.value] || [
      ["What do you need?", "t"],
      ["Main goal", "r", ["Promote", "Inform", "Sell", "Build a brand", "Other"]],
      ["Preferred style", "r", STYLE],
      ["Do you have references or materials?", "t"]
    ];
    extra.innerHTML = questions.map(([n, t, o]) => {
      if (t === "t") return `<label class="f">${n}<input type="text" name="${n}"></label>`;
      if (t === "s") return `<label class="f">${n}<select name="${n}"><option value="">Choose</option>${o.map(x => `<option>${x}</option>`).join("")}</select></label>`;
      const type = t === "r" ? "radio" : "checkbox";
      return `<fieldset><legend>${n}</legend><div class="chips">${o.map(x => `<label class="chip"><input type="${type}" name="${n}" value="${x}"><span>${x}</span></label>`).join("")}</div></fieldset>`;
    }).join("");
  };
  svc.addEventListener("change", render);

  // contact.html?service=Graphic%20design preselects the service
  const pre = new URLSearchParams(location.search).get("service");
  if (pre && FIELDS[pre]) { svc.value = pre; render(); }

  const confirmation = $("#confirmation");
  const closeConfirmation = () => { confirmation.classList.remove("open"); confirmation.hidden = true; document.body.style.overflow = ""; };
  $("#confirmation-close").addEventListener("click", closeConfirmation);
  $("#confirmation-done").addEventListener("click", () => { closeConfirmation(); location.href = window.Thunder.route(""); });
  confirmation.addEventListener("click", e => { if (e.target === confirmation) closeConfirmation(); });
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const client = window.sb;
    if (!client) { $("#msg").textContent = "Account service is unavailable. Refresh and try again."; return; }
    const { data: { session } } = await client.auth.getSession();
    if (!session) { location.href = window.Thunder.route("auth/?next=order%2F"); return; }
    const grouped = {};
    new FormData(form).forEach((v, k) => { if (v) (grouped[k] = grouped[k] || []).push(v); });
    const service = (grouped.Service || ["Custom project"])[0];
    const selectedService = svc.options[svc.selectedIndex];
    const serviceId = selectedService && selectedService.dataset.serviceId || null;
    const title = service + (grouped.Brand && grouped.Brand[0] ? " - " + grouped.Brand[0] : "");
    const description = Object.entries(grouped).map(([k, v]) => k + ": " + [...new Set(v.map(x => String(x).trim()).filter(Boolean))].join(", ")).filter(line => line.split(": ").slice(1).join(": ").trim()).join("\n");
    const budget = (grouped.Budget || [""])[0] || null;
    const submit = form.querySelector("button[type=submit]");
    submit.disabled = true; $("#msg").textContent = "Sending your request...";
    const { data, error } = await client.from("orders").insert({
      customer_id: session.user.id, order_type: "custom", service_id: serviceId, title, description,
      customer_budget: budget, status: "pending_review", payment_status: "unpaid"
    }).select("id,order_number").single();
    submit.disabled = false;
    if (error) { $("#msg").textContent = "Unable to send the request. Please try again."; return; }
    form.reset(); extra.innerHTML = "";
    $("#msg").textContent = "Request sent successfully.";
    $("#confirmation-reference").textContent = data.order_number || "Saved";
    const ordersLink = confirmation.querySelector(".confirmation-actions a");
    if (ordersLink && data.id) ordersLink.href = window.Thunder.route("account/?view=orders&order=" + encodeURIComponent(data.id));
    confirmation.hidden = false;
    confirmation.classList.add("open");
    document.body.style.overflow = "hidden";
    $("#confirmation-close").focus();
  });
}
