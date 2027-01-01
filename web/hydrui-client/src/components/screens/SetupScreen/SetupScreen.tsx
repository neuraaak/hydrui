import { ShieldCheckIcon } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";

import type { AccessKeyInfo } from "@/api/types";
import GateScreen from "@/components/screens/GateScreen/GateScreen";
import { client, useApiStore, verifyAuthentication } from "@/store/apiStore";
import { DEFAULT_ADDRESS, normalizeAddress } from "@/utils/address";

import AccessStep from "./AccessStep";
import AddressStep, { type ConnectionState } from "./AddressStep";
import ReadyStep from "./ReadyStep";

const STEPS = ["Address", "Access", "Ready"];

// How long to wait for an address that does not answer
const CONNECTION_TIMEOUT = 10_000;

// Time to see that the connection works before the next step
const CONNECTED_DELAY = 600;

/** Reads the address and key of a link such as `#baseUrl=...&apiKey=...`. */
function takeCredentialsFromHash() {
  const params = new URLSearchParams(window.location.hash.slice(1));
  const address = params.get("baseUrl");
  const apiKey = params.get("apiKey");
  if (!address || !apiKey) return null;
  params.delete("baseUrl");
  params.delete("apiKey");
  window.location.hash = params.toString();
  return { address: normalizeAddress(address), apiKey };
}

const SetupScreen: React.FC = () => {
  const {
    baseUrl,
    actions: { setCredentials, setAuthenticated },
  } = useApiStore();
  const [step, setStep] = useState(0);
  const [address, setAddress] = useState(baseUrl || DEFAULT_ADDRESS);
  const [connection, setConnection] = useState<ConnectionState>("idle");
  const [access, setAccess] = useState<AccessKeyInfo | null>(null);
  const [linkFailed, setLinkFailed] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const shownStep = useRef(0);
  // Changes with each attempt, so that the end of an old one is ignored
  const attempt = useRef(0);

  // Tell screen readers that the step changed
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    contentRef.current?.querySelector<HTMLElement>("h1")?.focus();
  }, [step]);

  const changeAddress = (value: string) => {
    attempt.current++;
    setAddress(value);
    setConnection("idle");
  };

  const connect = async () => {
    const current = ++attempt.current;
    const target = normalizeAddress(address);
    setConnection("busy");
    client.setBaseUrl(target);
    const isReachable = await client.isReachable(
      AbortSignal.timeout(CONNECTION_TIMEOUT),
    );
    if (current !== attempt.current) return;
    if (!isReachable) {
      setConnection("failed");
      return;
    }
    setAddress(target);
    setConnection("connected");
    await new Promise((resolve) => setTimeout(resolve, CONNECTED_DELAY));
    if (current === attempt.current) setStep(1);
  };

  // Sign in directly with a link that holds the address and the key
  useEffect(() => {
    const credentials = takeCredentialsFromHash();
    if (!credentials) return;
    const { address, apiKey } = credentials;
    setAddress(address);
    setConnection("busy");
    verifyAuthentication(client, apiKey, address)
      .then((isValid) => {
        if (isValid) {
          setCredentials(apiKey, address);
          setAuthenticated(true);
        } else {
          setConnection("idle");
          setLinkFailed(true);
        }
      })
      .catch(console.error);
  }, [setCredentials, setAuthenticated]);

  const acceptKey = (apiKey: string, info: AccessKeyInfo) => {
    client.setApiKey(apiKey);
    setCredentials(apiKey, address);
    setAccess(info);
    setStep(2);
  };

  return (
    <GateScreen>
      <ol className="flex gap-1.5" aria-label="Setup steps">
        {STEPS.map((name, index) => (
          <li
            key={name}
            className={`flex-1 text-[0.8rem] font-medium text-content-muted before:mb-2 before:block before:h-1 before:rounded-full before:transition-colors before:duration-300 aria-[current=step]:text-base-content ${index <= step ? "before:bg-primary-edge" : "before:bg-base-300"}`}
            aria-current={index === step ? "step" : undefined}
          >
            {name}
          </li>
        ))}
      </ol>
      <div ref={contentRef}>
        {step === 0 && (
          <AddressStep
            address={address}
            connection={connection}
            linkFailed={linkFailed}
            onChange={changeAddress}
            onSubmit={connect}
          />
        )}
        {step === 1 && (
          <AccessStep
            address={address}
            onAccept={acceptKey}
            onBack={() => {
              setConnection("idle");
              setStep(0);
            }}
          />
        )}
        {step === 2 && access && (
          <ReadyStep access={access} onOpen={() => setAuthenticated(true)} />
        )}
      </div>
      <p className="flex items-center justify-center gap-2 text-[0.8rem] text-content-muted">
        <ShieldCheckIcon className="w-3.75 flex-none" aria-hidden="true" />
        The address and key stay in this browser.
      </p>
    </GateScreen>
  );
};

export default SetupScreen;
