/** The black line over every page. A reader who closes it keeps it closed on every page, until its version changes. */
export const NOTICE = { text: "Don't redistribute, for internal purposes only. Version 0.1.", version: "0.1" };

const KEY = "fc-notice";

/** Runs before the first paint, so a closed notice never flashes. The attribute gives its room back to the page. */
export const noticeInitScript = `try{if(localStorage.getItem(${JSON.stringify(KEY)})===${JSON.stringify(NOTICE.version)})document.documentElement.setAttribute("data-notice-closed","")}catch(e){}`;

export function initNotice() {
  const root = document.documentElement;
  const button = document.querySelector<HTMLButtonElement>("[data-notice-close]")!;
  button.addEventListener("click", (event) => {
    root.setAttribute("data-notice-closed", "");
    // Closed from the keyboard, the focus goes on to the next thing in the bar.
    if (event.detail === 0) document.querySelector<HTMLElement>(".bar-logo")?.focus();
    try {
      localStorage.setItem(KEY, NOTICE.version);
    } catch {
      // Without storage it stays closed on this page only.
    }
  });
  // The Back button can bring back a page as it was before the notice was closed on another one.
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    try {
      root.toggleAttribute("data-notice-closed", localStorage.getItem(KEY) === NOTICE.version);
    } catch {
      // Without storage there is nothing to remember.
    }
  });
}
