(function () {
  const list = document.querySelector("#all-reviews-list");
  if (!list || !window.sb) return;
  const esc = window.Thunder.escapeHtml;
  async function load() {
    const feature = await window.sb.from("site_features").select("enabled")
      .eq("feature_key", "reviews_visible").maybeSingle();
    if (feature.error || feature.data?.enabled !== true) {
      list.innerHTML = '<p class="msg">Reviews are not available right now.</p>';
      return;
    }
    const { data, error } = await window.sb.from("reviews")
      .select("id,display_name,rating,title,body,created_at")
      .order("created_at", { ascending: false }).limit(100);
    if (error) {
      list.innerHTML = '<p class="msg err">Could not load reviews. Please try again.</p>';
      return;
    }
    list.innerHTML = (data || []).map(r =>
      '<article class="review-public-card"><div class="review-stars" aria-label="' + r.rating +
      ' out of 5 stars">' + "★".repeat(r.rating) + "☆".repeat(5-r.rating) +
      '</div><h3>' + esc(r.title) + '</h3><p>' + esc(r.body) +
      '</p><div class="review-public-meta"><b>' + esc(r.display_name) +
      '</b><time datetime="' + esc(r.created_at) + '">' +
      new Date(r.created_at).toLocaleDateString() + '</time></div></article>'
    ).join("") || '<p class="msg">No reviews yet.</p>';
  }
  load();
})();
