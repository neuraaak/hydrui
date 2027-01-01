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
  GateHeading,
} from "@/components/screens/GateScreen/GateScreen";
import {
  GATE_LINK,
  GATE_STEP,
  GATE_SUBMIT,
} from "@/components/screens/GateScreen/styles";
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

// Color of the wire between Tucana and hydrus
const WIRE_COLORS: Record<ConnectionState, string> = {
  idle: "[--wire:var(--color-edge)]",
  busy: "[--wire:var(--color-primary-edge)]",
  connected: "[--wire:var(--color-green-400)]",
  failed: "[--wire:var(--color-red-400)]",
};

const DASHES =
  "before:bg-[repeating-linear-gradient(90deg,var(--wire)_0_7px,transparent_7px_14px)]";

const WIRE_LINES: Record<ConnectionState, string> = {
  idle: DASHES,
  busy: `${DASHES} before:animate-wire motion-reduce:before:animate-none`,
  connected: "before:bg-(--wire)",
  failed: DASHES,
};

const LINK_END =
  "flex w-13 flex-none flex-col items-center gap-1.5 text-xs font-medium text-content-soft";
const LINK_ICON = "flex size-11 items-center justify-center rounded-xl";
const WIRE_ICON =
  "relative w-6.5 rounded-full bg-(--wire) p-1.5 stroke-3 text-base-100";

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
      className={GATE_STEP}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <div>
        <GateHeading>Connect to hydrus</GateHeading>
        <p className="pt-2 text-content-soft">
          Tucana shows the library of a hydrus client. Where is yours running?
        </p>
      </div>

      <div
        className={`flex items-center gap-3 rounded-box border border-line bg-base-100 p-4 ${WIRE_COLORS[connection]}`}
        aria-hidden="true"
      >
        <span className={LINK_END}>
          <span className={`${LINK_ICON} bg-[#1a2f78]`}>
            <img className="w-8.5" src={toucanUrl} alt="" />
          </span>
          <span>Tucana</span>
        </span>
        <span
          className={`relative mb-5.5 flex h-6.5 flex-1 items-center justify-center before:absolute before:inset-x-0 before:top-3 before:h-0.5 ${WIRE_LINES[connection]}`}
        >
          {connection === "connected" && <CheckIcon className={WIRE_ICON} />}
          {connection === "failed" && <XIcon className={WIRE_ICON} />}
        </span>
        <span className={LINK_END}>
          <span className={`${LINK_ICON} bg-base-300`}>
            <DatabaseIcon className="w-5.5" />
          </span>
          <span>hydrus</span>
        </span>
      </div>

      <div className="flex flex-col gap-2">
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
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            className="flex h-8 items-center gap-1.5 rounded-full border border-edge px-3 text-sm text-content-soft hover:bg-hover aria-pressed:border-primary-edge aria-pressed:text-primary-text max-md:h-11"
            aria-pressed={isLocal}
            onClick={() => onChange(DEFAULT_ADDRESS)}
          >
            <MonitorIcon className="w-3.5" aria-hidden="true" />
            This computer
          </button>
          <button
            type="button"
            className="flex h-8 items-center gap-1.5 rounded-full border border-edge px-3 text-sm text-content-soft hover:bg-hover aria-pressed:border-primary-edge aria-pressed:text-primary-text max-md:h-11"
            aria-pressed={!isLocal}
            onClick={() => {
              if (isLocal) onChange("http://");
              input.current?.focus();
            }}
          >
            <WifiIcon className="w-3.5" aria-hidden="true" />
            Another device
          </button>
        </div>
      </div>

      {linkFailed && connection === "idle" && (
        <GateError>The link you opened did not work.</GateError>
      )}

      {connection === "failed" && (
        <div
          className="flex flex-col items-start gap-2.5 rounded-field border border-red-400/40 bg-red-400/12 px-4 py-3.5 text-sm"
          role="alert"
        >
          <strong className="font-semibold">No answer from this address</strong>
          <ul className="flex list-disc flex-col gap-1 pl-4.5 text-content-soft">
            <li>hydrus is open, with its client API turned on</li>
            <li>CORS headers are allowed in the client API settings</li>
            <li>The address starts with the right one of http and https</li>
            {isSecureAddress(address) && (
              <li>
                The browser trusts the certificate of hydrus:{" "}
                <a
                  className="text-primary-text underline"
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
            <RefreshCwIcon className="w-3.75" aria-hidden="true" />
            Switch to {isSecureAddress(address) ? "http" : "https"}
          </PushButton>
        </div>
      )}

      <button type="submit" className={GATE_SUBMIT} disabled={isBusy}>
        {SUBMIT_LABELS[connection]}
      </button>
      <a
        className={GATE_LINK}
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
