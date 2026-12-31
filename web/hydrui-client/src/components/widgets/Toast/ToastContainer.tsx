import React from "react";

import { useToastStore } from "@/store/toastStore";

import { Toast } from "./Toast";

const ToastContainer: React.FC = () => {
  const {
    actions: { removeToast, pauseToast, resumeToast, updateToastTime },
    toasts,
  } = useToastStore();

  return (
    <div
      className="fixed top-20 right-6 z-100 flex flex-col gap-2"
      role="region"
      aria-label="Notifications"
    >
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          toast={toast}
          onRemove={removeToast}
          onPause={pauseToast}
          onResume={resumeToast}
          onTimeUpdate={updateToastTime}
        />
      ))}
    </div>
  );
};

export default ToastContainer;
