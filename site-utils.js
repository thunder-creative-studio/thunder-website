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

  window.Thunder = Object.freeze({ escapeHtml, formatDate, formatStatus });
})();
