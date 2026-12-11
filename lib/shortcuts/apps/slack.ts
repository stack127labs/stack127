import { combo, perPlatform } from "../build.ts";
import type { AppShortcuts } from "../types.ts";

const platforms = ["windows", "macos", "linux"] as const;

export const slack: AppShortcuts = {
  slug: "slack",
  name: "Slack",
  category: "Team chat",
  platforms: [...platforms],
  versionContext:
    "Some shortcuts vary by keyboard language or work only in Slack's desktop app. Slack does not support custom shortcuts.",
  sourceUrl: "https://slack.com/help/articles/201374536-slack-keyboard-shortcuts-and-commands",
  sourceLabel: "Slack keyboard shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "slack-basics",
      title: "Slack basics",
      intro:
        "Compose, search, change status, open help, manage the desktop window, and reach the preferences or shortcut list.",
      shortcuts: [
        {
          id: "compose-message",
          action: "Compose a new message",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "N"],
            macos: ["Cmd", "N"],
            linux: ["Ctrl", "N"],
          }).map((entry) => ({
            ...entry,
            alternatives: [[entry.platform === "macos" ? "Cmd" : "Ctrl", "Shift", "K"]],
          })),
        },
        {
          id: "unsend-message",
          action: "Unsend a message",
          keys: perPlatform(platforms, {
            macos: ["Cmd", "Z"],
            windows: ["Ctrl", "Z"],
            linux: ["Ctrl", "Z"],
          }),
        },
        {
          id: "set-status",
          action: "Set your status",
          keys: combo(platforms, ["Ctrl", "Shift", "Y"], ["Cmd", "Shift", "Y"]),
        },
        {
          id: "preferences",
          action: "Open preferences",
          keys: combo(platforms, ["Ctrl", ","], ["Cmd", ","]),
          note: "Desktop app only.",
        },
        {
          id: "resize-sidebar",
          action: "Resize the left sidebar",
          keys: combo(platforms, ["F6", "then", "Left or Right"]),
          note: "F6 moves focus to the sidebar.",
        },
        {
          id: "hide-right-sidebar",
          action: "Hide the right sidebar",
          keys: combo(platforms, ["Ctrl", "."], ["Cmd", "."]),
        },
        {
          id: "new-canvas",
          action: "Create a new canvas",
          keys: combo(platforms, ["Ctrl", "Shift", "N"], ["Cmd", "Shift", "N"]),
        },
        {
          id: "upload-file",
          action: "Upload a file",
          keys: combo(platforms, ["Ctrl", "O"], ["Cmd", "O"]),
          note: "Desktop app only.",
        },
        {
          id: "downloaded-files",
          action: "View downloaded files",
          keys: combo(platforms, ["Ctrl", "Shift", "J"], ["Cmd", "Shift", "J"]),
          note: "Desktop app only.",
        },
        {
          id: "new-snippet",
          action: "Create a new snippet",
          keys: combo(platforms, ["Ctrl", "Shift", "Enter"], ["Cmd", "Shift", "Enter"]),
        },
        {
          id: "emoji-reaction",
          action: "Add an emoji reaction to a message",
          keys: combo(platforms, ["Ctrl", "Shift", "\\"], ["Cmd", "Shift", "\\"]),
          note: "Slack lists several equivalent keys depending on keyboard language.",
        },
        {
          id: "start-search",
          action: "Start a search",
          keys: combo(platforms, ["Ctrl", "G"], ["Cmd", "G"]),
        },
        { id: "help", action: "Open Help", keys: combo(platforms, ["F1"]) },
        {
          id: "full-screen",
          action: "Toggle full-screen view",
          keys: perPlatform(platforms, {
            windows: ["F11"],
            linux: ["F11"],
            macos: ["Ctrl", "Cmd", "F"],
          }),
        },
        {
          id: "close-window",
          action: "Close the Slack window",
          keys: combo(platforms, ["Ctrl", "W"], ["Cmd", "W"]),
        },
        {
          id: "reopen-window",
          action: "Reopen the last closed window",
          keys: combo(platforms, ["Ctrl", "Shift", "W"], ["Cmd", "Shift", "W"]),
        },
        {
          id: "people-view",
          action: "Open the People view",
          keys: combo(platforms, ["Ctrl", "Shift", "E"], ["Cmd", "Shift", "E"]),
        },
        {
          id: "quit",
          action: "Quit Slack",
          keys: combo(platforms, ["Ctrl", "Q"], ["Cmd", "Q"]),
          note: "Desktop app only.",
        },
        {
          id: "shortcut-list",
          action: "Open Slack's keyboard shortcut list",
          keys: combo(platforms, ["Ctrl", "/"], ["Cmd", "/"]),
        },
      ],
    },
    {
      id: "conversations",
      title: "Conversations and messages",
      intro:
        "Jump through unread conversations, move around the sidebar, open views, and move focus between Slack's major sections.",
      shortcuts: [
        {
          id: "latest-unread",
          action: "Jump to the most recent unread message",
          keys: combo(platforms, ["Ctrl", "J"], ["Cmd", "J"]),
          note: "Desktop app only.",
        },
        {
          id: "previous-unread",
          action: "Jump to the previous unread channel or DM",
          keys: combo(platforms, ["Alt", "Shift", "Up"], ["Option", "Shift", "Up"]),
        },
        {
          id: "next-unread",
          action: "Jump to the next unread channel or DM",
          keys: combo(platforms, ["Alt", "Shift", "Down"], ["Option", "Shift", "Down"]),
        },
        {
          id: "previous-channel",
          action: "Move to the previous channel or DM",
          keys: combo(platforms, ["Alt", "Up"], ["Option", "Up"]),
        },
        {
          id: "next-channel",
          action: "Move to the next channel or DM",
          keys: combo(platforms, ["Alt", "Down"], ["Option", "Down"]),
        },
        {
          id: "back-history",
          action: "Go back in conversation history",
          keys: combo(platforms, ["Alt", "Left"], ["Cmd", "["]),
        },
        {
          id: "forward-history",
          action: "Go forward in conversation history",
          keys: combo(platforms, ["Alt", "Right"], ["Cmd", "]"]),
        },
        {
          id: "home-view",
          action: "Open the Home view",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "1"],
            macos: ["Ctrl", "1"],
            linux: ["Ctrl", "Shift", "1"],
          }),
        },
        {
          id: "direct-messages",
          action: "Browse direct messages",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "2"],
            macos: ["Cmd", "Shift", "K"],
            linux: ["Ctrl", "Shift", "2"],
          }),
        },
        {
          id: "activity-view",
          action: "Open the Activity view",
          keys: combo(platforms, ["Ctrl", "Shift", "M"], ["Cmd", "Shift", "M"]),
          note: "Desktop app only.",
        },
        {
          id: "more-view",
          action: "Open the More view",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "0"],
            macos: ["Ctrl", "0"],
            linux: ["Ctrl", "Shift", "0"],
          }),
        },
        {
          id: "threads-view",
          action: "Open the Threads view",
          keys: combo(platforms, ["Ctrl", "Shift", "T"], ["Cmd", "Shift", "T"]),
          note: "Desktop app only.",
        },
        {
          id: "channels-view",
          action: "Browse channels",
          keys: combo(platforms, ["Ctrl", "Shift", "L"], ["Cmd", "Shift", "L"]),
          note: "Desktop app only.",
        },
        {
          id: "conversation-details",
          action: "Open conversation details",
          keys: combo(platforms, ["Ctrl", "Shift", "I"], ["Cmd", "Shift", "I"]),
        },
        {
          id: "quick-switcher",
          action: "Jump to a conversation",
          keys: perPlatform(platforms, { windows: ["Ctrl", "K"], linux: ["Ctrl", "K"] }).map(
            (entry) => ({ ...entry, alternatives: [["Ctrl", "T"]] }),
          ),
          note: "Ctrl+T works only in the desktop app.",
        },
        {
          id: "focus-next-section",
          action: "Move focus to the next section",
          keys: combo(platforms, ["F6"]),
        },
        {
          id: "focus-previous-section",
          action: "Move focus to the previous section",
          keys: combo(platforms, ["Shift", "F6"]),
        },
        {
          id: "collapse-sidebar-sections",
          action: "Expand or collapse all sidebar sections",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Click"],
            macos: ["Option", "Click"],
            linux: ["Alt", "Click"],
          }),
        },
      ],
    },
    {
      id: "unread-and-workspaces",
      title: "Unread messages and workspaces",
      intro:
        "Catch up in All unreads, mark messages, and switch between workspaces without reopening the sidebar.",
      shortcuts: [
        {
          id: "all-unreads",
          action: "Open the All unreads view",
          keys: combo(platforms, ["Ctrl", "Shift", "A"], ["Cmd", "Shift", "A"]),
        },
        {
          id: "move-unread-message",
          action: "Move between unread messages",
          keys: combo(platforms, ["Up or Down"]),
        },
        {
          id: "mark-message-unread",
          action: "Mark a message as unread",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Click"],
            macos: ["Option", "Click"],
            linux: ["Alt", "Click"],
          }),
        },
        {
          id: "mark-conversation-read",
          action: "Mark the current conversation as read",
          keys: combo(platforms, ["Esc"]),
        },
        {
          id: "mark-all-read",
          action: "Mark all messages as read",
          keys: combo(platforms, ["Shift", "Esc"]),
        },
        {
          id: "collapse-unread-group",
          action: "Open or collapse an unread group",
          keys: combo(platforms, ["Left or Right"]),
        },
        {
          id: "workspace-switcher",
          action: "Expand or collapse the workspace switcher",
          keys: combo(platforms, ["Ctrl", "Shift", "S"], ["Cmd", "Shift", "S"]),
        },
        {
          id: "previous-workspace",
          action: "Switch to the previous workspace",
          keys: combo(platforms, ["Ctrl", "Shift", "Tab"]),
        },
        {
          id: "next-workspace",
          action: "Switch to the next workspace",
          keys: combo(platforms, ["Ctrl", "Tab"]),
        },
        {
          id: "specific-workspace",
          action: "Switch to a specific workspace",
          keys: combo(platforms, ["Ctrl", "Number"], ["Cmd", "Number"]),
          note: "The number is shown under or beside the workspace icon in the Slack desktop app.",
        },
      ],
    },
    {
      id: "tabs-and-message-actions",
      title: "Tabs and message actions",
      intro:
        "Switch navigation tabs and act on a focused message with one-key editing, threading, forwarding, saving, and reaction controls.",
      shortcuts: [
        {
          id: "previous-tab",
          action: "Switch to the previous navigation tab",
          keys: combo(platforms, ["Ctrl", "PageUp"]),
        },
        {
          id: "next-tab",
          action: "Switch to the next navigation tab",
          keys: combo(platforms, ["Ctrl", "PageDown"]),
        },
        {
          id: "specific-tab",
          action: "Switch to a specific navigation tab",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Number"],
            macos: ["Ctrl", "Number"],
            linux: ["Ctrl", "Shift", "Number"],
          }),
        },
        { id: "edit-message", action: "Edit a message you sent", keys: combo(platforms, ["E"]) },
        {
          id: "delete-message",
          action: "Delete a message you sent",
          keys: combo(platforms, ["Delete"]),
        },
        {
          id: "open-thread",
          action: "Open or reply to a thread",
          keys: combo(platforms, ["T"]),
          note: "Right Arrow also opens or replies to a thread.",
        },
        { id: "forward-message", action: "Forward a message", keys: combo(platforms, ["F"]) },
        { id: "pin-message", action: "Pin or unpin a message", keys: combo(platforms, ["P"]) },
        {
          id: "save-message",
          action: "Save a message or remove it from Later",
          keys: combo(platforms, ["A"]),
        },
        {
          id: "mark-above-unread",
          action: "Mark messages above the focused message as unread",
          keys: combo(platforms, ["U"]),
        },
        {
          id: "remind-message",
          action: "Create a reminder about a message",
          keys: combo(platforms, ["M"]),
        },
        {
          id: "react-message",
          action: "Add an emoji reaction to a focused message",
          keys: combo(platforms, ["R"]),
        },
        {
          id: "edit-last-message",
          action: "Edit your last sent message from the message field",
          keys: combo(platforms, ["Up"]),
          note: "Slack lets you change this preference so Up focuses the last visible message instead.",
        },
      ],
    },
    {
      id: "message-formatting",
      title: "Message formatting",
      intro:
        "Format selected message text, insert a line break, and use the same language-aware bindings Slack documents for rich messages.",
      shortcuts: [
        {
          id: "select-line-start",
          action: "Select text to the beginning of the line",
          keys: combo(platforms, ["Shift", "Up"]),
        },
        {
          id: "select-line-end",
          action: "Select text to the end of the line",
          keys: combo(platforms, ["Shift", "Down"]),
        },
        { id: "new-line", action: "Create a new line", keys: combo(platforms, ["Shift", "Enter"]) },
        {
          id: "bold",
          action: "Bold selected text",
          keys: combo(platforms, ["Ctrl", "B"], ["Cmd", "B"]),
        },
        {
          id: "italic",
          action: "Italicize selected text",
          keys: combo(platforms, ["Ctrl", "I"], ["Cmd", "I"]),
        },
        {
          id: "underline",
          action: "Underline selected text",
          keys: perPlatform(platforms, { macos: ["Cmd", "U"] }),
        },
        {
          id: "strikethrough",
          action: "Strikethrough selected text",
          keys: combo(platforms, ["Ctrl", "Shift", "X"], ["Cmd", "Shift", "X"]),
        },
        {
          id: "hyperlink",
          action: "Hyperlink selected text",
          keys: combo(platforms, ["Ctrl", "Shift", "U"], ["Cmd", "Shift", "U"]),
        },
        {
          id: "quote",
          action: "Quote selected text",
          keys: combo(platforms, ["Ctrl", "Shift", "9"], ["Cmd", "Shift", "9"]),
        },
        {
          id: "code",
          action: "Format selected text as code",
          keys: combo(platforms, ["Ctrl", "Shift", "C"], ["Cmd", "Shift", "C"]),
        },
        {
          id: "codeblock",
          action: "Format selected text as a code block",
          keys: combo(platforms, ["Ctrl", "Alt", "Shift", "C"], ["Cmd", "Alt", "Shift", "C"]),
        },
        {
          id: "bulleted-list",
          action: "Format selected text as a bulleted list",
          keys: combo(platforms, ["Ctrl", "Shift", "8"], ["Cmd", "Shift", "8"]),
        },
        {
          id: "numbered-list",
          action: "Format selected text as a numbered list",
          keys: combo(platforms, ["Ctrl", "Shift", "7"], ["Cmd", "Shift", "7"]),
        },
        {
          id: "apply-markdown",
          action: "Apply Markdown formatting",
          keys: combo(platforms, ["Ctrl", "Shift", "F"], ["Cmd", "Shift", "F"]),
        },
        {
          id: "undo-formatting",
          action: "Undo formatting",
          keys: combo(platforms, ["Ctrl", "Z"], ["Cmd", "Z"]),
        },
        {
          id: "paste-link",
          action: "Create a hyperlink from selected text using a copied URL",
          keys: combo(platforms, ["Ctrl", "V"], ["Cmd", "V"]),
        },
      ],
    },
    {
      id: "canvas",
      title: "Canvas",
      intro:
        "Navigate and format Slack canvas content with the canvas-specific commands for views, comments, find and replace, anchors, lists, and headings.",
      shortcuts: [
        {
          id: "canvas-comment-thread",
          action: "View a comment thread",
          keys: combo(platforms, ["Ctrl", "Alt", "T"], ["Cmd", "Option", "T"]),
        },
        {
          id: "canvas-view",
          action: "Show reader or edit view",
          keys: combo(platforms, ["Ctrl", "Alt", "R"], ["Cmd", "Option", "R"]),
        },
        {
          id: "canvas-context-menu",
          action: "Open the canvas context menu",
          keys: perPlatform(platforms, {
            windows: ["Shift", "F10"],
            linux: ["Shift", "F10"],
            macos: ["Cmd", "Shift", "/"],
          }),
        },
        {
          id: "canvas-find",
          action: "Find text in the canvas",
          keys: combo(platforms, ["Ctrl", "F"], ["Cmd", "F"]),
        },
        {
          id: "canvas-find-next",
          action: "Find the next canvas match",
          keys: combo(platforms, ["Ctrl", "G"], ["Cmd", "G"]),
        },
        {
          id: "canvas-find-previous",
          action: "Find the previous canvas match",
          keys: combo(platforms, ["Ctrl", "Shift", "G"], ["Cmd", "Shift", "G"]),
        },
        {
          id: "canvas-replace",
          action: "Find and replace in the canvas",
          keys: combo(platforms, ["Ctrl", "Shift", "H"], ["Cmd", "Shift", "H"]),
        },
        {
          id: "canvas-anchor",
          action: "Copy an anchor link to a section",
          keys: combo(platforms, ["Ctrl", "Alt", "Q"], ["Ctrl", "Option", "Q"]),
        },
        {
          id: "canvas-undo",
          action: "Undo the last canvas action",
          keys: combo(platforms, ["Ctrl", "Z"], ["Cmd", "Z"]),
        },
        {
          id: "canvas-redo",
          action: "Redo the last canvas action",
          keys: combo(platforms, ["Ctrl", "Shift", "Z"], ["Cmd", "Shift", "Z"]),
        },
        {
          id: "canvas-list-up",
          action: "Move a formatted-list item up",
          keys: combo(platforms, ["Ctrl", "Alt", "Up"], ["Cmd", "Option", "Up"]),
        },
        {
          id: "canvas-list-down",
          action: "Move a formatted-list item down",
          keys: combo(platforms, ["Ctrl", "Alt", "Down"], ["Cmd", "Option", "Down"]),
        },
        {
          id: "canvas-paragraph",
          action: "Format selected canvas text as a paragraph",
          keys: combo(platforms, ["Ctrl", "Alt", "0"], ["Cmd", "Option", "0"]),
        },
        {
          id: "canvas-heading1",
          action: "Format selected canvas text as a big heading",
          keys: combo(platforms, ["Ctrl", "Alt", "1"], ["Cmd", "Option", "1"]),
        },
        {
          id: "canvas-heading2",
          action: "Format selected canvas text as a medium heading",
          keys: combo(platforms, ["Ctrl", "Alt", "2"], ["Cmd", "Option", "2"]),
        },
        {
          id: "canvas-heading3",
          action: "Format selected canvas text as a small heading",
          keys: combo(platforms, ["Ctrl", "Alt", "3"], ["Cmd", "Option", "3"]),
        },
        {
          id: "canvas-checklist",
          action: "Format selected canvas text as a checklist",
          keys: combo(platforms, ["Ctrl", "Shift", "0"], ["Cmd", "Shift", "0"]),
        },
        {
          id: "canvas-toggle-style",
          action: "Toggle heading and list styles",
          keys: combo(platforms, ["Ctrl", "`"]),
        },
      ],
    },
  ],
};

export default slack;
