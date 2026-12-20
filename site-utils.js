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
      const oldDialog = document.getElementById("admin-confirm-dialog");
      if (oldDialog) oldDialog.remove();
      const dialog = document.createElement("dialog");
      dialog.id = "admin-confirm-dialog";
      dialog.className = "admin-confirm-dialog";
      dialog.setAttribute("aria-labelledby", "admin-confirm-title");
      dialog.innerHTML = '<div class="admin-confirm-mark" aria-hidden="true">!</div><div class="admin-confirm-copy"><h2 id="admin-confirm-title"></h2><p class="admin-confirm-message"></p></div><div class="admin-confirm-actions"><button type="button" class="btn ghost admin-confirm-cancel"></button><button type="button" class="btn admin-confirm-accept"></button></div>';
      dialog.querySelector("#admin-confirm-title").textContent = options.title || "Are you sure?";
      dialog.querySelector(".admin-confirm-message").textContent = String(message || "");
      const cancel = dialog.querySelector(".admin-confirm-cancel");
      const accept = dialog.querySelector(".admin-confirm-accept");
      cancel.textContent = options.cancelText || "Cancel";
      accept.textContent = options.confirmText || "Confirm";
      if (options.danger !== false) accept.classList.add("danger");
      document.body.appendChild(dialog);
      let settled = false;
      const finish = value => {
        if (settled) return;
        settled = true;
        dialog.close();
        dialog.remove();
        resolve(value);
      };
      cancel.addEventListener("click", () => finish(false));
      accept.addEventListener("click", () => finish(true));
      dialog.addEventListener("cancel", event => { event.preventDefault(); finish(false); });
      dialog.addEventListener("click", event => { if (event.target === dialog) finish(false); });
      dialog.showModal();
      cancel.focus();
    });
  }

  window.Thunder = Object.freeze({ escapeHtml, formatDate, formatStatus, route, adminConfirm });
})();
