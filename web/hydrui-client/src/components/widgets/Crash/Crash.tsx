import { TriangleAlertIcon } from "lucide-react";
import React from "react";

import { NEW_ISSUE_URL } from "@/constants/links";

interface CrashProps {
  error?: Error | undefined;
  errorInfo?: React.ErrorInfo | undefined;
  resetErrorBoundary?: (() => void) | undefined;
  componentName?: string | undefined;
}

const Crash: React.FC<CrashProps> = ({
  error,
  errorInfo,
  resetErrorBoundary,
  componentName = "Component",
}) => {
  const newIssueURL =
    `${NEW_ISSUE_URL}?title=Crash+in+${encodeURIComponent(componentName)}` +
    `&body=Component+error:+${encodeURIComponent(String(error))}`;
  return (
    <div className="flex h-[calc(100%-2px)] max-h-full grow justify-center overflow-auto border border-red-900 bg-base-100 p-8">
      <div className="flex h-max max-w-96 flex-col items-center">
        <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-red-900">
          <TriangleAlertIcon className="size-6 text-red-400" />
        </div>

        <h3 className="mb-2 text-lg font-semibold text-base-content">
          {componentName} has crashed
        </h3>

        <p className="mb-4 text-sm leading-normal text-content-soft [&_a]:underline">
          An error occurred during component rendering. This is a bug.{" "}
          <a href={newIssueURL}>Open a bug report on GitHub?</a>
        </p>

        <p className="mb-4 text-sm leading-normal text-content-soft [&_a]:underline">
          (For privacy reasons, error information is never automatically sent
          anywhere. Please consider reporting this issue! Remember to describe
          what you were doing when it crashed.)
        </p>

        <p className="mb-4 text-sm leading-normal text-content-soft [&_a]:underline">
          If Tucana has become inaccessible, you may need to clear your local
          storage to continue. Sorry.
        </p>

        {error && (
          <div className="mb-4 w-full rounded-field border border-base-300 bg-base-200 p-4 text-left">
            <div className="mb-1 text-sm font-medium">{error.name}</div>
            <div className="text-xs wrap-break-word text-content-muted">
              {error.message}
            </div>
          </div>
        )}

        {errorInfo && (
          <details className="mb-4 w-full overflow-hidden rounded-field border border-base-300 bg-base-200">
            <summary className="cursor-pointer bg-base-100 px-4 py-3 text-xs font-medium transition-colors hover:bg-base-300">
              Render Stack
            </summary>
            <pre className="overflow-x-auto p-4 font-mono text-xs leading-normal break-all whitespace-pre-wrap text-content-muted">
              {String(errorInfo.componentStack).trim()}
            </pre>
          </details>
        )}

        {resetErrorBoundary && (
          <button onClick={resetErrorBoundary} className="btn btn-primary">
            Reset
          </button>
        )}
      </div>
    </div>
  );
};

export default Crash;
