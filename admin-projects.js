(function () {
  const $ = s => document.querySelector(s);
  const cfg = window.SITE_CONFIG || {};
  if (!cfg.SUPABASE_URL || cfg.SUPABASE_URL.indexOf("YOUR_") === 0) { $("#nocfg").hidden = false; return; }
  const sb = window.sb;
  if (!sb) { $("#nocfg").hidden = false; return; }
  const BUCKET = "project-images";
const esc = window.Thunder.escapeHtml;
  const say = (el, t, c) => { el.textContent = t; el.className = "msg" + (c ? " " + c : ""); };
  let editing = null, rows = [];

  const show = id => ["login", "denied", "panel"].forEach(x => $("#" + x).hidden = x !== id);

  async function gate() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { show("login"); return; }
    const { data, error } = await sb.rpc("is_admin");
    if (error || data !== true) { location.replace(window.Thunder.route("")); return; }
    show("panel"); load();
  }

  $("#login").addEventListener("submit", async e => {
    e.preventDefault();
    say($("#lmsg"), "Signing in...");
    const { error } = await sb.auth.signInWithPassword({ email: $("#em").value.trim(), password: $("#pw").value });
    if (error) return say($("#lmsg"), "Wrong email or password.", "err");
    say($("#lmsg"), ""); $("#pw").value = ""; await gate();
  });
  const signOut = async () => { await sb.auth.signOut(); location.replace(window.Thunder.route("")); };
  sb.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") location.replace(window.Thunder.route(""));
  });
  $("#out1").onclick = signOut; $("#out2").onclick = signOut;

  async function load() {
    const { data, error } = await sb.from("projects").select("*").order("real", { ascending: false }).order("sort").order("created_at", { ascending: false });
    if (error) return say($("#pmsg"), "Could not load projects.", "err");
    rows = data;
    const cats = [...new Set(rows.map(p => (p.category || (p.type === "web" ? "Website" : "Design")).trim()).filter(Boolean))];
    $("#project-categories").innerHTML = cats.map(c => `<option value="${esc(c)}">`).join("");
    const types = [...new Set(["design","web",...rows.map(p=>String(p.type||"").trim()).filter(Boolean)])];
    $("#project-types").innerHTML = types.map(t => `<option value="${esc(t)}">`).join("");
    $("#list").innerHTML = rows.map(p => `<div class="item"><img src="${esc(p.image_url.replace(/ /g, "%20"))}" alt="">
      <div class="t"><b>${esc(p.name)}</b><small>${esc(p.info)} · ${esc(p.category || (p.type === "web" ? "Website" : "Design"))} · ${p.real ? "⚡ Real" : "Concept"}${p.website_url ? " · Website link added" : ""}</small></div>
      <div class="btns"><button class="btn ghost sm" data-a="edit" data-id="${p.id}">Edit</button><button class="btn ghost sm danger" data-a="del" data-id="${p.id}">Delete</button></div></div>`).join("") || '<p class="msg">No projects yet.</p>';
  }

  $("#list").addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    const p = rows.find(r => r.id === b.dataset.id); if (!p) return;
    if (b.dataset.a === "edit") {
      editing = p; $("#project-editor").open = true; $("#ftitle").textContent = "Edit project";
      $("#name").value = p.name; $("#info").value = p.info; $("#website-url").value = p.website_url || ""; $("#type").value = p.type; $("#category").value = p.category || (p.type === "web" ? "Website" : "Design"); $("#real").checked = p.real;
      $("#imgnote").textContent = "(leave empty to keep the current image)";
      $("#prev").src = p.image_url.replace(/ /g, "%20"); $("#prev").hidden = false; $("#cancel").hidden = false;
      scrollTo({ top: 0, behavior: "smooth" });
    } else if (b.dataset.a === "del") {
      if (!(await window.Thunder.adminConfirm("Delete " + p.name + " permanently?", { title: "Delete project", confirmText: "Delete" }))) return;
      const { error } = await sb.from("projects").delete().eq("id", p.id);
      if (error) return say($("#pmsg"), "Delete failed.", "err");
      if (window.ThunderAdminLog) window.ThunderAdminLog("delete","project",p.id,p.name);
      const k = p.image_url.indexOf("/" + BUCKET + "/");
      if (k > -1) sb.storage.from(BUCKET).remove([decodeURIComponent(p.image_url.slice(k + BUCKET.length + 2))]);
      load();
    }
  });

  function reset() {
    editing = null; $("#project-editor").open = false; $("#pf").reset(); $("#real").checked = true; $("#ftitle").textContent = "Add project";
    $("#imgnote").textContent = ""; $("#prev").hidden = true; $("#cancel").hidden = true;
  }
  $("#cancel").onclick = () => { reset(); say($("#pmsg"), ""); };
  $("#file").addEventListener("change", () => {
    const f = $("#file").files[0];
    if (f) { $("#prev").src = URL.createObjectURL(f); $("#prev").hidden = false; }
  });

  // resize + compress to WebP so the site stays fast
  async function compress(file) {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise(r => c.toBlob(r, "image/webp", .85));
  }

  $("#pf").addEventListener("submit", async e => {
    e.preventDefault();
    const file = $("#file").files[0];
    if (!editing && !file) return say($("#pmsg"), "Choose an image.", "err");
    $("#save").disabled = true; say($("#pmsg"), "Saving...");
    try {
      let url = editing ? editing.image_url : null;
      if (file) {
        const blob = await compress(file);
        const ext = blob.type === "image/webp" ? "webp" : "png";
        const path = Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
        const up = await sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
        if (up.error) throw up.error;
        url = sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      }
      const rec = { name: $("#name").value.trim(), info: $("#info").value.trim(), type: $("#type").value, category: $("#category").value.trim(), website_url: $("#website-url").value.trim() || null, real: $("#real").checked, image_url: url };
      const action = editing ? "update" : "create";
      const entityId = editing ? editing.id : "new";
      const r = editing ? await sb.from("projects").update(rec).eq("id", editing.id) : await sb.from("projects").insert(rec);
      if (r.error) throw r.error;
      if (window.ThunderAdminLog) window.ThunderAdminLog(action, "project", entityId, rec.name);
      reset(); say($("#pmsg"), "Saved ✓", "ok"); load();
    } catch (err) {
      say($("#pmsg"), "Failed to save. Are you signed in as admin?", "err");
    }
    $("#save").disabled = false;
  });

  gate();
})();
