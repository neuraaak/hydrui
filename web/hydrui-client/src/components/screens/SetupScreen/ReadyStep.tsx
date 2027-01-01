import { ArrowRightIcon, CheckIcon, XIcon } from "lucide-react";
import React, { useEffect, useState } from "react";

import type { AccessKeyInfo, LibraryStats } from "@/api/types";
import { GateHeading } from "@/components/screens/GateScreen/GateScreen";
import { GATE_STEP, GATE_SUBMIT } from "@/components/screens/GateScreen/styles";
import ThemePicker from "@/components/widgets/ThemePicker/ThemePicker";
import { client } from "@/store/apiStore";

// Numbers of the permissions in the hydrus client API
const PERMISSIONS = [
  { id: 3, label: "Search and open files" },
  { id: 2, label: "Edit tags" },
  { id: 1, label: "Archive and delete" },
  { id: 9, label: "Edit ratings" },
  { id: 7, label: "Edit notes" },
  { id: 4, label: "Manage pages" },
];

const PREVIEW_COUNT = 5;

interface ReadyStepProps {
  access: AccessKeyInfo;
  onOpen: () => void;
}

const ReadyStep: React.FC<ReadyStepProps> = ({ access, onOpen }) => {
  const [stats, setStats] = useState<LibraryStats | null>(null);
  const [previews, setPreviews] = useState<number[]>([]);

  // Both are only there for show: without them, the step still works
  useEffect(() => {
    const controller = new AbortController();
    client.getLibraryStats(controller.signal).then(setStats, () => {});
    client
      .searchFiles(
        { tags: ["system:filetype is image", `system:limit=${PREVIEW_COUNT}`] },
        controller.signal,
      )
      .then(
        ({ file_ids }) => setPreviews(file_ids.slice(0, PREVIEW_COUNT)),
        () => {},
      );
    return () => controller.abort();
  }, []);

  return (
    <div className={GATE_STEP}>
      <div>
        <GateHeading>Your library is ready</GateHeading>
        <p className="pt-2 text-content-soft">
          {stats
            ? `${(stats.num_inbox + stats.num_archive).toLocaleString()} files, ${stats.num_inbox.toLocaleString()} of them in the inbox.`
            : "Tucana is connected to hydrus."}
        </p>
      </div>

      {previews.length > 0 && (
        <div className="flex px-1" aria-hidden="true">
          {previews.map((fileId) => (
            <img
              key={fileId}
              className="h-24 min-w-0 flex-1 -rotate-3 rounded-xl object-cover ring-3 ring-base-200 not-first:-ml-2.5 even:rotate-3"
              src={client.getThumbnailUrl(fileId)}
              alt=""
            />
          ))}
        </div>
      )}

      <section>
        <h2 className="pb-2.5 text-sm font-semibold">What this key allows</h2>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          {PERMISSIONS.map(({ id, label }) => {
            const isAllowed =
              access.permits_everything ||
              access.basic_permissions.includes(id);
            return (
              <li
                key={id}
                className={`flex items-center gap-2 ${isAllowed ? "text-content-soft" : "text-content-muted"}`}
              >
                {isAllowed ? (
                  <CheckIcon
                    className="w-3.75 flex-none text-green-400"
                    aria-label="Allowed:"
                  />
                ) : (
                  <XIcon
                    className="w-3.75 flex-none"
                    aria-label="Not allowed:"
                  />
                )}
                {label}
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 className="pb-2.5 text-sm font-semibold">Theme</h2>
        <ThemePicker compact />
      </section>

      <button type="button" className={GATE_SUBMIT} onClick={onOpen}>
        Open my library
        <ArrowRightIcon className="w-4.5" aria-hidden="true" />
      </button>
    </div>
  );
};

export default ReadyStep;
