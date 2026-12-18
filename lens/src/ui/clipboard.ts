/**
 * Copy text on a viewer's action. Call it synchronously from the click handler: the
 * asynchronous clipboard write and the legacy fallback both need the user activation.
 */

/**
 * @param scratch where the fallback's temporary textarea goes. Passing a node inside the
 *   Lens shadow root keeps focus inside the panel while the copy runs.
 * @returns whether the text reached the clipboard.
 */
export async function copyText(doc: Document, text: string, scratch: Node & ParentNode): Promise<boolean> {
  const clipboard = doc.defaultView?.navigator?.clipboard;
  if (clipboard && typeof clipboard.writeText === 'function') {
    try {
      await clipboard.writeText(text);
      return true;
    } catch {
      // Blocked (no permission, or a frame without clipboard-write): try the legacy path.
    }
  }
  return legacyCopy(doc, text, scratch);
}

function legacyCopy(doc: Document, text: string, scratch: Node & ParentNode): boolean {
  if (typeof doc.execCommand !== 'function') return false;
  const root = scratch.getRootNode() as Document | ShadowRoot;
  const previous = root.activeElement as HTMLElement | null;
  const area = doc.createElement('textarea');
  area.className = 'fl-clip';
  area.readOnly = true;
  area.tabIndex = -1;
  area.setAttribute('aria-hidden', 'true');
  area.value = text;
  scratch.append(area);
  let copied = false;
  try {
    area.focus({ preventScroll: true });
    area.select();
    area.setSelectionRange(0, text.length);
    copied = doc.execCommand('copy');
  } catch {
    copied = false;
  }
  area.remove();
  if (previous && typeof previous.focus === 'function') previous.focus({ preventScroll: true });
  return copied;
}
