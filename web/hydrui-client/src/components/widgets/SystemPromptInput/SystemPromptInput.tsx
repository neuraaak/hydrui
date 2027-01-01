import { ClockIcon, RefreshCwIcon } from "lucide-react";
import React, { useState } from "react";

import { DEFAULT_TRANSCRIPTION_SYSTEM_PROMPT } from "@/llm";
import { useLLMStore } from "@/store/llmStore";

interface SystemPromptInputProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  rows?: number;
}

const SystemPromptInput: React.FC<SystemPromptInputProps> = ({
  value,
  onChange,
  id = "transcription-system-prompt",
  rows = 7,
}) => {
  const history = useLLMStore((state) => state.transcriptionPromptHistory);
  const [showHistory, setShowHistory] = useState(false);

  return (
    <div className="relative flex min-w-0 grow flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2 [&>label]:text-sm [&>label]:font-medium [&>label]:text-base-content">
        <label htmlFor={id}>System prompt</label>
        <div className="flex items-center gap-1 [&_button]:flex [&_button]:min-h-7 [&_button]:items-center [&_button]:gap-1 [&_button]:rounded-field [&_button]:px-1.5 [&_button]:py-1 [&_button]:text-content-muted [&_button]:enabled:hover:bg-base-300 [&_button]:enabled:hover:text-base-content [&_button]:enabled:active:bg-base-200 [&_button]:enabled:active:text-base-content [&_button]:disabled:cursor-not-allowed [&_button]:disabled:opacity-35 [&_span]:text-xs [&_span]:tabular-nums [&_svg]:size-4">
          <button
            type="button"
            className="aria-expanded:bg-base-200 aria-expanded:text-base-content"
            onClick={() => setShowHistory((show) => !show)}
            disabled={history.length === 0}
            aria-label="Prompt history"
            aria-expanded={showHistory}
            title="Prompt history"
          >
            <ClockIcon />
            {history.length > 0 && <span>{history.length}</span>}
          </button>
          <button
            type="button"
            onClick={() => onChange(DEFAULT_TRANSCRIPTION_SYSTEM_PROMPT)}
            disabled={value === DEFAULT_TRANSCRIPTION_SYSTEM_PROMPT}
            aria-label="Reset system prompt"
            title="Reset system prompt"
          >
            <RefreshCwIcon />
          </button>
        </div>
      </div>
      {showHistory && history.length > 0 && (
        <div className="absolute top-8 flex max-h-52 flex-col overflow-y-auto rounded-field border border-edge bg-base-200 p-1 [&_span]:line-clamp-2 [&_span]:text-sm [&_span]:leading-[1.35] [&_span]:whitespace-normal [&_span]:text-base-content [&_time]:text-xs [&_time]:whitespace-nowrap [&_time]:text-content-muted [&>button]:grid [&>button]:w-full [&>button]:grid-cols-[minmax(0,1fr)_auto] [&>button]:items-center [&>button]:gap-3 [&>button]:rounded-field [&>button]:p-2 [&>button]:text-left [&>button]:hover:bg-base-300 max-[520px]:[&>button]:grid-cols-1 max-[520px]:[&>button]:gap-0.5">
          {history.map((entry, index) => (
            <button
              type="button"
              key={`${entry.usedAt}-${index}`}
              title={entry.prompt}
              onClick={() => {
                onChange(entry.prompt);
                setShowHistory(false);
              }}
            >
              <span>{entry.prompt}</span>
              <time dateTime={new Date(entry.usedAt).toISOString()}>
                {new Date(entry.usedAt).toLocaleString()}
              </time>
            </button>
          ))}
        </div>
      )}
      <textarea
        className="textarea min-h-28 w-full grow p-2.5 leading-[1.45]"
        id={id}
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
    </div>
  );
};

export default SystemPromptInput;
