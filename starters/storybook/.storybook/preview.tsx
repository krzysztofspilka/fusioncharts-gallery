import addonThemes, { withThemeByClassName } from "@storybook/addon-themes";
import { definePreview } from "@storybook/react-vite";
import "../src/tokens.css";

export default definePreview({
  addons: [addonThemes()],
  decorators: [
    (Story) => (
      <div className="card">
        <Story />
      </div>
    ),
    // The toolbar switch puts a class on the page. The chart sees it and takes the new colors.
    withThemeByClassName({ themes: { light: "light", dark: "dark" }, defaultTheme: "light" }),
  ],
});
