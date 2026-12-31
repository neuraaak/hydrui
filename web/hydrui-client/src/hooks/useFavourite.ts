import { useMemo, useRef } from "react";

import { FileMetadata } from "@/api/types";
import { ServiceType } from "@/constants/services";
import { useServices } from "@/store/servicesStore";
import { useToastActions } from "@/store/toastStore";
import { saveRating } from "@/utils/saveRating";

// The key of the "favourites" rating service that hydrus creates by default.
const FAVOURITES_SERVICE_KEY = "6661766f757269746573";

// Toggles the default "favourites" rating of a file, or the first like/dislike
// rating when the user removed that service.
export function useFavourite(fileData: FileMetadata | undefined) {
  const services = useServices();
  const { addToast } = useToastActions();
  const updatingFiles = useRef(new Set<number>());

  const serviceKey = useMemo(() => {
    const likeServices = Object.keys(services).filter(
      (key) => services[key]?.type === ServiceType.LOCAL_RATING_LIKE,
    );
    return likeServices.includes(FAVOURITES_SERVICE_KEY)
      ? FAVOURITES_SERVICE_KEY
      : likeServices[0];
  }, [services]);

  const isFavourite =
    serviceKey !== undefined && fileData?.ratings?.[serviceKey] === true;

  const toggleFavourite = async () => {
    if (!fileData) return;
    if (serviceKey === undefined) {
      addToast("There is no like/dislike rating service in hydrus", "error");
      return;
    }
    const fileId = fileData.file_id;
    if (updatingFiles.current.has(fileId)) return;

    updatingFiles.current.add(fileId);
    try {
      await saveRating(fileId, serviceKey, isFavourite ? null : true);
    } catch (error) {
      console.error("Failed to update favourite:", error);
      addToast("Failed to update favourite", "error");
    } finally {
      updatingFiles.current.delete(fileId);
    }
  };

  return {
    canFavourite: serviceKey !== undefined,
    isFavourite,
    toggleFavourite,
  };
}
