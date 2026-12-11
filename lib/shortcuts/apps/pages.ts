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

export const pages: AppShortcuts = {
  slug: "pages",
  name: "Pages",
  category: "Notes and docs",
  platforms: ["macos"],
  versionContext:
    "Pages for Mac. Portable Macs may need Fn for some keys, and you can assign your own shortcuts to paragraph, character, and list styles.",
  sourceUrl: "https://support.apple.com/guide/pages/keyboard-shortcuts-tanc0ffef022/mac",
  sourceLabel: "Apple Pages keyboard shortcuts for Mac",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "document",
      title: "Document and window",
      intro:
        "Create, save, print, and manage Pages documents and windows with these app-level commands.",
      shortcuts: [
        mac("new-document", "Create a new document", ["Cmd", "N"]),
        mac("open", "Open a document", ["Cmd", "O"]),
        mac("save", "Save the document", ["Cmd", "S"]),
        mac("save-as", "Save as", ["Option", "Shift", "Cmd", "S"]),
        mac("print", "Print the document", ["Cmd", "P"]),
        mac("close", "Close the window", ["Cmd", "W"]),
        mac("settings", "Open Pages settings", ["Cmd", ","]),
        mac("undo", "Undo the last action", ["Cmd", "Z"]),
        mac("redo", "Redo the last action", ["Shift", "Cmd", "Z"]),
        mac("new-comment", "Open a new comment", ["Shift", "Cmd", "K"]),
        mac("save-comment", "Save a comment", ["Cmd", "Return"]),
        mac("next-comment", "Show the next comment", ["Option", "Cmd", "K"]),
        mac("previous-comment", "Show the previous comment", ["Option", "Shift", "Cmd", "K"]),
      ],
    },
    {
      id: "text",
      title: "Text editing and formatting",
      intro:
        "Edit text, search, apply styles, change indentation, and insert links while the insertion point is in a document.",
      shortcuts: [
        mac("bold", "Apply boldface", ["Cmd", "B"]),
        mac("italic", "Apply italics", ["Cmd", "I"]),
        mac("underline", "Apply underline", ["Cmd", "U"]),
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
        mac("link", "Turn selected text or an object into a link", ["Cmd", "K"]),
        mac("cut", "Cut the selection", ["Cmd", "X"]),
        mac("copy", "Copy the selection", ["Cmd", "C"]),
        mac("paste", "Paste the selection", ["Cmd", "V"]),
        mac("paste-match-style", "Paste and match the destination style", [
          "Option",
          "Shift",
          "Cmd",
          "V",
        ]),
        mac("increase-indent", "Increase the indent level", ["Cmd", "Right Bracket"]),
        mac("decrease-indent", "Decrease the indent level", ["Cmd", "Left Bracket"]),
        mac("soft-return", "Insert a line break", ["Shift", "Return"]),
        mac("special-characters", "Enter special characters", ["Control", "Cmd", "Space"]),
      ],
    },
    {
      id: "objects",
      title: "Objects and layout",
      intro:
        "Select and arrange page objects, then move them through the layer order or keep them aligned while editing a layout.",
      shortcuts: [
        mac("select-all-objects", "Select all objects", ["Cmd", "A"]),
        mac("deselect-objects", "Deselect all objects", ["Shift", "Cmd", "A"]),
        mac("next-object", "Select the next object", ["Tab"]),
        mac("previous-object", "Select the previous object", ["Shift", "Tab"]),
        mac(
          "duplicate",
          "Duplicate the selected object",
          ["Option", "Arrow keys"],
          [["Option", "drag"]],
        ),
        mac("group", "Group selected objects", ["Option", "Cmd", "G"]),
        mac("ungroup", "Ungroup selected objects", ["Option", "Shift", "Cmd", "G"]),
        mac("lock", "Lock selected objects", ["Cmd", "L"]),
        mac("unlock", "Unlock selected objects", ["Option", "Cmd", "L"]),
        mac("send-back", "Send the selected object to the back", ["Shift", "Cmd", "B"]),
        mac("bring-front", "Bring the selected object to the front", ["Shift", "Cmd", "F"]),
        mac("mask", "Mask or unmask an object", ["Shift", "Cmd", "M"]),
        mac("nudge", "Move an object one point", ["Arrow keys"]),
        mac("nudge-more", "Move an object ten points", ["Shift", "Arrow keys"]),
        mac("exit-object-edit", "Exit text editing and select the object", ["Cmd", "Return"]),
      ],
    },
    {
      id: "tables",
      title: "Tables",
      intro:
        "These commands work inside a Pages table to add rows and columns, move between cells, and select table content.",
      shortcuts: [
        mac("add-row-above", "Add a row above selected cells", ["Option", "Up"]),
        mac("add-row-below", "Add a row below selected cells", ["Option", "Down"]),
        mac("add-column-right", "Add a column to the right", ["Option", "Right"]),
        mac("add-column-left", "Add a column to the left", ["Option", "Left"]),
        mac("delete-rows", "Delete selected rows", ["Option", "Cmd", "Delete"]),
        mac("delete-columns", "Delete selected columns", ["Control", "Cmd", "Delete"]),
        mac("next-cell", "Select the next cell", ["Tab"]),
        mac("previous-cell", "Select the previous cell", ["Shift", "Tab"]),
        mac("cell-below", "Select the cell below", ["Return"]),
        mac("cell-above", "Select the cell above", ["Shift", "Return"]),
        mac("select-table", "Select the table from a cell selection", ["Cmd", "Return"]),
        mac("select-content", "Select all content in a table", ["Cmd", "A"]),
        mac("insert-equation", "Insert an equation", ["Option", "Cmd", "E"]),
        mac("copy-cell-style", "Copy a cell style", ["Option", "Cmd", "C"]),
        mac("paste-cell-style", "Paste a cell style", ["Option", "Cmd", "V"]),
      ],
    },
  ],
};

export default pages;
