interface SettingsSectionProps {
  title: React.ReactNode;
  children: React.ReactNode;
  // A section inside of another one has a smaller title.
  nested?: boolean;
}

export function SettingsSection({
  title,
  children,
  nested = false,
}: Readonly<SettingsSectionProps>) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-3 text-sm [&_p]:leading-normal [&_p]:text-content-muted">
      <legend
        className={`mb-3 w-full border-b border-line pb-2 ${nested ? "font-medium" : "text-[0.9375rem] font-semibold"}`}
      >
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

interface SettingsRowProps {
  label: string;
  htmlFor?: string;
  className?: string;
  labelWidth?: string;
  children: React.ReactNode;
}

export function SettingsRow({
  label,
  htmlFor,
  className = "",
  labelWidth = "w-[180px]",
  children,
}: Readonly<SettingsRowProps>) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <label htmlFor={htmlFor} className={`shrink-0 font-medium ${labelWidth}`}>
        {label}
      </label>
      {children}
    </div>
  );
}
