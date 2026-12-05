const MOBILE_BREAKPOINT = "(max-width: 760px)";

export function initializeNavigation() {
  const sidebar = document.querySelector("#sidebar");
  const menuToggle = document.querySelector("#menu-toggle");
  const primaryNavigation = document.querySelector(".primary-navigation");

  if (!sidebar || !menuToggle || !primaryNavigation) {
    return;
  }

  const mobileViewport = window.matchMedia(MOBILE_BREAKPOINT);

  function setMenuOpen(isOpen, restoreFocus = false) {
    sidebar.classList.toggle("is-open", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
    menuToggle.setAttribute("title", isOpen ? "Close navigation" : "Open navigation");

    if (!isOpen && restoreFocus) {
      menuToggle.focus();
    }
  }

  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    setMenuOpen(!isOpen);
  });

  primaryNavigation.addEventListener("click", (event) => {
    const selectedLink = event.target.closest("a[href^='#']");

    if (!selectedLink) {
      return;
    }

    primaryNavigation.querySelectorAll("a[aria-current='page']").forEach((link) => {
      link.removeAttribute("aria-current");
      link.classList.remove("is-active");
    });
    selectedLink.setAttribute("aria-current", "page");
    selectedLink.classList.add("is-active");

    if (mobileViewport.matches) {
      const destination = document.querySelector(selectedLink.getAttribute("href"));
      setMenuOpen(false);
      destination?.focus({ preventScroll: true });
    }
  });

  document.addEventListener("keydown", (event) => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";

    if (event.key === "Escape" && isOpen) {
      setMenuOpen(false, true);
    }
  });

  mobileViewport.addEventListener("change", (event) => {
    if (!event.matches) {
      setMenuOpen(false);
    }
  });
}
