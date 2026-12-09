// Phone menu: the ☰ button shows/hides the nav links (they're hidden on narrow screens).
document.querySelectorAll(".nav__toggle").forEach((btn) => {
  btn.addEventListener("click", () => {
    const open = btn.closest(".site-header").classList.toggle("nav-open");
    btn.setAttribute("aria-expanded", open);
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
});
