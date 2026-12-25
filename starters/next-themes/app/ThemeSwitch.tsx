"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const THEMES = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

export function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  // The server cannot know the saved theme, so no option is checked until the browser takes over.
  const inBrowser = useSyncExternalStore(() => () => {}, () => true, () => false);
  return (
    <p>
      {THEMES.map(({ value, label }) => (
        <label key={value}>
          <input type="radio" name="theme" checked={inBrowser && theme === value} onChange={() => setTheme(value)} /> {label}{" "}
        </label>
      ))}
    </p>
  );
}
