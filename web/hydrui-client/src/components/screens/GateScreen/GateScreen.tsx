import {
  AlertCircleIcon,
  EyeIcon,
  EyeOffIcon,
  type LucideIcon,
} from "lucide-react";
import React, { useId, useState } from "react";

import toucanUrl from "@/assets/logo.svg";
import sceneUrl from "@/assets/scene.svg";
import ToastContainer from "@/components/widgets/Toast/ToastContainer";

import "./index.css";

/** Layout of the screens shown before the library: setup and sign in. */
const GateScreen: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <main className="gate-screen">
    <div className="gate-art" aria-hidden="true">
      <img className="gate-art-scene" src={sceneUrl} alt="" />
      <img className="gate-art-toucan" src={toucanUrl} alt="" />
    </div>
    <div className="gate-panel">
      <div className="gate-content">{children}</div>
    </div>
    <ToastContainer />
  </main>
);

interface GateFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  icon: LucideIcon;
  /** Hides the value, with a button to show it. */
  secret?: boolean;
  /** Shown at the end of the label row. */
  counter?: string;
  help?: string;
  error?: string | null;
  ref?: React.Ref<HTMLInputElement>;
}

export const GateField: React.FC<GateFieldProps> = ({
  label,
  icon: Icon,
  secret = false,
  counter,
  help,
  error,
  ref,
  ...inputProps
}) => {
  const id = useId();
  const [isVisible, setIsVisible] = useState(false);
  const note = error || help;

  return (
    <div className="gate-field">
      <div className="gate-field-label">
        <label htmlFor={id}>{label}</label>
        {counter && <span className="gate-field-counter">{counter}</span>}
      </div>
      <div className="gate-field-control">
        <Icon aria-hidden="true" />
        <input
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          {...inputProps}
          ref={ref}
          id={id}
          type={secret && !isVisible ? "password" : "text"}
          aria-invalid={!!error}
          aria-describedby={note ? `${id}-note` : undefined}
        />
        {secret && (
          <button
            type="button"
            aria-label={isVisible ? `Hide ${label}` : `Show ${label}`}
            onClick={() => setIsVisible(!isVisible)}
          >
            {isVisible ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        )}
      </div>
      {note && (
        <p
          id={`${id}-note`}
          className={`gate-field-note ${error ? "error" : ""}`}
          role={error ? "alert" : undefined}
        >
          {note}
        </p>
      )}
    </div>
  );
};

export const GateError: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <p className="gate-error" role="alert">
    <AlertCircleIcon aria-hidden="true" />
    {children}
  </p>
);

export default GateScreen;
