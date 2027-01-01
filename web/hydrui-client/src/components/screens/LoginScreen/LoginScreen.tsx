import { LockIcon, UserRoundIcon } from "lucide-react";
import React, { useState } from "react";

import GateScreen, {
  GateError,
  GateField,
  GateHeading,
} from "@/components/screens/GateScreen/GateScreen";
import { GATE_STEP, GATE_SUBMIT } from "@/components/screens/GateScreen/styles";
import { client, useApiActions, verifyAuthentication } from "@/store/apiStore";

const LoginScreen: React.FC = () => {
  const { setAuthenticated } = useApiActions();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      if (response.status !== 200) {
        setError("Wrong username or password.");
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
      setError("No answer from the Tucana server.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <GateScreen>
      <form className={GATE_STEP} onSubmit={handleSubmit}>
        <div>
          <GateHeading>Sign in to Tucana</GateHeading>
          <p className="pt-2 text-content-soft">
            Use the account set up on this server.
          </p>
        </div>
        <GateField
          label="Username"
          icon={UserRoundIcon}
          name="username"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        <GateField
          label="Password"
          icon={LockIcon}
          secret
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <GateError>{error}</GateError>}
        <button type="submit" className={GATE_SUBMIT} disabled={isLoading}>
          {isLoading ? "Signing in" : "Sign in"}
        </button>
      </form>
    </GateScreen>
  );
};

export default LoginScreen;
