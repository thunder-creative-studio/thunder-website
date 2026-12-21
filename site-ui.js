/* Shared navigation and lightweight hero interactions. */
(function () {
/* Enforce account-level website restrictions on all public pages. */
  (async function enforceCustomerAccess() {
    const sb = window.sb;
    if (!sb?.auth || location.pathname.includes("/admin")) return;
    try {
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      const { data: restriction, error } = await sb.rpc("get_my_customer_access_ban");
      if (error || restriction?.scope !== "site") return;
      if (restriction.expires_at && new Date(restriction.expires_at) <= new Date()) return;
      const overlay = document.createElement("div");
      overlay.id = "customer-site-restriction";
      overlay.style.cssText = "position:fixed;inset:0;z-index:999999;display:grid;place-items:center;padding:22px;background:rgba(4,9,20,.97);color:#fff;font-family:Manrope,Arial,sans-serif;text-align:center";
      overlay.innerHTML = '<div style="width:min(100%,480px);padding:30px;border:1px solid rgba(255,255,255,.16);border-radius:20px;background:#101b31"><p style="color:#ff4d9a;font-weight:800;letter-spacing:.12em">ACCOUNT RESTRICTED</p><h1 style="font-size:1.8rem;margin:12px 0">Website access is suspended</h1><p style="color:#c5cede;line-height:1.7">Your account cannot use this website right now.'+(restriction.expires_at?' Access is scheduled to return '+new Date(restriction.expires_at).toLocaleString()+'.':' This restriction has no expiry date.')+(restriction.reason?' Reason: '+String(restriction.reason).replace(/[&<>"]/g,'')+'.':'')+'</p><button type="button" id="customer-restriction-signout" style="margin-top:18px;padding:12px 22px;border:0;border-radius:10px;background:#ff2e93;color:#fff;font-weight:800;cursor:pointer">Sign out</button></div>';
      document.body.append(overlay);
      overlay.querySelector("#customer-restriction-signout").addEventListener("click", async () => {
        await sb.auth.signOut();
        location.replace(window.Thunder?.route ? window.Thunder.route("") : "/");
      });
    } catch (error) { console.warn("Customer access check failed:", error); }
  })();

    const menu = document.getElementById("menu");
  const links = document.querySelector(".links");

  if (menu && links) {
    menu.addEventListener("click", () => {
      const isOpen = links.classList.toggle("open");
      menu.setAttribute("aria-expanded", String(isOpen));
    });

    links.addEventListener("click", (event) => {
      if (!event.target.closest("a")) return;
      links.classList.remove("open");
      menu.setAttribute("aria-expanded", "false");
    });
  }




  const hero = document.getElementById("hero");
  const bolt = document.getElementById("bolt");
  if (!hero || !bolt) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let frame = 0;
  let pointer = null;

  hero.addEventListener("pointermove", (event) => {
    if (reduceMotion) return;
    pointer = { x: event.clientX, y: event.clientY };
    if (frame) return;

    frame = requestAnimationFrame(() => {
      const bounds = hero.getBoundingClientRect();
      const x = pointer.x - bounds.left;
      const y = pointer.y - bounds.top;

      hero.style.setProperty("--mx", x + "px");
      hero.style.setProperty("--my", y + "px");
      bolt.style.setProperty("--bx", ((x / bounds.width - .5) * -26) + "px");
      bolt.style.setProperty("--by", ((y / bounds.height - .5) * -18) + "px");
      frame = 0;
    });
  });

  const strike = bolt.firstElementChild;
  const flash = document.getElementById("flash");
  if (!strike || !flash) return;

  hero.addEventListener("click", (event) => {
    if (event.target.closest("a, button")) return;
    if (typeof strike.animate === "function") {
      strike.animate([
        { opacity: 0, transform: "translateY(-60px) scale(.95)" },
        { opacity: 1, offset: .3 },
        { opacity: .35, offset: .45 },
        { opacity: 1, offset: .6 },
        { opacity: 1, transform: "none" }
      ], { duration: 800, easing: "cubic-bezier(.2,.9,.2,1)" });
    }
    if (typeof flash.animate === "function") {
      flash.animate([
        { opacity: reduceMotion ? .15 : .5 },
        { opacity: 0 }
      ], { duration: reduceMotion ? 120 : 450 });
    }
  });
})();
