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

export const appleNotes: AppShortcuts = {
  slug: "apple-notes",
  name: "Apple Notes",
  category: "Notes",
  platforms: ["macos"],
  versionContext: "Notes for macOS. Shortcuts can vary by language and keyboard layout.",
  sourceUrl:
    "https://support.apple.com/guide/notes/keyboard-shortcuts-and-gestures-apd46c25187e/mac",
  sourceLabel: "Apple Notes keyboard shortcuts and gestures on Mac",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "notes-and-windows",
      title: "Notes and windows",
      intro:
        "These commands create notes and folders, switch the main view, search, print, and move focus between Notes panes.",
      shortcuts: [
        mac("new-note", "Create a new note", ["Cmd", "N"]),
        mac("quick-note", "Create a Quick Note", ["Fn", "Q"]),
        mac("duplicate-note", "Duplicate a note", ["Cmd", "D"]),
        mac("new-folder", "Create a new folder", ["Shift", "Cmd", "N"]),
        mac("main-window", "Show the main Notes window", ["Cmd", "0"]),
        mac("list-view", "Show notes in a list", ["Cmd", "1"]),
        mac("gallery-view", "Show notes in gallery view", ["Cmd", "2"]),
        mac("attachments", "Show attachments", ["Cmd", "3"]),
        mac("search-all", "Search all notes", ["Option", "Cmd", "F"]),
        mac(
          "cycle-panes",
          "Move between the sidebar, notes list, and search field",
          ["Tab"],
          undefined,
          "Unavailable while editing a note's contents.",
        ),
        mac(
          "edit-selected-note",
          "Begin typing in the selected note",
          ["Return"],
          undefined,
          "Places the insertion point at the end of the note.",
        ),
        mac("return-note-list", "Return from note editing to the notes list", ["Cmd", "Return"]),
        mac("print-note", "Print the current note", ["Cmd", "P"]),
        mac("shared-highlights", "Show or hide highlights in a shared note", [
          "Control",
          "Cmd",
          "I",
        ]),
        mac("shared-activity", "Show or hide the activity list in a shared note", [
          "Control",
          "Cmd",
          "K",
        ]),
        mac("linked-note-forward", "Go forward to a linked note", ["Option", "Cmd", "]"]),
        mac("linked-note-back", "Return to the note containing the linked note", [
          "Option",
          "Cmd",
          "[",
        ]),
      ],
    },
    {
      id: "attachments-and-formatting",
      title: "Attachments and formatting",
      intro:
        "These commands insert attachments, links, and tables or apply Notes paragraph and list styles to the current selection.",
      shortcuts: [
        mac("attach-file", "Attach a file", ["Shift", "Cmd", "A"]),
        mac("web-link", "Create a link to a webpage", ["Cmd", "K"]),
        mac("insert-table", "Insert a table", ["Option", "Cmd", "T"]),
        mac("title", "Apply Title format", ["Shift", "Cmd", "T"]),
        mac("heading", "Apply Heading format", ["Shift", "Cmd", "H"]),
        mac("subheading", "Apply Subheading format", ["Shift", "Cmd", "J"]),
        mac("body", "Apply Body format", ["Shift", "Cmd", "B"]),
        mac("monostyled", "Apply Monostyled format", ["Shift", "Cmd", "M"]),
        mac("bulleted-list", "Apply Bulleted List format", ["Shift", "Cmd", "7"]),
        mac("dashed-list", "Apply Dashed List format", ["Shift", "Cmd", "8"]),
        mac("numbered-list", "Apply Numbered List format", ["Shift", "Cmd", "9"]),
        mac("checklist", "Apply Checklist format", ["Shift", "Cmd", "L"]),
        mac("block-quote", "Apply Block Quote format", ["Cmd", "'"]),
        mac("font-larger", "Increase font size", ["Cmd", "+"]),
        mac("font-smaller", "Decrease font size", ["Cmd", "-"]),
        mac("zoom-in", "Zoom in on note contents", ["Shift", "Cmd", "."]),
        mac("zoom-out", "Zoom out on note contents", ["Shift", "Cmd", ","]),
        mac("zoom-default", "Restore the default note-content size", ["Shift", "Cmd", "0"]),
      ],
    },
    {
      id: "lists-and-checklists",
      title: "Lists and checklists",
      intro:
        "List commands change indentation, insert soft returns or literal tabs, toggle checklist state, and reorder the current item.",
      shortcuts: [
        mac("increase-list-level", "Increase the list level", ["Cmd", "]"], [["Tab"]]),
        mac("decrease-list-level", "Decrease the list level", ["Cmd", "["], [["Shift", "Tab"]]),
        mac("soft-return", "Add a line break to a list or checklist item", ["Shift", "Return"]),
        mac("list-tab", "Insert a tab character in a list item", ["Option", "Tab"]),
        mac("toggle-check", "Mark or unmark a checklist item", ["Shift", "Cmd", "U"]),
        mac("move-item-up", "Move a list or checklist item up", ["Control", "Cmd", "Up"]),
        mac("move-item-down", "Move a list or checklist item down", ["Control", "Cmd", "Down"]),
      ],
    },
    {
      id: "tables",
      title: "Tables",
      intro:
        "These commands apply inside a Notes table. Command+A selects the cell first and the entire table when pressed a second time.",
      shortcuts: [
        mac("table-row-down", "Move down one row or add a row at the table bottom", ["Return"]),
        mac("table-row-up", "Move up one row or move above the table from the first row", [
          "Shift",
          "Return",
        ]),
        mac("table-paragraph", "Add a new paragraph in a cell", ["Option", "Return"]),
        mac("row-above", "Add a row above", ["Option", "Cmd", "Up"]),
        mac("row-below", "Add a row below", ["Option", "Cmd", "Down"]),
        mac("column-right", "Add a column to the right", ["Option", "Cmd", "Right"]),
        mac("column-left", "Add a column to the left", ["Option", "Cmd", "Left"]),
        mac("next-cell", "Move to the next cell", ["Tab"]),
        mac("previous-cell", "Move to the previous cell", ["Shift", "Tab"]),
        mac("cell-tab", "Insert a tab character in a cell", ["Option", "Tab"]),
        mac(
          "select-row-range",
          "Extend the cell selection across a row",
          ["Shift", "Right"],
          [["Shift", "Left"]],
        ),
        mac(
          "select-column-range",
          "Extend the cell selection across a column",
          ["Shift", "Down"],
          [["Shift", "Up"]],
        ),
        mac("select-cell", "Select the current cell's contents", ["Cmd", "A"]),
        mac(
          "select-table",
          "Select the entire table",
          ["Cmd", "A", "then", "Cmd", "A"],
          undefined,
          "Put the insertion point in the table first.",
        ),
      ],
    },
  ],
};

export default appleNotes;
