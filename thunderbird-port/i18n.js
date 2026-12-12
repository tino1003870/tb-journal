document.addEventListener("DOMContentLoaded", () => {
  // Set <html lang="..."> to the active UI language
  document.documentElement.lang = browser.i18n.getUILanguage();

  // Translate text content
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    const message = browser.i18n.getMessage(key);
    if (message) {
      el.textContent = message;
    }
  });

  // Translate input/textarea placeholders
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    const message = browser.i18n.getMessage(key);
    if (message) {
      el.setAttribute("placeholder", message);
    }
  });
});
