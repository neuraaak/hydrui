import { QUICK_FILTERS } from "./quickFilters";

interface QuickFilterBarProps {
  total: number;
  counts: number[];
  value: string | null;
  onChange: (filterId: string | null) => void;
}

function Chip({
  label,
  hint,
  count,
  pressed,
  onClick,
}: Readonly<{
  label: string;
  hint: string;
  count: number;
  pressed: boolean;
  onClick: () => void;
}>) {
  return (
    <button
      type="button"
      title={hint}
      aria-pressed={pressed}
      onClick={onClick}
      className="flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-edge px-3 text-sm text-content-soft hover:bg-hover hover:text-base-content focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary-text aria-pressed:border-base-content aria-pressed:bg-base-content aria-pressed:text-base-100 max-sm:h-9"
    >
      {label}
      <span className="text-xs tabular-nums opacity-70">
        {count.toLocaleString()}
      </span>
    </button>
  );
}

// Chips that narrow the page to a kind of file.
function QuickFilterBar({
  total,
  counts,
  value,
  onChange,
}: Readonly<QuickFilterBarProps>) {
  return (
    <fieldset className="flex min-w-0 shrink-0 [scrollbar-width:none] gap-1.5 overflow-x-auto px-panel py-1">
      <legend className="sr-only">Quick filters</legend>
      <Chip
        label="All"
        hint="Every file of the page"
        count={total}
        pressed={value === null}
        onClick={() => onChange(null)}
      />
      {QUICK_FILTERS.map(({ id, label, hint }, i) => (
        <Chip
          key={id}
          label={label}
          hint={hint}
          count={counts[i] ?? 0}
          pressed={value === id}
          onClick={() => onChange(value === id ? null : id)}
        />
      ))}
    </fieldset>
  );
}

export default QuickFilterBar;
