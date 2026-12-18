/** Vite's `?raw` imports, used by the tests that read the module's own source. */
declare module '*?raw' {
  const text: string;
  export default text;
}
