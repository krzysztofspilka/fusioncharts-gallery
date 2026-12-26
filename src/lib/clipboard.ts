function legacyCopy(text: string): boolean {
  const focused = document.activeElement;
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  // While a modal dialog is open the rest of the page is inert, and text there can't be selected: the field goes in the dialog.
  const host = [...document.querySelectorAll("dialog[open]")].at(-1) ?? document.body;
  host.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
  return ok;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return legacyCopy(text);
  }
}

/** Copies at once, for a click that also opens another tab: a page in the background may not use the clipboard any more. */
export async function copyBeforeLeaving(text: string): Promise<boolean> {
  return legacyCopy(text) || copyText(text);
}
