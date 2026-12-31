import { useState } from "react";
import { ErrorBoundary } from "react-error-boundary";

import LoginScreen from "@/components/screens/LoginScreen/LoginScreen";
import MainScreen from "@/components/screens/MainScreen/MainScreen";
import NoAuthScreen from "@/components/screens/NoAuthScreen/NoAuthScreen";
import SetupScreen from "@/components/screens/SetupScreen/SetupScreen";
import Crash from "@/components/widgets/Crash/Crash";
import { useApiStore } from "@/store/apiStore";
import { isDemoMode, isServerMode, noAuth } from "@/utils/modes";

function AppImpl() {
  const {
    isAuthenticated,
    checkingAuthentication,
    actions: { setAuthenticated },
  } = useApiStore();

  if (!isAuthenticated && isDemoMode) {
    setAuthenticated(true);
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="loading size-8 loading-spinner text-content-muted"></div>
      </div>
    );
  }

  if (checkingAuthentication) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="loading size-8 loading-spinner text-content-muted"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (isServerMode) {
      if (noAuth) {
        return <NoAuthScreen />;
      } else {
        return <LoginScreen />;
      }
    } else {
      return <SetupScreen />;
    }
  }
  return <MainScreen />;
}

export function App() {
  const [errorInfo, setErrorInfo] = useState<React.ErrorInfo>();
  return (
    <ErrorBoundary
      fallbackRender={(props) => (
        <Crash componentName="Tucana" errorInfo={errorInfo} {...props} />
      )}
      onError={(_, errorInfo) => setErrorInfo(errorInfo)}
    >
      <AppImpl />
    </ErrorBoundary>
  );
}
