import {
  CheckIcon,
  DatabaseIcon,
  GlobeIcon,
  MonitorIcon,
  RefreshCwIcon,
  WifiIcon,
  XIcon,
} from "lucide-react";
import React, { useRef } from "react";

import toucanUrl from "@/assets/logo.svg";
import {
  GateError,
  GateField,
} from "@/components/screens/GateScreen/GateScreen";
import PushButton from "@/components/widgets/PushButton/PushButton";
import { GETTING_STARTED_URL } from "@/constants/links";
import {
  DEFAULT_ADDRESS,
  isLocalAddress,
  isSecureAddress,
  normalizeAddress,
  swapScheme,
} from "@/utils/address";

export type ConnectionState = "idle" | "busy" | "connected" | "failed";

const SUBMIT_LABELS: Record<ConnectionState, string> = {
  idle: "Connect",
  busy: "Connecting",
  connected: "Connected",
  failed: "Try again",
};

interface AddressStepProps {
  address: string;
  connection: ConnectionState;
  /** The link that was opened held an address or a key that does not work. */
  linkFailed: boolean;
  onChange: (address: string) => void;
  onSubmit: () => void;
}

const AddressStep: React.FC<AddressStepProps> = ({
  address,
  connection,
  linkFailed,
  onChange,
  onSubmit,
}) => {
  const input = useRef<HTMLInputElement>(null);
  const isLocal = isLocalAddress(address);
  const isBusy = connection === "busy" || connection === "connected";

  return (
    <form
      className="gate-step"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <div>
        <h1 className="gate-heading" tabIndex={-1}>
          Connect to hydrus
        </h1>
        <p className="gate-intro">
          Tucana shows the library of a hydrus client. Where is yours running?
        </p>
      </div>

      <div className={`setup-link ${connection}`} aria-hidden="true">
        <span className="setup-link-end">
          <span className="setup-link-icon toucan">
            <img src={toucanUrl} alt="" />
          </span>
          <span>Tucana</span>
        </span>
        <span className="setup-link-wire">
          {connection === "connected" && <CheckIcon />}
          {connection === "failed" && <XIcon />}
        </span>
        <span className="setup-link-end">
          <span className="setup-link-icon">
            <DatabaseIcon />
          </span>
          <span>hydrus</span>
        </span>
      </div>

      <div className="setup-address">
        <GateField
          label="Client API address"
          icon={GlobeIcon}
          ref={input}
          name="hydrusApiUrl"
          inputMode="url"
          placeholder={DEFAULT_ADDRESS}
          value={address}
          onChange={(e) => onChange(e.target.value)}
          required
        />
        <div className="setup-places">
          <button
            type="button"
            aria-pressed={isLocal}
            onClick={() => onChange(DEFAULT_ADDRESS)}
          >
            <MonitorIcon aria-hidden="true" />
            This computer
          </button>
          <button
            type="button"
            aria-pressed={!isLocal}
            onClick={() => {
              if (isLocal) onChange("http://");
              input.current?.focus();
            }}
          >
            <WifiIcon aria-hidden="true" />
            Another device
          </button>
        </div>
      </div>

      {linkFailed && connection === "idle" && (
        <GateError>The link you opened did not work.</GateError>
      )}

      {connection === "failed" && (
        <div className="setup-failure" role="alert">
          <strong>No answer from this address</strong>
          <ul>
            <li>hydrus is open, with its client API turned on</li>
            <li>CORS headers are allowed in the client API settings</li>
            <li>The address starts with the right one of http and https</li>
            {isSecureAddress(address) && (
              <li>
                The browser trusts the certificate of hydrus:{" "}
                <a
                  href={normalizeAddress(address)}
                  target="_blank"
                  rel="noreferrer"
                >
                  open the address
                </a>{" "}
                once to accept it
              </li>
            )}
          </ul>
          <PushButton
            type="button"
            variant="secondary"
            onClick={() => onChange(swapScheme(address))}
          >
            <RefreshCwIcon aria-hidden="true" />
            Switch to {isSecureAddress(address) ? "http" : "https"}
          </PushButton>
        </div>
      )}

      <button type="submit" className="gate-submit" disabled={isBusy}>
        {SUBMIT_LABELS[connection]}
      </button>
      <a
        className="gate-link"
        href={GETTING_STARTED_URL}
        target="_blank"
        rel="noreferrer"
      >
        How to turn on the client API
      </a>
    </form>
  );
};

export default AddressStep;
