import {
  GalleryHorizontalEndIcon,
  LayoutGridIcon,
  Table2Icon,
} from "lucide-react";

import {
  type FileLayoutMode,
  usePreferencesStore,
} from "@/store/preferencesStore";

const LAYOUTS: {
  value: FileLayoutMode;
  label: string;
  Icon: typeof LayoutGridIcon;
}[] = [
  { value: "mosaic", label: "Mosaic", Icon: GalleryHorizontalEndIcon },
  { value: "grid", label: "Grid", Icon: LayoutGridIcon },
  { value: "table", label: "Table", Icon: Table2Icon },
];

// Chooses how the page shows its files.
function LayoutSwitch() {
  const {
    fileLayout,
    actions: { setFileLayout },
  } = usePreferencesStore();

  return (
    <fieldset className="flex h-[calc(var(--control-height)+6px)] shrink-0 rounded-field border border-line bg-base-200 p-0.5">
      <legend className="sr-only">Layout</legend>
      {LAYOUTS.map(({ value, label, Icon }) => (
        <label
          key={value}
          title={label}
          className="relative flex h-full w-control cursor-pointer items-center justify-center rounded-[max(2px,calc(var(--radius-field)-2px))] text-content-muted hover:text-base-content has-checked:bg-base-300 has-checked:text-base-content has-focus-visible:outline-2 has-focus-visible:outline-primary-text max-sm:w-11"
        >
          <input
            type="radio"
            name="file-layout"
            className="pointer-events-none absolute opacity-0"
            checked={fileLayout === value}
            onChange={() => setFileLayout(value)}
          />
          <Icon className="size-4" />
          <span className="sr-only">{label}</span>
        </label>
      ))}
    </fieldset>
  );
}

export default LayoutSwitch;
