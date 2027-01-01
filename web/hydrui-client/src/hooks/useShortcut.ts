import { useEffect, useRef } from "react";

type ShortcutCallback = (e: KeyboardEvent) => void;

interface ShortcutMap {
  [key: string]: ShortcutCallback | undefined;
}

interface ShortcutOptions {
  // Blocks the shortcuts of the components below, such as a page that this one
  // covers.
  exclusive?: boolean;
}

interface ShortcutEntry {
  shortcuts: React.RefObject<ShortcutMap>;
  exclusive: boolean;
}

let globalShortcuts: ShortcutEntry[] = [];

const assertModifierOrder = (shortcutKey: string) => {
  const parts = shortcutKey.split("+");
  const modifiers = parts.slice(0, -1);

  let lastIndex = -1;
  for (const modifier of modifiers) {
    const index = ["Control", "Alt", "Shift"].indexOf(modifier);
    if (index <= lastIndex) {
      throw new Error(
        `Invalid modifier order in shortcut "${shortcutKey}". Expected order: Control+Alt+Shift`,
      );
    }
    lastIndex = index;
  }
};

const globalKeydownHandler = (e: KeyboardEvent) => {
  // Unfortunately there doesn't appear to be a good way to ignore events that
  // were handled by native widget implementations, so we'll just disable global
  // shortcuts when the focused element is certain input fields.
  if (e.target instanceof HTMLElement) {
    const isTextInput =
      e.target.isContentEditable ||
      ["input", "textarea", "select"].includes(e.target.tagName.toLowerCase());
    if (isTextInput) {
      if (e.key === "Escape" && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        // If pressing escape inside of an input box, leave it.
        e.target.blur();
      }
      return;
    }
  }

  const keys: string[] = [];
  if (e.ctrlKey) keys.push("Control");
  if (e.altKey) keys.push("Alt");
  if (e.shiftKey) keys.push("Shift");
  // No shortcut uses Meta: this keeps browser shortcuts such as Cmd+F working.
  if (e.metaKey) keys.push("Meta");
  if (
    e.key !== "Control" &&
    e.key !== "Alt" &&
    e.key !== "Shift" &&
    e.key !== "Meta"
  ) {
    keys.push(e.key);
  }
  const shortcutKey = keys.join("+");

  for (const { shortcuts, exclusive } of globalShortcuts) {
    const callback = shortcuts.current[shortcutKey];
    if (callback) {
      e.preventDefault();
      callback(e);
      return;
    }
    if (exclusive) return;
  }
};

export function useShortcut(
  shortcuts: ShortcutMap,
  { exclusive = false }: ShortcutOptions = {},
) {
  Object.keys(shortcuts).forEach(assertModifierOrder);

  const shortcutsRef = useRef(shortcuts);
  shortcutsRef.current = shortcuts;

  useEffect(() => {
    if (globalShortcuts.length === 0) {
      window.addEventListener("keydown", globalKeydownHandler);
    }

    const entry = { shortcuts: shortcutsRef, exclusive };
    globalShortcuts.unshift(entry);

    return () => {
      globalShortcuts = globalShortcuts.filter((n) => n !== entry);

      if (globalShortcuts.length === 0) {
        window.removeEventListener("keydown", globalKeydownHandler);
      }
    };
  }, [exclusive]);
}
