/** The docs' menus that drop from a button. A click elsewhere, Escape or tabbing out closes them, so none covers what is being read. */
const drops = [...document.querySelectorAll<HTMLDetailsElement>("[data-docs-drop]")];

document.addEventListener("click", (event) => {
  for (const drop of drops) if (!drop.contains(event.target as Node)) drop.open = false;
});

// Before the sidebar hears the key: on a phone Escape closes the open menu first, and the sidebar next.
document.addEventListener(
  "keydown",
  (event) => {
    const drop = event.key === "Escape" && drops.find(({ open }) => open);
    if (!drop) return;
    event.stopImmediatePropagation();
    drop.open = false;
    drop.querySelector("summary")!.focus();
  },
  true,
);

for (const drop of drops) {
  drop.addEventListener("focusout", (event) => {
    if (event.relatedTarget instanceof Node && !drop.contains(event.relatedTarget)) drop.open = false;
  });
}
