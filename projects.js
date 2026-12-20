/* Public project gallery and compact homepage carousel. */
(function () {
  const sb = window.sb;
  const esc = window.Thunder.escapeHtml;
  const card = p => '<figure class="project-card"><div class="im"><img loading="lazy" src="' +
    esc(String(p.image_url || "").replace(/ /g, "%20")) + '" alt="' + esc(p.name) + ' - ' +
    esc(p.info || "") + '"><span class="project-label ' + (p.real ? "real" : "concept") + '">' +
    (p.real ? "REAL PROJECT" : "CONCEPT") + '</span></div><figcaption><b>' + esc(p.name) +
    '</b><span>' + esc(p.info || "") + '</span></figcaption></figure>';

  function fillHome(rows) {
    const box = document.querySelector("#home-work");
    if (!box) return;
    const section = box.closest("[data-section]");
    const controls = document.querySelector("#home-work-controls");
    if (!rows.length) {
      if (section) section.hidden = true;
      return;
    }
    if (section) section.hidden = false;
    let index = 0;
    const draw = () => {
      box.innerHTML = card(rows[index]);
      const count = document.querySelector("#home-work-count");
      if (count) count.textContent = (index + 1) + " / " + rows.length;
      if (controls) controls.hidden = rows.length < 2;
    };
    document.querySelector("#home-work-prev")?.addEventListener("click", () => {
      index = (index - 1 + rows.length) % rows.length; draw();
    });
    document.querySelector("#home-work-next")?.addEventListener("click", () => {
      index = (index + 1) % rows.length; draw();
    });
    draw();
  }

  function render(rows) {
    const sorted = rows.slice().sort((a, b) =>
      (Number(b.real) - Number(a.real)) || ((a.sort || 0) - (b.sort || 0)));
    fillHome(sorted.slice(0, 6));
    const categories = document.querySelector("#work-categories");
    if (categories) {
      const groups = new Map();
      sorted.forEach(p => {
        const name = (p.category || (p.type === "web" ? "Website" : "Design")).trim() || "Other";
        if (!groups.has(name)) groups.set(name, []);
        groups.get(name).push(p);
      });
      categories.innerHTML = [...groups.entries()].map(([name, items]) =>
        '<section class="work-category"><div class="wrap"><p class="tag">Selected work</p><h2>' +
        esc(name) + '</h2><div class="work">' + items.map(card).join("") +
        '</div></div></section>').join("");
      const empty = document.querySelector("#empty-work");
      if (empty) empty.hidden = sorted.length > 0;
    }
    dispatchEvent(new Event("projects:rendered"));
  }

  if (!sb) { render([]); return; }
  sb.from("projects").select("name,info,image_url,type,category,real,sort,created_at")
    .order("real", { ascending: false }).order("sort").order("created_at", { ascending: false })
    .then(({ data, error }) => {
      if (error) {
        const empty = document.querySelector("#empty-work");
        if (empty) empty.hidden = true;
        const categories = document.querySelector("#work-categories");
        if (categories) categories.innerHTML = '<section class="work-category"><div class="wrap"><p class="msg err">Could not load projects. Please refresh the page.</p></div></section>';
        const home = document.querySelector("#home-work")?.closest("[data-section]");
        if (home) home.hidden = true;
        return;
      }
      render(data || []);
    });
})();
