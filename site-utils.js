/* Shared formatting helpers used by page scripts. */
(function () {
  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);
  }

  function formatDate(value, options) {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString(undefined, options);
  }

  function formatStatus(value) {
    return String(value ?? "").replaceAll("_", " ");
  }

  function route(path) {
    const knownRoutes = new Set(["account", "admin", "auth", "contact", "order", "reviews", "services", "work"]);
    const parts = window.location.pathname.split("/").filter(Boolean);
    if (window.location.pathname.endsWith("/")) {
      if (parts.at(-2) === "admin" && parts.at(-1) === "order") {
        parts.pop();
        parts.pop();
      } else if (knownRoutes.has(parts[parts.length - 1])) {
        parts.pop();
      }
    } else {
      parts.pop();
    }
    const base = "/" + (parts.length ? parts.join("/") + "/" : "");
    return base + String(path || "").replace(/^[/]+/, "");
  }

  function adminConfirm(message, options = {}) {
    return new Promise(resolve => {
      document.getElementById("admin-confirm-overlay")?.remove();
      const overlay = document.createElement("div");
      overlay.id = "admin-confirm-overlay";
      overlay.className = "admin-confirm-overlay";
      overlay.innerHTML = '<section class="admin-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="admin-confirm-title" aria-describedby="admin-confirm-message"><div class="admin-confirm-mark" aria-hidden="true">!</div><div class="admin-confirm-copy"><h2 id="admin-confirm-title"></h2><p id="admin-confirm-message" class="admin-confirm-message"></p></div><div class="admin-confirm-actions"><button type="button" class="btn ghost admin-confirm-cancel"></button><button type="button" class="btn admin-confirm-accept"></button></div></section>';
      overlay.querySelector("#admin-confirm-title").textContent = options.title || "Are you sure?";
      overlay.querySelector("#admin-confirm-message").textContent = String(message || "");
      const cancel = overlay.querySelector(".admin-confirm-cancel");
      const accept = overlay.querySelector(".admin-confirm-accept");
      cancel.textContent = options.cancelText || "Cancel";
      accept.textContent = options.confirmText || "Confirm";
      if (options.danger !== false) accept.classList.add("danger");
      document.body.appendChild(overlay);
      document.body.classList.add("admin-confirm-open");
      let settled = false;
      const finish = value => {
        if (settled) return;
        settled = true;
        document.removeEventListener("keydown", onKeyDown);
        overlay.remove();
        document.body.classList.remove("admin-confirm-open");
        resolve(value);
      };
      const onKeyDown = event => {
        if (event.key === "Escape") { event.preventDefault(); finish(false); }
        if (event.key === "Tab") {
          event.preventDefault();
          (document.activeElement === cancel ? accept : cancel).focus();
        }
      };
      cancel.addEventListener("click", () => finish(false));
      accept.addEventListener("click", () => finish(true));
      overlay.addEventListener("click", event => { if (event.target === overlay) finish(false); });
      document.addEventListener("keydown", onKeyDown);
      cancel.focus();
    });
  }

  window.Thunder = Object.freeze({ escapeHtml, formatDate, formatStatus, route, adminConfirm });
})();
