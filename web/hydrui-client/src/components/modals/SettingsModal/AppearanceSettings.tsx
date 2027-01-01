import ThemePicker from "@/components/widgets/ThemePicker/ThemePicker";
import {
  type Corners,
  type Density,
  usePreferencesStore,
} from "@/store/preferencesStore";

import { SettingsSection } from "./SettingsSection";

interface Option<T extends string> {
  value: T;
  label: string;
}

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
    appearance: { density, corners },
    actions: { setAppearance },
  } = usePreferencesStore();

  return (
    <>
      <SettingsSection title="Theme">
        <ThemePicker />
      </SettingsSection>
      <SettingsSection title="Layout">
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
      </SettingsSection>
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
    <div className="flex items-center justify-between gap-x-4 gap-y-2 not-first-of-type:border-t not-first-of-type:border-line not-first-of-type:pt-3 max-sm:flex-wrap">
      <div>
        <div id={`${name}-label`}>{label}</div>
        <p>{description}</p>
      </div>
      <div
        className="flex rounded-field border border-edge bg-base-200 p-0.75 max-sm:w-full"
        role="radiogroup"
        aria-labelledby={`${name}-label`}
      >
        {options.map((option) => (
          <label
            key={option.value}
            className="flex h-[calc(var(--control-height)-2px)] cursor-pointer items-center rounded-[max(2px,calc(var(--radius-field)-3px))] px-3.5 text-content-soft has-checked:bg-primary has-checked:text-primary-content has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary-text max-sm:h-10 max-sm:flex-1 max-sm:justify-center"
          >
            <input
              type="radio"
              name={name}
              className="pointer-events-none absolute opacity-0"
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
