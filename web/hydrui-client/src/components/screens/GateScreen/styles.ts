/** One step of a form. It slides in when it replaces the previous one. */
export const GATE_STEP =
  "flex animate-gate-in flex-col gap-5.5 motion-reduce:animate-none";

/** The main button of a step. It keeps its color while it is disabled. */
export const GATE_SUBMIT =
  "btn btn-primary h-auto min-h-12.5 w-full gap-2 text-base font-medium disabled:bg-primary! disabled:text-primary-content! disabled:opacity-70";

export const GATE_LINK =
  "self-center px-2.5 py-1.5 text-sm font-medium text-primary-text underline-offset-3 hover:underline max-md:min-h-11 max-md:pt-3";
