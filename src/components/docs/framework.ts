import { useSyncExternalStore } from "react";
import { DEFAULT_FRAMEWORK, FRAMEWORK_ATTRIBUTE, FRAMEWORK_KEY, isDocFramework, type DocFramework } from "@/lib/docs/frameworks";

/** The reader's framework. It lives on <html>, where the styles read it, so the switch and every example agree. */
const CHANGED = "docs-framework";

function current(): DocFramework {
  const value = document.documentElement.getAttribute(FRAMEWORK_ATTRIBUTE);
  return isDocFramework(value) ? value : DEFAULT_FRAMEWORK;
}

export function setFramework(framework: DocFramework): void {
  document.documentElement.setAttribute(FRAMEWORK_ATTRIBUTE, framework);
  try {
    localStorage.setItem(FRAMEWORK_KEY, framework);
  } catch {
    // Kept for this page only.
  }
  window.dispatchEvent(new Event(CHANGED));
}

export function onFramework(listener: () => void): () => void {
  window.addEventListener(CHANGED, listener);
  return () => window.removeEventListener(CHANGED, listener);
}

export const useFramework = () => useSyncExternalStore(onFramework, current, () => DEFAULT_FRAMEWORK);
