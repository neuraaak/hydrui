import React, { useEffect, useState } from "react";

import GateScreen, {
  GateError,
  GateHeading,
} from "@/components/screens/GateScreen/GateScreen";
import { GATE_STEP } from "@/components/screens/GateScreen/styles";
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
      <div className={GATE_STEP}>
        <GateHeading>Opening your library</GateHeading>
        {isLoading && (
          <output className="flex items-center gap-3.5 rounded-field bg-primary-edge/14 px-4 py-3.5 text-content-soft">
            <span className="loading size-5.5 flex-none text-primary-edge" />
            <span>Creating a session</span>
          </output>
        )}
        {error && <GateError>{error}</GateError>}
      </div>
    </GateScreen>
  );
};

export default NoAuthScreen;
