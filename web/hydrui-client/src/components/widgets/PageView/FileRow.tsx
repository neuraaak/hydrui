import type { FileMetadata } from "@/api/types";
import { client } from "@/store/apiStore";
import { formatDuration, formatFileSize } from "@/utils/format";
import { getDisplayTags } from "@/utils/tagGroups";

// The name, and the columns that fit: type and dimensions need a large page,
// tags and status a medium one.
const COLUMNS =
  "grid grid-cols-[minmax(0,1fr)_5rem] items-center gap-x-4 pr-3 @lg:grid-cols-[minmax(0,1fr)_5rem_3rem_5rem] @3xl:grid-cols-[minmax(0,1fr)_7rem_8rem_5rem_3rem_5rem]";

const WIDE = "hidden @3xl:block";
const MEDIUM = "hidden @lg:block";

export function FileRowHeader() {
  return (
    <div className="@container sticky top-0 z-5 h-9 border-b border-line bg-base-100 pl-10">
      <div
        className={`${COLUMNS} h-full text-xs font-medium text-content-muted`}
      >
        <span>File</span>
        <span className={WIDE}>Type</span>
        <span className={WIDE}>Dimensions</span>
        <span className="text-right">Size</span>
        <span className={`${MEDIUM} text-right`}>Tags</span>
        <span className={MEDIUM}>Status</span>
      </div>
    </div>
  );
}

const getDimensions = ({ width, height }: FileMetadata) =>
  width && height ? `${width} × ${height}` : "";

// A file as a line of the table. hydrus files have no name, so the first tags
// stand for it.
export function FileRow({
  fileId,
  fileData,
}: Readonly<{ fileId: number; fileData: FileMetadata | undefined }>) {
  const tags = fileData ? getDisplayTags(fileData) : [];
  const name = tags
    .slice(0, 3)
    .map(({ value }) => value)
    .join(", ");

  return (
    <div className="@container min-w-0 flex-1">
      <div className={`${COLUMNS} text-sm`}>
        <div className="flex min-w-0 items-center gap-3">
          <img
            src={client.getThumbnailUrl(fileId)}
            alt=""
            loading="lazy"
            draggable="false"
            className="h-9 w-12 shrink-0 rounded-[min(var(--thumbnail-radius),6px)] bg-base-300 object-cover"
          />
          <span className="truncate font-medium">
            {name || `File ${fileId}`}
          </span>
        </div>
        {fileData && (
          <>
            <span className={`${WIDE} truncate font-mono text-xs`}>
              {fileData.mime}
            </span>
            <span className={`${WIDE} truncate font-mono text-xs`}>
              {getDimensions(fileData)}
              {fileData.duration
                ? ` ${formatDuration(Math.ceil(fileData.duration / 1000))}`
                : ""}
            </span>
            <span className="text-right font-mono text-xs">
              {formatFileSize(fileData.size)}
            </span>
            <span className={`${MEDIUM} text-right tabular-nums`}>
              {tags.length}
            </span>
            <span className={`${MEDIUM} text-content-soft`}>
              <span
                className={`mr-2 inline-block size-1.5 rounded-full align-middle ${fileData.is_inbox ? "bg-primary" : "bg-content-faint"}`}
              />
              {fileData.is_inbox ? "Inbox" : "Archived"}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
