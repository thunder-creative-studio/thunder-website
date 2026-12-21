/* Shared navigation and lightweight hero interactions. */
(function () {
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
