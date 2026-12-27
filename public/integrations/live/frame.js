/**
 * Runs first in every demo under /integrations/live, before the demo's own code. The demo shows in a frame on its
 * integration's page, and this file joins the two: the demo takes the card's light or dark theme, and the frame takes
 * the height of the demo. Opened by itself, a demo follows the reader's system.
 */
(() => {
  // The part of the page that has the height of the demo is <main>, unless the build names another. With "none"
  // the frame keeps the height it has. A demo about themes puts its own class on the page.
  const { content = "main", theme } = document.currentScript.dataset;
  const root = document.documentElement;
  const frame = window.frameElement;
  const card = frame?.closest("[data-theme]");
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  const isDark = () => (card ? card.dataset.theme === "dark" : system.matches);

  // A demo with a router reads its address, and expects the folder and not the file in it.
  history.replaceState(history.state, "", location.href.replace(/\/index\.html(?=$|[?#])/, "/"));

  // The demos share the site's address, so what one stores would reach the site. Each keeps its notes to itself.
  for (const name of ["localStorage", "sessionStorage"]) {
    const notes = new Map();
    const value = {
      getItem: (key) => notes.get(String(key)) ?? null,
      setItem: (key, text) => void notes.set(String(key), String(text)),
      removeItem: (key) => void notes.delete(String(key)),
      clear: () => notes.clear(),
      key: (index) => [...notes.keys()][index] ?? null,
      get length() {
        return notes.size;
      },
    };
    Object.defineProperty(window, name, { value });
  }

  // Some demos ask the browser for the system's theme. Here the card is the system.
  const asking = new Set();
  const ask = window.matchMedia.bind(window);
  window.matchMedia = (query) => {
    const wanted = /^\(prefers-color-scheme:\s*(dark|light)\)$/.exec(query.trim())?.[1];
    if (!wanted) return ask(query);
    const answer = new EventTarget();
    Object.defineProperty(answer, "matches", { get: () => isDark() === (wanted === "dark") });
    answer.media = query;
    answer.onchange = null;
    answer.addListener = (listener) => answer.addEventListener("change", listener);
    answer.removeListener = (listener) => answer.removeEventListener("change", listener);
    asking.add(answer);
    return answer;
  };

  // Until a demo has its styles, the browser paints an empty page in this color scheme. One that differs from the card's
  // would flash. A demo about themes may set its own, and keeps that.
  let scheme = "";
  const paint = () => {
    if (theme !== "own") root.classList.toggle("dark", isDark());
    if (theme !== "own" || root.style.colorScheme === scheme) root.style.colorScheme = scheme = isDark() ? "dark" : "light";
    for (const answer of asking) {
      const change = Object.assign(new Event("change"), { matches: answer.matches, media: answer.media });
      answer.dispatchEvent(change);
      answer.onchange?.(change);
    }
  };
  paint();
  if (card) new MutationObserver(paint).observe(card, { attributeFilter: ["data-theme"] });
  else system.addEventListener("change", paint);
  if (!frame) return;

  // Escape leaves the card's fullscreen from inside the demo too, unless the demo uses the key itself.
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !event.defaultPrevented) frame.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  });

  // The demo stands on the card's own white, or its dark, as the charts of the other pages do.
  const ground = new CSSStyleSheet();
  ground.replaceSync(":root { --background: #ffffff !important; } .dark { --background: #14161d !important; }");
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, ground];

  if (content === "none") return;
  let main = null;
  const size = new ResizeObserver(() => {
    if (main?.isConnected) frame.style.height = `${Math.ceil(main.getBoundingClientRect().bottom + window.scrollY)}px`;
  });
  // A framework adds that part when it is ready, and may replace it later.
  const find = () => {
    const found = document.querySelector(content);
    if (found === main) return;
    size.disconnect();
    main = found;
    if (main) size.observe(main);
  };
  new MutationObserver(find).observe(root, { childList: true, subtree: true });
  find();
})();
