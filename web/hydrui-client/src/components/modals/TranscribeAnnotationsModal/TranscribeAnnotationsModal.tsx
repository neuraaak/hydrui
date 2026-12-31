import ModalBackdrop from "@/components/widgets/ModalBackdrop/ModalBackdrop";
import { XIcon } from "lucide-react";
import { FocusTrap } from "focus-trap-react";
import React from "react";
import { createPortal } from "react-dom";

import ProviderTranscriptionOptions from "@/components/widgets/ProviderTranscriptionOptions/ProviderTranscriptionOptions";
import PushButton from "@/components/widgets/PushButton/PushButton";
import SystemPromptInput from "@/components/widgets/SystemPromptInput/SystemPromptInput";
import { useShortcut } from "@/hooks/useShortcut";
import {
  ProviderConfig,
  TranscriptionRequestSettings,
  parseAdditionalParameters,
  resolveProviderTranscriptionDefaults,
} from "@/llm";
import { useAvailableLLMProviders, useLLMStore } from "@/store/llmStore";
import { isServerMode } from "@/utils/modes";

interface TranscribeAnnotationsModalProps {
  onClose: () => void;
  onStart: (
    provider: ProviderConfig,
    settings: TranscriptionRequestSettings,
  ) => void;
}

const stopPropagation = (event: React.SyntheticEvent) => {
  event.stopPropagation();
};

const TranscribeAnnotationsModal: React.FC<TranscribeAnnotationsModalProps> = ({
  onClose,
  onStart,
}) => {
  const providers = useAvailableLLMProviders();
  const selectedBrowserProviderId = useLLMStore(
    (state) => state.selectedProviderId,
  );
  const systemPrompt = useLLMStore((state) => state.transcriptionSystemPrompt);
  const translationLanguage = useLLMStore((state) => state.translationLanguage);
  const defaultsByProvider = useLLMStore(
    (state) => state.providerTranscriptionDefaults,
  );
  const {
    recordTranscriptionSystemPrompt,
    selectProvider,
    setTranscriptionSystemPrompt,
    updateProviderTranscriptionDefaults,
  } = useLLMStore((state) => state.actions);

  const selectedProviderId = isServerMode
    ? (providers[0]?.id ?? "")
    : providers.some((provider) => provider.id === selectedBrowserProviderId)
      ? (selectedBrowserProviderId ?? "")
      : (providers[0]?.id ?? "");
  const provider = providers.find(
    (candidate) => candidate.id === selectedProviderId,
  );
  const defaults = resolveProviderTranscriptionDefaults(
    provider ? defaultsByProvider[provider.id] : undefined,
  );

  let additionalParameters: Record<string, unknown> | undefined;
  let additionalParametersValid = true;
  if (defaults.includeAdditionalParameters) {
    try {
      additionalParameters = parseAdditionalParameters(
        defaults.additionalParameters,
      );
    } catch {
      additionalParametersValid = false;
    }
  }

  const overrideModel = !isServerMode && defaults.overrideModel;
  const model = overrideModel
    ? defaults.model.trim() || provider?.model.trim() || ""
    : provider?.model.trim() || "";
  const canStart = Boolean(
    provider &&
      model &&
      systemPrompt.trim() &&
      (!defaults.overrideReasoningEffort || defaults.reasoningEffort.trim()) &&
      additionalParametersValid,
  );

  useShortcut({ Escape: onClose });

  const start = () => {
    if (!provider || !canStart) return;
    const settings: TranscriptionRequestSettings = {
      systemPrompt,
      translationLanguage,
      boundingBoxFormat: defaults.boundingBoxFormat,
    };
    if (overrideModel) settings.model = model;
    if (defaults.overrideReasoningEffort) {
      settings.reasoningEffort = defaults.reasoningEffort.trim();
    }
    if (additionalParameters) {
      settings.additionalParameters = additionalParameters;
    }
    if (!isServerMode) selectProvider(provider.id);
    recordTranscriptionSystemPrompt(systemPrompt);
    onStart(provider, settings);
  };

  return createPortal(
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div
        className="modal-open modal z-70"
        onClick={stopPropagation}
        onMouseDown={stopPropagation}
        onPointerDown={stopPropagation}
        onTouchStart={stopPropagation}
        onTouchMove={stopPropagation}
        onTouchEnd={stopPropagation}
        onWheel={stopPropagation}
      >
        <ModalBackdrop onClick={onClose} />
        <div
          className="modal-box flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-4xl flex-col overflow-hidden border border-base-300 p-0"
          role="dialog"
          aria-modal="true"
          aria-labelledby="transcribe-annotations-title"
        >
          <div className="flex items-center justify-between border-b border-base-300 p-4 [&_button]:rounded-field [&_button]:p-1 [&_button]:text-content-muted [&_button]:hover:bg-base-300 [&_button]:hover:text-base-content [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-base-content [&_svg]:size-6">
            <h2 id="transcribe-annotations-title">Transcribe image</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              title="Close"
            >
              <XIcon />
            </button>
          </div>

          <div className="flex flex-col gap-4 overflow-y-auto p-4">
            <div className="grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-3 max-[520px]:grid-cols-1 max-[520px]:gap-1.5 [&>label]:text-sm [&>label]:font-medium [&>label]:text-content-soft">
              <label htmlFor="transcription-provider">Provider</label>
              <select
                id="transcription-provider"
                className="select w-full"
                value={selectedProviderId}
                onChange={(event) => selectProvider(event.currentTarget.value)}
                disabled={isServerMode || providers.length === 0}
                autoFocus
              >
                {providers.length === 0 && (
                  <option value="">No providers configured</option>
                )}
                {providers.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.name || "Unnamed"}
                    {candidate.model ? ` - ${candidate.model}` : ""}
                  </option>
                ))}
              </select>
            </div>

            {provider && (
              <div className="grid grid-cols-2 items-stretch gap-4 max-[760px]:grid-cols-1">
                <section className="flex min-w-0 flex-col gap-3 rounded-field border border-base-300 bg-base-200/35 p-3.5">
                  <div className="flex min-w-0 items-center justify-between gap-2 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:tracking-wider [&_h3]:text-base-content [&_h3]:uppercase">
                    <h3>Instructions</h3>
                  </div>
                  <SystemPromptInput
                    id="transcribe-annotations-system-prompt"
                    value={systemPrompt}
                    onChange={setTranscriptionSystemPrompt}
                  />
                </section>

                <section className="flex min-w-0 flex-col gap-3 rounded-field border border-base-300 bg-base-200/35 p-3.5">
                  <div className="flex min-w-0 items-center justify-between gap-2 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:tracking-wider [&_h3]:text-base-content [&_h3]:uppercase">
                    <h3>Overrides</h3>
                  </div>
                  <ProviderTranscriptionOptions
                    provider={provider}
                    value={defaults}
                    onChange={(patch) =>
                      updateProviderTranscriptionDefaults(provider.id, patch)
                    }
                    allowModelOverride={!isServerMode}
                  />
                </section>
              </div>
            )}
          </div>

          <div className="flex min-h-17 items-center justify-between border-t border-base-300 p-4 [&>div]:ml-auto [&>div]:flex [&>div]:gap-2 [&>span]:text-sm [&>span]:text-red-400">
            {provider && !model && <span>Provider model is not set.</span>}
            <div>
              <PushButton onClick={onClose} variant="secondary">
                Cancel
              </PushButton>
              <PushButton onClick={start} disabled={!canStart}>
                Transcribe
              </PushButton>
            </div>
          </div>
        </div>
      </div>
    </FocusTrap>,
    document.body,
  );
};

export default TranscribeAnnotationsModal;
