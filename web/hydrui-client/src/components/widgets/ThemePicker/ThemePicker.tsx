import { type Theme, usePreferencesStore } from "@/store/preferencesStore";

const THEMES: { value: Theme; label: string }[] = [
  { value: "midnight", label: "Midnight" },
  { value: "black", label: "Black" },
  { value: "light", label: "Light" },
];

/** Theme choice with a preview of each one. It is applied right away. */
function ThemePicker({ compact = false }: Readonly<{ compact?: boolean }>) {
  const {
    appearance: { theme },
    actions: { setAppearance },
  } = usePreferencesStore();

  return (
    <div className={`grid grid-cols-3 gap-2.5 ${compact ? "text-sm" : ""}`}>
      {THEMES.map(({ value, label }) => (
        <label
          key={value}
          className="cursor-pointer rounded-box border border-edge px-1.25 pt-1.25 pb-2 hover:bg-hover has-checked:border-primary-edge has-checked:inset-ring-1 has-checked:inset-ring-primary-edge has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary-text"
        >
          <input
            type="radio"
            name="theme"
            className="pointer-events-none absolute opacity-0"
            checked={theme === value}
            onChange={() => setAppearance({ theme: value })}
          />
          <span
            className={`mb-1.5 flex gap-1.25 rounded-field border border-edge bg-base-200 p-1.25 ${compact ? "h-14" : "h-23"}`}
            data-theme={value}
            aria-hidden="true"
          >
            <span className="flex-1 rounded-xs bg-base-100 before:mt-2 before:mr-[25%] before:ml-2 before:block before:h-[3px] before:rounded-xs before:bg-[var(--tag-creator)] before:shadow-[0_7px_var(--tag-character),0_14px_var(--tag-unnamespaced)]" />
            <span className="grid flex-2 grid-cols-2 gap-1 rounded-xs bg-base-100 p-1.25 *:rounded-xs *:bg-tab-nested *:first:bg-primary">
              <span />
              <span />
              <span />
              <span />
            </span>
          </span>
          {label}
        </label>
      ))}
    </div>
  );
}

export default ThemePicker;
