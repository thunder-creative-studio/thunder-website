(function () {
  const $ = s => document.querySelector(s);
  const sb = window.sb;
  if (!sb || !$("#customers-panel")) return;
  const esc = window.Thunder.escapeHtml;
  let customers = [], customerOrders = [], activities = [];
  let isAdmin = false;

  const money = n => new Intl.NumberFormat("en-EG", {style:"currency",currency:"EGP",maximumFractionDigits:0}).format(Number(n)||0);
  const fmtDate = v => v ? new Date(v).toLocaleDateString() : "—";
  const fmtStatus = v => String(v||"").replaceAll("_"," ");
  const say = (el, msg) => { if(el) el.textContent=msg; };

  window.ThunderAdminLog = async function(action, entityType, entityId, summary) {
    try {
      const {data:{session}} = await sb.auth.getSession();
      if (!session) return;
      const {data:allowed} = await sb.rpc("is_admin");
      if (allowed !== true) return;
      await sb.from("admin_activity").insert({
        actor_id: session.user.id,
        actor_email: session.user.email || "",
        action, entity_type: entityType,
        entity_id: entityId == null ? null : String(entityId),
        summary: String(summary || "").slice(0,240)
      });
    } catch (_) {}
  };

  function csv(rows, filename) {
    if (!rows.length) { alert("There is no data to export."); return; }
    const keys = Object.keys(rows[0]);
    const quote = value => '"' + String(value ?? "").replace(/"/g,'""') + '"';
    const body = [keys.map(quote).join(","), ...rows.map(row => keys.map(k=>quote(row[k])).join(","))].join("\r\n");
    const blob = new Blob(["\uFEFF"+body], {type:"text/csv;charset=utf-8"});
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href=url; a.download=filename; a.click(); URL.revokeObjectURL(url);
  }

  async function loadCustomers() {
    $("#customers-list").innerHTML='<p class="msg">Loading customers...</p>';
    const [p,o] = await Promise.all([
      sb.from("customer_profiles").select("user_id,email,full_name,phone,company,address,city,postal_code,created_at").order("created_at",{ascending:false}).limit(5000),
      sb.from("orders").select("id,customer_id,order_number,title,status,total_amount,payment_status,created_at").order("created_at",{ascending:false}).limit(5000)
    ]);
    if(p.error || o.error) { $("#customers-list").innerHTML='<p class="msg err">Could not load customers. Check admin permissions.</p>'; return; }
    customers=p.data||[]; customerOrders=o.data||[];
    renderCustomers();
  }

  function renderCustomers() {
    const term=($("#customer-search").value||"").trim().toLowerCase();
    const list=customers.filter(c=>[c.full_name,c.email,c.phone,c.company].some(v=>String(v||"").toLowerCase().includes(term)));
    $("#customer-count").textContent=list.length+" customers";
    $("#customers-list").innerHTML=list.map(c=>{
      const os=customerOrders.filter(o=>o.customer_id===c.user_id);
      const paid=os.filter(o=>o.payment_status==="paid").reduce((s,o)=>s+Number(o.total_amount||0),0);
      return '<details class="customer-row" data-customer-id="'+esc(c.user_id)+'"><summary><span class="customer-main"><b>'+esc(c.full_name||"Customer")+'</b><small>'+esc(c.email||"No email")+' · '+os.length+' orders</small></span><span class="customer-meta">'+money(paid)+'</span></summary><div class="customer-detail"><div class="customer-facts"><span>Email <b>'+esc(c.email||"—")+'</b></span><span>Phone <b>'+esc(c.phone||"—")+'</b></span><span>Company <b>'+esc(c.company||"—")+'</b></span><span>Address <b>'+esc(c.address||"—")+(c.city?", "+esc(c.city):"")+(c.postal_code?" · "+esc(c.postal_code):"")+'</b></span><span>Customer ID <b>'+esc(c.user_id)+'</b></span></div><h4>Orders</h4>'+ (os.length?os.slice(0,8).map(o=>'<div class="customer-order"><span><b>'+esc(o.order_number||"Order")+'</b><small>'+esc(o.title||"Request")+' · '+fmtDate(o.created_at)+'</small></span><span>'+esc(fmtStatus(o.status))+' · '+money(o.total_amount)+'</span></div>').join(""):'<p class="dashboard-empty">No orders yet.</p>')+'</div></details>';\n    }).join("")||'<p class="msg">No matching customers.</p>';\n  }\n\n  function exportCustomers() { <b>'+fmtDate(c.created_at)+'</b></span><span>Paid total <b>'+money(paid)+'</b></span><h4>Orders</h4>'+ (os.length?os.slice(0,8).map(o=>'<div class="customer-order"><span><b>'+esc(o.order_number||"Order")+'</b><small>'+esc(o.title||"Request")+' · '+fmtDate(o.created_at)+'</small></span><span>'+esc(fmtStatus(o.status))+' · '+money(o.total_amount)+'</span></div>').join(""):'<p class="dashboard-empty">No orders yet.</p>')+'</div></details>';
    }).join("")||'<p class="msg">No matching customers.</p>';
  }

  function exportCustomers() {
    csv(customers.map(c=>{const os=customerOrders.filter(o=>o.customer_id===c.user_id);return {
      name:c.full_name,email:c.email,phone:c.phone,company:c.company,joined:c.created_at,
      orders:os.length,paid_revenue:os.filter(o=>o.payment_status==="paid").reduce((s,o)=>s+Number(o.total_amount||0),0)
    }}),"thunder-customers.csv");
    window.ThunderAdminLog("export","customer",null,"Exported customer list");
  }

  function dateDefaults() {
    const to=new Date(), from=new Date(); from.setDate(from.getDate()-29);
    const localDate=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
    $("#analytics-to").value=localDate(to);
    $("#analytics-from").value=localDate(from);
  }

  async function loadAnalytics() {
    const from=$("#analytics-from").value, to=$("#analytics-to").value;
    if(!from||!to||from>to){say($("#analytics-message"),"Choose a valid date range.");return;}
    const start=new Date(from+"T00:00:00").toISOString(), end=new Date(to+"T23:59:59").toISOString();
    const [or,cr]=await Promise.all([
      sb.from("orders").select("id,order_number,total_amount,payment_status,status,created_at").gte("created_at",start).lte("created_at",end).order("created_at"),
      sb.from("customer_profiles").select("user_id").gte("created_at",start).lte("created_at",end)
    ]);
    if(or.error||cr.error){say($("#analytics-message"),"Could not load analytics. Check admin permissions.");return;}
    const orders=or.data||[], paid=orders.filter(o=>o.payment_status==="paid");
    const revenue=paid.reduce((s,o)=>s+Number(o.total_amount||0),0);
    $("#analytics-orders").textContent=orders.length;
    $("#analytics-revenue").textContent=money(revenue);
    $("#analytics-average").textContent=money(paid.length?revenue/paid.length:0);
    $("#analytics-customers").textContent=(cr.data||[]).length;
    const buckets=Array.from({length:6},(_,i)=>({label:"",count:0}));
    const span=Math.max(1,new Date(to+"T00:00:00")-new Date(from+"T00:00:00"));
    orders.forEach(o=>{const pos=Math.min(5,Math.floor((new Date(o.created_at)-new Date(from+"T00:00:00"))/span*6));buckets[Math.max(0,pos)].count++;});
    const max=Math.max(1,...buckets.map(x=>x.count));
    $("#analytics-chart").innerHTML=buckets.map((b,i)=>'<div class="dashboard-month"><div class="dashboard-month-track"><span style="height:'+Math.max(5,b.count/max*100)+'%"></span></div><b>'+b.count+'</b><small>'+(i+1)+'</small></div>').join("");
    const counts={};orders.forEach(o=>{const k=o.payment_status||"unknown";counts[k]=(counts[k]||0)+1;});
    $("#analytics-payments").innerHTML=Object.entries(counts).map(([k,v])=>'<div class="dashboard-row"><span class="dashboard-row-main"><b>'+esc(fmtStatus(k))+'</b></span><span>'+v+'</span></div>').join("")||'<p class="dashboard-empty">No payments in this period.</p>';
    say($("#analytics-message"),"Updated from "+fmtDate(from)+" to "+fmtDate(to)+".");
    window._thunderAnalytics={orders,customers:cr.data||[],from,to,revenue,paidCount:paid.length};
  }

  function exportAnalytics() {
    const data=window._thunderAnalytics;
    if(!data){alert("Apply a date range first.");return;}
    csv(data.orders.map(o=>({order_number:o.order_number,status:o.status,payment_status:o.payment_status,total_amount:o.total_amount,created_at:o.created_at})),"thunder-analytics-orders.csv");
    window.ThunderAdminLog("export","order",null,"Exported analytics report");
  }

  async function loadActivity() {
    $("#activity-list").innerHTML='<p class="msg">Loading activity...</p>';
    const {data,error}=await sb.from("admin_activity").select("id,actor_email,action,entity_type,entity_id,summary,created_at").order("created_at",{ascending:false}).limit(300);
    if(error){$("#activity-list").innerHTML='<p class="msg err">Could not load activity log.</p>';return;}
    activities=data||[]; renderActivity();
  }

  function renderActivity() {
    const term=($("#activity-search").value||"").toLowerCase(), filter=$("#activity-filter").value;
    const rows=activities.filter(a=>(filter==="all"||a.action===filter)&&[a.actor_email,a.action,a.entity_type,a.summary].some(v=>String(v||"").toLowerCase().includes(term)));
    $("#activity-list").innerHTML=rows.map(a=>'<article class="activity-row"><span class="activity-dot"></span><div class="dashboard-row-main"><b>'+esc(a.summary||fmtStatus(a.action)+" "+fmtStatus(a.entity_type))+'</b><small>'+esc(a.actor_email)+' · '+esc(fmtStatus(a.action))+' · '+esc(fmtStatus(a.entity_type))+' · '+fmtDate(a.created_at)+'</small></div></article>').join("")||'<p class="msg">No activity found.</p>';
  }

  function exportActivity() {
    csv(activities.map(a=>({date:a.created_at,actor:a.actor_email,action:a.action,type:a.entity_type,record_id:a.entity_id,summary:a.summary})),"thunder-activity.csv");
    window.ThunderAdminLog("export","setting",null,"Exported activity log");
  }

  $("#customer-search").addEventListener("input",renderCustomers);
  function filterList(container, term, mode) {
    if(!container)return;
    [...container.children].forEach(row=>{
      const text=(row.textContent||"").toLowerCase();
      const active=text.includes("active")&&!text.includes("inactive");
      const typeOk=mode==="all"||(mode==="real"&&text.includes("real"))||(mode==="concept"&&text.includes("concept"))||(mode==="active"&&active)||(mode==="hidden"&&!active);
      row.hidden=!(text.includes(term.toLowerCase())&&typeOk);
    });
  }
  $("#project-search").addEventListener("input",()=>filterList($("#list"),$("#project-search").value,$("#project-filter").value));
  $("#project-filter").addEventListener("change",()=>filterList($("#list"),$("#project-search").value,$("#project-filter").value));
  $("#service-search").addEventListener("input",()=>filterList($("#services-list"),$("#service-search").value,$("#service-filter").value));
  $("#service-filter").addEventListener("change",()=>filterList($("#services-list"),$("#service-search").value,$("#service-filter").value));
  $("#customers-export").addEventListener("click",exportCustomers);
  $("#analytics-apply").addEventListener("click",loadAnalytics);
  $("#analytics-reset").addEventListener("click",()=>{dateDefaults();loadAnalytics()});
  $("#analytics-export").addEventListener("click",exportAnalytics);
  $("#activity-search").addEventListener("input",renderActivity);
  $("#activity-filter").addEventListener("change",renderActivity);
  $("#activity-export").addEventListener("click",exportActivity);

  document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>{
    const id=b.dataset.tab;
    if(id==="customers-panel")loadCustomers();
    if(id==="analytics-panel"){if(!$("#analytics-from").value)dateDefaults();loadAnalytics();}
    if(id==="activity-panel")loadActivity();
  }));
  document.querySelectorAll("[data-go-tab]").forEach(b=>b.addEventListener("click",()=>{
    const id=b.dataset.goTab;
    if(id==="customers-panel")loadCustomers();
    if(id==="analytics-panel"){if(!$("#analytics-from").value)dateDefaults();loadAnalytics();}
    if(id==="activity-panel")loadActivity();
  }));

  sb.auth.getSession().then(async ({data})=>{
    if(!data.session)return;
    const {data:allowed}=await sb.rpc("is_admin");
    isAdmin=allowed===true;
  });
})();