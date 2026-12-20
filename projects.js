/* Thunder portfolio: centered cards, category filters and project details. */
(function () {
  const sb = window.sb;
  const esc = window.Thunder.escapeHtml;
  let projectsById = new Map();

  const safeUrl = value => {
    try { const u = new URL(String(value || "").trim()); return ["http:","https:"].includes(u.protocol) ? u.href : ""; }
    catch (_) { return ""; }
  };
  const card = p => {
    const id = esc(String(p.id || ""));
    return '<figure class="project-card" role="button" tabindex="0" data-project-id="' + id + '" aria-label="View details for ' + esc(p.name) + '">' +
      '<div class="im"><img loading="lazy" src="' + esc(String(p.image_url || "").replace(/ /g, "%20")) + '" alt="' + esc(p.name) + ' - ' + esc(p.info || "") + '">' +
      '<span class="project-label ' + (p.real ? "real" : "concept") + '">' + (p.real ? "REAL PROJECT" : "CONCEPT") + '</span></div>' +
      '<figcaption><b>' + esc(p.name) + '</b><span>' + esc(p.info || "") + '</span><small class="project-open-hint">View project details ↗</small></figcaption></figure>';
  };

  function ensureModal() {
    if (document.querySelector("#project-detail-modal")) return;
    const modal = document.createElement("div");
    modal.id = "project-detail-modal";
    modal.className = "project-detail-modal";
    modal.hidden = true;
    modal.innerHTML = '<div class="project-modal-backdrop" data-close-project></div><section class="project-modal-card" role="dialog" aria-modal="true" aria-labelledby="project-modal-title">' +
      '<button class="project-modal-close" type="button" aria-label="Close project details" data-close-project>×</button>' +
      '<img class="project-modal-image" id="project-modal-image" alt=""><div class="project-modal-copy">' +
      '<p class="tag" id="project-modal-category">Selected work</p><h2 id="project-modal-title"></h2>' +
      '<p id="project-modal-description"></p><a class="btn project-modal-link" id="project-modal-link" target="_blank" rel="noopener noreferrer" hidden>Open website ↗</a></div></section>';
    document.body.appendChild(modal);
    modal.addEventListener("click", e => { if (e.target.closest("[data-close-project]")) closeModal(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });
  }
  function openModal(p) {
    if (!p) return;
    ensureModal();
    const modal = document.querySelector("#project-detail-modal");
    const image = document.querySelector("#project-modal-image");
    image.src = p.image_url || ""; image.alt = p.name || "Project";
    document.querySelector("#project-modal-category").textContent = p.category || (p.type === "web" ? "Website" : "Selected work");
    document.querySelector("#project-modal-title").textContent = p.name || "Project";
    document.querySelector("#project-modal-description").textContent = p.info || "A selected project by Thunder Creative Studio.";
    const link = document.querySelector("#project-modal-link");
    const url = safeUrl(p.website_url);
    link.hidden = !url;
    if (url) link.href = url; else link.removeAttribute("href");
    modal.hidden = false; document.body.classList.add("project-modal-open");
    modal.querySelector(".project-modal-close").focus();
  }
  function closeModal() {
    const modal = document.querySelector("#project-detail-modal");
    if (!modal || modal.hidden) return;
    modal.hidden = true; document.body.classList.remove("project-modal-open");
  }
  function bindCards(root) {
    if (!root || root.dataset.projectClicks === "1") return;
    root.dataset.projectClicks = "1";
    const activate = e => {
      const figure = e.target.closest(".project-card[data-project-id]");
      if (!figure || !root.contains(figure)) return;
      e.preventDefault(); e.stopPropagation();
      openModal(projectsById.get(figure.dataset.projectId));
    };
    root.addEventListener("click", activate);
    root.addEventListener("keydown", e => {
      if ((e.key === "Enter" || e.key === " ") && e.target.closest(".project-card")) activate(e);
    });
  }

  function fillHome(rows) {
    const box = document.querySelector("#home-work");
    if (!box) return;
    const section = box.closest("[data-section]");
    const controls = document.querySelector("#home-work-controls");
    if (!rows.length) { if (section) section.hidden = true; return; }
    if (section) section.hidden = false;
    const pageSize = 3;
    let page = 0;
    const pageCount = Math.ceil(rows.length / pageSize);
    const draw = () => {
      const index = page * pageSize;
      const visible = rows.slice(index, index + pageSize);
      box.innerHTML = visible.map(card).join("");
      const count = document.querySelector("#home-work-count");
      if (count) {
        const first = index + 1;
        const last = Math.min(index + visible.length, rows.length);
        count.textContent = first + "–" + last + " / " + rows.length;
      }
      if (controls) controls.hidden = pageCount <= 1;
    };
    document.querySelector("#home-work-prev")?.addEventListener("click", () => {
      page = (page - 1 + pageCount) % pageCount;
      draw();
    });
    document.querySelector("#home-work-next")?.addEventListener("click", () => {
      page = (page + 1) % pageCount;
      draw();
    });
    bindCards(box);
    draw();
  }

  function render(rows) {
    const sorted = rows.slice().sort((a, b) =>
      (Number(b.real) - Number(a.real)) || ((a.sort || 0) - (b.sort || 0)));
    projectsById = new Map(sorted.map((p, i) => [String(p.id || "project-" + i), p]));
    sorted.forEach((p, i) => { if (!p.id) p.id = "project-" + i; });
    fillHome(sorted);

    const categories = document.querySelector("#work-categories");
    if (categories) {
      const groups = new Map();
      sorted.forEach(p => {
        const name = (p.category || (p.type === "web" ? "Website" : "Design")).trim() || "Other";
        if (!groups.has(name)) groups.set(name, []);
        groups.get(name).push(p);
      });
      categories.innerHTML = [...groups.entries()].map(([name, items]) =>
        '<section class="work-category" data-work-category="' + esc(name.toLowerCase()) + '"><div class="wrap">' +
        '<div class="work-category-heading"><div><p class="tag">Selected work</p><h2>' + esc(name) + '</h2></div><span>' + items.length + ' project' + (items.length === 1 ? '' : 's') + '</span></div>' +
        '<div class="work-grid">' + items.map(card).join("") + '</div></div></section>').join("");
      const empty = document.querySelector("#empty-work");
      if (empty) empty.hidden = sorted.length > 0;
      const filter = document.querySelector("#work-category-filter");
      if (filter) {
        filter.innerHTML = '<option value="all">All categories</option>' + [...groups.keys()].map(name =>
          '<option value="' + esc(name.toLowerCase()) + '">' + esc(name) + '</option>').join("");
        filter.onchange = () => {
          categories.querySelectorAll(".work-category").forEach(section => {
            section.hidden = filter.value !== "all" && section.dataset.workCategory !== filter.value;
          });
        };
      }
      bindCards(categories);
    }
    dispatchEvent(new Event("projects:rendered"));
  }

  if (!sb) { render([]); return; }
  sb.from("projects").select("id,name,info,image_url,type,category,real,sort,created_at,website_url")
    .order("real", { ascending: false }).order("sort").order("created_at", { ascending: false })
    .then(({ data, error }) => {
      if (error) {
        const empty = document.querySelector("#empty-work"); if (empty) empty.hidden = true;
        const categories = document.querySelector("#work-categories");
        if (categories) categories.innerHTML = '<section class="work-category"><div class="wrap"><p class="msg err">Could not load projects. Please refresh the page.</p></div></section>';
        const home = document.querySelector("#home-work")?.closest("[data-section]"); if (home) home.hidden = true;
        return;
      }
      render(data || []);
    });
})();