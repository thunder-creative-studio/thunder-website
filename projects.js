/* Portfolio content is managed from Portfolio Admin.
   No demo or placeholder projects are shown on the public website. */
(function () {
  const cfg = window.SITE_CONFIG || {};
  const esc = s => String(s ?? "").replace(/[&<>\"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const card = p => `<figure><div class="im"><img loading="lazy" src="${esc(String(p.image_url).replace(/ /g, "%20"))}" alt="${esc(p.name)} - ${esc(p.info)}"></div><figcaption><b>${esc(p.name)}${p.real ? ' <span class="badge">⚡ Real</span>' : ""}</b>${esc(p.info)} · ${p.real ? "Real project" : "Concept"}</figcaption></figure>`;

  const fill = (selector, list) => {
    const box = document.querySelector(selector);
    if (!box) return;
    const section = box.closest("[data-section]");
    if (section) section.hidden = !list.length;
    box.innerHTML = list.map(card).join("");
  };

  function render(rows) {
    const sorted = (rows || []).slice().sort((a, b) => (Number(b.real) - Number(a.real)) || (Number(a.sort || 0) - Number(b.sort || 0)));
    const empty = document.getElementById("portfolio-empty");
    if (empty) empty.hidden = sorted.length > 0;
    fill("#home-work", sorted.slice(0, 3));
    fill("#real-work", sorted.filter(p => p.real));
    fill("#concept-design", sorted.filter(p => !p.real && p.type === "design"));
    fill("#concept-web", sorted.filter(p => !p.real && p.type === "web"));
    dispatchEvent(new Event("projects:rendered"));
  }

  if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) { render([]); return; }
  fetch(cfg.SUPABASE_URL + "/rest/v1/projects?select=name,info,image_url,type,real,sort&order=sort.asc,created_at.desc", {
    headers: { apikey: cfg.SUPABASE_ANON_KEY, Authorization: "Bearer " + cfg.SUPABASE_ANON_KEY }
  })
    .then(response => { if (!response.ok) throw new Error("Portfolio could not be loaded"); return response.json(); })
    .then(render)
    .catch(() => render([]));
})();
