import React, { useCallback, useRef, useState } from "react";

import PushButton from "@/components/widgets/PushButton/PushButton";
import ToastContainer from "@/components/widgets/Toast/ToastContainer";
import { client, useApiActions, verifyAuthentication } from "@/store/apiStore";

const LoginScreen: React.FC = () => {
  const { setAuthenticated } = useApiActions();
  const inputUsername = useRef("");
  const inputPassword = useRef("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(
    async (username: string, password: string) => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch("/login", {
          method: "POST",
          body: JSON.stringify({ username, password }),
        });
        if (response.status !== 200) {
          setError("Invalid username or password.");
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
      }
    },
    [setAuthenticated],
  );

  const handleSubmit = useCallback(
    async (
      e: React.FormEvent<HTMLFormElement> | React.MouseEvent<HTMLButtonElement>,
    ) => {
      e.preventDefault();
      await submit(inputUsername.current, inputPassword.current);
    },
    [submit],
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-base-200">
      <div className="w-full max-w-md rounded-box bg-base-100 p-6">
        <h1 className="mb-6 text-center text-2xl font-bold text-base-content">
          Tucana Login
        </h1>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="username" className="mb-2 block text-content-soft">
              Username
            </label>
            <input
              type="text"
              id="username"
              onChange={(e) => (inputUsername.current = e.target.value)}
              className="input w-full"
              placeholder="Username"
              required
            />
          </div>

          <div className="mb-6">
            <label htmlFor="password" className="mb-2 block text-content-soft">
              Password
            </label>
            <input
              type="password"
              id="password"
              onChange={(e) => (inputPassword.current = e.target.value)}
              className="input w-full"
              placeholder="Password"
              required
            />
          </div>

          {error && (
            <div className="mb-4 rounded-field border border-red-500 bg-red-900/50 p-3 text-red-200">
              {error}
            </div>
          )}

          <PushButton
            disabled={isLoading}
            variant="primary"
            onClick={handleSubmit}
          >
            {isLoading ? "Logging in..." : "Log in"}
          </PushButton>
        </form>
      </div>
      <ToastContainer />
    </div>
  );
};

export default LoginScreen;
