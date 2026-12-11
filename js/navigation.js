const ROUTES = [
  { id: "dashboard", title: "Dashboard" },
  { id: "activity", title: "Activity" },
  { id: "hydration", title: "Hydration" },
  { id: "tasks", title: "Tasks" },
  { id: "study", title: "Study" },
  { id: "mood", title: "Mood" },
  { id: "profile", title: "Profile & settings" },
];

const MOBILE_BREAKPOINT = "(max-width: 900px)";

export function initializeNavigation() {
  const header = document.querySelector(".app-header");
  const navigation = document.querySelector("#primary-navigation");
  const menuToggle = document.querySelector("#menu-toggle");
  const routeLinks = [...document.querySelectorAll(".primary-navigation a[href^='#'], .profile-link[href^='#']")]
    .filter((link) => ROUTES.some((route) => link.getAttribute("href") === `#${route.id}`));
  const pageViews = [...document.querySelectorAll(".page-view[id]")];
  const pageTitle = document.querySelector("#page-title");
  if (!header || !navigation || !pageViews.length || header.dataset.routerInitialized === "true") return;
  header.dataset.routerInitialized = "true";

  const mobileViewport = window.matchMedia(MOBILE_BREAKPOINT);

  function setMenuOpen(isOpen, restoreFocus = false) {
    header.classList.toggle("is-menu-open", isOpen);
    menuToggle?.setAttribute("aria-expanded", String(isOpen));
    menuToggle?.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
    menuToggle?.setAttribute("title", isOpen ? "Close navigation" : "Open navigation");
    if (!isOpen && restoreFocus) menuToggle?.focus();
  }

  function showRoute() {
    let routeId = window.location.hash.slice(1);
    let route = ROUTES.find((item) => item.id === routeId);
    if (!route || !pageViews.some((page) => page.id === route.id)) {
      if (document.getElementById(routeId)) return;
      route = ROUTES[0];
      window.history.replaceState(null, "", `#${route.id}`);
    }

    pageViews.forEach((page) => {
      page.hidden = page.id !== route.id;
    });
    routeLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === `#${route.id}`;
      if (isActive) {
        link.classList.add("is-active");
        link.setAttribute("aria-current", "page");
      } else {
        link.classList.remove("is-active");
        link.removeAttribute("aria-current");
      }
    });
    if (pageTitle) pageTitle.textContent = route.title;
    document.title = `LifeSync | ${route.title}`;
    setMenuOpen(false);
    document.getElementById(route.id)?.focus({ preventScroll: true });
  }

  navigation.addEventListener("click", (event) => {
    const link = event.target.closest("a[href^='#']");
    if (link && mobileViewport.matches) setMenuOpen(false);
  });
  menuToggle?.addEventListener("click", () => {
    setMenuOpen(menuToggle.getAttribute("aria-expanded") !== "true");
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuToggle?.getAttribute("aria-expanded") === "true") {
      setMenuOpen(false, true);
    }
  });
  mobileViewport.addEventListener("change", (event) => {
    if (!event.matches) setMenuOpen(false);
  });
  window.addEventListener("hashchange", showRoute);

  if (!window.location.hash) window.history.replaceState(null, "", "#dashboard");
  showRoute();
}
