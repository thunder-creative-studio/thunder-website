/* =====================================================================
   PROJECTS — الملف الوحيد اللي بتعدّل فيه علشان تضيف شغل جديد
   ---------------------------------------------------------------------
   لإضافة مشروع جديد:
   1) حط الصورة في فولدر IMAGES (مثلاً IMAGES/CLIENT 1.png)
   2) انسخ سطر من تحت والصقه فوق السطر اللي قبله، وغيّر البيانات:
        name  : اسم المشروع
        info  : وصف قصير (مثلاً "Restaurant campaign")
        image : مسار الصورة
        type  : "design" أو "web"
        real  : true  = شغل حقيقي (بيظهر الأول + بادج REAL)
                false = Concept
   ===================================================================== */
const PROJECTS = [
  // ---- شغل حقيقي (ضيفه هنا) ----
  // { name: "اسم العميل", info: "Restaurant campaign", image: "IMAGES/REAL 1.png", type: "design", real: true },

  // ---- Concepts ----
  { name: "Bella Tavola",     info: "Restaurant campaign", image: "IMAGES/DESIGN 1.png",  type: "design", real: false },
  { name: "Aurelia Motors",   info: "Automotive campaign", image: "IMAGES/DESIGN 2.png",  type: "design", real: false },
  { name: "Roast & Bloom",    info: "Café campaign",       image: "IMAGES/DESIGN 3.png",  type: "design", real: false },
  { name: "Fitness campaign", info: "Fitness promotion",   image: "IMAGES/DESIGN 4.png",  type: "design", real: false },
  { name: "Thunder Burger",   info: "Restaurant website",  image: "IMAGES/WEBSITE 1.png", type: "web",    real: false },
  { name: "Aurelia",          info: "Automotive website",  image: "IMAGES/WEBSITE 2.png", type: "web",    real: false }
];

/* ---------------- من هنا مش محتاج تلمس حاجة ---------------- */
(function () {
  const cfg = window.SITE_CONFIG || {};
  const live = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && cfg.SUPABASE_URL.indexOf("YOUR_") !== 0;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const card = p => `<figure><div class="im"><img loading="lazy" src="${esc(String(p.image).replace(/ /g, "%20"))}" alt="${esc(p.name)} - ${esc(p.info)}"></div>` +
    `<figcaption><b>${esc(p.name)}${p.real ? ' <span class="badge">⚡ Real</span>' : ""}</b>${esc(p.info)} · ${p.real ? "Real project" : "Concept"}</figcaption></figure>`;

  const fill = (sel, list) => {
    const box = document.querySelector(sel);
    if (!box) return;
    const sec = box.closest("[data-section]");
    if (sec) sec.hidden = !list.length;
    box.innerHTML = list.map(card).join("");
  };

  function render(all) {
    // الحقيقي الأول، وجوّه كل مجموعة الترتيب زي ما هو
    const sorted = all.map((p, i) => [p, i]).sort((a, b) => (b[0].real - a[0].real) || (a[1] - b[1])).map(x => x[0]);
    fill("#home-work", sorted.slice(0, 3));
    fill("#real-work", sorted.filter(p => p.real));
    fill("#concept-design", sorted.filter(p => !p.real && p.type === "design"));
    fill("#concept-web", sorted.filter(p => !p.real && p.type === "web"));
    dispatchEvent(new Event("projects:rendered"));
  }

  if (!live) return render(PROJECTS);
  fetch(cfg.SUPABASE_URL + "/rest/v1/projects?select=name,info,image_url,type,real&order=sort.asc,created_at.desc", {
    headers: { apikey: cfg.SUPABASE_ANON_KEY, Authorization: "Bearer " + cfg.SUPABASE_ANON_KEY }
  })
    .then(r => r.ok ? r.json() : Promise.reject())
    .then(rows => render(rows.map(r => ({ name: r.name, info: r.info, image: r.image_url, type: r.type, real: !!r.real }))))
    .catch(() => render(PROJECTS));
})();
