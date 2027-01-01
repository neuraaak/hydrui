import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useInboxStore } from "@/store/inboxStore";

import { useReview } from "./useReview";

const { client, pageActions, addToast } = vi.hoisted(() => ({
  client: { searchFiles: vi.fn(), getFileMetadata: vi.fn() },
  pageActions: {
    archiveFiles: vi.fn(),
    unarchiveFiles: vi.fn(),
    deleteFiles: vi.fn(),
    undeleteFiles: vi.fn(),
  },
  addToast: vi.fn(),
}));

vi.mock("@/store/apiStore", () => ({ client }));
vi.mock("@/store/pageStore", () => ({ usePageActions: () => pageActions }));
vi.mock("@/store/toastStore", () => ({
  useToastActions: () => ({ addToast }),
}));

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  client.searchFiles.mockResolvedValue({ file_ids: [1, 2, 3] });
  client.getFileMetadata.mockImplementation((ids: number[]) =>
    Promise.resolve({ metadata: ids.map((file_id) => ({ file_id })) }),
  );
});

afterEach(cleanup);

const startReview = async () => {
  const { result } = renderHook(useReview);
  await waitFor(() => expect(result.current.fileData).toBeDefined());
  return result;
};

describe("useReview", () => {
  it("sends each decision and goes to the next file", async () => {
    const result = await startReview();

    act(() => result.current.mark("archive"));
    act(() => result.current.mark("delete"));
    act(() => result.current.mark("skip"));

    await waitFor(() =>
      expect(pageActions.deleteFiles).toHaveBeenCalledWith([2]),
    );
    expect(pageActions.archiveFiles).toHaveBeenCalledExactlyOnceWith([1]);
    expect(result.current.marks).toEqual(["archive", "delete", "skip"]);
    expect(result.current.fileId).toBeUndefined();
  });

  it("puts a deleted file back in the inbox", async () => {
    const result = await startReview();

    act(() => result.current.mark("delete"));
    act(() => result.current.undo());

    await waitFor(() =>
      expect(pageActions.unarchiveFiles).toHaveBeenCalledWith([1]),
    );
    expect(pageActions.undeleteFiles).toHaveBeenCalledWith([1]);
    expect(result.current.fileId).toBe(1);
    expect(result.current.marks).toEqual([]);
  });

  it("counts a file as skipped when hydrus refuses the action", async () => {
    pageActions.archiveFiles.mockRejectedValue(new Error("403"));
    const result = await startReview();

    act(() => result.current.mark("archive"));

    await waitFor(() => expect(result.current.marks).toEqual(["skip"]));
    expect(addToast).toHaveBeenCalledOnce();
  });

  it("can try again when the inbox does not load", async () => {
    client.searchFiles.mockRejectedValueOnce(new Error("offline"));
    const { result } = renderHook(useReview);
    await waitFor(() => expect(result.current.hasError).toBe(true));

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.fileId).toBe(1));
  });
});

describe("useInboxStore", () => {
  it("follows the actions without a new search", async () => {
    const { loadInbox, addToInbox, removeFromInbox } =
      useInboxStore.getState().actions;
    await loadInbox();

    removeFromInbox([2]);
    addToInbox([3, 4]);

    expect(useInboxStore.getState().fileIds).toEqual([3, 4, 1]);
    expect(client.searchFiles).toHaveBeenCalledOnce();
  });
});
