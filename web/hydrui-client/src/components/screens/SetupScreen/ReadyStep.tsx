import { ArrowRightIcon, CheckIcon, XIcon } from "lucide-react";
import React, { useEffect, useState } from "react";

import type { AccessKeyInfo, LibraryStats } from "@/api/types";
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
    <div className="gate-step">
      <div>
        <h1 className="gate-heading" tabIndex={-1}>
          Your library is ready
        </h1>
        <p className="gate-intro">
          {stats
            ? `${(stats.num_inbox + stats.num_archive).toLocaleString()} files, ${stats.num_inbox.toLocaleString()} of them in the inbox.`
            : "Tucana is connected to hydrus."}
        </p>
      </div>

      {previews.length > 0 && (
        <div className="setup-previews" aria-hidden="true">
          {previews.map((fileId) => (
            <img key={fileId} src={client.getThumbnailUrl(fileId)} alt="" />
          ))}
        </div>
      )}

      <section>
        <h2 className="setup-subheading">What this key allows</h2>
        <ul className="setup-permissions">
          {PERMISSIONS.map(({ id, label }) => {
            const isAllowed =
              access.permits_everything ||
              access.basic_permissions.includes(id);
            return (
              <li key={id} className={isAllowed ? "allowed" : ""}>
                {isAllowed ? (
                  <CheckIcon aria-label="Allowed:" />
                ) : (
                  <XIcon aria-label="Not allowed:" />
                )}
                {label}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="setup-theme">
        <h2 className="setup-subheading">Theme</h2>
        <ThemePicker />
      </section>

      <button type="button" className="gate-submit" onClick={onOpen}>
        Open my library
        <ArrowRightIcon aria-hidden="true" />
      </button>
    </div>
  );
};

export default ReadyStep;
