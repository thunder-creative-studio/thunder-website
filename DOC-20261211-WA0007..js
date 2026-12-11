// WhatsApp number with country code, digits only, e.g. "201012345678". Empty = email is used instead.
const WA_NUMBER = "";
const EMAIL = "thunderx.5342@gmail.com";

const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;

/* ---------- WhatsApp button ---------- */
const wa = $("#wa");
if (wa && WA_NUMBER) {
  wa.href = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent("Hi Thunder, I'd like to start a project.");
  wa.style.display = "block";
}

/* ---------- mobile menu ---------- */
const menu = $("#menu"), nl = $(".links");
menu.onclick = () => { const o = nl.classList.toggle("open"); menu.setAttribute("aria-expanded", o); };

/* ---------- scroll progress + back to top ---------- */
const prog = $("#prog"), up = $("#up");
addEventListener("scroll", () => {
  const h = document.documentElement, max = h.scrollHeight - h.clientHeight;
  prog.style.transform = "scaleX(" + (max > 0 ? h.scrollTop / max : 0) + ")";
  up.classList.toggle("on", h.scrollTop > 600);
}, { passive: true });
up.onclick = () => scrollTo({ top: 0, behavior: "smooth" });

/* ---------- reveal on scroll ---------- */
const io = new IntersectionObserver(es => es.forEach(x => {
  if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); }
}), { threshold: .12 });
$$(".card,.step,figure,details").forEach(el => { el.classList.add("rv"); io.observe(el); });

/* ---------- card spotlight ---------- */
$$(".card").forEach(c => c.addEventListener("pointermove", e => {
  const r = c.getBoundingClientRect();
  c.style.setProperty("--x", (e.clientX - r.left) + "px");
  c.style.setProperty("--y", (e.clientY - r.top) + "px");
}));

/* ---------- lightbox ---------- */
const lb = $("#lb"), lbi = lb.firstElementChild;
$$("figure img").forEach(i => {
  i.style.cursor = "zoom-in";
  i.addEventListener("click", () => { lbi.src = i.src; lbi.alt = i.alt; lb.classList.add("on"); });
});
lb.onclick = () => lb.classList.remove("on");
addEventListener("keydown", e => { if (e.key === "Escape") lb.classList.remove("on"); });

/* ---------- FAQ: one open at a time ---------- */
$$("details").forEach(d => d.addEventListener("toggle", () => {
  if (d.open) $$("details").forEach(o => { if (o !== d) o.open = false; });
}));

/* ---------- home: lightning ---------- */
const hero = $("#hero");
if (hero) {
  const bolt = $("#bolt"), bsvg = bolt.firstElementChild, flash = $("#flash");
  hero.addEventListener("pointermove", e => {
    const r = hero.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    hero.style.setProperty("--mx", x + "px");
    hero.style.setProperty("--my", y + "px");
    if (!reduce) {
      bolt.style.setProperty("--bx", ((x / r.width - .5) * -26) + "px");
      bolt.style.setProperty("--by", ((y / r.height - .5) * -18) + "px");
    }
  });
  hero.addEventListener("click", e => {
    if (reduce || e.target.closest("a,button")) return;
    bsvg.style.animation = "none"; bsvg.getBoundingClientRect(); bsvg.style.animation = "";
    flash.classList.remove("on"); flash.getBoundingClientRect(); flash.classList.add("on");
  });
}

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
      ["Features you may need", "c", ["Contact form", "Gallery", "WhatsApp", "Booking", "Menu / services", "Other"]],
      ["Is your website content ready?", "r", ["Ready", "Partly ready", "Not ready"]],
      ["What do you already have?", "c", ["Logo", "Brand colors", "Images / content"]],
      ["Domain & hosting", "r", ["Have both", "Have one", "Need help"]]]
  };

  const svc = $("#svc"), extra = $("#extra");
  const render = () => {
    extra.innerHTML = (FIELDS[svc.value] || []).map(([n, t, o]) => {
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

  form.addEventListener("submit", e => {
    e.preventDefault();
    const grouped = {};
    new FormData(form).forEach((v, k) => { if (v) (grouped[k] = grouped[k] || []).push(v); });
    const text = "New project request\n\n" + Object.entries(grouped).map(([k, v]) => k + ": " + v.join(", ")).join("\n");
    $("#msg").textContent = WA_NUMBER ? "Opening WhatsApp with your request..." : "Opening your email app with your request...";
    if (WA_NUMBER) window.open("https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(text), "_blank");
    else location.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Project request: " + (grouped.Service || [""])[0]) + "&body=" + encodeURIComponent(text);
  });
}
