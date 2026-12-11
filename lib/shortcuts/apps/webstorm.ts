import { perPlatform } from "../build.ts";
import type { AppShortcuts, Shortcut } from "../types.ts";

const platforms = ["windows", "macos", "linux"] as const;

const desktop = (
  id: string,
  action: string,
  windowsLinux: string[],
  macos: string[],
  note?: string,
): Shortcut => ({
  id,
  action,
  keys: perPlatform(platforms, { windows: windowsLinux, linux: windowsLinux, macos }),
  ...(note ? { note } : {}),
});

export const webstorm: AppShortcuts = {
  slug: "webstorm",
  name: "WebStorm",
  category: "Code editor",
  platforms: [...platforms],
  versionContext:
    "Default WebStorm 2026.2 keymap. You can edit it or switch keymaps, and your keyboard layout or OS shortcuts can change some keys.",
  sourceUrl: "https://www.jetbrains.com/help/webstorm/mastering-keyboard-shortcuts.html",
  sourceLabel: "official WebStorm keyboard shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "search-and-navigation",
      title: "Search and navigation",
      intro:
        "Find files, actions, symbols, usages, recent documents, errors, and definitions throughout a WebStorm project.",
      shortcuts: [
        desktop(
          "search-everywhere",
          "Search Everywhere",
          ["Shift", "then", "Shift"],
          ["Shift", "then", "Shift"],
        ),
        desktop(
          "find-action",
          "Find and run an action",
          ["Ctrl", "Shift", "A"],
          ["Cmd", "Shift", "A"],
        ),
        desktop(
          "run-anything",
          "Open Run Anything",
          ["Ctrl", "then", "Ctrl"],
          ["Ctrl", "then", "Ctrl"],
        ),
        desktop("recent-files", "Open recent files", ["Ctrl", "E"], ["Cmd", "E"]),
        desktop("find", "Find in the current file", ["Ctrl", "F"], ["Cmd", "F"]),
        desktop("replace", "Replace in the current file", ["Ctrl", "R"], ["Cmd", "R"]),
        desktop("find-in-path", "Find in files", ["Ctrl", "Shift", "F"], ["Cmd", "Shift", "F"]),
        desktop("find-usages", "Find usages", ["Alt", "F7"], ["Option", "F7"]),
        desktop("go-to-definition", "Go to declaration or definition", ["Ctrl", "B"], ["Cmd", "B"]),
        desktop("go-to-class", "Go to a class", ["Ctrl", "N"], ["Cmd", "O"]),
        desktop("go-to-file", "Go to a file", ["Ctrl", "Shift", "N"], ["Cmd", "Shift", "O"]),
        desktop(
          "go-to-symbol",
          "Go to a symbol",
          ["Ctrl", "Alt", "Shift", "N"],
          ["Cmd", "Option", "O"],
        ),
        desktop("go-to-type", "Go to a type", ["Ctrl", "Shift", "B"], ["Cmd", "Shift", "B"]),
        desktop("next-error", "Go to the next problem", ["F2"], ["F2"]),
        desktop("previous-error", "Go to the previous problem", ["Shift", "F2"], ["Shift", "F2"]),
        desktop(
          "last-edit",
          "Go to the last edit location",
          ["Ctrl", "Shift", "Backspace"],
          ["Cmd", "Shift", "Backspace"],
        ),
        desktop(
          "recent-location",
          "Open recent locations",
          ["Ctrl", "Shift", "E"],
          ["Cmd", "Shift", "E"],
        ),
      ],
    },
    {
      id: "editing-and-completion",
      title: "Editing and completion",
      intro:
        "Complete code, apply context actions, format, comment, duplicate, delete, and move text in the WebStorm editor.",
      shortcuts: [
        desktop("completion", "Show code completion", ["Ctrl", "Space"], ["Ctrl", "Space"]),
        desktop("context-actions", "Show context actions", ["Alt", "Enter"], ["Option", "Enter"]),
        desktop("parameter-info", "Show parameter information", ["Ctrl", "P"], ["Cmd", "P"]),
        desktop("quick-documentation", "Show quick documentation", ["Ctrl", "Q"], ["Ctrl", "J"]),
        desktop("select-expand", "Extend the selection", ["Ctrl", "W"], ["Option", "Up"]),
        desktop(
          "select-shrink",
          "Shrink the selection",
          ["Ctrl", "Shift", "W"],
          ["Option", "Down"],
        ),
        desktop("comment-line", "Toggle a line comment", ["Ctrl", "/"], ["Cmd", "/"]),
        desktop(
          "comment-block",
          "Toggle a block comment",
          ["Ctrl", "Shift", "/"],
          ["Option", "Cmd", "/"],
        ),
        desktop("reformat", "Reformat code", ["Ctrl", "Alt", "L"], ["Cmd", "Option", "L"]),
        desktop(
          "duplicate-line",
          "Duplicate the current line or selection",
          ["Ctrl", "D"],
          ["Cmd", "D"],
        ),
        desktop("delete-line", "Delete the current line", ["Ctrl", "Y"], ["Cmd", "Backspace"]),
        desktop(
          "move-line-up",
          "Move a line or selection up",
          ["Alt", "Shift", "Up"],
          ["Option", "Shift", "Up"],
        ),
        desktop(
          "move-line-down",
          "Move a line or selection down",
          ["Alt", "Shift", "Down"],
          ["Option", "Shift", "Down"],
        ),
        desktop("cut", "Cut", ["Ctrl", "X"], ["Cmd", "X"]),
        desktop("copy", "Copy", ["Ctrl", "C"], ["Cmd", "C"]),
        desktop("paste", "Paste", ["Ctrl", "V"], ["Cmd", "V"]),
        desktop("undo", "Undo", ["Ctrl", "Z"], ["Cmd", "Z"]),
        desktop("redo", "Redo", ["Ctrl", "Shift", "Z"], ["Cmd", "Shift", "Z"]),
        desktop("select-all", "Select all", ["Ctrl", "A"], ["Cmd", "A"]),
        desktop("indent", "Indent the current line", ["Tab"], ["Tab"]),
        desktop("outdent", "Outdent the current line", ["Shift", "Tab"], ["Shift", "Tab"]),
      ],
    },
    {
      id: "refactoring-and-generation",
      title: "Refactoring and generation",
      intro:
        "Generate code, surround statements, rename symbols, delete safely, and extract common code constructs with WebStorm's refactoring commands.",
      shortcuts: [
        desktop("generate", "Generate code", ["Alt", "Insert"], ["Cmd", "N"]),
        desktop("surround", "Surround with", ["Ctrl", "Alt", "T"], ["Cmd", "Option", "T"]),
        desktop("live-template", "Insert a live template", ["Ctrl", "J"], ["Cmd", "J"]),
        desktop("rename", "Rename a symbol", ["Shift", "F6"], ["Shift", "F6"]),
        desktop("safe-delete", "Safe delete", ["Alt", "Delete"], ["Cmd", "Delete"]),
        desktop(
          "extract-variable",
          "Extract a variable",
          ["Ctrl", "Alt", "V"],
          ["Cmd", "Option", "V"],
        ),
        desktop("extract-method", "Extract a method", ["Ctrl", "Alt", "M"], ["Cmd", "Option", "M"]),
        desktop(
          "extract-constant",
          "Extract a constant",
          ["Ctrl", "Alt", "C"],
          ["Cmd", "Option", "C"],
        ),
        desktop("extract-field", "Extract a field", ["Ctrl", "Alt", "F"], ["Cmd", "Option", "F"]),
        desktop("override-method", "Override methods", ["Ctrl", "O"], ["Ctrl", "O"]),
        desktop("implement-method", "Implement methods", ["Ctrl", "I"], ["Ctrl", "I"]),
        desktop("supers", "Go to super method or class", ["Ctrl", "U"], ["Cmd", "U"]),
      ],
    },
    {
      id: "files-tabs-and-windows",
      title: "Files, tabs, and windows",
      intro: "Save and close files, switch editor tabs, and open WebStorm tool windows.",
      shortcuts: [
        desktop("save", "Save all", ["Ctrl", "S"], ["Cmd", "S"]),
        desktop("close-tab", "Close the active editor tab", ["Ctrl", "F4"], ["Cmd", "W"]),
        desktop("next-tab", "Go to the next tab", ["Alt", "Right"], ["Shift", "Cmd", "]"]),
        desktop("previous-tab", "Go to the previous tab", ["Alt", "Left"], ["Shift", "Cmd", "["]),
        desktop("settings", "Open Settings", ["Ctrl", "Alt", "S"], ["Cmd", ","]),
        desktop("project-tool-window", "Open the Project tool window", ["Alt", "1"], ["Cmd", "1"]),
        desktop("terminal", "Open the Terminal tool window", ["Alt", "F12"], ["Option", "F12"]),
        desktop("services", "Open the Services tool window", ["Alt", "8"], ["Cmd", "8"]),
      ],
    },
    {
      id: "run-debug-and-vcs",
      title: "Run, debug, and version control",
      intro:
        "Run or debug configurations, step through code, manage breakpoints, and open WebStorm's version-control actions.",
      shortcuts: [
        desktop("run", "Run the current configuration", ["Shift", "F10"], ["Ctrl", "R"]),
        desktop("debug", "Debug the current configuration", ["Shift", "F9"], ["Ctrl", "D"]),
        desktop("step-over", "Step over", ["F8"], ["F8"]),
        desktop("step-into", "Step into", ["F7"], ["F7"]),
        desktop("step-out", "Step out", ["Shift", "F8"], ["Shift", "F8"]),
        desktop("evaluate", "Evaluate an expression", ["Alt", "F8"], ["Option", "F8"]),
        desktop("toggle-breakpoint", "Toggle a breakpoint", ["Ctrl", "F8"], ["Cmd", "F8"]),
        desktop(
          "run-anything-menu",
          "Open the Run Anything menu",
          ["Double Ctrl"],
          ["Double Ctrl"],
        ),
        desktop("vcs-menu", "Open the VCS operations menu", ["Alt", "`"], ["Ctrl", "V"]),
        desktop("commit", "Commit changes", ["Ctrl", "K"], ["Cmd", "K"]),
        desktop("update", "Update the project", ["Ctrl", "T"], ["Cmd", "T"]),
      ],
    },
  ],
};

export default webstorm;
