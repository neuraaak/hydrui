import { useCallback, useEffect, useRef, useState } from "react";

import type { FileMetadata } from "@/api/types";
import { client } from "@/store/apiStore";
import { useInboxActions } from "@/store/inboxStore";
import { usePageActions } from "@/store/pageStore";
import { useToastActions } from "@/store/toastStore";

export type Mark = "archive" | "delete" | "skip";

// Number of files whose metadata loads at once, and how many must be left
// before the next ones load.
const CHUNK_SIZE = 20;
const CHUNK_MARGIN = 5;

// Goes through the files of the inbox one by one. Every decision is sent to
// hydrus at once, in the background, and can be undone.
export function useReview() {
  const { loadInbox } = useInboxActions();
  const { archiveFiles, unarchiveFiles, deleteFiles, undeleteFiles } =
    usePageActions();
  const { addToast } = useToastActions();

  // The files to review stay the same until the end.
  const [queue, setQueue] = useState<number[] | null>(null);
  const [index, setIndex] = useState(0);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [files, setFiles] = useState<Map<number, FileMetadata>>(new Map());
  const [hasError, setHasError] = useState(false);
  const requestedCount = useRef(0);

  const load = useCallback(async () => {
    setHasError(false);
    try {
      setQueue(await loadInbox());
    } catch (error) {
      console.error("Failed to load the inbox:", error);
      setHasError(true);
    }
  }, [loadInbox]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!queue || hasError) return;
    const start = requestedCount.current;
    if (start >= queue.length || index + CHUNK_MARGIN < start) return;
    const chunk = queue.slice(start, start + CHUNK_SIZE);
    requestedCount.current = start + chunk.length;
    client
      .getFileMetadata(chunk)
      .then(({ metadata }) =>
        setFiles(
          (current) =>
            new Map([
              ...current,
              ...metadata.map((file) => [file.file_id, file] as const),
            ]),
        ),
      )
      .catch((error) => {
        console.error("Failed to load the files:", error);
        requestedCount.current = start;
        setHasError(true);
      });
  }, [queue, index, hasError]);

  // Requests run one after the other, so that an undo never overtakes the
  // action that it reverts.
  const requests = useRef(Promise.resolve());
  const send = (request: () => Promise<void>, onError: () => void) => {
    requests.current = requests.current.then(request).catch((error) => {
      console.error("Failed to update the file:", error);
      onError();
    });
  };

  const fileId = queue?.[index];

  const mark = (decision: Mark) => {
    // A file must be visible to be judged.
    if (fileId === undefined || !files.has(fileId)) return;
    setMarks([...marks.slice(0, index), decision]);
    setIndex(index + 1);
    if (decision === "skip") return;
    send(
      () =>
        decision === "archive" ? archiveFiles([fileId]) : deleteFiles([fileId]),
      () => {
        addToast(`Could not ${decision} file ${fileId}`, "error");
        setMarks((current) =>
          current.map((value, i) => (i === index ? "skip" : value)),
        );
      },
    );
  };

  const undo = () => {
    const previousId = queue?.[index - 1];
    if (previousId === undefined) return;
    const decision = marks[index - 1];
    setMarks(marks.slice(0, index - 1));
    setIndex(index - 1);
    if (decision === "skip") return;
    send(
      async () => {
        if (decision === "delete") await undeleteFiles([previousId]);
        await unarchiveFiles([previousId]);
      },
      () => addToast(`Could not restore file ${previousId}`, "error"),
    );
  };

  return {
    queue,
    index,
    marks,
    fileId,
    fileData: fileId === undefined ? undefined : files.get(fileId),
    nextFile: files.get(queue?.[index + 1] ?? -1),
    hasError,
    retry: () => (queue ? setHasError(false) : void load()),
    mark,
    undo,
  };
}
