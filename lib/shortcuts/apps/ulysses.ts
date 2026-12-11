import { combo } from "../build.ts";
import type { AppShortcuts } from "../types.ts";

const platforms = ["macos"] as const;

const mac = (id: string, action: string, keys: string[], note?: string) => ({
  id,
  action,
  keys: combo(platforms, keys),
  ...(note ? { note } : {}),
});

export const ulysses: AppShortcuts = {
  slug: "ulysses",
  name: "Ulysses",
  category: "Writing tool",
  platforms: [...platforms],
  versionContext:
    "Ulysses for Mac. The iPad and iPhone apps have their own shortcuts, and custom macOS App Shortcuts aren't included.",
  sourceUrl: "https://help.ulysses.app/keyboard-shortcuts-mac-ipad?kb_language=en_US",
  sourceLabel: "official Ulysses Mac keyboard shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "sheets-and-navigation",
      title: "Sheets, groups, and navigation",
      intro:
        "Create and organize sheets, move through the library columns, and switch focus between Ulysses' main views.",
      shortcuts: [
        mac("new-sheet", "Create a new sheet", ["Cmd", "N"]),
        mac("new-material-sheet", "Create a new material sheet", ["Ctrl", "Option", "Cmd", "N"]),
        mac("material-toggle", "Toggle a sheet between material and regular", ["Ctrl", "Cmd", "M"]),
        mac("trash-sheet", "Move the sheet to the trash", ["Cmd", "Backspace"]),
        mac("split-sheet", "Split a sheet at the cursor", ["Shift", "Cmd", "B"]),
        mac("new-group", "Create a new group", ["Shift", "Cmd", "N"]),
        mac("new-filter", "Create a new filter", ["Ctrl", "Cmd", "N"]),
        mac("column-right", "Move to the next column", ["Right Arrow"]),
        mac("column-left", "Move to the previous column", ["Left Arrow"]),
        mac("item-up", "Move to the previous group or sheet", ["Up Arrow"]),
        mac("item-down", "Move to the next group or sheet", ["Down Arrow"]),
        mac("navigate-deeper", "Navigate deeper", ["Return"]),
        mac("navigate-back", "Navigate back up one level", ["Cmd", "Return"]),
        mac("sheet-up", "Move one sheet up", ["Option", "Cmd", "Up"]),
        mac("sheet-down", "Move to the next sheet", ["Option", "Cmd", "Down"]),
        mac("library", "Toggle the library", ["Cmd", "1"]),
        mac("sheet-list", "Toggle the sheet list", ["Cmd", "2"]),
        mac("editor", "Toggle the editor", ["Cmd", "3"]),
        mac("dashboard", "Toggle the dashboard", ["Cmd", "4"]),
        mac("quick-export", "Show Quick Export", ["Cmd", "6"]),
        mac("statistics", "Show Statistics", ["Cmd", "7"]),
        mac("navigation-menu", "Show the navigation menu", ["Cmd", "8"]),
        mac("markup-panel", "Open the markup panel", ["Cmd", "9"]),
      ],
    },
    {
      id: "search-and-history",
      title: "Search and history",
      intro:
        "Open sheets quickly, search the library or editor, and move backward or forward through sheet history.",
      shortcuts: [
        mac("history-back", "Go back in sheet history", ["Cmd", "["]),
        mac("history-forward", "Go forward in sheet history", ["Cmd", "]"]),
        mac("open-library", "Open a sheet in the whole library", ["Cmd", "O"]),
        mac("open-section", "Open a sheet in the current library section", ["Shift", "Cmd", "O"]),
        mac("open-group", "Open a sheet in the selected group", ["Option", "Cmd", "O"]),
        mac("global-search", "Focus group search", ["Shift", "Cmd", "F"]),
        mac("find", "Open the editor Find panel", ["Cmd", "F"]),
        mac("find-replace", "Open Find and Replace", ["Option", "Cmd", "F"]),
        mac("close-search", "Close the search or replace panel", ["Esc"]),
        mac("favorites", "Add or remove the sheet from Favorites", ["Ctrl", "Cmd", "U"]),
      ],
    },
    {
      id: "editor-and-markup",
      title: "Editor, markup, and lists",
      intro:
        "Apply Ulysses markup, change text size, use smart paste, and manage list indentation while writing.",
      shortcuts: [
        mac("smart-paste", "Open Smart Paste", ["Shift", "Cmd", "V"]),
        mac("dark-theme", "Toggle Dark Theme", ["Option", "Cmd", "L"]),
        mac("light-theme", "Toggle Always Use Light Theme", ["Option", "Cmd", "X"]),
        mac("fullscreen", "Toggle fullscreen", ["Ctrl", "Cmd", "F"]),
        mac("hide-interface", "Toggle the hidden interface", ["Cmd", "."]),
        mac("second-editor", "Toggle the second editor", ["Option", "Cmd", "3"]),
        mac("editor-right", "Switch to the other editor", ["Option", "Cmd", "Right"]),
        mac("editor-left", "Switch to the other editor", ["Option", "Cmd", "Left"]),
        mac("new-window", "Open another window", ["Option", "Cmd", "N"]),
        mac("zoom-in", "Increase text size", ["Cmd", "+"]),
        mac("zoom-out", "Decrease text size", ["Cmd", "-"]),
        mac("zoom-reset", "Reset text size", ["Cmd", "0"]),
        mac("heading", "Apply heading markup", ["Cmd", "\\"]),
        mac("emphasis", "Apply emphasis", ["Cmd", "I"]),
        mac("strong", "Apply strong markup", ["Cmd", "B"]),
        mac("link", "Create a link", ["Cmd", "K"]),
        mac("clear-markup", "Clear markup", ["Cmd", "L"]),
        mac("indent-list", "Increase list indentation", ["Tab"]),
        mac("outdent-list", "Decrease list indentation", ["Shift", "Tab"]),
        mac(
          "end-tag",
          "Insert an end-tag placeholder",
          ["Esc"],
          "Press Esc again to dismiss the placeholder.",
        ),
      ],
    },
    {
      id: "tables-and-output",
      title: "Tables and output",
      intro:
        "Move rows and columns, clear selected cells, preview exports, and create a new sheet version from the current document.",
      shortcuts: [
        mac("move-row-up", "Move selected table rows up", ["Ctrl", "Cmd", "Up"]),
        mac("move-row-down", "Move selected table rows down", ["Ctrl", "Cmd", "Down"]),
        mac("move-column-left", "Move selected table columns left", ["Ctrl", "Cmd", "Left"]),
        mac("move-column-right", "Move selected table columns right", ["Ctrl", "Cmd", "Right"]),
        mac("add-row-above", "Add a table row above", ["Option", "Up"]),
        mac("add-row-below", "Add a table row below", ["Option", "Down"]),
        mac("add-column-left", "Add a table column to the left", ["Option", "Left"]),
        mac("add-column-right", "Add a table column to the right", ["Option", "Right"]),
        mac("clear-cells", "Clear selected table cells", ["Backspace"]),
        mac("delete-table-items", "Delete selected table rows or columns", ["Cmd", "Backspace"]),
        mac("select-cells", "Select all table cells", ["Cmd", "A"]),
        mac("export-preview", "Preview the sidebar selection for export", ["Shift", "Cmd", "P"]),
        mac("new-version", "Create a new version of the current sheet", ["Cmd", "S"]),
        mac("close-window", "Close the current window or tab", ["Cmd", "W"]),
      ],
    },
  ],
};

export default ulysses;
