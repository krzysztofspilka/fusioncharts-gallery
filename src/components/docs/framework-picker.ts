import "@/components/docs/drops";
import { onFramework, setFramework } from "@/components/docs/framework";
import { FRAMEWORK_ATTRIBUTE, isDocFramework } from "@/lib/docs/frameworks";

/** The framework picker over the docs' list of pages. */
function markFramework() {
  const framework = document.documentElement.getAttribute(FRAMEWORK_ATTRIBUTE);
  for (const button of document.querySelectorAll<HTMLElement>("[data-pick]")) button.setAttribute("aria-pressed", String(button.dataset.pick === framework));
}

document.addEventListener("click", (event) => {
  const button = (event.target as Element).closest<HTMLElement>("[data-pick]");
  if (!button) return;
  if (isDocFramework(button.dataset.pick)) setFramework(button.dataset.pick);
  // The tabs of a code box pick a framework too, and have no menu to close.
  const drop = button.closest<HTMLDetailsElement>("[data-docs-drop]");
  if (!drop) return;
  drop.querySelector("summary")!.focus({ preventScroll: true });
  drop.open = false;
});

markFramework();
onFramework(markFramework);
