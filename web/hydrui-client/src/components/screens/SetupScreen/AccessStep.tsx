import { CircleCheckIcon, KeyRoundIcon } from "lucide-react";
import React, { useEffect, useState } from "react";

import type { AccessKeyInfo } from "@/api/types";
import {
  GateError,
  GateField,
} from "@/components/screens/GateScreen/GateScreen";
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
    <div className="gate-step">
      <div>
        <h1 className="gate-heading" tabIndex={-1}>
          Give Tucana access
        </h1>
        <p className="gate-intro setup-answered">
          <CircleCheckIcon aria-hidden="true" />
          <span>
            hydrus answered at{" "}
            <code>{address.replace(/^https?:\/\//i, "")}</code>
          </span>
        </p>
      </div>

      <fieldset className="setup-ways" aria-label="How to get a key">
        <button
          type="button"
          aria-pressed={!isPasting}
          onClick={() => setIsPasting(false)}
        >
          Ask hydrus
        </button>
        <button
          type="button"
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

      <button type="button" className="gate-link" onClick={onBack}>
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
      <ol className="setup-instructions">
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
          <output className="gate-status">
            <span className="gate-spinner" />
            <span>
              <strong>Approve “Tucana” in hydrus</strong>
              <br />
              This page moves on by itself.
            </span>
          </output>
          <button
            type="button"
            className="gate-link"
            onClick={() => setPendingKey(null)}
          >
            Ask again
          </button>
        </>
      ) : (
        <button
          type="button"
          className="gate-submit"
          disabled={isAsking}
          onClick={ask}
        >
          <KeyRoundIcon aria-hidden="true" />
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
    <form className="setup-paste" onSubmit={handleSubmit}>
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
      <button type="submit" className="gate-submit" disabled={isChecking}>
        {isChecking ? "Checking" : "Check the key"}
      </button>
    </form>
  );
};

export default AccessStep;
