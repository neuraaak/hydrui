interface PushButtonProps {
  children: React.ReactNode;
  className?: string;
  onClick: React.MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "danger" | "muted" | undefined;
}

const VARIANTS = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  danger: "btn-error",
  muted: "btn-ghost text-content-soft hover:text-base-content",
};

const PushButton: React.FC<PushButtonProps> = ({
  children,
  className,
  onClick,
  disabled,
  variant = "primary",
}: PushButtonProps) => {
  return (
    <button
      className={`btn ${VARIANTS[variant]} ${className ?? ""}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
};

export default PushButton;
