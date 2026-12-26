import { addons } from "storybook/manager-api";
import { themes } from "storybook/theming";

// Storybook and the charts in it start in the theme of the reader's system, and follow when it changes.
addons.register("system-theme", (api) => {
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const follow = () => {
    api.setOptions({ theme: dark.matches ? themes.dark : themes.light });
    api.updateGlobals({ theme: dark.matches ? "dark" : "light" });
  };
  dark.addEventListener("change", follow);
  api.on("storyRendered", function first() {
    api.off("storyRendered", first);
    follow();
  });
});

addons.setConfig({ theme: matchMedia("(prefers-color-scheme: dark)").matches ? themes.dark : themes.light });
