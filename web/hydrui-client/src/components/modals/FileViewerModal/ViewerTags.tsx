import { useMemo } from "react";

import type { FileMetadata } from "@/api/types";
import TagLabel from "@/components/widgets/TagLabel/TagLabel";
import { ContentUpdateAction } from "@/constants/contentUpdates";
import { groupByNamespace } from "@/utils/tagGroups";

// Lists the tags of the displayed file.
function ViewerTags({ fileData }: Readonly<{ fileData: FileMetadata }>) {
  const tags = useMemo(() => {
    const names = Object.values(fileData.tags ?? {}).flatMap(
      (service) => service.display_tags?.[ContentUpdateAction.ADD] ?? [],
    );
    return groupByNamespace(
      [...new Set(names)]
        .sort((a, b) => a.localeCompare(b))
        .map((value) => ({ value })),
    );
  }, [fileData]);

  if (tags.length === 0) return null;

  return (
    <ul className="file-viewer-modal-panel file-viewer-modal-tags">
      {tags.map(({ value }) => (
        <li key={value}>
          <TagLabel tag={value} />
        </li>
      ))}
    </ul>
  );
}

export default ViewerTags;
