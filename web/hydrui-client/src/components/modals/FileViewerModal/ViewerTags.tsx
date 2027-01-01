import { useMemo } from "react";

import type { FileMetadata } from "@/api/types";
import { usePreferencesStore } from "@/store/preferencesStore";
import { tagGroupColor } from "@/utils/tagColors";
import {
  getDisplayTags,
  getNamespace,
  getTagName,
  getTagRows,
} from "@/utils/tagGroups";

// Lists the tags of the displayed file, grouped by namespace.
function ViewerTags({ fileData }: Readonly<{ fileData: FileMetadata }>) {
  const tagColors = usePreferencesStore((state) => state.tagColors);
  const rows = useMemo(() => getTagRows(getDisplayTags(fileData)), [fileData]);

  if (rows.length === 0) return null;

  return (
    <ul
      aria-label="Tags"
      className="flex flex-wrap gap-1.5 border-t border-line p-panel text-sm"
    >
      {rows.map((row) => {
        if (row.isGroup) {
          return (
            <li
              key={`group ${row.namespace}`}
              className="flex w-full items-center gap-2 text-xs font-medium text-content-muted not-first:mt-2"
            >
              <span
                className="size-2 rounded-[3px]"
                style={{
                  backgroundColor: tagGroupColor(row.namespace, tagColors),
                }}
              />
              {row.namespace || "general"}
            </li>
          );
        }
        const { value } = row.tag;
        return (
          <li
            key={value}
            title={value}
            className="max-w-full truncate rounded-full border border-edge px-2.5 leading-6.5"
            style={{ color: tagGroupColor(getNamespace(value), tagColors) }}
          >
            {getTagName(value)}
          </li>
        );
      })}
    </ul>
  );
}

export default ViewerTags;
