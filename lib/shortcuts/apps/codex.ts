import { combo } from "../build.ts";
import type { AppShortcuts } from "../types.ts";

const platforms = ["windows", "macos", "linux"] as const;

export const codex: AppShortcuts = {
  slug: "codex",
  name: "Codex CLI",
  category: "AI coding agent",
  platforms: [...platforms],
  versionContext:
    "Codex CLI TUI defaults for Windows, macOS, and Linux. You can rebind supported actions with /keymap or tui.keymap in config.toml; some Mac terminals report Alt as Option.",
  sourceUrl: "https://github.com/openai/codex/blob/main/codex-rs/tui/src/keymap.rs",
  sourceLabel: "official Codex CLI TUI keymap",
  lastVerified: "2026-11-03",
  groups: [
    {
      id: "steering",
      title: "Steering a running task",
      intro: "Submit, queue, interrupt, and reshape a running turn without leaving the composer.",
      shortcuts: [
        { id: "submit", action: "Submit the current draft", keys: combo(platforms, ["Enter"]) },
        {
          id: "queue",
          action: "Queue the current draft while a task is running",
          keys: combo(platforms, ["Tab"]),
        },
        { id: "interrupt", action: "Interrupt the active turn", keys: combo(platforms, ["Esc"]) },
        {
          id: "edit-queued",
          action: "Edit the most recently queued message",
          keys: combo(platforms, ["Alt", "Up"]),
          note: "Shift+Left is also a built-in binding. Option may be reported for Alt on macOS.",
        },
        {
          id: "side-conversation",
          action: "Switch between a side conversation and its parent",
          keys: combo(platforms, ["Ctrl", "/"]),
        },
        {
          id: "open-agents",
          action: "Open the agent-session overview",
          keys: [],
          note: "No default key is assigned. Set tui.keymap.global.open_agents to add one.",
        },
      ],
    },
    {
      id: "session-and-display",
      title: "Session and display",
      intro:
        "Open Codex's overlays, copy responses, clear the UI, and switch the way terminal output is shown.",
      shortcuts: [
        {
          id: "open-transcript",
          action: "Open the transcript overlay",
          keys: combo(platforms, ["Ctrl", "T"]),
        },
        {
          id: "open-editor",
          action: "Open the external editor for the current draft",
          keys: combo(platforms, ["Ctrl", "G"]),
        },
        {
          id: "copy-response",
          action: "Copy the last agent response as Markdown",
          keys: combo(platforms, ["Ctrl", "O"]),
        },
        {
          id: "clear-terminal",
          action: "Clear the terminal UI",
          keys: combo(platforms, ["Ctrl", "L"]),
        },
        {
          id: "toggle-raw-output",
          action: "Toggle raw scrollback mode",
          keys: combo(platforms, ["Alt", "R"]),
        },
        {
          id: "shortcut-overlay",
          action: "Toggle the composer shortcut overlay",
          keys: combo(platforms, ["?"]),
          note: "Shift+? is included as a terminal compatibility binding.",
        },
        {
          id: "quit-command",
          action: "Exit Codex",
          keys: [],
          note: "Use /quit, or press Ctrl+C or Ctrl+D twice to quit.",
        },
      ],
    },
    {
      id: "input-editing",
      title: "Prompt editing",
      intro:
        "Move through the draft, search history, add a line break, and delete text with the built-in editor bindings.",
      shortcuts: [
        {
          id: "insert-newline",
          action: "Insert a newline without submitting",
          keys: combo(platforms, ["Ctrl", "J"]),
          note: "Ctrl+M, Enter, Shift+Enter, and Alt+Enter are also built-in newline bindings.",
        },
        {
          id: "move-left",
          action: "Move left one character",
          keys: combo(platforms, ["Left"]),
          note: "Ctrl+B is also supported.",
        },
        {
          id: "move-right",
          action: "Move right one character",
          keys: combo(platforms, ["Right"]),
          note: "Ctrl+F is also supported.",
        },
        {
          id: "move-up",
          action: "Move up one visual line",
          keys: combo(platforms, ["Up"]),
          note: "Ctrl+P is also supported.",
        },
        {
          id: "move-down",
          action: "Move down one visual line",
          keys: combo(platforms, ["Down"]),
          note: "Ctrl+N is also supported.",
        },
        {
          id: "word-back",
          action: "Move to the beginning of the previous word",
          keys: combo(platforms, ["Alt", "B"]),
          note: "Alt+Left and Ctrl+Left are also built in.",
        },
        {
          id: "word-forward",
          action: "Move to the end of the next word",
          keys: combo(platforms, ["Alt", "F"]),
          note: "Alt+Right and Ctrl+Right are also built in.",
        },
        {
          id: "line-start",
          action: "Move to the beginning of the line",
          keys: combo(platforms, ["Home"]),
          note: "Ctrl+A is also supported.",
        },
        {
          id: "line-end",
          action: "Move to the end of the line",
          keys: combo(platforms, ["End"]),
          note: "Ctrl+E is also supported.",
        },
        {
          id: "delete-backward",
          action: "Delete one character backward",
          keys: combo(platforms, ["Backspace"]),
          note: "Shift+Backspace and Ctrl+H are also built in.",
        },
        {
          id: "delete-forward",
          action: "Delete one character forward",
          keys: combo(platforms, ["Delete"]),
          note: "Shift+Delete and Ctrl+D are also built in.",
        },
        {
          id: "delete-word-back",
          action: "Delete the previous word",
          keys: combo(platforms, ["Ctrl", "W"]),
          note: "Alt+Backspace and Ctrl+Shift+Backspace are also built in.",
        },
        {
          id: "delete-word-forward",
          action: "Delete the next word",
          keys: combo(platforms, ["Alt", "Delete"]),
          note: "Ctrl+Delete and Alt+D are also built in.",
        },
        {
          id: "delete-line-start",
          action: "Delete from the cursor to the line start",
          keys: combo(platforms, ["Ctrl", "U"]),
        },
        {
          id: "delete-line-end",
          action: "Delete from the cursor to the line end",
          keys: combo(platforms, ["Ctrl", "K"]),
        },
        {
          id: "yank",
          action: "Paste the most recently deleted text",
          keys: combo(platforms, ["Ctrl", "Y"]),
        },
        {
          id: "reverse-history",
          action: "Open reverse history search",
          keys: combo(platforms, ["Ctrl", "R"]),
        },
        {
          id: "next-history-match",
          action: "Move to the next reverse-history match",
          keys: combo(platforms, ["Ctrl", "S"]),
        },
        {
          id: "file-reference",
          action: "Open file and resource completion",
          keys: combo(platforms, ["@"]),
        },
        { id: "shell-prefix", action: "Run a shell command", keys: combo(platforms, ["!"]) },
      ],
    },
    {
      id: "reasoning-and-modes",
      title: "Reasoning and modes",
      intro:
        "Adjust reasoning effort or enter the optional Vim-style composer mode while a conversation remains open.",
      shortcuts: [
        {
          id: "increase-effort",
          action: "Increase reasoning effort",
          keys: combo(platforms, ["Alt", "."]),
          note: "Shift+Up is also a built-in binding.",
        },
        {
          id: "decrease-effort",
          action: "Decrease reasoning effort",
          keys: combo(platforms, ["Alt", ","]),
          note: "Shift+Down is also a built-in binding.",
        },
        {
          id: "toggle-vim-mode",
          action: "Toggle Vim mode for the composer",
          keys: [],
          note: "No default key is assigned. Set tui.keymap.global.toggle_vim_mode to add one.",
        },
        {
          id: "toggle-fast-mode",
          action: "Toggle Fast mode",
          keys: [],
          note: "No default key is assigned. Set tui.keymap.global.toggle_fast_mode to add one.",
        },
      ],
    },
    {
      id: "transcript-and-pickers",
      title: "Transcript and pickers",
      intro:
        "Navigate the transcript, shortcut help, list selectors, and agent or approval overlays with the shared TUI bindings.",
      shortcuts: [
        {
          id: "transcript-scroll-up",
          action: "Scroll an overlay up one line",
          keys: combo(platforms, ["Up"]),
          note: "k is also supported.",
        },
        {
          id: "transcript-scroll-down",
          action: "Scroll an overlay down one line",
          keys: combo(platforms, ["Down"]),
          note: "j is also supported.",
        },
        {
          id: "transcript-page-up",
          action: "Scroll an overlay up one page",
          keys: combo(platforms, ["Page Up"]),
          note: "Ctrl+B and Shift+Space are also supported.",
        },
        {
          id: "transcript-page-down",
          action: "Scroll an overlay down one page",
          keys: combo(platforms, ["Page Down"]),
          note: "Ctrl+F and Space are also supported.",
        },
        {
          id: "transcript-half-up",
          action: "Scroll an overlay up half a page",
          keys: combo(platforms, ["Ctrl", "U"]),
        },
        {
          id: "transcript-half-down",
          action: "Scroll an overlay down half a page",
          keys: combo(platforms, ["Ctrl", "D"]),
        },
        {
          id: "transcript-top",
          action: "Jump to the top of an overlay",
          keys: combo(platforms, ["Home"]),
        },
        {
          id: "transcript-bottom",
          action: "Jump to the bottom of an overlay",
          keys: combo(platforms, ["End"]),
        },
        {
          id: "close-overlay",
          action: "Close an overlay",
          keys: combo(platforms, ["q"]),
          note: "Ctrl+C also closes the pager.",
        },
        { id: "approve", action: "Approve an approval request", keys: combo(platforms, ["y"]) },
        {
          id: "approve-session",
          action: "Approve an action for the session",
          keys: combo(platforms, ["a"]),
        },
        {
          id: "approve-prefix",
          action: "Approve an action for a command prefix",
          keys: combo(platforms, ["p"]),
        },
        { id: "deny", action: "Deny an approval request", keys: combo(platforms, ["d"]) },
        {
          id: "cancel-approval",
          action: "Cancel an approval dialog",
          keys: combo(platforms, ["c"]),
          note: "Esc and n decline or close the prompt according to its context.",
        },
      ],
    },
  ],
};

export default codex;
