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

/** Layout of the screens shown before the library: setup and sign in. */
const GateScreen: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <main className="flex h-dvh bg-base-200 text-base-content max-md:flex-col max-md:overflow-y-auto [&_:is(button,a):focus-visible]:outline-2 [&_:is(button,a):focus-visible]:outline-offset-2 [&_:is(button,a):focus-visible]:outline-primary-text">
    <div
      className="relative flex flex-[0_0_46%] items-center justify-center overflow-hidden bg-[#101a42] max-md:flex-[0_0_214px]"
      aria-hidden="true"
    >
      <img
        className="absolute inset-0 size-full object-cover"
        src={sceneUrl}
        alt=""
      />
      <img
        className="relative w-[min(64%,400px)] animate-gate-float max-md:w-34 motion-reduce:animate-none"
        src={toucanUrl}
        alt=""
      />
    </div>
    <div className="flex min-w-0 flex-1 overflow-y-auto bg-base-200 px-12 py-8 max-md:relative max-md:-mt-5.5 max-md:flex-[1_0_auto] max-md:overflow-visible max-md:rounded-t-[22px] max-md:px-5 max-md:pt-6.5">
      <div className="m-auto flex w-full max-w-105 flex-col gap-6.5 max-md:my-0">
        {children}
      </div>
    </div>
    <ToastContainer />
  </main>
);

/** Title of a step. It can get the focus when the step changes. */
export const GateHeading: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <h1
    className="text-3xl leading-[1.15] font-[650] tracking-tight text-base-content outline-none"
    tabIndex={-1}
  >
    {children}
  </h1>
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
    <div className="flex flex-col gap-2">
      <div className="flex justify-between text-sm font-medium">
        <label htmlFor={id}>{label}</label>
        {counter && (
          <span className="font-normal text-content-muted tabular-nums">
            {counter}
          </span>
        )}
      </div>
      <div className="input h-12 w-full gap-0 bg-base-100 p-0 text-content-muted has-[[aria-invalid=true]]:[--input-color:var(--color-red-400)]!">
        <Icon className="ml-3.5 w-4.25 flex-none" aria-hidden="true" />
        {/* 16px keeps iOS from zooming in on the field. */}
        <input
          className="h-full min-w-0 flex-1 px-2.5 text-base text-base-content outline-none"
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
            className="flex h-full w-11 flex-none items-center justify-center hover:text-base-content"
            aria-label={isVisible ? `Hide ${label}` : `Show ${label}`}
            onClick={() => setIsVisible(!isVisible)}
          >
            {isVisible ? (
              <EyeOffIcon className="w-4.25" />
            ) : (
              <EyeIcon className="w-4.25" />
            )}
          </button>
        )}
      </div>
      {note && (
        <p
          id={`${id}-note`}
          className={`text-sm ${error ? "text-red-400" : "text-content-muted"}`}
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
  <p className="flex items-center gap-2 font-medium text-red-400" role="alert">
    <AlertCircleIcon className="w-4.25 flex-none" aria-hidden="true" />
    {children}
  </p>
);

export default GateScreen;
