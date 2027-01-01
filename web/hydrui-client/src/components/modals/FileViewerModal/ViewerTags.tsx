import { useMemo } from "react";

import type { FileMetadata } from "@/api/types";
import TagLabel from "@/components/widgets/TagLabel/TagLabel";
import { getDisplayTags } from "@/utils/tagGroups";

// Lists the tags of the displayed file.
function ViewerTags({ fileData }: Readonly<{ fileData: FileMetadata }>) {
  const tags = useMemo(() => getDisplayTags(fileData), [fileData]);

  if (tags.length === 0) return null;

  return (
    <ul className="max-h-full w-57 shrink-0 self-start overflow-y-auto rounded-box bg-base-100 px-panel py-[calc(var(--panel-padding)-2px)] text-sm text-base-content max-[1000px]:hidden [&_li]:truncate [&_li]:leading-row">
      {tags.map(({ value }) => (
        <li key={value}>
          <TagLabel tag={value} />
        </li>
      ))}
    </ul>
  );
}

export default ViewerTags;
