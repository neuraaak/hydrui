import ModalBackdrop from "@/components/widgets/ModalBackdrop/ModalBackdrop";
import { XIcon } from "lucide-react";
import { FocusTrap } from "focus-trap-react";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import PushButton from "@/components/widgets/PushButton/PushButton";
import { useShortcut } from "@/hooks/useShortcut";
import {
  TranscriptionTranscript,
  TranscriptionTranscriptAnnotation,
  useTranscriptionTranscriptActions,
  useTranscriptionTranscriptStore,
} from "@/store/transcriptionTranscriptStore";
import { formatDuration } from "@/utils/format";

const STATUS_LABELS: Record<TranscriptionTranscript["status"], string> = {
  running: "In progress",
  completed: "Complete",
  cancelled: "Cancelled",
  failed: "Failed",
};

const PHASE_LABELS: Record<TranscriptionTranscript["phase"], string> = {
  initializing: "Initializing",
  reasoning: "Reasoning",
  output: "Generating annotations",
};

const stopPropagation = (event: React.SyntheticEvent) => {
  event.stopPropagation();
};

function formatRate(rate: number | undefined): string {
  return rate === undefined ? "Not reported" : `${rate.toFixed(2)} t/s`;
}

function formatBox(box: TranscriptionTranscriptAnnotation["box"]): string {
  if (!box) return "Waiting for bounding box";
  const round = (value: number) => Math.round(value * 100) / 100;
  return `X: ${round(box.x)}, Y: ${round(box.y)}, Width: ${round(box.width)}, Height: ${round(box.height)}`;
}

function serializeTranscript(transcript: TranscriptionTranscript): string {
  return JSON.stringify(
    {
      ...transcript,
      startedAt: new Date(transcript.startedAt).toISOString(),
      ...(transcript.finishedAt === undefined
        ? {}
        : { finishedAt: new Date(transcript.finishedAt).toISOString() }),
    },
    null,
    2,
  );
}

const STATUS_COLORS = {
  running: "text-primary-soft",
  streaming: "text-primary-soft",
  completed: "text-green-300",
  cancelled: "text-yellow-300",
  discarded: "text-yellow-300",
  failed: "text-red-300",
};

interface TranscriptStreamProps {
  title: string;
  value: string;
  emptyMessage: string;
  live: boolean;
}

const TranscriptStream: React.FC<TranscriptStreamProps> = ({
  title,
  value,
  emptyMessage,
  live,
}) => {
  const streamRef = useRef<HTMLPreElement>(null);
  const followOutput = useRef(true);

  useLayoutEffect(() => {
    const element = streamRef.current;
    if (element && followOutput.current)
      element.scrollTop = element.scrollHeight;
  }, [value]);

  return (
    <section className="flex min-w-0 flex-col rounded-field border border-base-300 bg-base-200/45 [&>pre]:max-h-120 [&>pre]:min-h-64 [&>pre]:flex-1 [&>pre]:overflow-auto [&>pre]:bg-base-200 [&>pre]:p-[0.8rem] [&>pre]:text-xs [&>pre]:leading-[1.55] [&>pre]:wrap-anywhere [&>pre]:whitespace-pre-wrap">
      <div className="flex items-center justify-between gap-3 border-b border-base-300 px-[0.8rem] py-[0.65rem] [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-base-content [&>div]:flex [&>div]:items-center [&>div]:gap-2">
        <h3>{title}</h3>
        <div className="text-xs text-content-muted">
          {live && (
            <span className="font-semibold tracking-[0.04em] text-primary-soft uppercase">
              Live
            </span>
          )}
          <span>{value.length.toLocaleString()} characters</span>
        </div>
      </div>
      <pre
        ref={streamRef}
        aria-label={title}
        className={
          value ? "text-base-content" : "font-sans text-content-faint italic"
        }
        onScroll={(event) => {
          const element = event.currentTarget;
          followOutput.current =
            element.scrollHeight - element.scrollTop - element.clientHeight <
            32;
        }}
      >
        {value || emptyMessage}
      </pre>
    </section>
  );
};

interface ParsedAnnotationProps {
  annotation: TranscriptionTranscriptAnnotation;
}

const ParsedAnnotation: React.FC<ParsedAnnotationProps> = ({ annotation }) => {
  const contents = annotation.result?.contents ?? [];
  return (
    <article className="min-w-0 rounded-field border border-base-300 bg-base-200 p-3">
      <div className="flex items-center justify-between gap-2 [&_h4]:text-sm [&_h4]:font-semibold [&>span]:inline-flex [&>span]:items-center [&>span]:gap-[0.35rem] [&>span]:px-2 [&>span]:py-[0.2rem] [&>span]:text-xs [&>span]:font-medium [&>span]:capitalize">
        <h4>Annotation {annotation.index + 1}</h4>
        <span className={STATUS_COLORS[annotation.status]}>
          {annotation.status}
        </span>
      </div>
      <div className="mt-[0.45rem] text-xs text-content-muted">
        {formatBox(annotation.box)}
      </div>
      {contents.length > 0 ? (
        <div className="mt-[0.7rem] flex flex-col gap-[0.65rem] [&_p]:text-sm [&_p]:leading-[1.4] [&_p]:wrap-anywhere [&_p]:whitespace-pre-wrap [&_p]:text-base-content [&_span]:mb-[0.2rem] [&_span]:block [&_span]:text-xs [&_span]:text-content-muted [&_span]:capitalize">
          {contents.map((content, index) => (
            <div key={`${content.contentType}-${content.language}-${index}`}>
              <span>
                {content.contentType} &bull; {content.language}
              </span>
              <p>{content.body || "(empty)"}</p>
            </div>
          ))}
        </div>
      ) : annotation.body !== undefined ? (
        <div className="mt-[0.7rem] flex flex-col gap-[0.65rem] [&_p]:text-sm [&_p]:leading-[1.4] [&_p]:wrap-anywhere [&_p]:whitespace-pre-wrap [&_p]:text-base-content [&_span]:mb-[0.2rem] [&_span]:block [&_span]:text-xs [&_span]:text-content-muted [&_span]:capitalize">
          <div>
            <span>translation &bull; streaming</span>
            <p>{annotation.body || "(empty)"}</p>
          </div>
        </div>
      ) : (
        <p className="mt-[0.45rem] text-xs text-content-muted">
          {annotation.status === "discarded"
            ? "The output did not contain a usable bounding box."
            : "Waiting for annotation content..."}
        </p>
      )}
    </article>
  );
};

interface TranscriptModalContentProps {
  transcript: TranscriptionTranscript;
}

const TranscriptModalContent: React.FC<TranscriptModalContentProps> = ({
  transcript,
}) => {
  const { close } = useTranscriptionTranscriptActions();
  const [now, setNow] = useState(Date.now());
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );

  useShortcut({ Escape: close });

  useEffect(() => {
    setCopyState("idle");
  }, [transcript.id]);

  useEffect(() => {
    if (transcript.status !== "running") return;
    setNow(Date.now());
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [transcript.status]);

  const finishedAt = transcript.finishedAt ?? now;
  const parameters = transcript.request.parameters;
  const hasParameters = parameters && Object.keys(parameters).length > 0;

  const copyTranscript = async () => {
    try {
      await navigator.clipboard.writeText(serializeTranscript(transcript));
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  };

  return createPortal(
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div
        className="modal-open modal z-80"
        onClick={stopPropagation}
        onMouseDown={stopPropagation}
        onPointerDown={stopPropagation}
        onTouchStart={stopPropagation}
        onTouchMove={stopPropagation}
        onTouchEnd={stopPropagation}
        onWheel={stopPropagation}
      >
        <ModalBackdrop onClick={close} />
        <div
          className="modal-box flex h-[min(54rem,calc(100vh-2rem))] w-[calc(100%-2rem)] max-w-[76rem] flex-col overflow-hidden border border-edge p-0"
          role="dialog"
          aria-modal="true"
          aria-labelledby="transcription-transcript-title"
        >
          <header className="flex items-center justify-between gap-4 border-b border-base-300 px-5 py-4 max-[520px]:px-3 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-base-content [&_svg]:size-6 [&>button]:flex-none [&>button]:rounded-field [&>button]:p-1 [&>button]:text-content-muted [&>button]:hover:bg-base-300 [&>button]:hover:text-base-content [&>div]:flex [&>div]:min-w-0 [&>div]:items-center [&>div]:gap-3 max-[520px]:[&>div]:flex-col max-[520px]:[&>div]:items-start max-[520px]:[&>div]:gap-[0.35rem]">
            <div>
              <h2 id="transcription-transcript-title">
                Transcription transcript
              </h2>
              <span
                className={`inline-flex items-center gap-[0.35rem] px-2 py-[0.2rem] text-xs font-medium capitalize ${STATUS_COLORS[transcript.status]}`}
              >
                {STATUS_LABELS[transcript.status]}
              </span>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close transcript"
              title="Close"
              autoFocus
            >
              <XIcon />
            </button>
          </header>

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pt-4 pb-5 max-[520px]:px-3">
            <dl className="grid grid-cols-4 gap-px rounded-field border border-base-300 bg-base-300 max-[840px]:grid-cols-2 max-[520px]:grid-cols-1 [&_dd]:truncate [&_dd]:text-sm [&_dd]:text-base-content [&_dt]:mb-[0.15rem] [&_dt]:text-xs [&_dt]:tracking-wide [&_dt]:text-content-muted [&_dt]:uppercase [&>div]:min-w-0 [&>div]:bg-base-200/55 [&>div]:px-[0.8rem] [&>div]:py-[0.7rem]">
              <div>
                <dt>File ID</dt>
                <dd>{transcript.request.fileId}</dd>
              </div>
              <div>
                <dt>Provider</dt>
                <dd>{transcript.request.providerName || "Unnamed"}</dd>
              </div>
              <div>
                <dt>Model</dt>
                <dd>{transcript.request.model}</dd>
              </div>
              <div>
                <dt>Phase</dt>
                <dd>
                  {transcript.status === "running"
                    ? PHASE_LABELS[transcript.phase]
                    : "Finished"}
                </dd>
              </div>
              <div>
                <dt>Started</dt>
                <dd>{new Date(transcript.startedAt).toLocaleString()}</dd>
              </div>
              <div>
                <dt>Duration</dt>
                <dd>
                  {formatDuration((finishedAt - transcript.startedAt) / 1000)}
                </dd>
              </div>
              <div>
                <dt>Annotations</dt>
                <dd>{transcript.annotationsCreated}</dd>
              </div>
              <div>
                <dt>Finish reason</dt>
                <dd>
                  {/* This is hideous. But, it works. */}
                  {transcript.completion?.finishReason
                    ?.toLowerCase()
                    .replace(/\b\w/g, (char) => char.toUpperCase()) ??
                    "Not reported"}
                </dd>
              </div>
            </dl>

            {transcript.error && (
              <div className="flex gap-[0.6rem] rounded-field border border-error-hover bg-red-900/30 p-3 text-sm text-red-200">
                <strong>Error</strong>
                <span>{transcript.error}</span>
              </div>
            )}

            <details className="rounded-field border border-base-300 bg-base-200/32 [&_dd]:truncate [&_dd]:text-sm [&_dd]:text-base-content [&_dt]:mb-[0.15rem] [&_dt]:text-xs [&_dt]:tracking-wide [&_dt]:text-content-muted [&_dt]:uppercase [&_h4]:px-[0.9rem] [&_h4]:pt-[0.85rem] [&_h4]:pb-[0.4rem] [&_h4]:text-xs [&_h4]:font-semibold [&_h4]:tracking-wide [&_h4]:text-content-soft [&_h4]:uppercase [&>dl]:grid [&>dl]:grid-cols-3 [&>dl]:gap-3 [&>dl]:px-[0.9rem] [&>dl]:pt-[0.85rem] [&>dl]:pb-0 max-[840px]:[&>dl]:grid-cols-2 max-[520px]:[&>dl]:grid-cols-1 [&>pre]:mx-[0.9rem] [&>pre]:mt-0 [&>pre]:mb-[0.9rem] [&>pre]:max-h-56 [&>pre]:overflow-auto [&>pre]:rounded-field [&>pre]:border [&>pre]:border-base-300 [&>pre]:bg-base-200 [&>pre]:p-3 [&>pre]:text-xs [&>pre]:leading-normal [&>pre]:wrap-anywhere [&>pre]:whitespace-pre-wrap [&>pre]:text-base-content [&>summary]:cursor-pointer [&>summary]:px-[0.9rem] [&>summary]:py-3 [&>summary]:text-sm [&>summary]:font-semibold [&>summary]:text-base-content open:[&>summary]:border-b open:[&>summary]:border-base-300">
              <summary>Request details</summary>
              <dl>
                <div>
                  <dt>Endpoint</dt>
                  <dd>{transcript.request.providerBaseUrl}</dd>
                </div>
                <div>
                  <dt>Provider type</dt>
                  <dd>{transcript.request.providerKind}</dd>
                </div>
                <div>
                  <dt>Image dimensions</dt>
                  <dd>
                    {transcript.request.imageWidth} &times;{" "}
                    {transcript.request.imageHeight}
                  </dd>
                </div>
                <div>
                  <dt>Translation language</dt>
                  <dd>{transcript.request.translationLanguage}</dd>
                </div>
                <div>
                  <dt>Bounding-box format</dt>
                  <dd>{transcript.request.boundingBoxFormat}</dd>
                </div>
                <div>
                  <dt>Reasoning effort</dt>
                  <dd>
                    {transcript.request.reasoningEffort ?? "Provider default"}
                  </dd>
                </div>
              </dl>
              <h4>Effective system prompt</h4>
              <pre>{transcript.request.systemPrompt}</pre>
              {hasParameters && (
                <>
                  <h4>Additional request parameters</h4>
                  <pre>{JSON.stringify(parameters, null, 2)}</pre>
                </>
              )}
            </details>

            <div className="grid min-h-80 shrink-0 grid-cols-2 gap-4 max-[840px]:grid-cols-1">
              <TranscriptStream
                title="Reasoning"
                value={transcript.reasoning}
                emptyMessage={
                  transcript.status === "running"
                    ? "Waiting for reasoning output..."
                    : "The provider did not return a separate reasoning stream."
                }
                live={transcript.status === "running"}
              />
              <TranscriptStream
                title="Raw annotation output"
                value={transcript.output}
                emptyMessage={
                  transcript.status === "running"
                    ? "Waiting for annotation output..."
                    : "The provider did not return annotation output."
                }
                live={transcript.status === "running"}
              />
            </div>

            <section className="flex min-w-0 flex-col rounded-field border border-base-300 bg-base-200/45">
              <div className="flex items-center justify-between gap-3 border-b border-base-300 px-[0.8rem] py-[0.65rem] [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-base-content [&_span]:text-xs [&_span]:text-content-muted [&>div]:flex [&>div]:items-center [&>div]:gap-2">
                <h3>Parsed annotations</h3>
                <span>
                  {transcript.annotations.length.toLocaleString()} observed
                </span>
              </div>
              {transcript.annotations.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 p-3">
                  {transcript.annotations.map((annotation) => (
                    <ParsedAnnotation
                      key={annotation.index}
                      annotation={annotation}
                    />
                  ))}
                </div>
              ) : (
                <p className="p-4 text-sm text-content-faint italic">
                  {transcript.status === "running"
                    ? "No annotations parsed yet."
                    : "No annotations were parsed."}
                </p>
              )}
            </section>

            <section className="rounded-field border border-base-300 bg-base-200/32 px-[0.9rem] py-3 [&_dd]:truncate [&_dd]:text-sm [&_dd]:text-base-content [&_dt]:mb-[0.15rem] [&_dt]:text-xs [&_dt]:tracking-wide [&_dt]:text-content-muted [&_dt]:uppercase [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-base-content [&>dl]:mt-[0.65rem] [&>dl]:flex [&>dl]:gap-8">
              <h3>Provider metrics</h3>
              <dl>
                <div>
                  <dt>Prompt processing</dt>
                  <dd>
                    {formatRate(
                      transcript.completion?.timings?.promptTokensPerSecond,
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Generation</dt>
                  <dd>
                    {formatRate(
                      transcript.completion?.timings?.generatedTokensPerSecond,
                    )}
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          <footer className="flex items-center justify-end gap-2 border-t border-base-300 px-5 py-[0.8rem] max-[520px]:px-3 [&>span]:mr-auto [&>span]:text-sm [&>span]:text-red-300 max-[520px]:[&>span]:hidden">
            {copyState === "failed" && (
              <span>Could not copy the transcript.</span>
            )}
            <PushButton onClick={copyTranscript} variant="secondary">
              {copyState === "copied" ? "Copied" : "Copy transcript"}
            </PushButton>
            <PushButton onClick={close}>Close</PushButton>
          </footer>
        </div>
      </div>
    </FocusTrap>,
    document.body,
  );
};

const TranscriptionTranscriptModal: React.FC = () => {
  const transcript = useTranscriptionTranscriptStore(
    (state) => state.transcript,
  );
  const isOpen = useTranscriptionTranscriptStore((state) => state.isOpen);
  return isOpen && transcript ? (
    <TranscriptModalContent transcript={transcript} />
  ) : null;
};

export default TranscriptionTranscriptModal;
