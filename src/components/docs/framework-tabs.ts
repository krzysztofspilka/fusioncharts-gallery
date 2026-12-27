import { onFramework, setFramework } from "@/components/docs/framework";
import { FRAMEWORK_ATTRIBUTE, isDocFramework } from "@/lib/docs/frameworks";

/** The framework tabs over a page's code and text. A choice in one row holds for all of them, and for the next page. */
function markFramework() {
  const framework = document.documentElement.getAttribute(FRAMEWORK_ATTRIBUTE);
  for (const row of new Set([...document.querySelectorAll<HTMLElement>("[data-pick]")].map((button) => button.parentElement!))) {
    const buttons = [...row.querySelectorAll<HTMLElement>("[data-pick]")];
    const chosen = buttons.find((button) => button.dataset.pick === framework) ?? buttons[0];
    for (const button of buttons) button.setAttribute("aria-pressed", String(button === chosen));
  }
}

document.addEventListener("click", (event) => {
  const picked = (event.target as Element).closest<HTMLElement>("[data-pick]");
  if (!picked || !isDocFramework(picked.dataset.pick)) return;
  // What changes above the tabs must not push them away from the pointer.
  const before = picked.getBoundingClientRect().top;
  setFramework(picked.dataset.pick);
  window.scrollBy(0, picked.getBoundingClientRect().top - before);
});

markFramework();
onFramework(markFramework);
