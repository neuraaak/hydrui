import { Autocomplete } from "@base-ui/react/autocomplete";
import { Dialog } from "@base-ui/react/dialog";
import { SearchIcon, TagIcon } from "lucide-react";
import { useEffect, useState } from "react";

import TagLabel from "@/components/widgets/TagLabel/TagLabel";
import { client } from "@/store/apiStore";

import type { Command, CommandGroup } from "./useCommands";

const MAX_TAGS = 8;
const TAG_DELAY_MS = 200;

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commandGroups: CommandGroup[];
  onPickTag: (tag: string) => void;
}

interface TagResult {
  value: string;
  count?: number;
}

// Asks hydrus for the tags that match the query, a moment after typing stops.
function useTagResults(query: string): TagResult[] {
  const [tags, setTags] = useState<TagResult[]>([]);

  useEffect(() => {
    if (!query) {
      setTags([]);
      return;
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      client
        .searchTags(query, undefined, controller.signal)
        .then((response) => setTags(response.tags.slice(0, MAX_TAGS)))
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          console.error("Failed to search tags:", error);
          setTags([]);
        });
    }, TAG_DELAY_MS);
    return () => {
      controller.abort();
      clearTimeout(timeout);
    };
  }, [query]);

  return tags;
}

function filterGroups(groups: CommandGroup[], query: string): CommandGroup[] {
  const words = query.toLowerCase().split(/\s+/);
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((command) => {
        const text = `${group.label} ${command.label}`.toLowerCase();
        return words.every((word) => text.includes(word));
      }),
    }))
    .filter((group) => group.items.length > 0);
}

function CommandItem({
  command,
  onRun,
}: Readonly<{ command: Command; onRun: () => void }>) {
  return (
    <Autocomplete.Item
      value={command}
      onClick={onRun}
      className="flex h-9 cursor-pointer items-center gap-3 rounded-field px-3 text-sm outline-hidden select-none data-highlighted:bg-hover max-sm:h-11"
    >
      <span className="flex size-4 shrink-0 text-content-muted">
        {command.icon}
      </span>
      <span className="min-w-0 flex-1 truncate">
        {command.isTag ? <TagLabel tag={command.label} /> : command.label}
      </span>
      {command.hint && (
        <span className="shrink-0 text-xs text-content-muted tabular-nums">
          {command.hint}
        </span>
      )}
    </Autocomplete.Item>
  );
}

function PaletteContent({
  onOpenChange,
  commandGroups,
  onPickTag,
}: Readonly<Omit<CommandPaletteProps, "open">>) {
  const [input, setInput] = useState("");
  const query = input.trim();
  const tags = useTagResults(query);

  const groups = filterGroups(commandGroups, query);
  if (query && tags.length > 0) {
    groups.unshift({
      label: "Tags",
      items: tags.map(({ value, count }) => ({
        id: `tag-${value}`,
        label: value,
        icon: <TagIcon />,
        isTag: true,
        hint: count ? `${count.toLocaleString()} files` : undefined,
        run: () => onPickTag(value),
      })),
    });
  }

  return (
    <Autocomplete.Root
      inline
      open
      mode="none"
      autoHighlight="always"
      items={groups}
      value={input}
      // Picking a command would also write its name in the field.
      onValueChange={(value, { reason }) => {
        if (reason !== "item-press") setInput(value);
      }}
      itemToStringValue={(command: Command) => command.label}
    >
      <div className="flex h-13 shrink-0 items-center gap-3 border-b border-line px-4">
        <SearchIcon className="size-4.5 text-content-muted" />
        <Autocomplete.Input
          aria-label="Tag or command"
          placeholder="Go to a tag or run a command"
          className="h-full min-w-0 flex-1 text-base outline-hidden placeholder:text-content-muted"
        />
        <kbd className="rounded border border-edge px-1.5 font-mono text-xs leading-5 text-content-muted max-sm:hidden">
          Esc
        </kbd>
      </div>
      <Autocomplete.Empty className="px-4 py-8 text-center text-sm text-content-muted empty:hidden">
        No tag or command matches.
      </Autocomplete.Empty>
      <Autocomplete.List className="min-h-0 overflow-y-auto overscroll-contain p-2 empty:hidden">
        {(group: CommandGroup) => (
          <Autocomplete.Group
            key={group.label}
            items={group.items}
            className="not-first:mt-2"
          >
            <Autocomplete.GroupLabel className="px-3 py-1.5 text-xs font-medium text-content-muted">
              {group.label}
            </Autocomplete.GroupLabel>
            <Autocomplete.Collection>
              {(command: Command) => (
                <CommandItem
                  key={command.id}
                  command={command}
                  onRun={() => {
                    onOpenChange(false);
                    command.run();
                  }}
                />
              )}
            </Autocomplete.Collection>
          </Autocomplete.Group>
        )}
      </Autocomplete.List>
    </Autocomplete.Root>
  );
}

// Finds a tag, a page or a command from the keyboard.
function CommandPalette({
  open,
  onOpenChange,
  ...content
}: Readonly<CommandPaletteProps>) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 animate-fade-in bg-black/50 motion-reduce:animate-none" />
        <Dialog.Popup
          aria-label="Command palette"
          className="fixed top-[12dvh] left-1/2 z-50 flex max-h-[min(30rem,70dvh)] w-[min(37.5rem,calc(100%-1rem))] -translate-x-1/2 animate-card-in flex-col overflow-hidden rounded-box border border-edge bg-base-100 text-base-content shadow-popup outline-hidden motion-reduce:animate-none max-sm:top-2"
        >
          <PaletteContent onOpenChange={onOpenChange} {...content} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default CommandPalette;
