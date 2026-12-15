import { qs } from "./utils.js";

export function setupMenu() {
  const nav = qs("#nav");
  const button = qs("#menu-button");

  button.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    button.setAttribute("aria-expanded", isOpen);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      nav.classList.remove("open");
      button.setAttribute("aria-expanded", false);
      button.focus();
    }
  });
}