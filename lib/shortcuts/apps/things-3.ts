import type { AppShortcuts } from "../types.ts";

const mac = (keys: string[]) => [{ platform: "macos" as const, keys }];

export const things3: AppShortcuts = {
  slug: "things-3",
  name: "Things 3",
  category: "Task management",
  platforms: ["macos"],
  versionContext: "Things for Mac. You can change the Quick Entry hotkeys in Things settings.",
  sourceUrl: "https://culturedcode.com/things/support/articles/2785159/",
  sourceLabel: "official Things for Mac keyboard shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "create-and-edit",
      title: "Create and edit items",
      intro:
        "Create to-dos, projects, headings, and checklists, then edit or complete the selected item.",
      shortcuts: [
        { id: "new-todo", action: "Create a new to-do", keys: mac(["Cmd", "N"]) },
        { id: "new-below", action: "Create a to-do below the selection", keys: mac(["Space"]) },
        {
          id: "new-from-clipboard",
          action: "Create to-dos from clipboard rows",
          keys: mac(["Cmd", "V"]),
        },
        {
          id: "new-checklist",
          action: "Create a checklist in an open to-do",
          keys: mac(["Shift", "Cmd", "C"]),
        },
        { id: "new-project", action: "Create a new project", keys: mac(["Option", "Cmd", "N"]) },
        { id: "new-heading", action: "Create a new heading", keys: mac(["Shift", "Cmd", "N"]) },
        {
          id: "new-heading-with-selection",
          action: "Create a heading and place selected to-dos under it",
          keys: mac(["Option", "Shift", "Cmd", "N"]),
        },
        {
          id: "quick-entry",
          action: "Open Quick Entry",
          keys: mac(["Ctrl", "Space"]),
          note: "This global shortcut can be changed in Things settings.",
        },
        {
          id: "quick-entry-autofill",
          action: "Open Quick Entry with Autofill",
          keys: mac(["Ctrl", "Option", "Space"]),
          note: "This global shortcut can be changed in Things settings.",
        },
        { id: "open-item", action: "Open the selected item", keys: mac(["Return"]) },
        {
          id: "save-item",
          action: "Save and close the selected item",
          keys: mac(["Cmd", "Return"]),
        },
        { id: "duplicate-item", action: "Duplicate the selected item", keys: mac(["Cmd", "D"]) },
        { id: "copy-item", action: "Copy a to-do or project", keys: mac(["Cmd", "C"]) },
        { id: "paste-item", action: "Paste a to-do or project", keys: mac(["Cmd", "V"]) },
        { id: "complete-item", action: "Complete the selected item", keys: mac(["Cmd", "K"]) },
        {
          id: "cancel-item",
          action: "Cancel the selected item",
          keys: mac(["Option", "Cmd", "K"]),
        },
        {
          id: "file-completed",
          action: "Move completed items to Logbook",
          keys: mac(["Shift", "Cmd", "Y"]),
        },
      ],
    },
    {
      id: "select-and-move",
      title: "Select and move items",
      intro: "Select items in a list and change their order or move them to another list.",
      shortcuts: [
        { id: "select-first", action: "Select the first item", keys: mac(["Option", "Up"]) },
        { id: "select-last", action: "Select the last item", keys: mac(["Option", "Down"]) },
        { id: "extend-up", action: "Extend the selection upward", keys: mac(["Shift", "Up"]) },
        {
          id: "extend-down",
          action: "Extend the selection downward",
          keys: mac(["Shift", "Down"]),
        },
        {
          id: "extend-top",
          action: "Extend the selection to the top",
          keys: mac(["Option", "Shift", "Up"]),
        },
        {
          id: "extend-bottom",
          action: "Extend the selection to the bottom",
          keys: mac(["Option", "Shift", "Down"]),
        },
        { id: "select-all", action: "Select all items", keys: mac(["Cmd", "A"]) },
        {
          id: "move-list",
          action: "Move an item to another list",
          keys: mac(["Shift", "Cmd", "M"]),
        },
        {
          id: "move-copied-here",
          action: "Move a copied item to this list",
          keys: mac(["Option", "Cmd", "V"]),
        },
        { id: "move-up", action: "Move an item up", keys: mac(["Cmd", "Up"]) },
        { id: "move-down", action: "Move an item down", keys: mac(["Cmd", "Down"]) },
        {
          id: "move-top",
          action: "Move an item to the top of the list",
          keys: mac(["Option", "Cmd", "Up"]),
        },
        {
          id: "move-bottom",
          action: "Move an item to the bottom of the list",
          keys: mac(["Option", "Cmd", "Down"]),
        },
      ],
    },
    {
      id: "dates-and-scheduling",
      title: "Dates and scheduling",
      intro: "Set an item’s start date, deadline, or repetition schedule.",
      shortcuts: [
        { id: "show-when", action: "Show the When date picker", keys: mac(["Cmd", "S"]) },
        { id: "start-today", action: "Start today", keys: mac(["Cmd", "T"]) },
        { id: "start-evening", action: "Start this evening", keys: mac(["Cmd", "E"]) },
        { id: "start-anytime", action: "Start anytime", keys: mac(["Cmd", "R"]) },
        { id: "start-someday", action: "Start someday", keys: mac(["Cmd", "O"]) },
        {
          id: "date-plus-day",
          action: "Move the start date forward one day",
          keys: mac(["Ctrl", "]"]),
        },
        {
          id: "date-minus-day",
          action: "Move the start date back one day",
          keys: mac(["Ctrl", "["]),
        },
        { id: "deadline", action: "Add a deadline", keys: mac(["Shift", "Cmd", "D"]) },
        { id: "repeat", action: "Add a repetition schedule", keys: mac(["Shift", "Cmd", "R"]) },
      ],
    },
    {
      id: "navigation-and-windows",
      title: "Navigation, search, and windows",
      intro: "Open the main lists, search for items, and control Things windows and the sidebar.",
      shortcuts: [
        { id: "inbox", action: "Open Inbox", keys: mac(["Cmd", "1"]) },
        { id: "today", action: "Open Today", keys: mac(["Cmd", "2"]) },
        { id: "upcoming", action: "Open Upcoming", keys: mac(["Cmd", "3"]) },
        { id: "anytime", action: "Open Anytime", keys: mac(["Cmd", "4"]) },
        { id: "someday", action: "Open Someday", keys: mac(["Cmd", "5"]) },
        { id: "logbook", action: "Open Logbook", keys: mac(["Cmd", "6"]) },
        { id: "search", action: "Search Things", keys: mac(["Cmd", "F"]) },
        { id: "find-text", action: "Find text in an item", keys: mac(["Shift", "Cmd", "F"]) },
        { id: "next-result", action: "Find the next text match", keys: mac(["Cmd", "G"]) },
        {
          id: "previous-result",
          action: "Find the previous text match",
          keys: mac(["Shift", "Cmd", "G"]),
        },
        { id: "new-window", action: "Open a new window", keys: mac(["Ctrl", "Cmd", "N"]) },
        { id: "sidebar", action: "Show or hide the sidebar", keys: mac(["Cmd", "/"]) },
        { id: "toolbar", action: "Show or hide the toolbar", keys: mac(["Option", "Cmd", "T"]) },
      ],
    },
  ],
};

export default things3;
