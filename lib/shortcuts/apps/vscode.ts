import { combo, perPlatform } from "../build.ts";
import type { AppShortcuts, PlatformId, ShortcutKey } from "../types.ts";

const platforms = ["windows", "macos", "linux"] as const;

function bindings(
  keysByPlatform: Partial<Record<PlatformId, string[]>>,
  alternativesByPlatform: Partial<Record<PlatformId, string[][]>> = {},
): ShortcutKey[] {
  return platforms.flatMap((platform) => {
    const keys = keysByPlatform[platform];
    return keys ? [{ platform, keys, alternatives: alternativesByPlatform[platform] }] : [];
  });
}

export const vscode: AppShortcuts = {
  slug: "vscode",
  name: "Visual Studio Code",
  category: "Code editor",
  platforms: [...platforms],
  versionContext:
    "These are common defaults for a US English keyboard layout. Extensions, profiles, layouts, and your own keybindings can change them; VS Code shows the full installed list in Keyboard Shortcuts.",
  sourceUrl: "https://code.visualstudio.com/docs/reference/default-keybindings",
  sourceLabel: "official VS Code default keyboard shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "basic-editing",
      title: "Basic editing",
      intro:
        "Change lines, add cursors, select text, move through a file, and use the everyday editor commands.",
      shortcuts: [
        {
          id: "cut-line",
          action: "Cut the line when there is no selection",
          keys: combo(platforms, ["Ctrl", "X"], ["Cmd", "X"]),
        },
        {
          id: "copy-line",
          action: "Copy the line when there is no selection",
          keys: combo(platforms, ["Ctrl", "C"], ["Cmd", "C"]),
        },
        { id: "paste", action: "Paste", keys: combo(platforms, ["Ctrl", "V"], ["Cmd", "V"]) },
        {
          id: "delete-line",
          action: "Delete the current line",
          keys: combo(platforms, ["Ctrl", "Shift", "K"], ["Cmd", "Shift", "K"]),
        },
        {
          id: "insert-line-below",
          action: "Insert a line below",
          keys: combo(platforms, ["Ctrl", "Enter"], ["Cmd", "Enter"]),
        },
        {
          id: "insert-line-above",
          action: "Insert a line above",
          keys: combo(platforms, ["Ctrl", "Shift", "Enter"], ["Cmd", "Shift", "Enter"]),
        },
        {
          id: "move-line-down",
          action: "Move the line down",
          keys: combo(platforms, ["Alt", "Down"]),
        },
        { id: "move-line-up", action: "Move the line up", keys: combo(platforms, ["Alt", "Up"]) },
        {
          id: "copy-line-down",
          action: "Copy the line down",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "Down"],
            macos: ["Shift", "Option", "Down"],
            linux: ["Ctrl", "Shift", "Alt", "Down"],
          }),
        },
        {
          id: "copy-line-up",
          action: "Copy the line up",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "Up"],
            macos: ["Shift", "Option", "Up"],
            linux: ["Ctrl", "Shift", "Alt", "Up"],
          }),
        },
        { id: "undo", action: "Undo", keys: combo(platforms, ["Ctrl", "Z"], ["Cmd", "Z"]) },
        {
          id: "redo",
          action: "Redo",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Y"],
            macos: ["Cmd", "Shift", "Z"],
            linux: ["Ctrl", "Y"],
          }),
        },
        {
          id: "add-selection-next-match",
          action: "Add the selection to the next find match",
          keys: combo(platforms, ["Ctrl", "D"], ["Cmd", "D"]),
        },
        {
          id: "move-selection-next-match",
          action: "Move the last selection to the next find match",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "D"], ["Cmd", "K", "Cmd", "D"]),
          note: "Two-stroke chord.",
        },
        {
          id: "undo-cursor",
          action: "Undo the last cursor operation",
          keys: combo(platforms, ["Ctrl", "U"], ["Cmd", "U"]),
        },
        {
          id: "cursor-end-selected-lines",
          action: "Insert a cursor at the end of each selected line",
          keys: combo(platforms, ["Shift", "Alt", "I"], ["Shift", "Option", "I"]),
        },
        {
          id: "select-all-selection-matches",
          action: "Select all occurrences of the current selection",
          keys: combo(platforms, ["Ctrl", "Shift", "L"], ["Cmd", "Shift", "L"]),
        },
        {
          id: "select-all-word-matches",
          action: "Select all occurrences of the current word",
          keys: combo(platforms, ["Ctrl", "F2"], ["Cmd", "F2"]),
        },
        {
          id: "select-current-line",
          action: "Select the current line",
          keys: combo(platforms, ["Ctrl", "L"], ["Cmd", "L"]),
        },
        {
          id: "insert-cursor-below",
          action: "Insert a cursor below",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "Down"],
            macos: ["Option", "Cmd", "Down"],
            linux: ["Shift", "Alt", "Down"],
          }),
        },
        {
          id: "insert-cursor-above",
          action: "Insert a cursor above",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "Up"],
            macos: ["Option", "Cmd", "Up"],
            linux: ["Shift", "Alt", "Up"],
          }),
        },
        {
          id: "matching-bracket",
          action: "Jump to the matching bracket",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "\\"],
            macos: ["Shift", "Cmd", "\\"],
            linux: ["Ctrl", "Shift", "\\"],
          }),
        },
        {
          id: "indent-line",
          action: "Indent the line",
          keys: combo(platforms, ["Ctrl", "]"], ["Cmd", "]"]),
        },
        {
          id: "outdent-line",
          action: "Outdent the line",
          keys: combo(platforms, ["Ctrl", "["], ["Cmd", "["]),
        },
        {
          id: "line-start",
          action: "Go to the beginning of the line",
          keys: combo(platforms, ["Home"]),
        },
        { id: "line-end", action: "Go to the end of the line", keys: combo(platforms, ["End"]) },
        {
          id: "file-start",
          action: "Go to the beginning of the file",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Home"],
            macos: ["Cmd", "Up"],
            linux: ["Ctrl", "Home"],
          }),
        },
        {
          id: "file-end",
          action: "Go to the end of the file",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "End"],
            macos: ["Cmd", "Down"],
            linux: ["Ctrl", "End"],
          }),
        },
        {
          id: "scroll-line-down",
          action: "Scroll one line down",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Down"],
            macos: ["Ctrl", "PageDown"],
            linux: ["Ctrl", "Down"],
          }),
        },
        {
          id: "scroll-line-up",
          action: "Scroll one line up",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Up"],
            macos: ["Ctrl", "PageUp"],
            linux: ["Ctrl", "Up"],
          }),
        },
        {
          id: "scroll-page-down",
          action: "Scroll one page down",
          keys: perPlatform(platforms, {
            windows: ["Alt", "PageDown"],
            macos: ["Cmd", "PageDown"],
            linux: ["Alt", "PageDown"],
          }),
        },
        {
          id: "scroll-page-up",
          action: "Scroll one page up",
          keys: perPlatform(platforms, {
            windows: ["Alt", "PageUp"],
            macos: ["Cmd", "PageUp"],
            linux: ["Alt", "PageUp"],
          }),
        },
        {
          id: "select-all",
          action: "Select all",
          keys: combo(platforms, ["Ctrl", "A"], ["Cmd", "A"]),
        },
      ],
    },
    {
      id: "language-editing",
      title: "Rich language editing",
      intro:
        "Use IntelliSense, formatting, refactoring, comments, folds, and language-aware navigation when a language service is available.",
      shortcuts: [
        {
          id: "fold",
          action: "Fold the current region",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "["],
            macos: ["Option", "Cmd", "["],
            linux: ["Ctrl", "Shift", "["],
          }),
        },
        {
          id: "unfold",
          action: "Unfold the current region",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "]"],
            macos: ["Option", "Cmd", "]"],
            linux: ["Ctrl", "Shift", "]"],
          }),
        },
        {
          id: "toggle-fold",
          action: "Toggle the current fold",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "L"], ["Cmd", "K", "Cmd", "L"]),
          note: "Two-stroke chord.",
        },
        {
          id: "fold-recursive",
          action: "Fold all subregions",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "["], ["Cmd", "K", "Cmd", "["]),
          note: "Two-stroke chord.",
        },
        {
          id: "unfold-recursive",
          action: "Unfold all subregions",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "]"], ["Cmd", "K", "Cmd", "]"]),
          note: "Two-stroke chord.",
        },
        {
          id: "fold-all",
          action: "Fold all regions",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "0"], ["Cmd", "K", "Cmd", "0"]),
          note: "Two-stroke chord.",
        },
        {
          id: "unfold-all",
          action: "Unfold all regions",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "J"], ["Cmd", "K", "Cmd", "J"]),
          note: "Two-stroke chord.",
        },
        {
          id: "add-line-comment",
          action: "Add a line comment",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "C"], ["Cmd", "K", "Cmd", "C"]),
          note: "Two-stroke chord.",
        },
        {
          id: "remove-line-comment",
          action: "Remove a line comment",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "U"], ["Cmd", "K", "Cmd", "U"]),
          note: "Two-stroke chord.",
        },
        {
          id: "toggle-line-comment",
          action: "Toggle a line comment",
          keys: combo(platforms, ["Ctrl", "/"], ["Cmd", "/"]),
        },
        {
          id: "toggle-block-comment",
          action: "Toggle a block comment",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "A"],
            macos: ["Shift", "Option", "A"],
            linux: ["Ctrl", "Shift", "A"],
          }),
        },
        {
          id: "trigger-suggest",
          action: "Trigger suggestions",
          keys: combo(platforms, ["Ctrl", "Space"]),
        },
        {
          id: "parameter-hints",
          action: "Trigger parameter hints",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Space"],
            macos: ["Shift", "Cmd", "Space"],
            linux: ["Ctrl", "Shift", "Space"],
          }),
        },
        {
          id: "format-document",
          action: "Format the document",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "F"],
            macos: ["Shift", "Option", "F"],
            linux: ["Ctrl", "Shift", "I"],
          }),
        },
        {
          id: "format-selection",
          action: "Format the selection",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "F"], ["Cmd", "K", "Cmd", "F"]),
          note: "Two-stroke chord.",
        },
        { id: "go-to-definition", action: "Go to definition", keys: combo(platforms, ["F12"]) },
        {
          id: "show-hover",
          action: "Show hover information",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "I"], ["Cmd", "K", "Cmd", "I"]),
          note: "Two-stroke chord.",
        },
        {
          id: "peek-definition",
          action: "Peek the definition",
          keys: perPlatform(platforms, {
            windows: ["Alt", "F12"],
            macos: ["Option", "F12"],
            linux: ["Ctrl", "Shift", "F10"],
          }),
        },
        {
          id: "definition-to-side",
          action: "Open the definition to the side",
          keys: combo(platforms, ["Ctrl", "K", "F12"], ["Cmd", "K", "F12"]),
          note: "Two-stroke chord.",
        },
        {
          id: "quick-fix",
          action: "Open quick fixes",
          keys: combo(platforms, ["Ctrl", "."], ["Cmd", "."]),
        },
        {
          id: "go-to-references",
          action: "Go to references",
          keys: combo(platforms, ["Shift", "F12"]),
        },
        { id: "rename-symbol", action: "Rename the symbol", keys: combo(platforms, ["F2"]) },
        {
          id: "replace-next-value",
          action: "Replace with the next value",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "."],
            macos: ["Shift", "Cmd", "."],
            linux: ["Ctrl", "Shift", "."],
          }),
        },
        {
          id: "replace-previous-value",
          action: "Replace with the previous value",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", ","],
            macos: ["Shift", "Cmd", ","],
            linux: ["Ctrl", "Shift", ","],
          }),
        },
        {
          id: "expand-ast-selection",
          action: "Expand the syntax-tree selection",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "Right"],
            macos: ["Ctrl", "Shift", "Cmd", "Right"],
            linux: ["Shift", "Alt", "Right"],
          }),
        },
        {
          id: "shrink-ast-selection",
          action: "Shrink the syntax-tree selection",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "Left"],
            macos: ["Ctrl", "Shift", "Cmd", "Left"],
            linux: ["Shift", "Alt", "Left"],
          }),
        },
        {
          id: "trim-whitespace",
          action: "Trim trailing whitespace",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "X"], ["Cmd", "K", "Cmd", "X"]),
          note: "Two-stroke chord.",
        },
        {
          id: "change-language",
          action: "Change the language mode",
          keys: combo(platforms, ["Ctrl", "K", "M"], ["Cmd", "K", "M"]),
          note: "Two-stroke chord.",
        },
      ],
    },
    {
      id: "navigation",
      title: "Navigation",
      intro:
        "Jump to files, symbols, lines, errors, breadcrumbs, and recently used editors without leaving the keyboard.",
      shortcuts: [
        {
          id: "show-all-symbols",
          action: "Show all symbols",
          keys: combo(platforms, ["Ctrl", "T"], ["Cmd", "T"]),
        },
        { id: "goto-line", action: "Go to a line", keys: combo(platforms, ["Ctrl", "G"]) },
        {
          id: "quick-open-file",
          action: "Open Quick Open and go to a file",
          keys: combo(platforms, ["Ctrl", "P"], ["Cmd", "P"]),
        },
        {
          id: "goto-symbol-file",
          action: "Go to a symbol in the current file",
          keys: combo(platforms, ["Ctrl", "Shift", "O"], ["Cmd", "Shift", "O"]),
        },
        {
          id: "show-problems",
          action: "Show the Problems panel",
          keys: combo(platforms, ["Ctrl", "Shift", "M"], ["Cmd", "Shift", "M"]),
        },
        {
          id: "next-error",
          action: "Go to the next error or warning",
          keys: combo(platforms, ["F8"]),
        },
        {
          id: "previous-error",
          action: "Go to the previous error or warning",
          keys: combo(platforms, ["Shift", "F8"]),
        },
        {
          id: "show-commands",
          action: "Open the command palette",
          keys: bindings(
            {
              windows: ["Ctrl", "Shift", "P"],
              macos: ["Cmd", "Shift", "P"],
              linux: ["Ctrl", "Shift", "P"],
            },
            { windows: [["F1"]], macos: [["F1"]], linux: [["F1"]] },
          ),
        },
        {
          id: "editor-group-history",
          action: "Navigate editor group history",
          keys: combo(platforms, ["Ctrl", "Tab"]),
        },
        {
          id: "navigate-back",
          action: "Go back",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Left"],
            macos: ["Ctrl", "-"],
            linux: ["Ctrl", "Alt", "-"],
          }),
        },
        {
          id: "navigate-forward",
          action: "Go forward",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Right"],
            macos: ["Ctrl", "Shift", "-"],
            linux: ["Ctrl", "Shift", "Alt", "-"],
          }),
        },
        {
          id: "focus-breadcrumbs",
          action: "Focus breadcrumbs",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", ";"],
            macos: ["Shift", "Cmd", ";"],
            linux: ["Ctrl", "Shift", ";"],
          }),
        },
        {
          id: "focus-select-breadcrumbs",
          action: "Focus and select breadcrumbs",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "."],
            macos: ["Shift", "Cmd", "."],
            linux: ["Ctrl", "Shift", "."],
          }),
        },
      ],
    },
    {
      id: "editor-window-management",
      title: "Editor, window, and group management",
      intro:
        "Split editors, move groups, close and reopen tabs, and focus the part of the workspace you need.",
      shortcuts: [
        {
          id: "new-window",
          action: "Open a new window",
          keys: combo(platforms, ["Ctrl", "Shift", "N"], ["Cmd", "Shift", "N"]),
        },
        {
          id: "close-window",
          action: "Close the window",
          keys: perPlatform(platforms, {
            windows: ["Alt", "F4"],
            macos: ["Cmd", "Shift", "W"],
            linux: ["Ctrl", "Shift", "W"],
          }),
        },
        {
          id: "close-editor",
          action: "Close the active editor",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "F4"],
            macos: ["Cmd", "W"],
            linux: ["Ctrl", "W"],
          }),
        },
        {
          id: "close-folder",
          action: "Close the current folder",
          keys: combo(platforms, ["Ctrl", "K", "F"], ["Cmd", "K", "F"]),
          note: "Two-stroke chord.",
        },
        {
          id: "split-editor",
          action: "Split the editor",
          keys: combo(platforms, ["Ctrl", "\\"], ["Cmd", "\\"]),
        },
        {
          id: "focus-group-one",
          action: "Focus the first editor group",
          keys: combo(platforms, ["Ctrl", "1"], ["Cmd", "1"]),
        },
        {
          id: "focus-group-two",
          action: "Focus the second editor group",
          keys: combo(platforms, ["Ctrl", "2"], ["Cmd", "2"]),
        },
        {
          id: "focus-group-three",
          action: "Focus the third editor group",
          keys: combo(platforms, ["Ctrl", "3"], ["Cmd", "3"]),
        },
        {
          id: "focus-group-left",
          action: "Focus the editor group on the left",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "Left"], ["Cmd", "K", "Cmd", "Left"]),
          note: "Two-stroke chord.",
        },
        {
          id: "focus-group-right",
          action: "Focus the editor group on the right",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "Right"], ["Cmd", "K", "Cmd", "Right"]),
          note: "Two-stroke chord.",
        },
        {
          id: "move-editor-left",
          action: "Move the editor left in its group",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "PageUp"],
            macos: ["Cmd", "K", "Shift", "Cmd", "Left"],
            linux: ["Ctrl", "Shift", "PageUp"],
          }),
        },
        {
          id: "move-editor-right",
          action: "Move the editor right in its group",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "PageDown"],
            macos: ["Cmd", "K", "Shift", "Cmd", "Right"],
            linux: ["Ctrl", "Shift", "PageDown"],
          }),
        },
        {
          id: "move-group-left",
          action: "Move the active editor group left",
          keys: combo(platforms, ["Ctrl", "K", "Left"], ["Cmd", "K", "Left"]),
          note: "Two-stroke chord.",
        },
        {
          id: "move-group-right",
          action: "Move the active editor group right",
          keys: combo(platforms, ["Ctrl", "K", "Right"], ["Cmd", "K", "Right"]),
          note: "Two-stroke chord.",
        },
        {
          id: "move-editor-next-group",
          action: "Move the editor to the next group",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "Right"],
            macos: ["Ctrl", "Cmd", "Right"],
            linux: ["Ctrl", "Alt", "Right"],
          }),
        },
        {
          id: "move-editor-previous-group",
          action: "Move the editor to the previous group",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "Left"],
            macos: ["Ctrl", "Cmd", "Left"],
            linux: ["Ctrl", "Alt", "Left"],
          }),
        },
      ],
    },
    {
      id: "files-and-display",
      title: "Files, display, and terminal",
      intro:
        "Save and reopen work, manage tabs, change the workspace display, focus panels, and use the integrated terminal.",
      shortcuts: [
        {
          id: "new-file",
          action: "Create a new file",
          keys: combo(platforms, ["Ctrl", "N"], ["Cmd", "N"]),
        },
        {
          id: "open-file",
          action: "Open a file",
          keys: combo(platforms, ["Ctrl", "O"], ["Cmd", "O"]),
        },
        { id: "save", action: "Save", keys: combo(platforms, ["Ctrl", "S"], ["Cmd", "S"]) },
        {
          id: "save-all",
          action: "Save all",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "K", "S"],
            macos: ["Option", "Cmd", "S"],
          }),
          note: "The current Linux default list does not assign a Save All key.",
        },
        {
          id: "save-as",
          action: "Save as",
          keys: combo(platforms, ["Ctrl", "Shift", "S"], ["Cmd", "Shift", "S"]),
        },
        {
          id: "close-group",
          action: "Close all editors in the group",
          keys: combo(platforms, ["Ctrl", "K", "W"], ["Cmd", "K", "W"]),
          note: "Two-stroke chord.",
        },
        {
          id: "close-all-editors",
          action: "Close all editors",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "W"], ["Cmd", "K", "Cmd", "W"]),
          note: "Two-stroke chord.",
        },
        {
          id: "reopen-closed-editor",
          action: "Reopen the closed editor",
          keys: combo(platforms, ["Ctrl", "Shift", "T"], ["Cmd", "Shift", "T"]),
        },
        {
          id: "keep-open",
          action: "Keep the active editor open",
          keys: combo(platforms, ["Ctrl", "K", "Enter"], ["Cmd", "K", "Enter"]),
          note: "Two-stroke chord.",
        },
        {
          id: "copy-path",
          action: "Copy the active file path",
          keys: combo(platforms, ["Ctrl", "K", "P"], ["Cmd", "K", "P"]),
          note: "Two-stroke chord.",
        },
        {
          id: "reveal-file",
          action: "Reveal the active file in the file manager",
          keys: combo(platforms, ["Ctrl", "K", "R"], ["Cmd", "K", "R"]),
          note: "Two-stroke chord.",
        },
        {
          id: "toggle-fullscreen",
          action: "Toggle fullscreen",
          keys: perPlatform(platforms, {
            windows: ["F11"],
            macos: ["Ctrl", "Cmd", "F"],
            linux: ["F11"],
          }),
        },
        {
          id: "toggle-zen-mode",
          action: "Toggle Zen Mode",
          keys: combo(platforms, ["Ctrl", "K", "Z"], ["Cmd", "K", "Z"]),
          note: "Two-stroke chord.",
        },
        { id: "leave-zen-mode", action: "Leave Zen Mode", keys: combo(platforms, ["Esc", "Esc"]) },
        { id: "zoom-in", action: "Zoom in", keys: combo(platforms, ["Ctrl", "="], ["Cmd", "="]) },
        { id: "zoom-out", action: "Zoom out", keys: combo(platforms, ["Ctrl", "-"], ["Cmd", "-"]) },
        {
          id: "zoom-reset",
          action: "Reset zoom",
          keys: combo(platforms, ["Ctrl", "Numpad0"], ["Cmd", "Numpad0"]),
        },
        {
          id: "toggle-sidebar",
          action: "Toggle sidebar visibility",
          keys: combo(platforms, ["Ctrl", "B"], ["Cmd", "B"]),
        },
        {
          id: "show-explorer",
          action: "Show Explorer and focus it",
          keys: combo(platforms, ["Ctrl", "Shift", "E"], ["Cmd", "Shift", "E"]),
        },
        {
          id: "show-search",
          action: "Show Search",
          keys: combo(platforms, ["Ctrl", "Shift", "F"], ["Cmd", "Shift", "F"]),
        },
        {
          id: "show-source-control",
          action: "Show Source Control",
          keys: combo(platforms, ["Ctrl", "Shift", "G"]),
        },
        {
          id: "show-run",
          action: "Show Run and Debug",
          keys: combo(platforms, ["Ctrl", "Shift", "D"], ["Cmd", "Shift", "D"]),
        },
        {
          id: "show-extensions",
          action: "Show Extensions",
          keys: combo(platforms, ["Ctrl", "Shift", "X"], ["Cmd", "Shift", "X"]),
        },
        {
          id: "show-output",
          action: "Toggle the Output panel",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "U"],
            macos: ["Cmd", "Shift", "U"],
            linux: ["Ctrl", "K", "Ctrl", "H"],
          }),
        },
        {
          id: "quick-open-view",
          action: "Open Quick Open View",
          keys: perPlatform(platforms, { windows: ["Ctrl", "Q"], macos: ["Ctrl", "Q"] }),
          note: "The current Linux default list does not assign this key.",
        },
        {
          id: "open-native-console",
          action: "Open a new command prompt",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "C"],
            macos: ["Cmd", "Shift", "C"],
            linux: ["Ctrl", "Shift", "C"],
          }),
        },
        {
          id: "markdown-preview",
          action: "Toggle Markdown preview",
          keys: combo(platforms, ["Ctrl", "Shift", "V"], ["Cmd", "Shift", "V"]),
        },
        {
          id: "markdown-preview-side",
          action: "Open preview to the side",
          keys: combo(platforms, ["Ctrl", "K", "V"], ["Cmd", "K", "V"]),
          note: "Two-stroke chord.",
        },
        {
          id: "toggle-terminal",
          action: "Toggle the integrated terminal",
          keys: combo(platforms, ["Ctrl", "`"]),
        },
      ],
    },
    {
      id: "search",
      title: "Search and Search Editor",
      intro:
        "Search within files and workspaces, change search behavior, move through terms, and open results in a dedicated editor.",
      shortcuts: [
        {
          id: "find",
          action: "Find in the current file",
          keys: combo(platforms, ["Ctrl", "F"], ["Cmd", "F"]),
        },
        {
          id: "replace",
          action: "Replace in the current file",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "H"],
            macos: ["Option", "Cmd", "F"],
            linux: ["Ctrl", "H"],
          }),
        },
        {
          id: "replace-in-files",
          action: "Replace in files",
          keys: combo(platforms, ["Ctrl", "Shift", "H"], ["Cmd", "Shift", "H"]),
        },
        {
          id: "toggle-match-case",
          action: "Toggle match case",
          keys: perPlatform(platforms, {
            windows: ["Alt", "C"],
            macos: ["Option", "Cmd", "C"],
            linux: ["Alt", "C"],
          }),
        },
        {
          id: "toggle-whole-word",
          action: "Toggle match whole word",
          keys: perPlatform(platforms, {
            windows: ["Alt", "W"],
            macos: ["Option", "Cmd", "W"],
            linux: ["Alt", "W"],
          }),
        },
        {
          id: "toggle-regex",
          action: "Toggle regular expression search",
          keys: perPlatform(platforms, {
            windows: ["Alt", "R"],
            macos: ["Option", "Cmd", "R"],
            linux: ["Alt", "R"],
          }),
        },
        {
          id: "toggle-search-details",
          action: "Toggle search details",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "J"],
            macos: ["Cmd", "Shift", "J"],
            linux: ["Ctrl", "Shift", "J"],
          }),
        },
        {
          id: "focus-next-search-result",
          action: "Focus the next search result",
          keys: combo(platforms, ["F4"]),
        },
        {
          id: "focus-previous-search-result",
          action: "Focus the previous search result",
          keys: combo(platforms, ["Shift", "F4"]),
        },
        {
          id: "next-search-term",
          action: "Show the next search term",
          keys: combo(platforms, ["Down"]),
        },
        {
          id: "previous-search-term",
          action: "Show the previous search term",
          keys: combo(platforms, ["Up"]),
        },
        {
          id: "search-results-editor",
          action: "Open search results in an editor",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Enter"],
            macos: ["Cmd", "Enter"],
            linux: ["Alt", "Enter"],
          }),
        },
        {
          id: "focus-search-editor-input",
          action: "Focus the Search Editor input",
          keys: combo(platforms, ["Esc"]),
        },
        {
          id: "search-again",
          action: "Search again in the Search Editor",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "R"],
            macos: ["Cmd", "Shift", "R"],
            linux: ["Ctrl", "Shift", "R"],
          }),
        },
        {
          id: "delete-search-editor-results",
          action: "Delete Search Editor file results",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Backspace"],
            macos: ["Cmd", "Shift", "Backspace"],
            linux: ["Ctrl", "Shift", "Backspace"],
          }),
        },
      ],
    },
    {
      id: "preferences-chat-debug",
      title: "Preferences, chat, debug, and tasks",
      intro:
        "Change VS Code's configuration, use built-in chat, start and control debugging, and run the default build task.",
      shortcuts: [
        {
          id: "open-settings",
          action: "Open Settings",
          keys: combo(platforms, ["Ctrl", ","], ["Cmd", ","]),
        },
        {
          id: "open-keybindings",
          action: "Open Keyboard Shortcuts",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "S"], ["Cmd", "K", "Cmd", "S"]),
          note: "Two-stroke chord.",
        },
        {
          id: "select-theme",
          action: "Select a color theme",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "T"], ["Cmd", "K", "Cmd", "T"]),
          note: "Two-stroke chord.",
        },
        {
          id: "open-chat-view",
          action: "Open Chat view",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "I"],
            macos: ["Ctrl", "Cmd", "I"],
            linux: ["Ctrl", "Alt", "I"],
          }),
        },
        {
          id: "open-agent-chat",
          action: "Open chat in agent mode",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "I"],
            macos: ["Shift", "Cmd", "I"],
            linux: ["Ctrl", "Shift", "Alt", "I"],
          }),
        },
        {
          id: "inline-editor-chat",
          action: "Open editor inline chat",
          keys: combo(platforms, ["Ctrl", "I"], ["Cmd", "I"]),
        },
        {
          id: "inline-terminal-chat",
          action: "Open terminal inline chat",
          keys: combo(platforms, ["Ctrl", "I"], ["Cmd", "I"]),
        },
        {
          id: "quick-chat",
          action: "Open quick chat",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Alt", "L"],
            macos: ["Shift", "Option", "Cmd", "L"],
            linux: ["Ctrl", "Shift", "Alt", "L"],
          }),
        },
        {
          id: "agent-picker",
          action: "Open the chat agent picker",
          keys: combo(platforms, ["Ctrl", "."], ["Cmd", "."]),
        },
        {
          id: "model-picker",
          action: "Open the language model picker",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "."],
            macos: ["Option", "Cmd", "."],
            linux: ["Ctrl", "Alt", "."],
          }),
        },
        {
          id: "new-chat",
          action: "Start a new chat session",
          keys: combo(platforms, ["Ctrl", "N"], ["Cmd", "N"]),
        },
        {
          id: "accept-inline-suggestion",
          action: "Accept an inline suggestion",
          keys: combo(platforms, ["Tab"]),
        },
        { id: "toggle-breakpoint", action: "Toggle a breakpoint", keys: combo(platforms, ["F9"]) },
        { id: "debug-start", action: "Start debugging", keys: combo(platforms, ["F5"]) },
        { id: "debug-continue", action: "Continue debugging", keys: combo(platforms, ["F5"]) },
        {
          id: "debug-run-without-debugging",
          action: "Run without debugging",
          keys: combo(platforms, ["Ctrl", "F5"]),
        },
        { id: "debug-pause", action: "Pause debugging", keys: combo(platforms, ["F6"]) },
        { id: "debug-step-into", action: "Step into", keys: combo(platforms, ["F11"]) },
        {
          id: "run-build-task",
          action: "Run the build task",
          keys: combo(platforms, ["Ctrl", "Shift", "B"], ["Cmd", "Shift", "B"]),
        },
      ],
    },
  ],
};

export default vscode;
