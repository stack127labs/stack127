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

export const numbers: AppShortcuts = {
  slug: "numbers",
  name: "Numbers",
  category: "Spreadsheet",
  platforms: ["macos"],
  versionContext:
    "Numbers for Mac. System Settings can change some shortcuts, and portable Macs may need Fn for function keys.",
  sourceUrl: "https://support.apple.com/guide/numbers/keyboard-shortcuts-tana45192591/mac",
  sourceLabel: "Apple Numbers keyboard shortcuts for Mac",
  lastVerified: "2026-11-03",
  groups: [
    {
      id: "files-and-window",
      title: "Files and window",
      intro:
        "Create, save, print, close, and change the Numbers window or sidebar with these app-level commands.",
      shortcuts: [
        mac("new-spreadsheet", "Open the template chooser", ["Cmd", "N"]),
        mac("open", "Open an existing spreadsheet", ["Cmd", "O"]),
        mac("save", "Save the spreadsheet", ["Cmd", "S"]),
        mac("save-as", "Save as", ["Option", "Shift", "Cmd", "S"]),
        mac("print", "Print the spreadsheet", ["Cmd", "P"]),
        mac("new-sheet", "Add a new sheet", ["Shift", "Cmd", "N"]),
        mac("previous-sheet", "Switch to the previous sheet", ["Shift", "Cmd", "Left Brace"]),
        mac("next-sheet", "Switch to the next sheet", ["Shift", "Cmd", "Right Brace"]),
        mac("settings", "Show Settings", ["Cmd", ","]),
        mac("sidebar", "Show or hide the sidebar", ["Option", "Cmd", "I"]),
        mac("undo", "Undo the last action", ["Cmd", "Z"]),
        mac("redo", "Redo the last action", ["Shift", "Cmd", "Z"]),
        mac("close", "Close the window", ["Cmd", "W"]),
        mac("quit", "Quit Numbers", ["Cmd", "Q"]),
      ],
    },
    {
      id: "cells-and-selection",
      title: "Cells and selection",
      intro:
        "Move through a sheet, select cells and objects, and jump to the document edges while working in a table.",
      shortcuts: [
        mac("select-all", "Select all objects and text", ["Cmd", "A"]),
        mac("deselect-all", "Deselect all objects and text", ["Shift", "Cmd", "A"]),
        mac("jump-selection", "Jump to a selection", ["Cmd", "J"]),
        mac("page-up", "Scroll up one page", ["Page Up"]),
        mac("page-down", "Scroll down one page", ["Page Down"]),
        mac("sheet-start", "Scroll to the beginning of the sheet", ["Home"], [["Fn", "Up"]]),
        mac("sheet-end", "Scroll to the end of the sheet", ["End"], [["Fn", "Down"]]),
        mac("next-cell", "Select the next cell", ["Tab"]),
        mac("previous-cell", "Select the previous cell", ["Shift", "Tab"]),
        mac("cell-below", "Select the cell below", ["Return"]),
        mac("cell-above", "Select the cell above", ["Shift", "Return"]),
        mac("add-row-above", "Add a row above selected cells", ["Option", "Up"]),
        mac("add-row-below", "Add a row below selected cells", ["Option", "Down"]),
        mac("add-column-right", "Add a column to the right", ["Option", "Right"]),
        mac("add-column-left", "Add a column to the left", ["Option", "Left"]),
        mac("delete-rows", "Delete selected rows", ["Option", "Cmd", "Delete"]),
        mac("delete-columns", "Delete selected columns", ["Control", "Cmd", "Delete"]),
      ],
    },
    {
      id: "text-and-formulas",
      title: "Text and formulas",
      intro:
        "Format text, edit formulas, change indentation, and use Numbers' standard text search and replacement controls.",
      shortcuts: [
        mac("bold", "Apply boldface", ["Cmd", "B"]),
        mac("italic", "Apply italics", ["Cmd", "I"]),
        mac("underline", "Apply underline", ["Cmd", "U"]),
        mac("larger-font", "Make the font size bigger", ["Cmd", "+"]),
        mac("smaller-font", "Make the font size smaller", ["Cmd", "-"]),
        mac("indent", "Increase the indent level", ["Cmd", "Right Bracket"]),
        mac("outdent", "Decrease the indent level", ["Cmd", "Left Bracket"]),
        mac("link", "Turn text or an object into a link", ["Cmd", "K"]),
        mac("cut", "Cut the selection", ["Cmd", "X"]),
        mac("copy", "Copy the selection", ["Cmd", "C"]),
        mac("paste", "Paste the selection", ["Cmd", "V"]),
        mac("paste-match-style", "Paste and match the destination style", [
          "Option",
          "Shift",
          "Cmd",
          "V",
        ]),
        mac("find", "Find text", ["Cmd", "F"]),
        mac("find-next", "Find the next match", ["Cmd", "G"]),
        mac("find-previous", "Find the previous match", ["Shift", "Cmd", "G"]),
        mac(
          "replace",
          "Replace text",
          ["Return"],
          undefined,
          "Use this while the Find and Replace window is open.",
        ),
      ],
    },
    {
      id: "objects-and-comments",
      title: "Objects and comments",
      intro:
        "Arrange objects, create comments, and move through the selected elements of a Numbers spreadsheet or chart.",
      shortcuts: [
        mac("next-object", "Select the next object", ["Tab"]),
        mac("previous-object", "Select the previous object", ["Shift", "Tab"]),
        mac("duplicate-object", "Duplicate the selected object", ["Cmd", "D"]),
        mac("group", "Group selected objects", ["Option", "Cmd", "G"]),
        mac("ungroup", "Ungroup selected objects", ["Option", "Shift", "Cmd", "G"]),
        mac("lock", "Lock selected objects", ["Cmd", "L"]),
        mac("unlock", "Unlock selected objects", ["Option", "Cmd", "L"]),
        mac("send-back", "Send the selected object to the back", ["Shift", "Cmd", "B"]),
        mac("bring-front", "Bring the selected object to the front", ["Shift", "Cmd", "F"]),
        mac("mask", "Mask or unmask an object", ["Shift", "Cmd", "M"]),
        mac("new-comment", "Open a new comment", ["Shift", "Cmd", "K"]),
        mac("save-comment", "Save a comment", ["Cmd", "Return"]),
        mac("next-comment", "Show the next comment", ["Option", "Cmd", "K"]),
        mac("previous-comment", "Show the previous comment", ["Option", "Shift", "Cmd", "K"]),
      ],
    },
  ],
};

export default numbers;
