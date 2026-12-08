(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, mouse = matchMedia("(hover: hover)").matches;
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("is-visible"); seen.unobserve(e.target); } }), { threshold: 0.08 });
  document.querySelectorAll(".stagger").forEach(g => { [...g.children].forEach((c, i) => c.style.setProperty("--i", i % 6)); seen.observe(g); });
  document.querySelectorAll(".wipe").forEach(w => {
    // a fully clipped element never "intersects", so watch its parent
    const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { w.classList.add("is-visible"); o.disconnect(); } }, { threshold: 0.15 });
    o.observe(w.parentElement);
  });
  // Highlight the current page in the menu
  const here = decodeURIComponent(location.pathname.split("/").pop()) || "index.html", inServices = location.pathname.includes("/services/");
  document.querySelectorAll(".navlink").forEach(a => {
    const h = a.getAttribute("href");
    if (h.split("/").pop() === here || (inServices && h.endsWith("services.html"))) a.setAttribute("aria-current", "page");
  });

  // Hero slideshows: one tile changes at a time (main, doctor, main, team ...)
  const wrap = document.querySelector(".tiles-wrap");
  if (wrap) {
    const tiles = [...wrap.querySelectorAll("[data-slides]")].map(el => ({ el, slides: [...el.querySelectorAll(".slide")], at: 0 }));
    const [main] = tiles, nav = wrap.querySelector(".slide-nav"), pauseBtn = document.getElementById("slidePause");
    const STEP = 2700; // ms between changes; the main picture changes on every second one
    nav.style.setProperty("--t", STEP * 2 + "ms");
    const dots = main.slides.map((s, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "dot"; b.innerHTML = "<i></i>";
      b.setAttribute("aria-label", "Show picture: " + s.textContent.trim());
      b.addEventListener("click", () => { show(main, i); beat = 0; left = STEP; });
      nav.insertBefore(b, pauseBtn); return b;
    });
    const mark = () => dots.forEach((d, i) => i === main.at ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current"));
    async function show(tile, n) {
      const ticket = tile.ticket = {};
      if (n === tile.at) return;
      await tile.slides[n].querySelector("img").decode().catch(() => {}); // never slide in a blank picture
      if (tile.ticket !== ticket) return;
      const old = tile.slides[tile.at], next = tile.slides[n];
      tile.slides.forEach(s => { s.classList.remove("is-on", "is-was", "enter", "leave"); s.inert = true; });
      old.classList.add("is-was", "leave"); next.classList.add("is-on", "enter"); next.inert = false;
      tile.at = n; mark();
    }
    mark();
    let beat = 0, side = 0, left = STEP, stopped = calm, over = false, onScreen = true;
    const sync = () => { const p = stopped || over || !onScreen || document.hidden; wrap.classList.toggle("paused", p); return p; };
    pauseBtn.addEventListener("click", () => {
      stopped = !stopped; pauseBtn.setAttribute("aria-pressed", stopped); pauseBtn.setAttribute("aria-label", stopped ? "Play slideshow" : "Pause slideshow"); sync();
    });
    if (calm) { pauseBtn.hidden = true; pauseBtn.style.display = "none"; }
    if (mouse) { wrap.addEventListener("pointerenter", () => { over = true; sync(); }); wrap.addEventListener("pointerleave", () => { over = false; sync(); }); }
    wrap.addEventListener("focusin", e => { if (e.target.matches(":focus-visible")) { over = true; sync(); } });
    wrap.addEventListener("focusout", () => { over = false; sync(); });
    new IntersectionObserver(es => { onScreen = es[0].isIntersecting; sync(); }).observe(wrap);
    document.addEventListener("visibilitychange", sync);
    setInterval(() => {
      if (sync() || (left -= 100) > 0) return;
      left = STEP;
      const tile = ++beat % 2 === 0 ? main : tiles[1 + side++ % (tiles.length - 1)];
      show(tile, (tile.at + 1) % tile.slides.length);
    }, 100);
  }

  if (calm || !mouse) return;
  const grid = document.querySelector(".tiles");
  document.getElementById("hero")?.addEventListener("pointermove", e => {
    grid.style.setProperty("--hy", (e.clientX / innerWidth - .5) * 7 + "deg"); grid.style.setProperty("--hx", (.5 - e.clientY / innerHeight) * 5 + "deg");
  });
  document.querySelectorAll(".tilt").forEach(c => {
    c.addEventListener("pointermove", e => { const r = c.getBoundingClientRect(); c.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 7 + "deg"); c.style.setProperty("--rx", (.5 - (e.clientY - r.top) / r.height) * 7 + "deg"); });
    c.addEventListener("pointerleave", () => { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
  });
  const hero = document.getElementById("hero");
  hero?.addEventListener("pointermove", e => hero.querySelectorAll("[data-depth]").forEach(l => {
    const k = +l.dataset.depth; l.style.translate = `${(e.clientX / innerWidth - .5) * k}px ${Math.max(0, (e.clientY / innerHeight - .5) * k / 2)}px`;
  }));
})();
