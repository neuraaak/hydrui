import React, { useMemo } from "react";

import ModelInput from "@/components/widgets/ModelInput/ModelInput";
import {
  BOUNDING_BOX_FORMATS,
  ProviderConfig,
  ProviderTranscriptionDefaults,
  parseAdditionalParameters,
} from "@/llm";

interface ProviderTranscriptionOptionsProps {
  provider: ProviderConfig;
  value: ProviderTranscriptionDefaults;
  onChange: (patch: Partial<ProviderTranscriptionDefaults>) => void;
  allowModelOverride?: boolean;
}

const LABEL = "text-sm font-medium text-content-soft";

const ProviderTranscriptionOptions: React.FC<
  ProviderTranscriptionOptionsProps
> = ({ provider, value, onChange, allowModelOverride = true }) => {
  const parametersValid = useMemo(() => {
    if (!value.includeAdditionalParameters) return true;
    try {
      parseAdditionalParameters(value.additionalParameters);
      return true;
    } catch {
      return false;
    }
  }, [value.additionalParameters, value.includeAdditionalParameters]);

  const displayedModel = value.overrideModel
    ? value.model || provider.model
    : provider.model;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid min-w-0 grid-cols-[10rem_minmax(0,1fr)] items-center gap-3 max-[620px]:grid-cols-1 max-[620px]:gap-1.5">
        <label className={LABEL}>Bounding boxes</label>
        <select
          className="select w-full"
          value={value.boundingBoxFormat}
          onChange={(event) =>
            onChange({
              boundingBoxFormat: event.currentTarget
                .value as ProviderTranscriptionDefaults["boundingBoxFormat"],
            })
          }
        >
          {BOUNDING_BOX_FORMATS.map((format) => (
            <option key={format.id} value={format.id}>
              {format.label}
            </option>
          ))}
        </select>
      </div>

      {allowModelOverride && (
        <div className="grid min-w-0 grid-cols-[10rem_minmax(0,1fr)] items-center gap-3 max-[620px]:grid-cols-1 max-[620px]:gap-1.5">
          <label className={`flex cursor-pointer items-center gap-2 ${LABEL}`}>
            <input
              type="checkbox"
              className="toggle"
              checked={value.overrideModel}
              onChange={(event) =>
                onChange({ overrideModel: event.currentTarget.checked })
              }
            />
            Model
          </label>
          <ModelInput
            config={provider}
            value={displayedModel}
            onChange={(model) => onChange({ model })}
            disabled={!value.overrideModel}
          />
        </div>
      )}

      <div className="grid min-w-0 grid-cols-[10rem_minmax(0,1fr)] items-center gap-3 max-[620px]:grid-cols-1 max-[620px]:gap-1.5">
        <label className={`flex cursor-pointer items-center gap-2 ${LABEL}`}>
          <input
            type="checkbox"
            className="toggle"
            checked={value.overrideReasoningEffort}
            onChange={(event) =>
              onChange({
                overrideReasoningEffort: event.currentTarget.checked,
              })
            }
          />
          Reasoning effort
        </label>
        <input
          type="text"
          className="input w-full"
          value={value.reasoningEffort}
          onChange={(event) =>
            onChange({ reasoningEffort: event.currentTarget.value })
          }
          disabled={!value.overrideReasoningEffort}
          placeholder="Provider value"
        />
      </div>

      <div className="grid min-w-0 grid-cols-[10rem_minmax(0,1fr)] items-start gap-3 max-[620px]:grid-cols-1 max-[620px]:gap-1.5 [&>label]:mt-2 max-[620px]:[&>label]:mt-0">
        <label className={`flex cursor-pointer items-center gap-2 ${LABEL}`}>
          <input
            type="checkbox"
            className="toggle"
            checked={value.includeAdditionalParameters}
            onChange={(event) =>
              onChange({
                includeAdditionalParameters: event.currentTarget.checked,
              })
            }
          />
          Additional parameters
        </label>
        <div>
          <textarea
            className="textarea w-full min-h-22 font-mono aria-invalid:border-red-500"
            rows={4}
            value={value.additionalParameters}
            onChange={(event) =>
              onChange({ additionalParameters: event.currentTarget.value })
            }
            disabled={!value.includeAdditionalParameters}
            aria-invalid={!parametersValid}
            spellCheck={false}
          />
          {!parametersValid && (
            <span className="mt-1 block text-xs text-red-400">
              Enter a JSON object.
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProviderTranscriptionOptions;
