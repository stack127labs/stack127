import { combo, perPlatform } from "../build.ts";
import type { AppShortcuts } from "../types.ts";

const platforms = ["windows", "macos", "linux"] as const;

function bindings(keys: string[], alternatives: string[][] = []) {
  return platforms.map((platform) => ({
    platform,
    keys,
    ...(alternatives.length > 0 ? { alternatives } : {}),
  }));
}

export const opencode: AppShortcuts = {
  slug: "opencode",
  name: "OpenCode",
  category: "AI coding agent",
  platforms: [...platforms],
  versionContext:
    "The leader key is Ctrl+X, and leader shortcuts are pressed in order. You can remap every key in the terminal interface in tui.json.",
  sourceUrl: "https://opencode.ai/docs/keybinds",
  sourceLabel: "official OpenCode keybinds reference",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "leader-and-app",
      title: "Leader and app controls",
      intro:
        "Learn the leader first, then use the command list, editor, theme, sidebar, status, and exit controls around the TUI.",
      shortcuts: [
        { id: "leader", action: "Leader key", keys: combo(platforms, ["Ctrl", "X"]) },
        {
          id: "command-list",
          action: "Open the command list",
          keys: combo(platforms, ["Ctrl", "P"]),
        },
        {
          id: "app-exit",
          action: "Exit OpenCode",
          keys: bindings(
            ["Ctrl", "C"],
            [
              ["Ctrl", "D"],
              ["Ctrl", "X", "Q"],
            ],
          ),
          note: "Ctrl+X then Q is a leader sequence. Ctrl+C and Ctrl+D are direct bindings.",
        },
        {
          id: "editor-open",
          action: "Open the external editor for the prompt",
          keys: combo(platforms, ["Ctrl", "X", "E"]),
          note: "Uses the editor set in your EDITOR variable.",
        },
        { id: "theme-list", action: "List themes", keys: combo(platforms, ["Ctrl", "X", "T"]) },
        {
          id: "sidebar-toggle",
          action: "Toggle the sidebar",
          keys: combo(platforms, ["Ctrl", "X", "B"]),
        },
        {
          id: "status-view",
          action: "Show the status view",
          keys: combo(platforms, ["Ctrl", "X", "S"]),
        },
        {
          id: "help-keymap",
          action: "Open the which-key help overlay",
          keys: combo(platforms, ["Ctrl", "Alt", "K"]),
        },
        {
          id: "help-layout",
          action: "Change the which-key layout",
          keys: combo(platforms, ["Ctrl", "Alt", "Shift", "K"]),
        },
        {
          id: "help-pending",
          action: "Toggle pending which-key display",
          keys: combo(platforms, ["Ctrl", "Alt", "Shift", "P"]),
        },
      ],
    },
    {
      id: "sessions-and-tree",
      title: "Sessions and tree navigation",
      intro:
        "Create, switch, export, rename, compact, delete, and move through the current session tree without leaving the conversation.",
      shortcuts: [
        {
          id: "session-new",
          action: "Start a new session",
          keys: combo(platforms, ["Ctrl", "X", "N"]),
        },
        { id: "session-list", action: "List sessions", keys: combo(platforms, ["Ctrl", "X", "L"]) },
        {
          id: "session-export",
          action: "Export the session",
          keys: combo(platforms, ["Ctrl", "X", "X"]),
        },
        {
          id: "session-timeline",
          action: "Show the session timeline",
          keys: combo(platforms, ["Ctrl", "X", "G"]),
        },
        {
          id: "session-rename",
          action: "Rename the session",
          keys: combo(platforms, ["Ctrl", "R"]),
        },
        {
          id: "session-delete",
          action: "Delete the session",
          keys: combo(platforms, ["Ctrl", "D"]),
        },
        {
          id: "session-interrupt",
          action: "Interrupt the current session",
          keys: combo(platforms, ["Esc"]),
        },
        {
          id: "session-compact",
          action: "Compact the session context",
          keys: combo(platforms, ["Ctrl", "X", "C"]),
        },
        {
          id: "child-first",
          action: "Jump to the first child session",
          keys: combo(platforms, ["Ctrl", "X", "Down"]),
        },
        {
          id: "child-next",
          action: "Cycle to the next child session",
          keys: combo(platforms, ["Right"]),
        },
        {
          id: "child-previous",
          action: "Cycle to the previous child session",
          keys: combo(platforms, ["Left"]),
        },
        {
          id: "parent-session",
          action: "Jump to the parent session",
          keys: combo(platforms, ["Up"]),
        },
      ],
    },
    {
      id: "models-and-agents",
      title: "Models and agents",
      intro:
        "Change the provider, model, favorite state, agent, and variant while keeping the current session in place.",
      shortcuts: [
        {
          id: "model-provider",
          action: "List model providers",
          keys: combo(platforms, ["Ctrl", "A"]),
        },
        {
          id: "model-favorite",
          action: "Toggle the current model as a favorite",
          keys: combo(platforms, ["Ctrl", "F"]),
        },
        { id: "model-list", action: "List models", keys: combo(platforms, ["Ctrl", "X", "M"]) },
        {
          id: "model-recent",
          action: "Cycle recent models forward",
          keys: combo(platforms, ["F2"]),
          note: "Shift+F2 cycles recent models backward.",
        },
        {
          id: "model-recent-back",
          action: "Cycle recent models backward",
          keys: combo(platforms, ["Shift", "F2"]),
        },
        { id: "agent-list", action: "List agents", keys: combo(platforms, ["Ctrl", "X", "A"]) },
        { id: "agent-next", action: "Cycle agents forward", keys: combo(platforms, ["Tab"]) },
        {
          id: "agent-previous",
          action: "Cycle agents backward",
          keys: combo(platforms, ["Shift", "Tab"]),
        },
        {
          id: "variant-cycle",
          action: "Cycle model variants",
          keys: combo(platforms, ["Ctrl", "T"]),
        },
      ],
    },
    {
      id: "messages",
      title: "Messages and response history",
      intro:
        "Move through long responses, jump to the first or last message, copy or undo message state, and change how details are shown.",
      shortcuts: [
        {
          id: "messages-page-up",
          action: "Page up through messages",
          keys: bindings(["PageUp"], [["Ctrl", "Alt", "B"]]),
        },
        {
          id: "messages-page-down",
          action: "Page down through messages",
          keys: bindings(["PageDown"], [["Ctrl", "Alt", "F"]]),
        },
        {
          id: "messages-line-up",
          action: "Move up one message line",
          keys: combo(platforms, ["Ctrl", "Alt", "Y"]),
        },
        {
          id: "messages-line-down",
          action: "Move down one message line",
          keys: combo(platforms, ["Ctrl", "Alt", "E"]),
        },
        {
          id: "messages-half-up",
          action: "Move up half a page",
          keys: combo(platforms, ["Ctrl", "Alt", "U"]),
        },
        {
          id: "messages-half-down",
          action: "Move down half a page",
          keys: combo(platforms, ["Ctrl", "Alt", "D"]),
        },
        {
          id: "messages-first",
          action: "Jump to the first message",
          keys: bindings(["Ctrl", "G"], [["Home"]]),
        },
        {
          id: "messages-last",
          action: "Jump to the last message",
          keys: bindings(["Ctrl", "Alt", "G"], [["End"]]),
        },
        {
          id: "messages-copy",
          action: "Copy the current message",
          keys: combo(platforms, ["Ctrl", "X", "Y"]),
        },
        {
          id: "messages-undo",
          action: "Undo the last message action",
          keys: combo(platforms, ["Ctrl", "X", "U"]),
        },
        {
          id: "messages-redo",
          action: "Redo the last message action",
          keys: combo(platforms, ["Ctrl", "X", "R"]),
        },
        {
          id: "messages-conceal",
          action: "Toggle concealed message details",
          keys: combo(platforms, ["Ctrl", "X", "H"]),
        },
      ],
    },
    {
      id: "prompt-editing",
      title: "Prompt editing",
      intro:
        "Edit the prompt with Readline-style movement, selection, deletion, undo, redo, history, and multiline input controls.",
      shortcuts: [
        { id: "input-clear", action: "Clear the prompt", keys: combo(platforms, ["Ctrl", "C"]) },
        {
          id: "input-paste",
          action: "Paste into the prompt",
          keys: combo(platforms, ["Ctrl", "V"]),
        },
        { id: "input-submit", action: "Submit the prompt", keys: combo(platforms, ["Enter"]) },
        {
          id: "input-newline",
          action: "Insert a newline without submitting",
          keys: bindings(
            ["Shift", "Enter"],
            [
              ["Ctrl", "Enter"],
              ["Alt", "Enter"],
              ["Ctrl", "J"],
            ],
          ),
          note: "Some terminals need explicit Shift+Enter configuration.",
        },
        {
          id: "input-left",
          action: "Move left one character",
          keys: bindings(["Left"], [["Ctrl", "B"]]),
        },
        {
          id: "input-right",
          action: "Move right one character",
          keys: bindings(["Right"], [["Ctrl", "F"]]),
        },
        { id: "input-up", action: "Move up one prompt line", keys: combo(platforms, ["Up"]) },
        { id: "input-down", action: "Move down one prompt line", keys: combo(platforms, ["Down"]) },
        {
          id: "input-line-home",
          action: "Move to the start of the line",
          keys: combo(platforms, ["Ctrl", "A"]),
        },
        {
          id: "input-line-end",
          action: "Move to the end of the line",
          keys: combo(platforms, ["Ctrl", "E"]),
        },
        {
          id: "input-buffer-home",
          action: "Move to the start of the prompt",
          keys: combo(platforms, ["Home"]),
        },
        {
          id: "input-buffer-end",
          action: "Move to the end of the prompt",
          keys: combo(platforms, ["End"]),
        },
        {
          id: "input-select-left",
          action: "Select left one character",
          keys: combo(platforms, ["Shift", "Left"]),
        },
        {
          id: "input-select-right",
          action: "Select right one character",
          keys: combo(platforms, ["Shift", "Right"]),
        },
        {
          id: "input-select-line-home",
          action: "Select to the start of the line",
          keys: combo(platforms, ["Ctrl", "Shift", "A"]),
        },
        {
          id: "input-select-line-end",
          action: "Select to the end of the line",
          keys: combo(platforms, ["Ctrl", "Shift", "E"]),
        },
        {
          id: "input-delete-line",
          action: "Delete the current line",
          keys: combo(platforms, ["Ctrl", "Shift", "D"]),
        },
        {
          id: "input-delete-end",
          action: "Delete to the end of the line",
          keys: combo(platforms, ["Ctrl", "K"]),
        },
        {
          id: "input-delete-start",
          action: "Delete to the start of the line",
          keys: combo(platforms, ["Ctrl", "U"]),
        },
        {
          id: "input-backspace",
          action: "Delete the previous character",
          keys: bindings(["Backspace"], [["Shift", "Backspace"]]),
        },
        {
          id: "input-delete",
          action: "Delete the next character",
          keys: bindings(["Ctrl", "D"], [["Delete"], ["Shift", "Delete"]]),
        },
        {
          id: "input-undo",
          action: "Undo prompt editing",
          keys: platforms.map((platform) => ({
            platform,
            keys: ["Ctrl", "-"],
            alternatives:
              platform === "windows"
                ? [
                    ["Ctrl", "Z"],
                    ["Super", "Z"],
                  ]
                : [["Super", "Z"]],
          })),
          note: "Windows also adds Ctrl+Z by default. Super is the platform's Super or Command key.",
        },
        {
          id: "input-redo",
          action: "Redo prompt editing",
          keys: bindings(["Ctrl", "."], [["Super", "Shift", "Z"]]),
          note: "Super is the platform's Super or Command key.",
        },
        {
          id: "input-word-forward",
          action: "Move forward one word",
          keys: bindings(
            ["Alt", "F"],
            [
              ["Alt", "Right"],
              ["Ctrl", "Right"],
            ],
          ),
        },
        {
          id: "input-word-backward",
          action: "Move backward one word",
          keys: bindings(
            ["Alt", "B"],
            [
              ["Alt", "Left"],
              ["Ctrl", "Left"],
            ],
          ),
        },
        {
          id: "input-delete-word-forward",
          action: "Delete the next word",
          keys: bindings(
            ["Alt", "D"],
            [
              ["Alt", "Delete"],
              ["Ctrl", "Delete"],
            ],
          ),
        },
        {
          id: "input-delete-word-backward",
          action: "Delete the previous word",
          keys: bindings(
            ["Ctrl", "W"],
            [
              ["Ctrl", "Backspace"],
              ["Alt", "Backspace"],
            ],
          ),
        },
        {
          id: "input-select-all",
          action: "Select all prompt text",
          keys: bindings(["Super", "A"]),
          note: "Super is the platform's Super or Command key.",
        },
        {
          id: "history-previous",
          action: "Previous prompt history entry",
          keys: combo(platforms, ["Up"]),
        },
        {
          id: "history-next",
          action: "Next prompt history entry",
          keys: combo(platforms, ["Down"]),
        },
      ],
    },
    {
      id: "dialogs-and-terminal",
      title: "Dialogs, completion, and terminal",
      intro:
        "Move through selection dialogs, accept completions, handle permissions, and use the terminal controls that surround the TUI.",
      shortcuts: [
        {
          id: "dialog-previous",
          action: "Previous dialog item",
          keys: bindings(["Up"], [["Ctrl", "P"]]),
        },
        {
          id: "dialog-next",
          action: "Next dialog item",
          keys: bindings(["Down"], [["Ctrl", "N"]]),
        },
        { id: "dialog-page-up", action: "Page up in a dialog", keys: combo(platforms, ["PageUp"]) },
        {
          id: "dialog-page-down",
          action: "Page down in a dialog",
          keys: combo(platforms, ["PageDown"]),
        },
        {
          id: "dialog-home",
          action: "Jump to the first dialog item",
          keys: combo(platforms, ["Home"]),
        },
        {
          id: "dialog-end",
          action: "Jump to the last dialog item",
          keys: combo(platforms, ["End"]),
        },
        {
          id: "dialog-submit",
          action: "Confirm a dialog selection",
          keys: combo(platforms, ["Enter"]),
        },
        {
          id: "dialog-mcp-toggle",
          action: "Toggle an MCP selection",
          keys: combo(platforms, ["Space"]),
        },
        {
          id: "autocomplete-previous",
          action: "Previous autocomplete item",
          keys: bindings(["Up"], [["Ctrl", "P"]]),
        },
        {
          id: "autocomplete-next",
          action: "Next autocomplete item",
          keys: bindings(["Down"], [["Ctrl", "N"]]),
        },
        { id: "autocomplete-hide", action: "Hide autocomplete", keys: combo(platforms, ["Esc"]) },
        {
          id: "autocomplete-select",
          action: "Select the autocomplete item",
          keys: combo(platforms, ["Enter"]),
        },
        {
          id: "autocomplete-complete",
          action: "Complete the current token",
          keys: combo(platforms, ["Tab"]),
        },
        {
          id: "permission-fullscreen",
          action: "Open a permission prompt full-screen",
          keys: combo(platforms, ["Ctrl", "F"]),
        },
        {
          id: "terminal-suspend",
          action: "Suspend OpenCode to the shell",
          keys: perPlatform(platforms, { windows: [], macos: ["Ctrl", "Z"], linux: ["Ctrl", "Z"] }),
          note: "Not available in native Windows terminals.",
        },
      ],
    },
  ],
};

export default opencode;
