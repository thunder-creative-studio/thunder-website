(function(){
  const sb=window.sb;
  if(!sb||!document.querySelector("#panel"))return;
  const $=s=>document.querySelector(s);
  const esc=window.Thunder?.escapeHtml||((v)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])));
  const permissionLabels={messages:"Customer messages",orders:"Orders",projects:"Projects",services:"Services",reviews:"Reviews",customers:"Customers",analytics:"Analytics",activity:"Activity log"};
  const tabPermissions={"projects-panel":"projects","services-panel":"services","orders-panel":"orders","reviews-panel":"reviews","customers-panel":"customers","analytics-panel":"analytics","activity-panel":"activity","messages-panel":"messages"};
  let access=null,team=[];
  function say(el,msg,bad=false){if(el){el.textContent=msg;el.className="msg"+(bad?" err":"");}}
  function setActiveTab(id){
    const nav=$('[data-tab="'+id+'"]');
    if(nav)nav.click();
  }
  function applyAccess(){
    if(!access)return;
    document.querySelectorAll("#panel [data-tab]").forEach(btn=>{
      const id=btn.dataset.tab,perm=tabPermissions[id];
      const allowed=access.is_primary||(!perm?false:access.permissions?.[perm]===true);
      btn.hidden=!allowed;
    });
    const settingsNav=$("#team-nav");
    if(settingsNav)settingsNav.hidden=!access.is_primary;
    document.querySelectorAll("#panel>div[id$='-panel']").forEach(section=>{
      const id=section.id,perm=tabPermissions[id];
      if(id==="overview-panel"){section.hidden=!access.is_primary;}
      else if(id==="team-panel"){section.hidden=true;}
      else if(perm) section.hidden=!(access.is_primary||access.permissions?.[perm]===true);
    });
    const preferred=access.is_primary?"overview-panel":Object.keys(tabPermissions).find(id=>access.permissions?.[tabPermissions[id]]===true);
    if(preferred)setActiveTab(preferred);
    const name=$("#admin-page-title");
    if(name&&access.email)name.dataset.adminEmail=access.email;
    const role=$(".admin-profile-label");
    if(role)role.textContent=access.is_primary?"Primary admin":"Team admin";
    const avatar=$(".admin-avatar");
    if(avatar)avatar.textContent=(access.email||"A").charAt(0).toUpperCase();
  }
  async function loadAccess(){
    const {data:{session}}=await sb.auth.getSession();
    if(!session)return;
    const {data,error}=await sb.rpc("admin_get_my_access");
    if(error||!data)return;
    access=data;applyAccess();
  }
  function renderTeam(){
    const list=$("#team-list");if(!list)return;
    list.innerHTML=team.map(member=>{
      const labels=Object.entries(permissionLabels).filter(([key])=>member.permissions?.[key]===true).map(([,label])=>label);
      return '<article class="item team-member"><div class="t"><b>'+esc(member.email)+'</b><small>'+(member.is_primary?"Primary admin":(labels.length?labels.join(" · "):"No permissions"))+'</small></div>'+(member.is_primary?'<span class="team-primary">PRIMARY</span>':'<div class="btns"><button class="btn ghost sm" type="button" data-edit-staff="'+esc(member.email)+'">Edit access</button><button class="btn ghost danger sm" type="button" data-remove-staff="'+esc(member.email)+'">Remove</button></div>')+'</article>';
    }).join("")||'<p class="msg">No team admins yet.</p>';
    const select=$("#transfer-target");
    if(select){
      const current=select.value;
      select.innerHTML='<option value="">Choose a team admin</option>'+team.filter(x=>!x.is_primary).map(x=>'<option value="'+esc(x.email)+'">'+esc(x.email)+'</option>').join("");
      if(team.some(x=>x.email===current))select.value=current;
    }
  }
  async function loadTeam(){
    const {data,error}=await sb.rpc("admin_get_team");
    if(error){say($("#team-status"),"Could not load team members: "+error.message,true);return;}
    team=data||[];renderTeam();
  }
  function readPermissions(){
    const p={};Object.keys(permissionLabels).forEach(key=>{p[key]=!!$('#perm-'+key)?.checked;});return p;
  }
  function setPermissionForm(p={}){
    Object.keys(permissionLabels).forEach(key=>{const el=$("#perm-"+key);if(el)el.checked=p[key]===true;});
  }
  $("#team-form")?.addEventListener("submit",async e=>{
    e.preventDefault();
    const email=$("#team-email").value.trim().toLowerCase();
    const button=$("#team-save");button.disabled=true;
    const {error}=await sb.rpc("admin_save_staff",{p_email:email,p_permissions:readPermissions()});
    button.disabled=false;
    if(error){say($("#team-status"),error.message,true);return;}
    say($("#team-status"),"Admin access saved. They can sign in using this email.");
    $("#team-form").reset();await loadTeam();
    if(window.ThunderAdminLog)window.ThunderAdminLog("update","admin",email,"Updated team admin permissions");
  });
  $("#team-list")?.addEventListener("click",async e=>{
    const edit=e.target.closest("[data-edit-staff]");
    if(edit){const member=team.find(x=>x.email===edit.dataset.editStaff);if(!member)return;$("#team-email").value=member.email;setPermissionForm(member.permissions||{});$("#team-save").textContent="Save permissions";$("#team-form").scrollIntoView({behavior:"smooth",block:"start"});return;}
    const remove=e.target.closest("[data-remove-staff]");
    if(remove){const email=remove.dataset.removeStaff;if(!confirm("Remove admin access for "+email+"?"))return;const {error}=await sb.rpc("admin_remove_staff",{p_email:email});if(error){say($("#team-status"),error.message,true);return;}say($("#team-status"),"Admin access removed.");await loadTeam();}
  });
  $("#team-refresh")?.addEventListener("click",loadTeam);
  $("#transfer-primary")?.addEventListener("click",async()=>{
    const email=$("#transfer-target").value;
    if(!email){say($("#team-status"),"Choose an existing team admin first.",true);return;}
    if(!confirm("First confirmation: transfer Primary Admin ownership to "+email+"? This changes who controls the team."))return;
    const {error:startError}=await sb.rpc("admin_begin_primary_transfer",{p_target_email:email});
    if(startError){say($("#team-status"),startError.message,true);return;}
    const phrase=prompt("Second confirmation: type exactly TRANSFER PRIMARY ADMIN to complete the transfer.");
    if(phrase===null){say($("#team-status"),"Transfer cancelled. No ownership change was made.");return;}
    const {error}=await sb.rpc("admin_confirm_primary_transfer",{p_confirmation:phrase});
    if(error){say($("#team-status"),error.message,true);return;}
    say($("#team-status"),"Primary Admin ownership transferred. Refreshing access…");
    await loadAccess();await loadTeam();
  });
  document.querySelectorAll('[data-tab="team-panel"]').forEach(btn=>btn.addEventListener("click",()=>{if(access?.is_primary)loadTeam();}));
  const panel=$("#panel");
  if(panel){new MutationObserver(()=>{if(!panel.hidden)loadAccess();}).observe(panel,{attributes:true,attributeFilter:["hidden"]});}
  sb.auth.onAuthStateChange(()=>setTimeout(loadAccess,0));
  loadAccess();
})();