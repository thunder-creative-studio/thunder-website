const EMAIL = "thunderx.5342@gmail.com";

const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;

/* ---------- scroll progress + back to top ---------- */
const prog = $("#prog"), up = $("#up");
addEventListener("scroll", () => {
  const h = document.documentElement, max = h.scrollHeight - h.clientHeight;
  prog.style.transform = "scaleX(" + (max > 0 ? h.scrollTop / max : 0) + ")";
  up.classList.toggle("on", h.scrollTop > 600);
}, { passive: true });
up.onclick = () => scrollTo({ top: 0, behavior: "smooth" });

/* ---------- reveal on scroll ---------- */
const io = new IntersectionObserver(es => es.forEach(x => {
  if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); }
}), { threshold: .12 });
$$(".card,.step,figure,details").forEach(el => { el.classList.add("rv"); io.observe(el); });

/* ---------- card spotlight ---------- */
$$(".card").forEach(c => c.addEventListener("pointermove", e => {
  const r = c.getBoundingClientRect();
  c.style.setProperty("--x", (e.clientX - r.left) + "px");
  c.style.setProperty("--y", (e.clientY - r.top) + "px");
}));

/* ---------- lightbox ---------- */
const lb = $("#lb"), lbi = lb.firstElementChild;
$$("figure img").forEach(i => {
  i.style.cursor = "zoom-in";
  i.addEventListener("click", () => { lbi.src = i.src; lbi.alt = i.alt; lb.classList.add("on"); });
});
lb.onclick = () => lb.classList.remove("on");
addEventListener("keydown", e => { if (e.key === "Escape") lb.classList.remove("on"); });

/* ---------- FAQ: one open at a time ---------- */
$$("details").forEach(d => d.addEventListener("toggle", () => {
  if (d.open) $$("details").forEach(o => { if (o !== d) o.open = false; });
}));\n