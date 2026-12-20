(function () {
  const box = document.querySelector("#reviews-section");
  const list = document.querySelector("#public-reviews");
  if (!box || !list || !window.sb) return;
  const esc = window.Thunder.escapeHtml;
  let rows = [], index = 0;
  const draw = () => {
    if (!rows.length) {
      list.innerHTML = '<p class="msg">No reviews yet. Be the first to share your experience.</p>';
      document.querySelector("#reviews-controls").hidden = true;
      return;
    }
    const r = rows[index];
    list.innerHTML = '<article class="review-public-card"><div class="review-stars" aria-label="' +
      r.rating + ' out of 5 stars">' + "★".repeat(r.rating) + "☆".repeat(5-r.rating) +
      '</div><h3>' + esc(r.title) + '</h3><p>' + esc(r.body) +
      '</p><div class="review-public-meta"><b>' + esc(r.display_name) +
      '</b><time datetime="' + esc(r.created_at) + '">' +
      new Date(r.created_at).toLocaleDateString() + '</time></div></article>';
    const controls = document.querySelector("#reviews-controls");
    controls.hidden = rows.length < 2;
    document.querySelector("#reviews-count").textContent = (index + 1) + " / " + rows.length;
  };
  document.querySelector("#reviews-prev").addEventListener("click", () => {
    index = (index - 1 + rows.length) % rows.length; draw();
  });
  document.querySelector("#reviews-next").addEventListener("click", () => {
    index = (index + 1) % rows.length; draw();
  });
  async function load() {
    try {
      const feature = await window.sb.from("site_features").select("enabled")
        .eq("feature_key", "reviews_visible").maybeSingle();
      if (feature.error || feature.data?.enabled !== true) { box.hidden = true; return; }
      const result = await window.sb.from("reviews")
        .select("id,display_name,rating,title,body,created_at")
        .order("created_at", { ascending: false }).limit(12);
      if (result.error) throw result.error;
      rows = result.data || [];
      box.hidden = false;
      draw();
    } catch (_) { box.hidden = true; }
  }
  load();
})();
