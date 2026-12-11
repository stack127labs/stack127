import { perPlatform } from "../build.ts";
import type { AppShortcuts, Shortcut } from "../types.ts";

const platforms = ["windows", "macos"] as const;

const dual = (
  id: string,
  action: string,
  windows: string[],
  macos: string[],
  note?: string,
): Shortcut => ({
  id,
  action,
  keys: perPlatform(platforms, { windows, macos }),
  ...(note ? { note } : {}),
});

const windowsOnly = (id: string, action: string, keys: string[], note?: string): Shortcut => ({
  id,
  action,
  keys: perPlatform(platforms, { windows: keys }),
  ...(note ? { note } : {}),
});

const macOnly = (id: string, action: string, keys: string[], note?: string): Shortcut => ({
  id,
  action,
  keys: perPlatform(platforms, { macos: keys }),
  ...(note ? { note } : {}),
});

export const wpsOffice: AppShortcuts = {
  slug: "wps-office",
  name: "WPS Office",
  category: "Office suite",
  platforms: [...platforms],
  versionContext:
    "Keys differ between Writer, Spreadsheets, and Presentation, and the Mac app has its own set. Linux keys aren't listed. WPS has taken down its shortcut help pages, so these keys come from archived copies of them.",
  sourceUrl:
    "https://web.archive.org/web/20260124110908/http://help.wps.com/articles/the-shortcuts-of-wps-office-for-mac/",
  sourceLabel: "official WPS Office for Mac shortcuts, archived January 2026",
  lastVerified: "2026-09-01",
  groups: [
    {
      id: "writer-windows",
      title: "Writer",
      intro:
        "These Writer commands cover document editing, formatting, navigation, and file actions.",
      shortcuts: [
        dual("writer-select-all", "Select all", ["Ctrl", "A"], ["Cmd", "A"]),
        dual("writer-bold", "Bold text", ["Ctrl", "B"], ["Cmd", "B"]),
        dual("writer-copy", "Copy", ["Ctrl", "C"], ["Cmd", "C"]),
        dual("writer-center", "Center paragraph", ["Ctrl", "E"], ["Cmd", "E"]),
        dual("writer-page-break", "Insert a page break", ["Ctrl", "Enter"], ["Cmd", "Return"]),
        dual("writer-find", "Find text", ["Ctrl", "F"], ["Cmd", "F"]),
        dual("writer-replace", "Find and replace text", ["Ctrl", "H"], ["Ctrl", "H"]),
        dual("writer-italic", "Italicize text", ["Ctrl", "I"], ["Cmd", "I"]),
        dual("writer-justify", "Justify paragraph", ["Ctrl", "J"], ["Cmd", "J"]),
        dual("writer-link", "Insert a hyperlink", ["Ctrl", "K"], ["Cmd", "K"]),
        dual("writer-left", "Align left", ["Ctrl", "L"], ["Cmd", "L"]),
        windowsOnly("writer-new", "Create a new document", ["Ctrl", "N"]),
        dual("writer-open", "Open a document", ["Ctrl", "O"], ["Cmd", "O"]),
        dual("writer-print", "Print", ["Ctrl", "P"], ["Cmd", "P"]),
        dual("writer-right", "Align right", ["Ctrl", "R"], ["Cmd", "R"]),
        dual("writer-save", "Save", ["Ctrl", "S"], ["Cmd", "S"]),
        dual("writer-underline", "Underline text", ["Ctrl", "U"], ["Cmd", "U"]),
        dual("writer-paste", "Paste", ["Ctrl", "V"], ["Cmd", "V"]),
        dual("writer-cut", "Cut", ["Ctrl", "X"], ["Cmd", "X"]),
        dual("writer-redo", "Redo", ["Ctrl", "Y"], ["Shift", "Cmd", "Z"]),
        dual("writer-undo", "Undo", ["Ctrl", "Z"], ["Cmd", "Z"]),
        dual("writer-shrink-font", "Decrease font size", ["Ctrl", "["], ["Cmd", "["]),
        dual("writer-grow-font", "Increase font size", ["Ctrl", "]"], ["Cmd", "]"]),
        dual("writer-spelling", "Check spelling", ["F7"], ["F7"]),
        dual("writer-save-as", "Save as", ["F12"], ["Shift", "Cmd", "S"]),
      ],
    },
    {
      id: "spreadsheet-windows",
      title: "Spreadsheets",
      intro:
        "These Spreadsheet commands cover cell editing, selection, ranges, formulas, and worksheet tabs.",
      shortcuts: [
        dual(
          "sheet-new-line",
          "Start a new line inside a cell",
          ["Alt", "Enter"],
          ["Option", "Return"],
        ),
        dual("sheet-format-cells", "Open Format Cells", ["Ctrl", "1"], ["Cmd", "1"]),
        windowsOnly("sheet-edge", "Move to the edge of the current data region", [
          "Ctrl",
          "Arrow keys",
        ]),
        dual("sheet-fill-down", "Fill down", ["Ctrl", "D"], ["Cmd", "D"]),
        dual(
          "sheet-last-used",
          "Move to the last used cell",
          ["Ctrl", "End"],
          ["Cmd", "Fn", "Right"],
        ),
        windowsOnly("sheet-fill-range", "Fill the selected range", ["Ctrl", "Enter"]),
        dual("sheet-find", "Find text", ["Ctrl", "F"], ["Cmd", "F"]),
        dual("sheet-go-to", "Open Go To", ["Ctrl", "G"], ["Cmd", "G"]),
        dual("sheet-replace", "Find and replace text", ["Ctrl", "H"], ["Ctrl", "H"]),
        dual(
          "sheet-first-cell",
          "Move to the beginning of the sheet",
          ["Ctrl", "Home"],
          ["Cmd", "Fn", "Left"],
        ),
        dual("sheet-link", "Insert a hyperlink", ["Ctrl", "K"], ["Cmd", "K"]),
        windowsOnly("sheet-new", "Create a new workbook", ["Ctrl", "N"]),
        dual("sheet-open", "Open a workbook", ["Ctrl", "O"], ["Cmd", "O"]),
        dual("sheet-print", "Print", ["Ctrl", "P"], ["Cmd", "P"]),
        windowsOnly("sheet-next-tab", "Move to the next worksheet", ["Ctrl", "Page Down"]),
        windowsOnly("sheet-previous-tab", "Move to the previous worksheet", ["Ctrl", "Page Up"]),
        dual("sheet-fill-right", "Fill right", ["Ctrl", "R"], ["Cmd", "R"]),
        dual("sheet-save", "Save", ["Ctrl", "S"], ["Cmd", "S"]),
        dual(
          "sheet-insert",
          "Insert cells, rows, or columns",
          ["Ctrl", "Shift", "="],
          ["Cmd", "Shift", "+"],
        ),
        dual(
          "sheet-extend",
          "Extend the selection by one data region",
          ["Ctrl", "Shift", "Arrow keys"],
          ["Cmd", "Shift", "Arrow keys"],
        ),
        dual("sheet-undo", "Undo", ["Ctrl", "Z"], ["Cmd", "Z"]),
        dual("sheet-redo", "Redo", ["Ctrl", "Y"], ["Shift", "Cmd", "Z"]),
        windowsOnly("sheet-edit-cell", "Edit the active cell", ["F2"]),
        dual("sheet-spelling", "Check spelling", ["F7"], ["F7"]),
      ],
    },
    {
      id: "presentation-windows",
      title: "Presentation",
      intro: "These Presentation commands cover slides, formatting, grouping, and slide shows.",
      shortcuts: [
        windowsOnly("presentation-new", "Create a new presentation", ["Ctrl", "N"]),
        dual("presentation-open", "Open a presentation", ["Ctrl", "O"], ["Cmd", "O"]),
        dual("presentation-save", "Save", ["Ctrl", "S"], ["Cmd", "S"]),
        dual("presentation-copy", "Copy", ["Ctrl", "C"], ["Cmd", "C"]),
        dual("presentation-paste", "Paste", ["Ctrl", "V"], ["Cmd", "V"]),
        dual("presentation-bold", "Bold text", ["Ctrl", "B"], ["Cmd", "B"]),
        dual("presentation-italic", "Italicize text", ["Ctrl", "I"], ["Cmd", "I"]),
        macOnly("presentation-underline", "Underline text", ["Cmd", "U"]),
        windowsOnly("presentation-group", "Group selected objects", ["Ctrl", "G"]),
        windowsOnly("presentation-ungroup", "Ungroup selected objects", ["Ctrl", "Shift", "G"]),
        dual("presentation-show", "Start the slide show", ["F5"], ["F5"]),
        dual(
          "presentation-current",
          "Start the slide show from the current slide",
          ["Shift", "F5"],
          ["Shift", "F5"],
        ),
        windowsOnly("presentation-grid", "Show or hide the grid", ["Shift", "F9"]),
        windowsOnly("presentation-thesaurus", "Open the thesaurus", ["Shift", "F7"]),
        dual("presentation-center", "Center text", ["Ctrl", "E"], ["Cmd", "E"]),
      ],
    },
    {
      id: "mac",
      title: "WPS Office on Mac",
      intro: "Common window, file, editing, and formatting keys in the Mac app.",
      shortcuts: [
        macOnly("mac-refresh", "Refresh the recent list", ["Cmd", "R"]),
        macOnly("mac-new-tab", "Create a new tab", ["Cmd", "N"]),
        macOnly("mac-new-workspace", "Create a new workspace", ["Option", "Cmd", "N"]),
        macOnly("mac-next-window", "Move to the next window", ["Ctrl", "Tab"]),
        macOnly("mac-previous-window", "Move to the previous window", ["Ctrl", "Shift", "Tab"]),
        macOnly("mac-close", "Close the current window", ["Cmd", "W"]),
        macOnly("mac-quit", "Quit WPS Office", ["Cmd", "Q"]),
        macOnly("mac-hide", "Hide WPS Office", ["Cmd", "H"]),
        macOnly("mac-open", "Open a file", ["Cmd", "O"]),
        macOnly("mac-save", "Save", ["Cmd", "S"]),
        macOnly("mac-save-as", "Save as", ["Cmd", "Shift", "S"]),
        macOnly("mac-print", "Print", ["Cmd", "P"]),
        macOnly("mac-undo", "Undo", ["Cmd", "Z"]),
        macOnly("mac-redo", "Redo", ["Cmd", "Shift", "Z"]),
        macOnly("mac-copy", "Copy", ["Cmd", "C"]),
        macOnly("mac-cut", "Cut", ["Cmd", "X"]),
        macOnly("mac-paste", "Paste", ["Cmd", "V"]),
        macOnly("mac-find", "Find text", ["Cmd", "F"]),
        macOnly("mac-bold", "Bold text", ["Cmd", "B"]),
        macOnly("mac-italic", "Italicize text", ["Cmd", "I"]),
        macOnly("mac-underline", "Underline text", ["Cmd", "U"]),
        macOnly("mac-link", "Insert a hyperlink", ["Cmd", "K"]),
        macOnly("mac-spelling", "Check spelling", ["F7"]),
      ],
    },
  ],
};

export default wpsOffice;
