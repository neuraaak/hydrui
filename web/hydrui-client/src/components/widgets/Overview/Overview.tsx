import { ChevronRightIcon, ListChecksIcon } from "lucide-react";
import type { ReactNode } from "react";

import type { FileMetadata, LibraryStats } from "@/api/types";
import PushButton from "@/components/widgets/PushButton/PushButton";
import { client } from "@/store/apiStore";
import { useInboxStore } from "@/store/inboxStore";
import { formatFileSize } from "@/utils/format";
import { getFileTitle } from "@/utils/tagGroups";

import {
  type FileType,
  getFileCount,
  getTotalSize,
  TO_COMPLETE,
  useOverview,
} from "./useOverview";

interface OverviewProps {
  // Stops the requests, while another page covers this one.
  isPaused: boolean;
  onReview: () => void;
  onSearch: (tag: string) => void;
  onOpenFile: (fileIds: number[], fileId: number) => void;
}

const CARD = "rounded-box border border-line bg-base-100";
const BIG_NUMBER =
  "text-[56px] leading-[1.05] font-semibold tracking-tighter tabular-nums";
const ROW =
  "flex w-full items-center rounded-field px-2 text-left hover:bg-hover focus-visible:outline-2 focus-visible:outline-primary-text";

// Turned around their center, and one over the other.
const PILE = [
  "-rotate-6",
  "-ml-7 rotate-2",
  "-ml-7 -rotate-2",
  "-ml-7 rotate-5 max-sm:hidden",
];

const formatCount = (count: number) => count.toLocaleString("en-US");
const formatFiles = (count: number) =>
  `${formatCount(count)} ${count === 1 ? "file" : "files"}`;

function InboxCard({
  stats,
  onReview,
}: Readonly<{ stats: LibraryStats | null | undefined; onReview: () => void }>) {
  const fileIds = useInboxStore((state) => state.fileIds);
  const count = fileIds?.length ?? stats?.num_inbox;
  const total = stats ? getFileCount(stats) : 0;
  const archived = Math.max(0, total - (count ?? 0));
  const percent = total > 0 ? Math.floor((100 * archived) / total) : 0;

  return (
    <section className={`${CARD} flex flex-col gap-4.5 overflow-hidden p-6`}>
      <div className="flex items-start gap-4">
        <div className="flex-1">
          <h2 className="font-medium text-content-muted">Inbox</h2>
          <p className={BIG_NUMBER}>
            {count === undefined ? "–" : formatCount(count)}
          </p>
          <p className="text-content-soft">
            {count === 1
              ? "file waiting for a decision"
              : "files waiting for a decision"}
          </p>
        </div>
        <div className="flex pt-1.5 pr-1.5">
          {fileIds?.slice(0, PILE.length).map((fileId, i) => (
            <img
              key={fileId}
              src={client.getThumbnailUrl(fileId)}
              alt=""
              className={`h-24 w-18.5 rounded-[10px] bg-base-300 object-cover ring-3 ring-base-100 ${PILE[i]}`}
            />
          ))}
        </div>
      </div>
      {total > 0 && (
        <div className="mt-auto">
          <div className="flex justify-between pb-1.5 text-sm text-content-muted tabular-nums">
            <span>
              {formatCount(archived)} of {formatFiles(total)} archived
            </span>
            <span>{percent}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-base-200">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      )}
      <PushButton
        className="h-10.5 gap-2 self-start px-4.5"
        onClick={onReview}
        disabled={count === 0}
      >
        <ListChecksIcon className="size-4.5" />
        Review the inbox
      </PushButton>
    </section>
  );
}

function StorageCard({
  stats,
  fileTypes,
}: Readonly<{
  stats: LibraryStats | null | undefined;
  fileTypes: FileType[] | null | undefined;
}>) {
  const [size, unit] = stats
    ? formatFileSize(getTotalSize(stats)).split(" ")
    : ["–", ""];

  return (
    <section className={`${CARD} flex flex-col gap-4.5 p-6`}>
      <div>
        <h2 className="font-medium text-content-muted">Storage</h2>
        <p className={BIG_NUMBER}>
          {size}
          <span className="text-[22px] font-medium tracking-normal text-content-muted">
            {" "}
            {unit}
          </span>
        </p>
        <p className="text-content-soft">
          {stats === null
            ? "The access key needs the permission to manage the database."
            : stats && `${formatFiles(getFileCount(stats))} in hydrus`}
        </p>
      </div>
      {fileTypes && fileTypes.length > 0 && (
        <>
          <div
            className="mt-auto flex h-5.5 gap-0.5 overflow-hidden rounded"
            aria-hidden="true"
          >
            {fileTypes.map(({ name, size, color }) => (
              <span
                key={name}
                className={`min-w-0.75 basis-0 ${color}`}
                style={{ flexGrow: size }}
                title={`${name}: ${formatFileSize(size)}`}
              />
            ))}
          </div>
          <dl className="grid grid-cols-2 gap-x-7 gap-y-2 max-sm:grid-cols-1">
            {fileTypes.map(({ name, size, color }) => (
              <div key={name} className="flex items-center gap-2">
                <span className={`size-2.25 shrink-0 rounded-[3px] ${color}`} />
                <dt className="flex-1 text-content-soft">{name}</dt>
                <dd className="font-mono text-sm whitespace-nowrap">
                  {formatFileSize(size)}
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  );
}

function ListCard<T>({
  title,
  items,
  children,
}: Readonly<{
  title: string;
  items: T[] | null | undefined;
  children: (items: T[]) => ReactNode;
}>) {
  const renderItems = () => {
    if (items === null) return "hydrus did not send these files.";
    if (!items) return "Loading…";
    return items.length === 0 ? "Nothing yet." : null;
  };
  const message = renderItems();
  return (
    <section className={`${CARD} px-3.5 pt-5 pb-3.5`}>
      <h2 className="px-2 pb-2.5 text-base font-semibold">{title}</h2>
      {message && <p className="px-2 pb-2 text-content-muted">{message}</p>}
      {items && children(items)}
    </section>
  );
}

// The state of the library at a glance, and what there is left to do in it.
function Overview({
  isPaused,
  onReview,
  onSearch,
  onOpenFile,
}: Readonly<OverviewProps>) {
  const { stats, fileTypes, missing, tags, recentCount, largest } =
    useOverview(isPaused);
  const openFile = (files: FileMetadata[], fileId: number) =>
    onOpenFile(
      files.map((file) => file.file_id),
      fileId,
    );

  return (
    <main className="min-h-0 flex-1 overflow-y-auto px-4 pt-2 pb-8 max-sm:pb-18">
      <div className="mx-auto flex max-w-310 animate-gate-in flex-col gap-3 motion-reduce:animate-none">
        <h1 className="px-1 pt-2 pb-1 text-2xl font-semibold tracking-tight">
          Overview
        </h1>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(420px,100%),1fr))] gap-3">
          <InboxCard stats={stats} onReview={onReview} />
          <StorageCard stats={stats} fileTypes={fileTypes} />
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-3">
          <ListCard
            title={
              recentCount
                ? `Most used tags in the last ${formatFiles(recentCount)}`
                : "Most used tags"
            }
            items={tags}
          >
            {(tags) =>
              tags.map(({ value, count }) => (
                <button
                  key={value}
                  type="button"
                  className={`${ROW} h-9 gap-3 max-sm:h-11`}
                  onClick={() => onSearch(value)}
                >
                  <span className="w-[42%] truncate">{value}</span>
                  <span className="flex flex-1 items-center gap-2">
                    <span
                      className="h-2.5 rounded-r bg-chart-1"
                      style={{ width: `${(80 * count) / tags[0]!.count}%` }}
                    />
                    <span className="text-content-soft tabular-nums">
                      {count}
                    </span>
                  </span>
                </button>
              ))
            }
          </ListCard>
          <ListCard title="To complete" items={TO_COMPLETE}>
            {(items) =>
              items.map(({ name, hint, search }, i) => (
                <button
                  key={name}
                  type="button"
                  className={`${ROW} h-15 gap-3.5`}
                  onClick={() => onSearch(search)}
                >
                  {missing && (
                    <span className="min-w-14 text-right text-[22px] font-semibold tracking-tight tabular-nums">
                      {formatCount(missing[i] ?? 0)}
                    </span>
                  )}
                  <span className="flex-1">
                    <span className="block font-medium">{name}</span>
                    <span className="block text-sm text-content-muted">
                      {hint}
                    </span>
                  </span>
                  <ChevronRightIcon className="size-4 text-content-muted" />
                </button>
              ))
            }
          </ListCard>
          <ListCard title="Largest files" items={largest}>
            {(files) =>
              files.map((file) => (
                <button
                  key={file.file_id}
                  type="button"
                  className={`${ROW} h-12.5 gap-3`}
                  onClick={() => openFile(files, file.file_id)}
                >
                  <img
                    src={client.getThumbnailUrl(file.file_id)}
                    alt=""
                    className="h-9.5 w-13 shrink-0 rounded-md bg-base-300 object-cover"
                  />
                  <span className="min-w-0 flex-1 truncate">
                    {getFileTitle(file)}
                  </span>
                  <span className="font-mono text-sm text-content-soft">
                    {formatFileSize(file.size)}
                  </span>
                </button>
              ))
            }
          </ListCard>
        </div>
      </div>
    </main>
  );
}

export default Overview;
