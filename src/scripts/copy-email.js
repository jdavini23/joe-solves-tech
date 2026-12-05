// Mailto links do nothing visible on a desktop with no mail app set up.
// These buttons copy the address instead. They stay hidden unless the
// clipboard API is available, so nobody sees a button that cannot work.
const RESET_AFTER_MS = 2400;

function sendEvent(name, parameters) {
  if (typeof window.gtag === "function") window.gtag("event", name, parameters);
}

function location(button) {
  const container = button.closest("section, header, nav, footer, aside");
  return container?.id || container?.tagName.toLowerCase() || "page";
}

export function initCopyEmail() {
  if (!navigator.clipboard?.writeText) return;

  document.querySelectorAll("[data-copy-email]").forEach((button) => {
    const label = button.querySelector(".copy-email__label");
    const idle = label.textContent;
    const status = document.createElement("span");
    status.className = "copy-email__status";
    status.setAttribute("role", "status");
    button.after(status);
    let timer;

    button.hidden = false;
    button.addEventListener("click", async () => {
      const address = button.dataset.copyEmail;
      let message;
      try {
        await navigator.clipboard.writeText(address);
        label.textContent = "Copied";
        message = "Copied " + address + " to your clipboard.";
        button.classList.add("is-copied");
        const parameters = { link_location: location(button) };
        sendEvent("contact_cta_click", { ...parameters, link_text: "Copy email", mailto_subject: "" });
        sendEvent("generate_lead", { ...parameters, link_text: "Copy email", method: "copy_email" });
      } catch {
        label.textContent = address;
        message = "Copy failed. The address is " + address + ".";
      }
      status.textContent = message;
      clearTimeout(timer);
      timer = setTimeout(() => {
        label.textContent = idle;
        status.textContent = "";
        button.classList.remove("is-copied");
      }, RESET_AFTER_MS);
    });
  });
}
