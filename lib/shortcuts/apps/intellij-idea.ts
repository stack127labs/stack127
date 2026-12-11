import { combo, perPlatform } from "../build.ts";
import type { AppShortcuts } from "../types.ts";

const platforms = ["windows", "macos"] as const;
const platformKeys = (windows: string[], macos: string[]) =>
  perPlatform(platforms, { windows, macos });

const intellijIdea: AppShortcuts = {
  slug: "intellij-idea",
  name: "IntelliJ IDEA",
  category: "IDE",
  platforms: [...platforms],
  versionContext:
    "IntelliJ IDEA 2026.2 default keymaps for Windows and macOS. You can change any key in Settings > Keymap, and your system may take over some function keys.",
  sourceUrl: "https://www.jetbrains.com/help/idea/mastering-keyboard-shortcuts.html",
  sourceLabel: "official JetBrains IntelliJ IDEA keyboard shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "top-commands",
      title: "Top commands",
      intro:
        "Search the project, open actions and settings, format code, and reach the most-used IntelliJ tools.",
      shortcuts: [
        {
          id: "search-everywhere",
          action: "Search Everywhere",
          keys: combo(platforms, ["Shift", "Shift"]),
        },
        {
          id: "find-action",
          action: "Find an action",
          keys: platformKeys(["Ctrl", "Shift", "A"], ["Cmd", "Shift", "A"]),
        },
        {
          id: "project-window",
          action: "Show the Project window",
          keys: platformKeys(["Alt", "1"], ["Cmd", "1"]),
        },
        {
          id: "rebuild",
          action: "Rebuild the project",
          keys: platformKeys(["Ctrl", "Shift", "F9"], ["Cmd", "Shift", "F9"]),
        },
        {
          id: "intention-actions",
          action: "Show intention actions",
          keys: platformKeys(["Alt", "Enter"], ["Option", "Enter"]),
        },
        {
          id: "recent-files",
          action: "Open recent files",
          keys: platformKeys(["Ctrl", "E"], ["Cmd", "E"]),
        },
        {
          id: "find-usages",
          action: "Find usages",
          keys: platformKeys(["Alt", "F7"], ["Option", "F7"]),
        },
        {
          id: "select-in",
          action: "Select in another tool window",
          keys: platformKeys(["Alt", "F1"], ["Option", "F1"]),
        },
        {
          id: "settings",
          action: "Open settings",
          keys: platformKeys(["Ctrl", "Alt", "S"], ["Cmd", ","]),
        },
        {
          id: "generate",
          action: "Generate code",
          keys: platformKeys(["Alt", "Insert"], ["Cmd", "N"]),
        },
        {
          id: "run-anything",
          action: "Open Run Anything",
          keys: combo(platforms, ["Ctrl", "Ctrl"]),
        },
        {
          id: "debug",
          action: "Open the Debug popup",
          keys: platformKeys(["Alt", "Shift", "F9"], ["Ctrl", "Option", "D"]),
        },
        {
          id: "breakpoints",
          action: "Open breakpoints",
          keys: platformKeys(["Ctrl", "Shift", "F8"], ["Cmd", "Shift", "F8"]),
        },
        {
          id: "vcs-popup",
          action: "Open the VCS operations popup",
          keys: platformKeys(["Alt", "`"], ["Ctrl", "V"]),
        },
        {
          id: "refactor-this",
          action: "Open Refactor This",
          keys: platformKeys(["Ctrl", "Alt", "Shift", "T"], ["Ctrl", "T"]),
        },
        {
          id: "reformat",
          action: "Reformat code",
          keys: platformKeys(["Ctrl", "Alt", "L"], ["Cmd", "Option", "L"]),
        },
      ],
    },
    {
      id: "editing",
      title: "Editing",
      intro:
        "Use the clipboard, undo history, indentation, line movement, and text selection commands in the editor.",
      shortcuts: [
        { id: "cut", action: "Cut", keys: combo(platforms, ["Ctrl", "X"], ["Cmd", "X"]) },
        { id: "copy", action: "Copy", keys: combo(platforms, ["Ctrl", "C"], ["Cmd", "C"]) },
        { id: "paste", action: "Paste", keys: combo(platforms, ["Ctrl", "V"], ["Cmd", "V"]) },
        {
          id: "paste-plain",
          action: "Paste as plain text",
          keys: platformKeys(["Ctrl", "Alt", "Shift", "V"], ["Cmd", "Option", "Shift", "V"]),
        },
        {
          id: "paste-history",
          action: "Paste from history",
          keys: platformKeys(["Ctrl", "Shift", "V"], ["Cmd", "Shift", "V"]),
        },
        {
          id: "copy-paths",
          action: "Copy paths",
          keys: platformKeys(["Ctrl", "Shift", "C"], ["Cmd", "Shift", "C"]),
        },
        { id: "save-all", action: "Save all", keys: combo(platforms, ["Ctrl", "S"], ["Cmd", "S"]) },
        { id: "undo", action: "Undo", keys: combo(platforms, ["Ctrl", "Z"], ["Cmd", "Z"]) },
        {
          id: "redo",
          action: "Redo",
          keys: combo(platforms, ["Ctrl", "Shift", "Z"], ["Cmd", "Shift", "Z"]),
        },
        { id: "indent", action: "Indent selection", keys: combo(platforms, ["Tab"]) },
        {
          id: "unindent",
          action: "Unindent line or selection",
          keys: combo(platforms, ["Shift", "Tab"]),
        },
        {
          id: "auto-indent",
          action: "Auto-indent lines",
          keys: platformKeys(["Ctrl", "Alt", "I"], ["Ctrl", "Option", "I"]),
        },
        { id: "new-line", action: "Start a new line", keys: combo(platforms, ["Shift", "Enter"]) },
        {
          id: "new-line-before",
          action: "Start a new line before the current line",
          keys: platformKeys(["Ctrl", "Alt", "Enter"], ["Cmd", "Option", "Enter"]),
        },
        {
          id: "delete-line",
          action: "Delete the current line",
          keys: platformKeys(["Ctrl", "Y"], ["Cmd", "Backspace"]),
        },
        {
          id: "join-lines",
          action: "Join lines",
          keys: platformKeys(["Ctrl", "Shift", "J"], ["Ctrl", "Shift", "J"]),
        },
        {
          id: "duplicate-line",
          action: "Duplicate line or selection",
          keys: combo(platforms, ["Ctrl", "D"], ["Cmd", "D"]),
        },
        {
          id: "toggle-case",
          action: "Toggle case",
          keys: combo(platforms, ["Ctrl", "Shift", "U"], ["Cmd", "Shift", "U"]),
        },
        {
          id: "select-all",
          action: "Select all",
          keys: combo(platforms, ["Ctrl", "A"], ["Cmd", "A"]),
        },
      ],
    },
    {
      id: "coding-assistance",
      title: "Coding assistance",
      intro:
        "Complete code, inspect parameters and documentation, move statements, and add comments around the caret.",
      shortcuts: [
        {
          id: "basic-completion",
          action: "Open basic completion",
          keys: combo(platforms, ["Ctrl", "Space"]),
        },
        {
          id: "type-completion",
          action: "Open type-matching completion",
          keys: combo(platforms, ["Ctrl", "Shift", "Space"]),
        },
        {
          id: "second-completion",
          action: "Open the second completion list",
          keys: platformKeys(["Ctrl", "Alt", "Space"], ["Ctrl", "Option", "Space"]),
        },
        {
          id: "complete-statement",
          action: "Complete the current statement",
          keys: platformKeys(["Ctrl", "Shift", "Enter"], ["Cmd", "Shift", "Enter"]),
        },
        {
          id: "parameter-info",
          action: "Show parameter information",
          keys: platformKeys(["Ctrl", "P"], ["Cmd", "P"]),
        },
        {
          id: "quick-documentation",
          action: "Show quick documentation",
          keys: platformKeys(["Ctrl", "Q"], ["F1"]),
        },
        {
          id: "move-statement-up",
          action: "Move the statement up",
          keys: platformKeys(["Ctrl", "Shift", "Up"], ["Cmd", "Shift", "Up"]),
        },
        {
          id: "move-statement-down",
          action: "Move the statement down",
          keys: platformKeys(["Ctrl", "Shift", "Down"], ["Cmd", "Shift", "Down"]),
        },
        {
          id: "move-line-up",
          action: "Move the line up",
          keys: platformKeys(["Alt", "Shift", "Up"], ["Option", "Shift", "Up"]),
        },
        {
          id: "move-line-down",
          action: "Move the line down",
          keys: platformKeys(["Alt", "Shift", "Down"], ["Option", "Shift", "Down"]),
        },
        {
          id: "line-comment",
          action: "Toggle line comment",
          keys: platformKeys(["Ctrl", "/"], ["Cmd", "/"]),
        },
        {
          id: "block-comment",
          action: "Toggle block comment",
          keys: platformKeys(["Ctrl", "Shift", "/"], ["Cmd", "Option", "/"]),
        },
        {
          id: "surround",
          action: "Surround with",
          keys: platformKeys(["Ctrl", "Alt", "T"], ["Cmd", "Option", "T"]),
        },
      ],
    },
    {
      id: "navigation-and-debugging",
      title: "Navigation and debugging",
      intro:
        "Move between methods, files, tabs, symbols, bookmarks, and debugger controls while investigating a project.",
      shortcuts: [
        {
          id: "next-method",
          action: "Move to the next method",
          keys: platformKeys(["Alt", "Down"], ["Ctrl", "Shift", "Down"]),
        },
        {
          id: "previous-method",
          action: "Move to the previous method",
          keys: platformKeys(["Alt", "Up"], ["Ctrl", "Shift", "Up"]),
        },
        {
          id: "go-to-line",
          action: "Go to line or column",
          keys: platformKeys(["Ctrl", "G"], ["Cmd", "L"]),
        },
        { id: "switcher", action: "Open the switcher", keys: combo(platforms, ["Ctrl", "Tab"]) },
        {
          id: "back",
          action: "Navigate back",
          keys: platformKeys(["Ctrl", "Alt", "Left"], ["Cmd", "["]),
        },
        {
          id: "forward",
          action: "Navigate forward",
          keys: platformKeys(["Ctrl", "Alt", "Right"], ["Cmd", "]"]),
        },
        {
          id: "next-tab",
          action: "Select the next tab",
          keys: platformKeys(["Alt", "Right"], ["Cmd", "Shift", "]"]),
        },
        {
          id: "previous-tab",
          action: "Select the previous tab",
          keys: platformKeys(["Alt", "Left"], ["Cmd", "Shift", "["]),
        },
        { id: "toggle-bookmark", action: "Toggle a bookmark", keys: platformKeys(["F11"], ["F3"]) },
        {
          id: "bookmarks-window",
          action: "Open the Bookmarks window",
          keys: platformKeys(["Alt", "2"], ["Cmd", "2"]),
        },
        {
          id: "structure-window",
          action: "Open the Structure window",
          keys: platformKeys(["Alt", "7"], ["Cmd", "7"]),
        },
        {
          id: "find-window",
          action: "Open the Find window",
          keys: platformKeys(["Alt", "3"], ["Cmd", "3"]),
        },
        {
          id: "next-error",
          action: "Move to the next highlighted error",
          keys: combo(platforms, ["F2"]),
        },
        {
          id: "previous-error",
          action: "Move to the previous highlighted error",
          keys: combo(platforms, ["Shift", "F2"]),
        },
        {
          id: "run",
          action: "Run the current configuration",
          keys: platformKeys(["Shift", "F10"], ["Ctrl", "R"]),
        },
        { id: "stop", action: "Stop", keys: platformKeys(["Ctrl", "F2"], ["Cmd", "F2"]) },
        { id: "step-over", action: "Step over while debugging", keys: combo(platforms, ["F8"]) },
        { id: "step-into", action: "Step into while debugging", keys: combo(platforms, ["F7"]) },
        {
          id: "resume",
          action: "Resume the program",
          keys: platformKeys(["F9"], ["Cmd", "Option", "R"]),
        },
      ],
    },
  ],
};

export default intellijIdea;
