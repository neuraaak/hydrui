import { create } from "zustand";

import { SortFilesBy } from "@/constants/sort";
import { client } from "@/store/apiStore";

interface InboxState {
  // The files of the inbox, the last imported first. Null until they load.
  fileIds: number[] | null;
  actions: {
    loadInbox: () => Promise<number[]>;
    // Keep the list right after an action, without a new search.
    addToInbox: (fileIds: number[]) => void;
    removeFromInbox: (fileIds: number[]) => void;
  };
}

export const useInboxStore = create<InboxState>()((set) => ({
  fileIds: null,
  actions: {
    loadInbox: async () => {
      const { file_ids: fileIds } = await client.searchFiles({
        tags: ["system:inbox"],
        file_sort_type: SortFilesBy.IMPORT_TIME,
        file_sort_asc: false,
      });
      set({ fileIds });
      return fileIds;
    },
    addToInbox: (added) =>
      set(({ fileIds }) => ({
        fileIds: fileIds && [...new Set([...added, ...fileIds])],
      })),
    removeFromInbox: (removed) =>
      set(({ fileIds }) => {
        const ids = new Set(removed);
        return { fileIds: fileIds?.filter((id) => !ids.has(id)) ?? null };
      }),
  },
}));

export const useInboxActions = () => useInboxStore((state) => state.actions);
