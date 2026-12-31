import {
  type Corners,
  type Density,
  type Theme,
  usePreferencesStore,
} from "@/store/preferencesStore";

interface Option<T extends string> {
  value: T;
  label: string;
}

const THEMES: Option<Theme>[] = [
  { value: "midnight", label: "Midnight" },
  { value: "black", label: "Black" },
  { value: "light", label: "Light" },
];

const DENSITIES: Option<Density>[] = [
  { value: "compact", label: "Compact" },
  { value: "normal", label: "Normal" },
  { value: "comfortable", label: "Comfortable" },
];

const CORNERS: Option<Corners>[] = [
  { value: "subtle", label: "Subtle" },
  { value: "medium", label: "Medium" },
  { value: "round", label: "Round" },
];

function AppearanceSettings() {
  const {
    appearance: { theme, density, corners },
    actions: { setAppearance },
  } = usePreferencesStore();

  return (
    <>
      <fieldset>
        <legend>Theme</legend>
        <div className="appearance-themes">
          {THEMES.map(({ value, label }) => (
            <label key={value} className="appearance-theme">
              <input
                type="radio"
                name="appearance-theme"
                className="appearance-radio"
                checked={theme === value}
                onChange={() => setAppearance({ theme: value })}
              />
              <span
                className={`appearance-theme-preview appearance-theme-preview-${value}`}
                aria-hidden="true"
              >
                <span className="appearance-theme-preview-tags" />
                <span className="appearance-theme-preview-files">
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
      </fieldset>
      <fieldset>
        <legend>Layout</legend>
        <SegmentedControl
          name="appearance-density"
          label="Density"
          description="Height of rows and buttons, and the space around them."
          options={DENSITIES}
          value={density}
          onChange={(value) => setAppearance({ density: value })}
        />
        <SegmentedControl
          name="appearance-corners"
          label="Corners"
          description="How rounded panels, buttons and thumbnails are."
          options={CORNERS}
          value={corners}
          onChange={(value) => setAppearance({ corners: value })}
        />
      </fieldset>
    </>
  );
}

function SegmentedControl<T extends string>({
  name,
  label,
  description,
  options,
  value,
  onChange,
}: Readonly<{
  name: string;
  label: string;
  description: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}>) {
  return (
    <div className="appearance-row">
      <div>
        <div id={`${name}-label`}>{label}</div>
        <p>{description}</p>
      </div>
      <div
        className="appearance-segments"
        role="radiogroup"
        aria-labelledby={`${name}-label`}
      >
        {options.map((option) => (
          <label key={option.value} className="appearance-segment">
            <input
              type="radio"
              name={name}
              className="appearance-radio"
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </div>
  );
}

export default AppearanceSettings;
