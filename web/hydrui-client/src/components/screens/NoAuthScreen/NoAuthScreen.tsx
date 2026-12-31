import React, { useEffect, useState } from "react";

import ToastContainer from "@/components/widgets/Toast/ToastContainer";
import { client, useApiActions, verifyAuthentication } from "@/store/apiStore";

let globalLogin: Promise<void> | undefined = undefined;

const NoAuthScreen: React.FC = () => {
  const { setAuthenticated } = useApiActions();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function logIn() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch("/login", {
          method: "POST",
          body: JSON.stringify({ username: "", password: "" }),
        });
        if (response.status !== 200) {
          setError("Failed to create a session.");
          return;
        }
        if (await verifyAuthentication(client, "", "")) {
          setAuthenticated(true);
        } else {
          setError(
            "Hydrus API key is invalid. Check Tucana server configuration.",
          );
        }
      } catch (err) {
        setError("Failed to connect to Hydrus API.");
        console.error(err);
      } finally {
        setIsLoading(false);
        globalLogin = undefined;
      }
    }
    if (!globalLogin) {
      globalLogin = logIn();
    }
  }, [setAuthenticated]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-base-200">
      <div className="w-full max-w-md rounded-box bg-base-100 p-6">
        <h1 className="mb-6 text-center text-2xl font-bold text-base-content">
          Start Session
        </h1>
        {isLoading && <p className="text-center">Creating session...</p>}
        {error && (
          <div className="mb-4 rounded-field border border-red-500 bg-red-900/50 p-3 text-red-200">
            {error}
          </div>
        )}
      </div>
      <ToastContainer />
    </div>
  );
};

export default NoAuthScreen;
