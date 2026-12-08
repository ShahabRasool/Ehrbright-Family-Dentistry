const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); } }), { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach(el => io.observe(el));
const menuBtn = document.getElementById("menuBtn"), mobileMenu = document.getElementById("mobileMenu"), toTop = document.getElementById("toTop");
menuBtn.addEventListener("click", () => menuBtn.setAttribute("aria-expanded", mobileMenu.classList.toggle("hidden") === false));
addEventListener("scroll", () => { toTop.classList.toggle("opacity-0", scrollY < 600); toTop.classList.toggle("translate-y-20", scrollY < 600); }, { passive: true });
document.getElementById("year").textContent = new Date().getFullYear();
