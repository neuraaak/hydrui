import { CircleCheckIcon, KeyRoundIcon } from "lucide-react";
import React, { useEffect, useState } from "react";

import type { AccessKeyInfo } from "@/api/types";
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
import { client } from "@/store/apiStore";

const KEY_LENGTH = 64;

// How often to check if the key was approved in hydrus
const APPROVAL_INTERVAL = 2000;

type AcceptKey = (apiKey: string, info: AccessKeyInfo) => void;

interface AccessStepProps {
  address: string;
  onAccept: AcceptKey;
  onBack: () => void;
}

const AccessStep: React.FC<AccessStepProps> = ({
  address,
  onAccept,
  onBack,
}) => {
  const [isPasting, setIsPasting] = useState(false);

  return (
    <div className={GATE_STEP}>
      <div>
        <GateHeading>Give Tucana access</GateHeading>
        <p className="flex gap-2 pt-2 text-content-soft">
          <CircleCheckIcon
            className="mt-1 w-4.25 flex-none self-start text-green-400"
            aria-hidden="true"
          />
          <span>
            hydrus answered at{" "}
            <code className="text-[0.9em] wrap-anywhere text-base-content">
              {address.replace(/^https?:\/\//i, "")}
            </code>
          </span>
        </p>
      </div>

      <fieldset
        className="flex rounded-box border border-line bg-base-100 p-0.75"
        aria-label="How to get a key"
      >
        <button
          type="button"
          className="h-10 flex-1 rounded-[max(2px,calc(var(--radius-box)-3px))] text-sm font-medium text-content-muted aria-pressed:bg-base-300 aria-pressed:text-base-content"
          aria-pressed={!isPasting}
          onClick={() => setIsPasting(false)}
        >
          Ask hydrus
        </button>
        <button
          type="button"
          className="h-10 flex-1 rounded-[max(2px,calc(var(--radius-box)-3px))] text-sm font-medium text-content-muted aria-pressed:bg-base-300 aria-pressed:text-base-content"
          aria-pressed={isPasting}
          onClick={() => setIsPasting(true)}
        >
          Paste a key
        </button>
      </fieldset>

      {isPasting ? (
        <PasteKey onAccept={onAccept} />
      ) : (
        <AskHydrus onAccept={onAccept} />
      )}

      <button type="button" className={GATE_LINK} onClick={onBack}>
        Change the address
      </button>
    </div>
  );
};

const AskHydrus: React.FC<{ onAccept: AcceptKey }> = ({ onAccept }) => {
  const [isAsking, setIsAsking] = useState(false);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ask = async () => {
    setIsAsking(true);
    setError(null);
    try {
      const key = await client.requestAccessKey("Tucana");
      if (key) {
        setPendingKey(key);
      } else {
        setError("Open the “from api request” window in hydrus first.");
      }
    } catch (err) {
      console.error(err);
      setError("hydrus did not answer. Try again, or paste a key.");
    } finally {
      setIsAsking(false);
    }
  };

  // The key starts to work when the request is approved in hydrus
  useEffect(() => {
    if (!pendingKey) return;
    let timer: ReturnType<typeof setTimeout>;
    let isCancelled = false;
    const check = async () => {
      const info = await client.getAccessKeyInfo(pendingKey).catch(() => null);
      if (isCancelled) return;
      if (info) {
        onAccept(pendingKey, info);
      } else {
        timer = setTimeout(check, APPROVAL_INTERVAL);
      }
    };
    timer = setTimeout(check, APPROVAL_INTERVAL);
    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [pendingKey, onAccept]);

  return (
    <>
      <ol className="flex flex-col gap-3.5 text-[0.925rem] text-content-soft [counter-reset:instruction] *:flex *:gap-3 *:[counter-increment:instruction] *:before:flex *:before:size-6 *:before:flex-none *:before:items-center *:before:justify-center *:before:rounded-full *:before:bg-base-300 *:before:text-[0.8rem] *:before:font-semibold *:before:text-base-content *:before:content-[counter(instruction)] [&_b]:font-semibold [&_b]:text-base-content">
        <li>
          <span>
            In hydrus, open <b>services</b>, then <b>review services</b>
          </span>
        </li>
        <li>
          <span>
            Go to <b>client api</b>, click <b>add</b>, then{" "}
            <b>from api request</b>
          </span>
        </li>
        <li>
          <span>Leave that window open and request access here</span>
        </li>
      </ol>
      {error && <GateError>{error}</GateError>}
      {pendingKey ? (
        <>
          <output className="flex items-center gap-3.5 rounded-field bg-primary-edge/14 px-4 py-3.5 text-content-soft">
            <span className="loading size-5.5 flex-none text-primary-edge" />
            <span>
              <strong className="font-semibold text-base-content">
                Approve “Tucana” in hydrus
              </strong>
              <br />
              This page moves on by itself.
            </span>
          </output>
          <button
            type="button"
            className={GATE_LINK}
            onClick={() => setPendingKey(null)}
          >
            Ask again
          </button>
        </>
      ) : (
        <button
          type="button"
          className={GATE_SUBMIT}
          disabled={isAsking}
          onClick={ask}
        >
          <KeyRoundIcon className="w-4.5" aria-hidden="true" />
          Request access
        </button>
      )}
    </>
  );
};

const PasteKey: React.FC<{ onAccept: AcceptKey }> = ({ onAccept }) => {
  const [key, setKey] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = key.trim();
    if (!/^[0-9a-f]{64}$/i.test(trimmed)) {
      setError(
        `A key has ${KEY_LENGTH} characters, from 0 to 9 and from a to f.`,
      );
      return;
    }
    setIsChecking(true);
    setError(null);
    try {
      const info = await client.getAccessKeyInfo(trimmed);
      if (info) {
        onAccept(trimmed, info);
      } else {
        setError("hydrus does not accept this key.");
      }
    } catch (err) {
      console.error(err);
      setError("hydrus did not answer. Try again.");
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <form className="flex flex-col gap-4.5" onSubmit={handleSubmit}>
      <GateField
        label="Access key"
        icon={KeyRoundIcon}
        secret
        name="hydrusApiKey"
        counter={`${key.trim().length} / ${KEY_LENGTH}`}
        help="In hydrus: services, review services, client api."
        error={error}
        value={key}
        onChange={(e) => {
          setKey(e.target.value);
          setError(null);
        }}
        required
      />
      <button type="submit" className={GATE_SUBMIT} disabled={isChecking}>
        {isChecking ? "Checking" : "Check the key"}
      </button>
    </form>
  );
};

export default AccessStep;
