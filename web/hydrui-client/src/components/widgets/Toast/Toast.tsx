import { XIcon } from "lucide-react";
import React, { useEffect, useRef } from "react";

import PushButton from "@/components/widgets/PushButton/PushButton";
import {
  Toast as ToastType,
  ToastType as ToastVariant,
} from "@/store/toastStore";

const ANIMATION_INTERVAL = 100;

const getToastClass = (type: ToastVariant) => {
  switch (type) {
    case "error":
      return "border border-red-500 bg-base-300/50 text-red-100 backdrop-blur-xs";
    case "warning":
      return "border border-yellow-500 bg-base-300/50 text-yellow-100 backdrop-blur-xs";
    case "info":
      return "border border-info bg-base-300/50 text-base-content backdrop-blur-xs";
    case "success":
      return "border border-green-500 bg-base-300/50 text-green-100 backdrop-blur-xs";
  }
};

const getProgressBarClass = (type: ToastVariant) => {
  switch (type) {
    case "error":
      return "bg-red-500";
    case "warning":
      return "bg-yellow-500";
    case "info":
      return "bg-info";
    case "success":
      return "bg-green-500";
  }
};

interface ToastProps {
  toast: ToastType;
  onRemove: (id: string) => void;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onTimeUpdate: (id: string, remainingTime: number) => void;
}

export const Toast: React.FC<ToastProps> = ({
  toast,
  onRemove,
  onPause,
  onResume,
  onTimeUpdate,
}) => {
  const progressTimerRef = useRef<number | undefined>(undefined);
  const lastUpdateRef = useRef<number>(Date.now());

  // Handle progress updates
  useEffect(() => {
    if (!toast.duration) return;

    const updateProgress = () => {
      const now = Date.now();
      const elapsed = toast.isPaused ? 0 : now - lastUpdateRef.current;
      lastUpdateRef.current = now;

      const newRemainingTime = Math.max(
        0,
        (toast.remainingTime || 0) - elapsed,
      );
      onTimeUpdate(toast.id, newRemainingTime);

      if (newRemainingTime <= 0) {
        onRemove(toast.id);
        return;
      }

      progressTimerRef.current = window.setTimeout(
        updateProgress,
        ANIMATION_INTERVAL,
      );
    };

    progressTimerRef.current = window.setTimeout(
      updateProgress,
      ANIMATION_INTERVAL,
    );

    return () => {
      if (progressTimerRef.current) {
        window.clearTimeout(progressTimerRef.current);
      }
    };
  }, [
    toast.id,
    toast.duration,
    toast.isPaused,
    toast.remainingTime,
    onTimeUpdate,
    onRemove,
  ]);

  const progress =
    toast.duration && toast.remainingTime
      ? (toast.remainingTime / toast.duration) * 100
      : 100;

  return (
    <div
      className={`relative w-80 overflow-hidden rounded-field border bg-base-100 p-4 shadow-popup ${getToastClass(toast.type)}`}
      onMouseEnter={() => onPause(toast.id)}
      onMouseLeave={() => onResume(toast.id)}
      role="alert"
    >
      <div className="flex items-start gap-2">
        <div className="grow">{toast.message}</div>
        {toast.actions.length === 0 ? (
          <button
            onClick={() => onRemove(toast.id)}
            className="text-current opacity-60 transition-opacity hover:opacity-100"
            aria-label="Close notification"
          >
            <XIcon className="size-5 cursor-pointer" />
          </button>
        ) : null}
      </div>

      {/* Actions */}
      {toast.actions.length > 0 ? (
        <div className="mt-2 flex gap-2">
          {toast.actions.map((action) => (
            <PushButton
              onClick={action.callback}
              variant={action.variant}
              key={action.label}
            >
              {action.label}
            </PushButton>
          ))}
        </div>
      ) : null}

      {/* Progress bar */}
      {toast.duration ? (
        <div className="absolute inset-x-0 bottom-0 h-1 bg-black/10">
          <div
            className={`h-full transition-all duration-100 ease-linear ${getProgressBarClass(toast.type)}`}
            style={{ width: `${progress}%` }}
          />
        </div>
      ) : toast.progress !== undefined ? (
        <div className="absolute inset-x-0 bottom-0 h-1 bg-black/10">
          <div
            className={`h-full transition-all duration-100 ease-linear ${getProgressBarClass(toast.type)} ${toast.progress === "indeterminate" ? "w-1/2 animate-indeterminate motion-reduce:translate-x-1/2 motion-reduce:animate-none" : ""}`}
            style={
              typeof toast.progress === "number"
                ? { width: `${toast.progress}%` }
                : undefined
            }
          />
        </div>
      ) : null}
    </div>
  );
};
