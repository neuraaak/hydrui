import React, { useEffect, useState } from "react";

import GateScreen, {
  GateError,
} from "@/components/screens/GateScreen/GateScreen";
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
    <GateScreen>
      <div className="gate-step">
        <h1 className="gate-heading">Opening your library</h1>
        {isLoading && (
          <div className="gate-status" role="status">
            <span className="gate-spinner" />
            <p>Creating a session</p>
          </div>
        )}
        {error && <GateError>{error}</GateError>}
      </div>
    </GateScreen>
  );
};

export default NoAuthScreen;
