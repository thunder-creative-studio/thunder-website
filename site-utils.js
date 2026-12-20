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

  window.Thunder = Object.freeze({ escapeHtml, formatDate, formatStatus, route });
})();
