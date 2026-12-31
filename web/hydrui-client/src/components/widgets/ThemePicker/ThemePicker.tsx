import { type Theme, usePreferencesStore } from "@/store/preferencesStore";

import "./index.css";

const THEMES: { value: Theme; label: string }[] = [
  { value: "midnight", label: "Midnight" },
  { value: "black", label: "Black" },
  { value: "light", label: "Light" },
];

/** Theme choice with a preview of each one. It is applied right away. */
function ThemePicker() {
  const {
    appearance: { theme },
    actions: { setAppearance },
  } = usePreferencesStore();

  return (
    <div className="theme-picker">
      {THEMES.map(({ value, label }) => (
        <label key={value} className="theme-option">
          <input
            type="radio"
            name="theme"
            className="theme-option-radio"
            checked={theme === value}
            onChange={() => setAppearance({ theme: value })}
          />
          <span
            className={`theme-option-preview theme-option-preview-${value}`}
            aria-hidden="true"
          >
            <span className="theme-option-preview-tags" />
            <span className="theme-option-preview-files">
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
