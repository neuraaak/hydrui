import { client } from "@/store/apiStore";
import { usePageStore } from "@/store/pageStore";

// Saves a rating, then refreshes the file until hydrus returns the new value.
export async function saveRating(
  fileId: number,
  serviceKey: string,
  rating: boolean | number | null,
): Promise<void> {
  await client.setRating(fileId, serviceKey, rating);
  for (let i = 0; i < 10; i++) {
    await usePageStore.getState().actions.refreshFileMetadata([fileId]);
    const file = usePageStore
      .getState()
      .loadedFiles.find((loadedFile) => loadedFile?.file_id === fileId);
    if (!file || file.ratings?.[serviceKey] === rating) return;
    await new Promise((resolve) => setTimeout(resolve, i < 5 ? 1000 : 5000));
  }
}
