import { useThemeChoice, type SiteThemeChoice } from "@/components/theme";
import { AutoThemeIcon, MoonIcon, SunIcon } from "@/components/Icon";

const THEMES = [
  { value: "auto", label: "Auto", Icon: AutoThemeIcon },
  { value: "light", label: "Light", Icon: SunIcon },
  { value: "dark", label: "Dark", Icon: MoonIcon },
] as const;

/** The theme of the demos and docs: a native menu under one icon, so it works the same with a finger and a keyboard. */
export function ThemePicker({ start }: { start: SiteThemeChoice }) {
  const { choice, choose } = useThemeChoice(start);
  const { Icon } = THEMES.find((theme) => theme.value === choice)!;
  return (
    <div className="bar-icon relative">
      <Icon size={19} />
      <select
        aria-label="Theme"
        title="Theme"
        value={choice}
        onChange={(e) => choose(e.target.value as SiteThemeChoice)}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
      >
        {THEMES.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
}
