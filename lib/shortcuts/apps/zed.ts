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

export const zed: AppShortcuts = {
  slug: "zed",
  name: "Zed",
  category: "Code editor",
  platforms: [...platforms],
  versionContext:
    "Zed's default keymap. You can pick another base keymap such as VS Code or JetBrains, turn on Vim or Helix mode, or set your own keys.",
  sourceUrl: "https://zed.dev/docs/key-bindings",
  sourceLabel: "Zed key bindings and default keymaps",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "workspace",
      title: "Workspace and navigation",
      intro:
        "Open projects, move around the main regions, manage files and panels, and reach Zed's command-driven controls.",
      shortcuts: [
        {
          id: "close-window",
          action: "Close the current window",
          keys: combo(platforms, ["Ctrl", "Shift", "W"], ["Cmd", "Shift", "W"]),
        },
        {
          id: "toggle-zoom",
          action: "Toggle workspace zoom",
          keys: combo(platforms, ["Shift", "Esc"]),
        },
        {
          id: "open-files",
          action: "Open files or a project",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "O"],
            macos: ["Cmd", "O"],
            linux: ["Ctrl", "O"],
          }),
        },
        {
          id: "open-project",
          action: "Open a project",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "K", "Ctrl", "O"],
            macos: ["Cmd", "O"],
            linux: ["Ctrl", "K", "Ctrl", "O"],
          }),
        },
        {
          id: "font-size-up",
          action: "Increase the buffer font size",
          keys: bindings(
            { windows: ["Ctrl", "="], macos: ["Cmd", "="], linux: ["Ctrl", "="] },
            { windows: [["Ctrl", "Shift", "="]] },
          ),
        },
        {
          id: "font-size-down",
          action: "Decrease the buffer font size",
          keys: combo(platforms, ["Ctrl", "-"], ["Cmd", "-"]),
        },
        {
          id: "font-size-reset",
          action: "Reset the buffer font size",
          keys: combo(platforms, ["Ctrl", "0"], ["Cmd", "0"]),
        },
        {
          id: "open-settings-file",
          action: "Open the settings file",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", ","],
            macos: ["Cmd", "Alt", ","],
            linux: ["Ctrl", "Alt", ","],
          }),
        },
        {
          id: "quit",
          action: "Quit Zed",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Q"],
            macos: ["Cmd", "Q"],
            linux: ["Ctrl", "Q"],
          }),
        },
        { id: "start-debugger", action: "Start the debugger", keys: combo(platforms, ["F4"]) },
        {
          id: "rate-predictions",
          action: "Rate edit predictions",
          keys: perPlatform(platforms, {
            macos: ["Ctrl", "Cmd", "Z"],
            linux: ["Ctrl", "Alt", "Z"],
          }),
          note: "No Windows default.",
        },
        {
          id: "prediction-menu",
          action: "Open the edit prediction menu",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "I"],
            macos: ["Ctrl", "Cmd", "I"],
            linux: ["Ctrl", "Alt", "Shift", "I"],
          }),
        },
        {
          id: "lsp-menu",
          action: "Open the language-server menu",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "L"],
            macos: ["Ctrl", "Cmd", "L"],
            linux: ["Ctrl", "Alt", "L"],
          }),
        },
        {
          id: "cursor-names",
          action: "Display names for multiple cursors",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Alt", "C"],
            macos: ["Ctrl", "Cmd", "C"],
            linux: ["Ctrl", "Alt", "Shift", "C"],
          }),
        },
        {
          id: "worktree-security",
          action: "Toggle worktree security",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Alt", "S"],
            macos: ["Ctrl", "Cmd", "S"],
            linux: ["Ctrl", "Alt", "Shift", "S"],
          }),
        },
        {
          id: "focus-next-region",
          action: "Focus the next major workspace region",
          keys: combo(platforms, ["F6"]),
        },
        {
          id: "focus-previous-region",
          action: "Focus the previous major workspace region",
          keys: combo(platforms, ["Shift", "F6"]),
        },
        {
          id: "focus-next-region-alternative",
          action: "Focus the next region without using plain F6",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "F6"],
            macos: ["Cmd", "F6"],
            linux: ["Ctrl", "F6"],
          }),
          note: "Useful while a debugger has taken over F6.",
        },
        {
          id: "toggle-fullscreen",
          action: "Toggle fullscreen",
          keys: bindings(
            { windows: ["F11"], macos: ["Fn", "F"], linux: ["F11"] },
            { macos: [["Ctrl", "Cmd", "F"]] },
          ),
        },
        {
          id: "open-recent-project",
          action: "Open a recent project",
          keys: combo(platforms, ["Ctrl", "R"]),
        },
        {
          id: "open-recent-branch",
          action: "Open a recent branch",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "B"],
            macos: ["Cmd", "Ctrl", "B"],
            linux: ["Ctrl", "Alt", "Shift", "B"],
          }),
        },
        {
          id: "open-worktree",
          action: "Open the worktree picker",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "W"],
            macos: ["Cmd", "Ctrl", "W"],
            linux: ["Ctrl", "Alt", "Shift", "W"],
          }),
        },
        {
          id: "run-action",
          action: "Run the action from a toast",
          keys: combo(platforms, ["Alt", "Shift", "Enter"]),
        },
        {
          id: "save",
          action: "Save the current buffer",
          keys: combo(platforms, ["Ctrl", "S"], ["Cmd", "S"]),
        },
        {
          id: "save-without-format",
          action: "Save without formatting",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "K", "Ctrl", "Shift", "S"],
            macos: ["Cmd", "K", "S"],
            linux: ["Ctrl", "K", "S"],
          }),
          note: "Two-stroke chord.",
        },
        {
          id: "save-as",
          action: "Save as",
          keys: combo(platforms, ["Ctrl", "Shift", "S"], ["Cmd", "Shift", "S"]),
        },
        {
          id: "new-file",
          action: "Create a new file",
          keys: combo(platforms, ["Ctrl", "N"], ["Cmd", "N"]),
        },
        {
          id: "new-window",
          action: "Create a new window",
          keys: combo(platforms, ["Ctrl", "Shift", "N"], ["Cmd", "Shift", "N"]),
        },
      ],
    },
    {
      id: "panels-and-pickers",
      title: "Panels, pickers, and tabs",
      intro:
        "Reach the command palette, file and symbol pickers, search panels, docks, tabs, and project navigation without leaving the keyboard.",
      shortcuts: [
        {
          id: "command-palette",
          action: "Open the command palette",
          keys: bindings(
            { windows: ["F1"], macos: ["Cmd", "Shift", "P"], linux: ["F1"] },
            { windows: [["Ctrl", "Shift", "P"]], linux: [["Ctrl", "Shift", "P"]] },
          ),
        },
        {
          id: "file-finder",
          action: "Open the file finder",
          keys: bindings(
            { windows: ["Ctrl", "P"], macos: ["Cmd", "P"], linux: ["Ctrl", "P"] },
            { windows: [["Ctrl", "E"]], linux: [["Ctrl", "E"]] },
          ),
        },
        {
          id: "project-symbols",
          action: "Search symbols across the project",
          keys: combo(platforms, ["Ctrl", "T"], ["Cmd", "T"]),
        },
        {
          id: "project-search",
          action: "Open project-wide search",
          keys: combo(platforms, ["Ctrl", "Shift", "F"], ["Cmd", "Shift", "F"]),
        },
        {
          id: "project-search-replace",
          action: "Open project search with replace",
          keys: combo(platforms, ["Ctrl", "Shift", "H"], ["Cmd", "Shift", "H"]),
        },
        {
          id: "reopen-closed-item",
          action: "Reopen the last closed item",
          keys: combo(platforms, ["Ctrl", "Shift", "T"], ["Cmd", "Shift", "T"]),
        },
        {
          id: "open-keymap",
          action: "Open the keymap editor",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "S"], ["Cmd", "K", "Cmd", "S"]),
          note: "Two-stroke chord.",
        },
        {
          id: "theme-selector",
          action: "Open the theme selector",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "T"], ["Cmd", "K", "Cmd", "T"]),
          note: "Two-stroke chord.",
        },
        {
          id: "toggle-theme-mode",
          action: "Toggle light or dark mode",
          keys: combo(
            platforms,
            ["Ctrl", "K", "Ctrl", "Shift", "T"],
            ["Cmd", "K", "Cmd", "Shift", "T"],
          ),
          note: "Two-stroke chord.",
        },
        {
          id: "project-panel",
          action: "Focus the project panel",
          keys: combo(platforms, ["Ctrl", "Shift", "E"], ["Cmd", "Shift", "E"]),
        },
        {
          id: "outline-panel",
          action: "Focus the outline panel",
          keys: combo(platforms, ["Ctrl", "Shift", "B"], ["Cmd", "Shift", "B"]),
        },
        {
          id: "diagnostics-panel",
          action: "Open diagnostics",
          keys: combo(platforms, ["Ctrl", "Shift", "M"], ["Cmd", "Shift", "M"]),
        },
        {
          id: "git-panel",
          action: "Focus the Git panel",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "G"],
            macos: ["Ctrl", "Shift", "G"],
            linux: ["Ctrl", "Shift", "G"],
          }),
        },
        {
          id: "debug-panel",
          action: "Focus the debugger panel",
          keys: combo(platforms, ["Ctrl", "Shift", "D"], ["Cmd", "Shift", "D"]),
        },
        {
          id: "agent-panel",
          action: "Focus the agent panel",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "/"],
            macos: ["Cmd", "?"],
            linux: ["Ctrl", "?"],
          }),
        },
        {
          id: "toggle-left-dock",
          action: "Toggle the left dock",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "B"],
            macos: ["Cmd", "B"],
            linux: ["Ctrl", "B"],
          }),
        },
        {
          id: "toggle-right-dock",
          action: "Toggle the right dock",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "B"],
            macos: ["Cmd", "Alt", "B"],
            linux: ["Ctrl", "Alt", "B"],
          }),
        },
        {
          id: "toggle-bottom-dock",
          action: "Toggle the bottom dock",
          keys: combo(platforms, ["Ctrl", "J"], ["Cmd", "J"]),
        },
        {
          id: "toggle-workspace-sidebar",
          action: "Toggle the workspace sidebar",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "J"],
            macos: ["Cmd", "Alt", "J"],
            linux: ["Ctrl", "Alt", "J"],
          }),
        },
        {
          id: "toggle-all-docks",
          action: "Toggle all docks",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Y"],
            macos: ["Cmd", "Alt", "Y"],
            linux: ["Ctrl", "Alt", "Y"],
          }),
        },
        {
          id: "tab-switcher",
          action: "Open the tab switcher",
          keys: combo(platforms, ["Ctrl", "Tab"]),
        },
        {
          id: "previous-tab",
          action: "Activate the previous tab",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "PageUp"],
            macos: ["Alt", "Cmd", "Left"],
            linux: ["Ctrl", "PageUp"],
          }),
          note: "The tab switcher also supports Ctrl+Shift+Tab.",
        },
        {
          id: "next-tab",
          action: "Activate the next tab",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "PageDown"],
            macos: ["Alt", "Cmd", "Right"],
            linux: ["Ctrl", "PageDown"],
          }),
        },
        {
          id: "activate-pane-item",
          action: "Activate an item by number in the focused pane",
          keys: perPlatform(platforms, {
            windows: ["Alt", "1"],
            macos: ["Ctrl", "1"],
            linux: ["Alt", "1"],
          }),
          note: "Use the corresponding number through 9; 0 activates the last item.",
        },
        {
          id: "close-active-item",
          action: "Close the active tab or item",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "W"],
            macos: ["Cmd", "W"],
            linux: ["Ctrl", "W"],
          }),
          note: "Ctrl+F4 also closes the active item on Windows and Linux.",
        },
        {
          id: "pin-tab",
          action: "Toggle pin for the active tab",
          keys: combo(platforms, ["Ctrl", "K", "Shift", "Enter"], ["Cmd", "K", "Shift", "Enter"]),
          note: "Two-stroke chord.",
        },
        {
          id: "focus-pane-direction",
          action: "Focus a pane in a direction",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "K", "Ctrl", "Right"],
            macos: ["Cmd", "K", "Cmd", "Right"],
            linux: ["Ctrl", "K", "Ctrl", "Right"],
          }),
          note: "Use Left, Up, or Down for the other directions.",
        },
        {
          id: "swap-pane-direction",
          action: "Swap the pane in a direction",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "K", "Shift", "Right"],
            macos: ["Cmd", "K", "Shift", "Right"],
            linux: ["Ctrl", "K", "Shift", "Right"],
          }),
          note: "Use Left, Up, or Down for the other directions.",
        },
      ],
    },
    {
      id: "editing",
      title: "Editor editing",
      intro:
        "Move through text, select and change code, format buffers, and use Zed's editor-specific commands in the current file.",
      shortcuts: [
        {
          id: "cancel",
          action: "Cancel the current editor action",
          keys: combo(platforms, ["Esc"]),
        },
        {
          id: "backspace",
          action: "Delete the previous character",
          keys: combo(platforms, ["Backspace"]),
        },
        { id: "delete", action: "Delete the next character", keys: combo(platforms, ["Delete"]) },
        {
          id: "tab",
          action: "Indent or accept the current completion",
          keys: combo(platforms, ["Tab"]),
        },
        {
          id: "backtab",
          action: "Outdent or move to the previous completion",
          keys: combo(platforms, ["Shift", "Tab"]),
        },
        {
          id: "rewrap",
          action: "Rewrap the current paragraph",
          keys: bindings(
            {
              windows: ["Ctrl", "K", "Ctrl", "Q"],
              macos: ["Cmd", "K", "Cmd", "Q"],
              linux: ["Ctrl", "K", "Ctrl", "Q"],
            },
            {
              windows: [["Ctrl", "K", "Q"]],
              macos: [["Cmd", "K", "Q"]],
              linux: [["Ctrl", "K", "Q"]],
            },
          ),
          note: "Two-stroke chord.",
        },
        {
          id: "delete-word-backward",
          action: "Delete to the previous word",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Backspace"],
            macos: ["Alt", "Backspace"],
            linux: ["Ctrl", "Backspace"],
          }),
          note: "Ctrl+W is an additional macOS default.",
        },
        {
          id: "delete-word-forward",
          action: "Delete to the next word",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Delete"],
            macos: ["Alt", "Delete"],
            linux: ["Ctrl", "Delete"],
          }),
        },
        {
          id: "delete-line-start",
          action: "Delete to the start of the line",
          keys: perPlatform(platforms, { macos: ["Cmd", "Backspace"] }),
          note: "macOS only.",
        },
        {
          id: "delete-line-end",
          action: "Delete to the end of the line",
          keys: perPlatform(platforms, { macos: ["Cmd", "Delete"] }),
          note: "macOS only.",
        },
        { id: "cut", action: "Cut", keys: combo(platforms, ["Ctrl", "X"], ["Cmd", "X"]) },
        { id: "copy", action: "Copy", keys: combo(platforms, ["Ctrl", "C"], ["Cmd", "C"]) },
        { id: "paste", action: "Paste", keys: combo(platforms, ["Ctrl", "V"], ["Cmd", "V"]) },
        { id: "undo", action: "Undo", keys: combo(platforms, ["Ctrl", "Z"], ["Cmd", "Z"]) },
        {
          id: "redo",
          action: "Redo",
          keys: bindings(
            { windows: ["Ctrl", "Y"], macos: ["Cmd", "Shift", "Z"], linux: ["Ctrl", "Y"] },
            { windows: [["Ctrl", "Shift", "Z"]], linux: [["Ctrl", "Shift", "Z"]] },
          ),
        },
        {
          id: "move-character",
          action: "Move one character",
          keys: combo(platforms, ["Left"]),
          note: "Right, Up, and Down perform the corresponding movement.",
        },
        {
          id: "move-line",
          action: "Move one line",
          keys: combo(platforms, ["Up"]),
          note: "Down performs the corresponding movement.",
        },
        {
          id: "move-word",
          action: "Move by word",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Left"],
            macos: ["Alt", "Left"],
            linux: ["Ctrl", "Left"],
          }),
          note: "Use Right for the next word.",
        },
        {
          id: "line-start",
          action: "Move to the start of the line",
          keys: combo(platforms, ["Home"]),
          note: "Cmd+Left also works on macOS.",
        },
        {
          id: "line-end",
          action: "Move to the end of the line",
          keys: combo(platforms, ["End"]),
          note: "Cmd+Right also works on macOS.",
        },
        {
          id: "file-start",
          action: "Move to the start of the buffer",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Home"],
            macos: ["Cmd", "Up"],
            linux: ["Ctrl", "Home"],
          }),
        },
        {
          id: "file-end",
          action: "Move to the end of the buffer",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "End"],
            macos: ["Cmd", "Down"],
            linux: ["Ctrl", "End"],
          }),
        },
        {
          id: "select-all",
          action: "Select all text",
          keys: combo(platforms, ["Ctrl", "A"], ["Cmd", "A"]),
        },
        {
          id: "select-line",
          action: "Select the current line",
          keys: combo(platforms, ["Ctrl", "L"], ["Cmd", "L"]),
        },
        {
          id: "select-up",
          action: "Extend the selection upward",
          keys: combo(platforms, ["Shift", "Up"]),
        },
        {
          id: "select-down",
          action: "Extend the selection downward",
          keys: combo(platforms, ["Shift", "Down"]),
        },
        { id: "indent", action: "Indent", keys: combo(platforms, ["Ctrl", "]"], ["Cmd", "]"]) },
        { id: "outdent", action: "Outdent", keys: combo(platforms, ["Ctrl", "["], ["Cmd", "["]) },
        {
          id: "format",
          action: "Format the current buffer",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "F"],
            macos: ["Cmd", "Shift", "I"],
            linux: ["Ctrl", "Shift", "I"],
          }),
        },
        {
          id: "organize-imports",
          action: "Organize imports",
          keys: combo(platforms, ["Alt", "Shift", "O"]),
        },
        {
          id: "new-line-below",
          action: "Insert a new line below",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Enter"],
            macos: ["Cmd", "Enter"],
            linux: ["Ctrl", "Enter"],
          }),
        },
        {
          id: "new-line-above",
          action: "Insert a new line above",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Enter"],
            macos: ["Cmd", "Shift", "Enter"],
            linux: ["Ctrl", "Shift", "Enter"],
          }),
        },
        {
          id: "toggle-soft-wrap",
          action: "Toggle soft wrapping",
          keys: bindings(
            {
              windows: ["Ctrl", "K", "Ctrl", "Z"],
              macos: ["Cmd", "K", "Z"],
              linux: ["Ctrl", "K", "Ctrl", "Z"],
            },
            { windows: [["Ctrl", "K", "Z"]], linux: [["Ctrl", "K", "Z"]] },
          ),
          note: "Two-stroke chord.",
        },
        {
          id: "character-palette",
          action: "Open the character palette",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "Space"],
            macos: ["Ctrl", "Cmd", "Space"],
            linux: ["Ctrl", "Alt", "Space"],
          }),
        },
        {
          id: "toggle-line-numbers",
          action: "Toggle line numbers",
          keys: combo(platforms, ["Ctrl", ";"], ["Cmd", ";"]),
        },
        {
          id: "signature-help",
          action: "Show signature help",
          keys: combo(platforms, ["Ctrl", "I"], ["Cmd", "I"]),
        },
        {
          id: "toggle-edit-prediction",
          action: "Toggle edit prediction",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "E"],
            macos: ["Ctrl", "Cmd", "E"],
            linux: ["Ctrl", "Alt", "Shift", "E"],
          }),
        },
        { id: "toggle-breakpoint", action: "Toggle a breakpoint", keys: combo(platforms, ["F9"]) },
        {
          id: "edit-log-breakpoint",
          action: "Edit a log breakpoint",
          keys: combo(platforms, ["Shift", "F9"]),
        },
        {
          id: "context-menu",
          action: "Open the editor context menu",
          keys: perPlatform(platforms, { windows: ["Shift", "F10"], linux: ["Shift", "F10"] }),
          note: "The Menu key also works. No macOS default.",
        },
      ],
    },
    {
      id: "search-and-code",
      title: "Search, code navigation, and folds",
      intro:
        "Find text, navigate language-server results, apply quick fixes, comment code, and control folded regions in an editor.",
      shortcuts: [
        {
          id: "find-in-file",
          action: "Find in the current buffer",
          keys: combo(platforms, ["Ctrl", "F"], ["Cmd", "F"]),
        },
        {
          id: "replace-in-file",
          action: "Open replace in the current buffer",
          keys: perPlatform(platforms, { windows: ["Ctrl", "H"], linux: ["Ctrl", "H"] }),
          note: "No macOS default. Cmd+H hides Zed there.",
        },
        {
          id: "find-next",
          action: "Select the next search match",
          keys: perPlatform(platforms, { windows: ["F3"], macos: ["Cmd", "G"], linux: ["F3"] }),
        },
        {
          id: "find-previous",
          action: "Select the previous search match",
          keys: perPlatform(platforms, {
            windows: ["Shift", "F3"],
            macos: ["Cmd", "Shift", "G"],
            linux: ["Shift", "F3"],
          }),
        },
        { id: "goto-line", action: "Go to a line", keys: combo(platforms, ["Ctrl", "G"]) },
        {
          id: "text-finder",
          action: "Open the text finder",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "F"],
            macos: ["Cmd", "Alt", "F"],
            linux: ["Ctrl", "Alt", "F"],
          }),
        },
        { id: "go-to-definition", action: "Go to definition", keys: combo(platforms, ["F12"]) },
        {
          id: "go-to-definition-split",
          action: "Open the definition in a split",
          keys: combo(platforms, ["Alt", "F12"]),
        },
        {
          id: "go-to-type-definition",
          action: "Go to the type definition",
          keys: perPlatform(platforms, { macos: ["Cmd", "F12"], linux: ["Ctrl", "F12"] }),
          note: "No Windows default.",
        },
        {
          id: "go-to-implementation",
          action: "Go to implementation",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "F12"],
            macos: ["Shift", "F12"],
            linux: ["Shift", "F12"],
          }),
        },
        {
          id: "find-references",
          action: "Find all references",
          keys: combo(platforms, ["Alt", "Shift", "F12"]),
        },
        { id: "rename-symbol", action: "Rename the symbol", keys: combo(platforms, ["F2"]) },
        {
          id: "hover",
          action: "Show hover information",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "I"], ["Cmd", "K", "Cmd", "I"]),
          note: "Two-stroke chord.",
        },
        {
          id: "code-actions",
          action: "Open code actions",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "."],
            macos: ["Cmd", "."],
            linux: ["Ctrl", "."],
          }),
        },
        {
          id: "toggle-line-comment",
          action: "Toggle line comments",
          keys: combo(platforms, ["Ctrl", "/"], ["Cmd", "/"]),
        },
        {
          id: "toggle-block-comment",
          action: "Toggle block comments",
          keys: combo(platforms, ["Shift", "Alt", "A"]),
        },
        {
          id: "go-to-diagnostic",
          action: "Go to the next diagnostic",
          keys: combo(platforms, ["F8"]),
        },
        {
          id: "go-to-previous-diagnostic",
          action: "Go to the previous diagnostic",
          keys: combo(platforms, ["Shift", "F8"]),
        },
        {
          id: "fold",
          action: "Fold the current region",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "["],
            macos: ["Alt", "Cmd", "["],
            linux: ["Ctrl", "{"],
          }),
          note: "The physical key is layout-dependent; use the corresponding closing bracket to unfold.",
        },
        {
          id: "unfold",
          action: "Unfold the current region",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "]"],
            macos: ["Alt", "Cmd", "]"],
            linux: ["Ctrl", "}"],
          }),
        },
        {
          id: "toggle-fold",
          action: "Toggle the current fold",
          keys: combo(platforms, ["Ctrl", "K", "Ctrl", "L"], ["Cmd", "K", "Cmd", "L"]),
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
          id: "reveal-in-file-manager",
          action: "Reveal the current file in the file manager",
          keys: combo(platforms, ["Ctrl", "K", "R"], ["Cmd", "K", "R"]),
          note: "Two-stroke chord.",
        },
        {
          id: "copy-path",
          action: "Copy the current file path",
          keys: combo(platforms, ["Ctrl", "K", "P"], ["Cmd", "K", "P"]),
          note: "Two-stroke chord.",
        },
        {
          id: "next-hunk",
          action: "Go to the next Git hunk",
          keys: bindings(
            { windows: ["Alt", "."], macos: ["Cmd", "F8"], linux: ["Alt", "."] },
            { windows: [["Ctrl", "F8"]], linux: [["Ctrl", "F8"]] },
          ),
        },
        {
          id: "previous-hunk",
          action: "Go to the previous Git hunk",
          keys: bindings(
            { windows: ["Alt", ","], macos: ["Cmd", "Shift", "F8"], linux: ["Alt", ","] },
            { windows: [["Ctrl", "Shift", "F8"]], linux: [["Ctrl", "Shift", "F8"]] },
          ),
        },
      ],
    },
    {
      id: "agent",
      title: "Agent panel",
      intro:
        "Start and steer agent threads, change profiles or modes, review edits, manage permissions, and control queued messages in Zed's agent panel.",
      shortcuts: [
        {
          id: "agent-new-thread",
          action: "Start a new agent thread",
          keys: combo(platforms, ["Ctrl", "N"], ["Cmd", "N"]),
        },
        {
          id: "agent-settings",
          action: "Open agent settings",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "C"],
            macos: ["Cmd", "Alt", "C"],
            linux: ["Ctrl", "Alt", "C"],
          }),
        },
        {
          id: "agent-options",
          action: "Open the agent options menu",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "I"],
            macos: ["Cmd", "Alt", "M"],
            linux: ["Shift", "Alt", "I"],
          }),
        },
        {
          id: "new-thread-menu",
          action: "Open the new-thread menu",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Alt", "N"],
            macos: ["Cmd", "Alt", "Shift", "N"],
            linux: ["Ctrl", "Alt", "Shift", "N"],
          }),
        },
        {
          id: "thread-switcher",
          action: "Open the agent thread switcher",
          keys: combo(platforms, ["Ctrl", "Tab"]),
        },
        {
          id: "thread-switcher-previous",
          action: "Open the thread switcher and select the previous thread",
          keys: combo(platforms, ["Ctrl", "Shift", "Tab"]),
        },
        {
          id: "thread-back",
          action: "Go back within the agent pane",
          keys: combo(platforms, ["Ctrl", "-"]),
        },
        {
          id: "manage-profiles",
          action: "Manage agent profiles",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "P"],
            macos: ["Cmd", "Alt", "P"],
            linux: ["Ctrl", "Alt", "P"],
          }),
        },
        {
          id: "manage-skills",
          action: "Manage agent skills",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "L"],
            macos: ["Cmd", "Alt", "L"],
            linux: ["Ctrl", "Alt", "L"],
          }),
        },
        {
          id: "profile-selector",
          action: "Toggle the active profile selector",
          keys: combo(platforms, ["Ctrl", "I"], ["Cmd", "I"]),
        },
        {
          id: "mode-selector",
          action: "Cycle the agent mode",
          keys: combo(platforms, ["Shift", "Tab"]),
        },
        {
          id: "model-selector",
          action: "Open the model selector",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "/"],
            macos: ["Cmd", "Alt", "/"],
            linux: ["Ctrl", "Alt", "/"],
          }),
        },
        {
          id: "favorite-model",
          action: "Cycle favorite models",
          keys: bindings(
            { windows: ["Alt", "Tab"], macos: ["Alt", "Tab"], linux: ["Alt", "Tab"] },
            { windows: [["Alt", "L"]], linux: [["Alt", "L"]] },
          ),
          note: "Alt+L is the additional Linux and Windows binding where Alt+Tab is intercepted by the desktop.",
        },
        {
          id: "expand-message-editor",
          action: "Expand the agent message editor",
          keys: combo(platforms, ["Shift", "Alt", "Esc"]),
        },
        {
          id: "add-selection-to-thread",
          action: "Add the editor selection to the thread",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "."],
            macos: ["Cmd", ">"],
            linux: ["Ctrl", ">"],
          }),
        },
        {
          id: "allow-always",
          action: "Allow a requested action always",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "Q"],
            macos: ["Cmd", "Alt", "Y"],
            linux: ["Shift", "Alt", "Q"],
          }),
        },
        {
          id: "allow-once",
          action: "Allow a requested action once",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "A"],
            macos: ["Cmd", "Y"],
            linux: ["Shift", "Alt", "A"],
          }),
        },
        {
          id: "permission-dropdown",
          action: "Open the permission dropdown",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "A"],
            macos: ["Cmd", "Alt", "A"],
            linux: ["Ctrl", "Alt", "A"],
          }),
        },
        {
          id: "reject-once",
          action: "Reject a requested action once",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "X"],
            macos: ["Cmd", "Alt", "Z"],
            linux: ["Shift", "Alt", "X"],
          }),
        },
        {
          id: "open-agent-diff",
          action: "Open the agent diff",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "R"],
            macos: ["Shift", "Ctrl", "R"],
            linux: ["Shift", "Ctrl", "R"],
          }),
        },
        {
          id: "agent-git-diff",
          action: "Open the Git diff for the agent thread",
          keys: combo(platforms, ["Ctrl", "Shift", "D"], ["Shift", "Ctrl", "D"]),
        },
        {
          id: "keep-all-agent-edits",
          action: "Keep all agent edits",
          keys: combo(platforms, ["Shift", "Alt", "Y"]),
        },
        {
          id: "reject-all-agent-edits",
          action: "Reject all agent edits",
          keys: combo(platforms, ["Shift", "Alt", "Z"]),
        },
        {
          id: "chat-with-follow",
          action: "Send a message and keep following the agent",
          keys: combo(platforms, ["Ctrl", "Enter"], ["Cmd", "Enter"]),
        },
        {
          id: "send-immediately",
          action: "Send the agent message immediately",
          keys: combo(platforms, ["Ctrl", "Shift", "Enter"], ["Cmd", "Shift", "Enter"]),
        },
        {
          id: "queue-next-message",
          action: "Queue the next agent message",
          keys: combo(
            platforms,
            ["Ctrl", "Shift", "Alt", "Enter"],
            ["Cmd", "Shift", "Alt", "Enter"],
          ),
        },
        {
          id: "remove-queued-message",
          action: "Remove the first queued message",
          keys: combo(platforms, ["Ctrl", "Shift", "Backspace"], ["Cmd", "Shift", "Backspace"]),
        },
        {
          id: "edit-queued-message",
          action: "Edit the first queued message",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "E"],
            macos: ["Cmd", "Ctrl", "E"],
            linux: ["Ctrl", "Alt", "E"],
          }),
        },
        {
          id: "steer-queued-message",
          action: "Steer the first queued message",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "S"],
            macos: ["Cmd", "Ctrl", "S"],
            linux: ["Ctrl", "Alt", "S"],
          }),
        },
        {
          id: "clear-message-queue",
          action: "Clear the agent message queue",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "Backspace"],
            macos: ["Cmd", "Alt", "Backspace"],
            linux: ["Ctrl", "Alt", "Backspace"],
          }),
        },
        {
          id: "paste-raw-agent",
          action: "Paste raw text into the agent editor",
          keys: combo(platforms, ["Ctrl", "Shift", "V"], ["Cmd", "Shift", "V"]),
        },
        {
          id: "add-agent-context",
          action: "Open the add-context menu",
          keys: combo(platforms, ["Ctrl", ";"]),
        },
        {
          id: "thinking-mode",
          action: "Toggle agent thinking mode",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "K"],
            macos: ["Cmd", "Alt", "K"],
            linux: ["Ctrl", "Alt", "K"],
          }),
        },
        {
          id: "thinking-effort-menu",
          action: "Open the thinking-effort menu",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "'"],
            macos: ["Cmd", "Alt", "'"],
            linux: ["Ctrl", "Alt", "'"],
          }),
        },
        {
          id: "cycle-thinking-effort",
          action: "Cycle thinking effort",
          keys: combo(platforms, ["Ctrl", "'"]),
        },
        {
          id: "fast-mode",
          action: "Toggle fast mode",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "."],
            macos: ["Cmd", "Alt", "."],
            linux: ["Ctrl", "Alt", "."],
          }),
        },
      ],
    },
    {
      id: "terminal-and-git",
      title: "Terminal and Git",
      intro:
        "Open and control integrated terminals, then stage, restore, commit, and synchronize changes from the Git panel.",
      shortcuts: [
        {
          id: "toggle-terminal",
          action: "Toggle the terminal panel",
          keys: combo(platforms, ["Ctrl", "`"]),
        },
        {
          id: "new-terminal",
          action: "Open a new terminal",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "`"],
            macos: ["Ctrl", "~"],
            linux: ["Ctrl", "~"],
          }),
        },
        {
          id: "terminal-copy",
          action: "Copy terminal selection",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "C"],
            macos: ["Cmd", "C"],
            linux: ["Ctrl", "Shift", "C"],
          }),
        },
        {
          id: "terminal-paste",
          action: "Paste into the terminal",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "V"],
            macos: ["Cmd", "V"],
            linux: ["Ctrl", "Shift", "V"],
          }),
        },
        {
          id: "terminal-clear",
          action: "Clear the terminal",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "L"],
            macos: ["Cmd", "K"],
            linux: ["Ctrl", "Shift", "L"],
          }),
        },
        {
          id: "terminal-find",
          action: "Search terminal output",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "F"],
            macos: ["Cmd", "F"],
            linux: ["Ctrl", "Shift", "F"],
          }),
        },
        {
          id: "terminal-select-all",
          action: "Select all terminal text",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "A"],
            macos: ["Cmd", "A"],
            linux: ["Ctrl", "Shift", "A"],
          }),
        },
        {
          id: "terminal-scroll-page-up",
          action: "Scroll terminal output up one page",
          keys: combo(platforms, ["Shift", "PageUp"]),
        },
        {
          id: "terminal-scroll-page-down",
          action: "Scroll terminal output down one page",
          keys: combo(platforms, ["Shift", "PageDown"]),
        },
        {
          id: "terminal-scroll-top",
          action: "Scroll terminal output to the top",
          keys: combo(platforms, ["Shift", "Home"]),
        },
        {
          id: "terminal-scroll-bottom",
          action: "Scroll terminal output to the bottom",
          keys: combo(platforms, ["Shift", "End"]),
        },
        {
          id: "terminal-vi-mode",
          action: "Toggle vi-style navigation in the terminal",
          keys: combo(platforms, ["Ctrl", "Shift", "Space"]),
        },
        {
          id: "git-panel-changes",
          action: "Open the Git panel's Changes tab",
          keys: combo(platforms, ["Ctrl", "1"], ["Cmd", "1"]),
        },
        {
          id: "git-panel-history",
          action: "Open the Git panel's History tab",
          keys: combo(platforms, ["Ctrl", "2"], ["Cmd", "2"]),
        },
        {
          id: "git-stage-all",
          action: "Stage all changes",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Space"],
            macos: ["Cmd", "Ctrl", "Y"],
            linux: ["Ctrl", "Space"],
          }),
        },
        {
          id: "git-unstage-all",
          action: "Unstage all changes",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Space"],
            macos: ["Cmd", "Ctrl", "Shift", "Y"],
            linux: ["Ctrl", "Shift", "Space"],
          }),
        },
        {
          id: "git-fetch",
          action: "Fetch from the remote",
          keys: combo(platforms, ["Ctrl", "G", "Ctrl", "G"]),
        },
        {
          id: "git-push",
          action: "Push to the remote",
          keys: combo(platforms, ["Ctrl", "G", "Up"]),
        },
        {
          id: "git-pull",
          action: "Pull from the remote",
          keys: combo(platforms, ["Ctrl", "G", "Down"]),
        },
        {
          id: "git-pull-rebase",
          action: "Pull with rebase",
          keys: combo(platforms, ["Ctrl", "G", "Shift", "Down"]),
        },
        {
          id: "git-force-push",
          action: "Force-push to the remote",
          keys: combo(platforms, ["Ctrl", "G", "Shift", "Up"]),
        },
        { id: "git-diff", action: "Open the Git diff", keys: combo(platforms, ["Ctrl", "G", "D"]) },
        {
          id: "git-restore-tracked",
          action: "Restore tracked files",
          keys: combo(platforms, ["Ctrl", "G", "Backspace"]),
        },
        {
          id: "git-trash-untracked",
          action: "Trash untracked files",
          keys: combo(platforms, ["Ctrl", "G", "Shift", "Backspace"]),
        },
        {
          id: "git-commit",
          action: "Commit from the Git panel",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Enter"],
            macos: ["Cmd", "Enter"],
            linux: ["Ctrl", "Enter"],
          }),
        },
        {
          id: "git-amend",
          action: "Amend the current commit",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Enter"],
            macos: ["Cmd", "Shift", "Enter"],
            linux: ["Ctrl", "Shift", "Enter"],
          }),
        },
        {
          id: "git-generate-message",
          action: "Generate a commit message in the commit editor",
          keys: perPlatform(platforms, {
            windows: ["Alt", "L"],
            macos: ["Alt", "Tab"],
            linux: ["Alt", "L"],
          }),
        },
      ],
    },
  ],
};

export default zed;
