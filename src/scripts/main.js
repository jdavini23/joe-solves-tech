import { initAnalytics } from "./analytics.js";
import { initCopyEmail } from "./copy-email.js";
import { initNavigation } from "./navigation.js";
import { initReveals } from "./reveals.js";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
initAnalytics();
initCopyEmail();
if (!("IntersectionObserver" in window)) {
  document.documentElement.classList.remove("js");
} else {
  initNavigation(document.getElementById("nav"));
  initReveals(reduceMotion);
}
