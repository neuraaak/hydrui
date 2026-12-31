import React, { useCallback, useEffect, useRef, useState } from "react";

import PushButton from "@/components/widgets/PushButton/PushButton";
import ToastContainer from "@/components/widgets/Toast/ToastContainer";
import { GETTING_STARTED_URL } from "@/constants/links";
import { client, useApiStore, verifyAuthentication } from "@/store/apiStore";

const SetupScreen: React.FC = () => {
  const {
    apiKey,
    baseUrl,
    actions: { setCredentials, setAuthenticated },
  } = useApiStore();

  const apiKeyInput = useRef<HTMLInputElement>(null);
  const baseUrlInput = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(
    async (baseUrl: string, apiKey: string) => {
      setIsLoading(true);
      setError(null);

      try {
        const success = await verifyAuthentication(client, apiKey, baseUrl);
        if (!success) {
          // On failure, try again without a slash if there is a trailing slash.
          if (baseUrl.endsWith("/")) {
            baseUrl = baseUrl.slice(0, baseUrl.length - 1);
          }
          const success = await verifyAuthentication(client, apiKey, baseUrl);
          if (!success) {
            setError(
              "Bad URL or invalid API key. Please check your key and try again.",
            );
            return;
          }
        }
        setCredentials(apiKey, baseUrl);
        setAuthenticated(true);
      } catch (err) {
        setError(
          "Failed to connect to Hydrus API. Please check the URL and try again.",
        );
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    },
    [setCredentials, setAuthenticated],
  );

  // Check URL hash parameters on mount
  useEffect(() => {
    if (
      window.location.hash &&
      window.location.hash.startsWith("#") &&
      !isLoading
    ) {
      const hashParams = new URLSearchParams(window.location.hash.slice(1));
      const hashBaseUrl = hashParams.get("baseUrl");
      const hashApiKey = hashParams.get("apiKey");

      if (hashBaseUrl && hashApiKey) {
        submit(hashBaseUrl, hashApiKey);
        // Clear hash after attempting login
        hashParams.delete("baseUrl");
        hashParams.delete("apiKey");
        window.location.hash = hashParams.toString();
      }
    }
  }, [isLoading, submit]);

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement> | React.MouseEvent<HTMLButtonElement>,
  ) => {
    e.preventDefault();
    if (!baseUrlInput.current || !apiKeyInput.current) {
      return;
    }
    submit(baseUrlInput.current.value, apiKeyInput.current.value);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-base-200">
      <div className="w-full max-w-md rounded-box bg-base-100 p-6">
        <h1 className="mb-6 text-center text-2xl font-bold text-base-content">
          Tucana Setup
        </h1>
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="baseUrl" className="mb-2 block text-content-soft">
              API URL
            </label>
            <input
              type="text"
              name="hydrusApiUrl"
              id="baseUrl"
              ref={baseUrlInput}
              defaultValue={baseUrl}
              className="input w-full"
              placeholder="Hydrus API URL, e.g. http://localhost:45869"
              required
            />
          </div>

          <div className="mb-6">
            <label htmlFor="apiKey" className="mb-2 block text-content-soft">
              API Key
            </label>
            <input
              type="password"
              name="hydrusApiKey"
              id="apiKey"
              ref={apiKeyInput}
              defaultValue={apiKey}
              className="input w-full"
              placeholder="Hydrus API key"
              required
            />
            <p className="mt-2 text-sm text-content-muted">
              You can find this in hydrus client under Services &gt; Review
              Services &gt; Client API. This information will be stored locally
              in your browser and used only to communicate with the hydrus API.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-field border border-red-500 bg-red-900/50 p-3 text-red-200">
              <p>{error}</p>
              <p>
                <small>
                  Check the <a href={GETTING_STARTED_URL}>Getting Started</a>{" "}
                  documentation if you need help.
                </small>
              </p>
            </div>
          )}

          <div className="flex gap-[0.5em]">
            <PushButton
              onClick={handleSubmit}
              disabled={isLoading}
              variant="primary"
            >
              {isLoading ? "Connecting..." : "Connect"}
            </PushButton>
            <a
              className="btn btn-primary"
              href={GETTING_STARTED_URL}
              title={
                "The Getting Started documentation walks you through setting up an API key."
              }
            >
              Help
            </a>
          </div>
        </form>
      </div>
      <ToastContainer />
    </div>
  );
};

export default SetupScreen;
