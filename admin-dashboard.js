(function () {
  const $ = selector => document.querySelector(selector);
  const sb = window.sb;
  if (!sb || !$("#overview-panel")) return;
  const esc = window.Thunder.escapeHtml;
  let loading = false;

  const money = value => new Intl.NumberFormat("en-EG", {
    style: "currency", currency: "EGP", maximumFractionDigits: 0
  }).format(Number(value) || 0);
  const date = value => value ? new Date(value).toLocaleDateString() : "—";
  const empty = text => '<p class="dashboard-empty">' + text + '</p>';

  function drawMonths(orders) {
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ key: d.getFullYear() + "-" + d.getMonth(),
        label: d.toLocaleDateString("en", { month: "short" }), value: 0 });
    }
    orders.forEach(order => {
      const d = new Date(order.created_at);
      const month = months.find(m => m.key === d.getFullYear() + "-" + d.getMonth());
      if (month) month.value++;
    });
    const max = Math.max(1, ...months.map(m => m.value));
    $("#dash-month-chart").innerHTML = months.map(m =>
      '<div class="dashboard-month"><div class="dashboard-month-track"><span style="height:' +
      Math.max(5, m.value / max * 100) + '%"></span></div><b>' + m.value +
      '</b><small>' + m.label + '</small></div>').join("");
  }

  function drawStatuses(orders) {
    const counts = {};
    orders.forEach(o => { const key = (o.status || "unknown").replaceAll("_", " "); counts[key] = (counts[key] || 0) + 1; });
    const entries = Object.entries(counts).sort((a,b) => b[1] - a[1]);
    const max = Math.max(1, ...entries.map(x => x[1]));
    $("#dash-status-chart").innerHTML = entries.map(([label, value]) =>
      '<div class="dashboard-bar-row"><div><span>' + esc(label) + '</span><b>' + value +
      '</b></div><i><span style="width:' + (value / max * 100) + '%"></span></i></div>'
    ).join("") || empty("No order data yet.");
  }

  async function load() {
    if (loading) return;
    loading = true;
    $("#dash-message").textContent = "Updating dashboard...";
    try {
      const [ordersResult, orderCount, customerCount, projectsResult, projectCount,
        realCount, reviewsResult, reviewCount, paidResult, customersResult] = await Promise.all([
        sb.from("orders").select("id,order_number,title,status,total_amount,payment_status,created_at,customer_id").order("created_at", { ascending: false }).limit(1000),
        sb.from("orders").select("id", { count: "exact", head: true }),
        sb.from("customer_profiles").select("user_id", { count: "exact", head: true }),
        sb.from("projects").select("id,name,image_url,real,created_at").order("created_at", { ascending: false }).limit(5),
        sb.from("projects").select("id", { count: "exact", head: true }),
        sb.from("projects").select("id", { count: "exact", head: true }).eq("real", true),
        sb.from("reviews").select("id,display_name,title,rating,created_at").order("created_at", { ascending: false }).limit(4),
        sb.from("reviews").select("id", { count: "exact", head: true }),
        sb.from("orders").select("total_amount").eq("payment_status", "paid"),
        sb.from("customer_profiles").select("user_id,full_name,email,created_at").order("created_at", { ascending: false }).limit(4)
      ]);
      const failed = [ordersResult, orderCount, customerCount, projectsResult, projectCount, realCount, reviewsResult, reviewCount, paidResult, customersResult].find(r => r.error);
      if (failed) throw failed.error;
      const orders = ordersResult.data || [];
      const projects = projectsResult.data || [];
      const reviews = reviewsResult.data || [];
      const customers = customersResult.data || [];
      const revenue = (paidResult.data || []).reduce((sum, row) => sum + Number(row.total_amount || 0), 0);
      $("#dash-orders").textContent = orderCount.count ?? orders.length;
      const attention = orders.filter(o => ["pending_review","quoted","awaiting_payment","payment_pending"].includes(o.status)).length;\n      $("#dash-order-note").textContent = attention + " awaiting action";\n      $("#dash-alert-count").textContent = attention + (attention===1?" order":" orders");
      $("#dash-customers").textContent = customerCount.count ?? "—";
      $("#dash-projects").textContent = projectCount.count ?? projects.length;
      $("#dash-project-note").textContent = (realCount.count ?? 0) + " real · " + Math.max(0, (projectCount.count || 0) - (realCount.count || 0)) + " concepts";
      $("#dash-revenue").textContent = money(revenue);
      drawMonths(orders);
      drawStatuses(orders);

      $("#dash-recent-orders").innerHTML = orders.slice(0,4).map(o =>
        '<div class="dashboard-row"><div class="dashboard-row-main"><b>' + esc(o.order_number || "Order") +
        ' · ' + esc(o.title || "Project request") + '</b><small>' + esc((o.status || "").replaceAll("_"," ")) +
        ' · ' + date(o.created_at) + '</small></div><span class="dashboard-pill">' +
        esc(o.payment_status || "unpaid") + '</span></div>'
      ).join("") || empty("No orders have been received yet.");

      $("#dash-recent-projects").innerHTML = projects.map(p =>
        '<div class="dashboard-row"><img class="dashboard-thumb" src="' + esc(p.image_url || "") +
        '" alt=""><div class="dashboard-row-main"><b>' + esc(p.name) + '</b><small>' +
        (p.real ? "Real project" : "Concept") + ' · ' + date(p.created_at) + '</small></div></div>'
      ).join("") || empty("No projects have been added yet.");

      $("#dash-recent-customers").innerHTML = customers.map(customer =>
        '<div class="dashboard-row"><div class="dashboard-row-main"><b>' + esc(customer.full_name || "New customer") +
        '</b><small>' + esc(customer.email || "Email not provided") + ' · ' + date(customer.created_at) + '</small></div></div>'
      ).join("") || empty("No customer profiles yet.");

      $("#dash-recent-reviews").innerHTML = reviews.map(r =>
        '<div class="dashboard-row"><div class="dashboard-row-main"><b>' + esc(r.title) +
        '</b><small>' + esc(r.display_name) + ' · ' + "★".repeat(r.rating) +
        "☆".repeat(5-r.rating) + ' · ' + date(r.created_at) + '</small></div></div>'
      ).join("") || empty("No customer reviews yet.");
      $("#dash-message").textContent = (reviewCount.count || 0) + " customer reviews · Live data from your website.";
    } catch (error) {
      $("#dash-message").textContent = "Some dashboard data could not be loaded. Check the relevant admin permissions.";
    } finally {
      loading = false;
    }
  }

  window.addEventListener("admin:dashboard", load);
  sb.auth.getSession().then(({ data }) => {
    if (data.session) sb.rpc("is_admin").then(({ data: allowed }) => { if (allowed === true) load(); });
  });
})();
