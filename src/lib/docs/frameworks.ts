/** The frameworks the docs write every example in. A tab picked over any code or text sets it for the whole site. */
export const DOC_FRAMEWORKS = [
  { id: "javascript", label: "JavaScript" },
  { id: "react", label: "React" },
  { id: "angular", label: "Angular" },
  { id: "vue", label: "Vue" },
  { id: "svelte", label: "Svelte" },
] as const;

export type DocFramework = (typeof DOC_FRAMEWORKS)[number]["id"];

export const DEFAULT_FRAMEWORK: DocFramework = "javascript";

export const FRAMEWORK_KEY = "fc-docs-framework";

/** The attribute on <html> that says which framework is on. The styles show the code written for it. */
export const FRAMEWORK_ATTRIBUTE = "data-framework";

export const isDocFramework = (value: unknown): value is DocFramework => DOC_FRAMEWORKS.some(({ id }) => id === value);

/** Runs in the <head> before the page paints, so the code of the reader's framework shows from the start. */
export const frameworkInitScript = `(function(){var f=null;try{f=localStorage.getItem('${FRAMEWORK_KEY}')}catch(e){}document.documentElement.setAttribute('${FRAMEWORK_ATTRIBUTE}',${JSON.stringify(DOC_FRAMEWORKS.map(({ id }) => id))}.indexOf(f)<0?'${DEFAULT_FRAMEWORK}':f)})();`;
