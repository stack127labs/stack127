import type { AppShortcuts, Shortcut } from "../types.ts";

const mac = (
  id: string,
  action: string,
  keys: string[],
  alternatives?: string[][],
  note?: string,
): Shortcut => ({
  id,
  action,
  keys: [{ platform: "macos", keys, ...(alternatives?.length ? { alternatives } : {}) }],
  ...(note ? { note } : {}),
});

export const omnifocus: AppShortcuts = {
  slug: "omnifocus",
  name: "OmniFocus",
  category: "Task management",
  platforms: ["macos"],
  versionContext:
    "OmniFocus 4.10.1 for Mac. You can create custom keys on a Mac; iPad and the web app have their own.",
  sourceUrl: "https://support.omnigroup.com/documentation/omnifocus/universal/4.10.1/en/commands/",
  sourceLabel: "official OmniFocus 4 commands and shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "quick-entry-and-items",
      title: "Quick entry and items",
      intro:
        "Create and edit actions, projects, folders, tags, and notes without leaving the OmniFocus outline.",
      shortcuts: [
        mac(
          "quick-entry",
          "Open Quick Entry",
          ["Control", "Option", "Space"],
          [["Shift", "Control", "Option", "S"]],
        ),
        mac("new-action", "Create a new action", ["Cmd", "N"]),
        mac("new-project", "Create a new project", ["Shift", "Cmd", "N"]),
        mac("new-folder", "Create a new folder", ["Shift", "Option", "Cmd", "N"]),
        mac("new-tag", "Create a new tag", ["Control", "Cmd", "N"]),
        mac("edit-title", "Edit the title", ["E"], [["Cmd", "Return"]]),
        mac("edit-note", "Edit the note", ["N"]),
        mac("edit-project", "Edit the project", ["P"]),
        mac("edit-tags", "Edit tags", ["T"]),
        mac("edit-due-date", "Edit the due date", ["D"]),
        mac("complete", "Set completed status", ["Space"]),
        mac("drop", "Set dropped status", ["Option", "Space"]),
        mac("delete", "Delete the selected item", ["Cmd", "Delete"]),
      ],
    },
    {
      id: "navigation-and-review",
      title: "Navigation and review",
      intro:
        "Jump between OmniFocus perspectives, move through the outline, and open review or search controls.",
      shortcuts: [
        mac("quick-open", "Open Quick Open", ["Cmd", "O"]),
        mac("inbox", "Open Inbox", ["Cmd", "1"]),
        mac("projects", "Open Projects", ["Cmd", "2"]),
        mac("tags", "Open Tags", ["Cmd", "3"]),
        mac("forecast", "Open Forecast", ["Cmd", "4"]),
        mac("flagged", "Open Flagged", ["Cmd", "5"]),
        mac("nearby", "Open Nearby", ["Cmd", "6"]),
        mac("review", "Open Review", ["Cmd", "7"]),
        mac("back", "Go back in history", ["Cmd", "Option", "["]),
        mac("forward", "Go forward in history", ["Cmd", "Option", "]"]),
        mac("search", "Move to the search field", ["Option", "Cmd", "F"]),
        mac("find", "Find", ["Cmd", "F"]),
        mac("find-next", "Find the next match", ["Cmd", "G"]),
        mac("find-previous", "Find the previous match", ["Shift", "Cmd", "G"]),
        mac("sidebar", "Go to the sidebar", ["Option", "Cmd", "1"]),
        mac("outline", "Go to the outline", ["Option", "Cmd", "2"]),
        mac("inspector", "Go to the inspector", ["Option", "Cmd", "3"]),
      ],
    },
    {
      id: "outline",
      title: "Outline editing",
      intro:
        "Move through rows, nest items, reorder them, and toggle flags while working in the main OmniFocus outline.",
      shortcuts: [
        mac("next-row", "Select the next row", ["Down"]),
        mac("previous-row", "Select the previous row", ["Up"]),
        mac("end-editing", "End editing or add an item below", ["Return"]),
        mac("add-inside", "Add an item inside", ["Shift", "Cmd", "Right Brace"]),
        mac("add-outside", "Add an item outside", ["Shift", "Cmd", "Left Brace"]),
        mac("indent", "Move the selection to the right", ["Control", "Cmd", "Right"]),
        mac("outdent", "Move the selection to the left", ["Control", "Cmd", "Left"]),
        mac("move-up", "Move the selection up", ["Control", "Cmd", "Up"]),
        mac("move-down", "Move the selection down", ["Control", "Cmd", "Down"]),
        mac("flag", "Set or clear a flag", ["F"], [["Shift", "Cmd", "L"]]),
        mac("forecast-tag", "Apply or remove the Forecast tag", ["Control", "Cmd", "L"]),
        mac("show-sidebar", "Show or hide the sidebar", ["Option", "Cmd", "S"]),
        mac("show-inspector", "Show or hide the inspector", ["Option", "Cmd", "I"]),
        mac("view-options", "Show or hide view options", ["Shift", "Cmd", "V"]),
      ],
    },
    {
      id: "windows-and-general",
      title: "Windows and general commands",
      intro:
        "Manage OmniFocus windows, synchronize, print, search menus, and access the application-level commands.",
      shortcuts: [
        mac("new-window", "Open a new window", ["Option", "Cmd", "N"]),
        mac("new-tab", "Open a new tab", ["Option", "Cmd", "T"]),
        mac("fullscreen", "Enter or exit full screen", ["Control", "Cmd", "F"], [["Fn", "F"]]),
        mac("close-window", "Close the current window", ["Cmd", "W"]),
        mac("sync", "Sync now", ["Cmd", "S"]),
        mac("settings", "Open Settings", ["Cmd", ","]),
        mac("menu-search", "Search menus", ["Shift", "Cmd", "?"]),
        mac("print", "Print", ["Cmd", "P"]),
        mac("hide", "Hide OmniFocus", ["Cmd", "H"]),
        mac("hide-others", "Hide others", ["Option", "Cmd", "H"]),
        mac("quit", "Quit OmniFocus", ["Cmd", "Q"]),
      ],
    },
  ],
};

export default omnifocus;
