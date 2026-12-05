import { initAnalytics } from "./analytics.js";
import { initCopyEmail } from "./copy-email.js";
import { initNavigation } from "./navigation.js";

initAnalytics();
initCopyEmail();
if (!("IntersectionObserver" in window)) {
  document.documentElement.classList.remove("js");
} else {
  initNavigation(document.getElementById("nav"));
}
