import { combo, perPlatform } from "../build.ts";
import type { AppShortcuts } from "../types.ts";

const platforms = ["windows", "macos"] as const;

export const googleSheets: AppShortcuts = {
  slug: "google-sheets",
  name: "Google Sheets",
  category: "Spreadsheet",
  platforms: [...platforms],
  versionContext:
    "Some shortcuts change with your language or keyboard layout. ChromeOS has its own list.",
  sourceUrl: "https://support.google.com/docs/answer/181110",
  sourceLabel: "official Google Sheets keyboard shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "common-actions",
      title: "Common actions",
      intro: "Select, edit, save, print, copy, paste, and find in the grid.",
      shortcuts: [
        {
          id: "select-column",
          action: "Select the current column",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Space"],
            macos: ["Ctrl", "Space"],
            linux: ["Ctrl", "Space"],
          }),
        },
        {
          id: "select-row",
          action: "Select the current row",
          keys: combo(platforms, ["Shift", "Space"], ["Shift", "Space"]),
        },
        {
          id: "select-all",
          action: "Select all",
          keys: [
            {
              platform: "windows",
              keys: ["Ctrl", "A"],
              alternatives: [["Ctrl", "Shift", "Space"]],
            },
            { platform: "macos", keys: ["Cmd", "A"], alternatives: [["Cmd", "Shift", "Space"]] },
          ],
        },
        { id: "undo", action: "Undo", keys: combo(platforms, ["Ctrl", "Z"], ["Cmd", "Z"]) },
        {
          id: "redo",
          action: "Redo",
          keys: [
            {
              platform: "windows",
              keys: ["Ctrl", "Y"],
              alternatives: [["Ctrl", "Shift", "Z"], ["F4"]],
            },
            {
              platform: "macos",
              keys: ["Cmd", "Y"],
              alternatives: [
                ["Cmd", "Shift", "Z"],
                ["Fn", "F4"],
              ],
            },
          ],
        },
        { id: "find", action: "Find", keys: combo(platforms, ["Ctrl", "F"], ["Cmd", "F"]) },
        {
          id: "find-replace",
          action: "Find and replace",
          keys: combo(platforms, ["Ctrl", "H"], ["Cmd", "Shift", "H"]),
        },
        {
          id: "fill-range",
          action: "Fill the selected range",
          keys: combo(platforms, ["Ctrl", "Enter"], ["Cmd", "Enter"]),
        },
        {
          id: "fill-down",
          action: "Fill down",
          keys: combo(platforms, ["Ctrl", "D"], ["Cmd", "D"]),
        },
        {
          id: "fill-right",
          action: "Fill right",
          keys: combo(platforms, ["Ctrl", "R"], ["Cmd", "R"]),
        },
        {
          id: "save",
          action: "Save changes",
          keys: combo(platforms, ["Ctrl", "S"], ["Cmd", "S"]),
          note: "Sheets saves changes automatically in Drive.",
        },
        { id: "open", action: "Open", keys: combo(platforms, ["Ctrl", "O"], ["Cmd", "O"]) },
        { id: "print", action: "Print", keys: combo(platforms, ["Ctrl", "P"], ["Cmd", "P"]) },
        { id: "copy", action: "Copy", keys: combo(platforms, ["Ctrl", "C"], ["Cmd", "C"]) },
        { id: "cut", action: "Cut", keys: combo(platforms, ["Ctrl", "X"], ["Cmd", "X"]) },
        { id: "paste", action: "Paste", keys: combo(platforms, ["Ctrl", "V"], ["Cmd", "V"]) },
        {
          id: "paste-values",
          action: "Paste values only",
          keys: combo(platforms, ["Ctrl", "Shift", "V"], ["Cmd", "Shift", "V"]),
        },
        {
          id: "shortcut-help",
          action: "Show keyboard shortcuts",
          keys: combo(platforms, ["Ctrl", "/"], ["Cmd", "/"]),
        },
        {
          id: "new-sheet",
          action: "Insert a new sheet",
          keys: perPlatform(platforms, {
            windows: ["Shift", "F11"],
            macos: ["Shift", "Fn", "F11"],
            linux: ["Shift", "F11"],
          }),
        },
        {
          id: "compact-controls",
          action: "Show or hide compact controls",
          keys: combo(platforms, ["Ctrl", "Shift", "F"], ["Ctrl", "Shift", "F"]),
        },
        {
          id: "tool-finder",
          action: "Open Tool finder",
          keys: perPlatform(platforms, {
            windows: ["Alt", "/"],
            macos: ["Option", "/"],
            linux: ["Alt", "/"],
          }),
        },
        {
          id: "rename-sheet",
          action: "Rename the current sheet",
          keys: perPlatform(platforms, { windows: ["Alt", "1"], linux: ["Alt", "1"] }),
        },
        {
          id: "convert-table",
          action: "Convert a range to a table",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "T"],
            macos: ["Cmd", "Option", "T"],
            linux: ["Ctrl", "Alt", "T"],
          }),
        },
      ],
    },
    {
      id: "formatting",
      title: "Format cells",
      intro:
        "Format text, alignment, borders, dates, numbers, and links without opening the toolbar menus.",
      shortcuts: [
        { id: "bold", action: "Bold", keys: combo(platforms, ["Ctrl", "B"], ["Cmd", "B"]) },
        {
          id: "underline",
          action: "Underline",
          keys: combo(platforms, ["Ctrl", "U"], ["Cmd", "U"]),
        },
        { id: "italic", action: "Italic", keys: combo(platforms, ["Ctrl", "I"], ["Cmd", "I"]) },
        {
          id: "strikethrough",
          action: "Strikethrough",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Shift", "5"],
            macos: ["Cmd", "Shift", "X"],
            linux: ["Alt", "Shift", "5"],
          }),
        },
        {
          id: "center-align",
          action: "Center align",
          keys: combo(platforms, ["Ctrl", "Shift", "E"], ["Cmd", "Shift", "E"]),
        },
        {
          id: "left-align",
          action: "Left align",
          keys: combo(platforms, ["Ctrl", "Shift", "L"], ["Cmd", "Shift", "L"]),
        },
        {
          id: "right-align",
          action: "Right align",
          keys: combo(platforms, ["Ctrl", "Shift", "R"], ["Cmd", "Shift", "R"]),
        },
        {
          id: "top-border",
          action: "Apply a top border",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Shift", "1"],
            macos: ["Option", "Shift", "1"],
            linux: ["Alt", "Shift", "1"],
          }),
        },
        {
          id: "right-border",
          action: "Apply a right border",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Shift", "2"],
            macos: ["Option", "Shift", "2"],
            linux: ["Alt", "Shift", "2"],
          }),
        },
        {
          id: "bottom-border",
          action: "Apply a bottom border",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Shift", "3"],
            macos: ["Option", "Shift", "3"],
            linux: ["Alt", "Shift", "3"],
          }),
        },
        {
          id: "left-border",
          action: "Apply a left border",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Shift", "4"],
            macos: ["Option", "Shift", "4"],
            linux: ["Alt", "Shift", "4"],
          }),
        },
        {
          id: "remove-borders",
          action: "Remove borders",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Shift", "6"],
            macos: ["Option", "Shift", "6"],
            linux: ["Alt", "Shift", "6"],
          }),
        },
        {
          id: "outer-border",
          action: "Apply an outer border",
          keys: [
            {
              platform: "windows",
              keys: ["Alt", "Shift", "7"],
              alternatives: [["Ctrl", "Shift", "7"]],
            },
            {
              platform: "macos",
              keys: ["Option", "Shift", "7"],
              alternatives: [
                ["Cmd", "Shift", "7"],
                ["Ctrl", "Shift", "7"],
              ],
            },
          ],
        },
        {
          id: "insert-link",
          action: "Insert a link",
          keys: combo(platforms, ["Ctrl", "K"], ["Cmd", "K"]),
        },
        {
          id: "insert-time",
          action: "Insert the current time",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", ";"],
            macos: ["Cmd", "Shift", ";"],
            linux: ["Ctrl", "Shift", ";"],
          }),
        },
        {
          id: "insert-date",
          action: "Insert the current date",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", ";"],
            macos: ["Cmd", ";"],
            linux: ["Ctrl", ";"],
          }),
        },
        {
          id: "insert-date-time",
          action: "Insert the current date and time",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "Shift", ";"],
            macos: ["Cmd", "Option", "Shift", ";"],
            linux: ["Ctrl", "Alt", "Shift", ";"],
          }),
        },
        {
          id: "format-decimal",
          action: "Format as decimal",
          keys: combo(platforms, ["Ctrl", "Shift", "1"], ["Ctrl", "Shift", "1"]),
        },
        {
          id: "format-time",
          action: "Format as time",
          keys: combo(platforms, ["Ctrl", "Shift", "2"], ["Ctrl", "Shift", "2"]),
        },
        {
          id: "format-date",
          action: "Format as date",
          keys: combo(platforms, ["Ctrl", "Shift", "3"], ["Ctrl", "Shift", "3"]),
        },
        {
          id: "format-currency",
          action: "Format as currency",
          keys: combo(platforms, ["Ctrl", "Shift", "4"], ["Ctrl", "Shift", "4"]),
        },
        {
          id: "format-percent",
          action: "Format as percentage",
          keys: combo(platforms, ["Ctrl", "Shift", "5"], ["Ctrl", "Shift", "5"]),
        },
        {
          id: "format-exponent",
          action: "Format as exponent",
          keys: combo(platforms, ["Ctrl", "Shift", "6"], ["Ctrl", "Shift", "6"]),
        },
        {
          id: "clear-formatting",
          action: "Clear formatting",
          keys: combo(platforms, ["Ctrl", "\\"], ["Cmd", "\\"]),
        },
      ],
    },
    {
      id: "navigation",
      title: "Navigate the spreadsheet",
      intro:
        "Move to the edge of data, switch sheets, open links, reach the side panel, and return the viewport to the active cell.",
      shortcuts: [
        {
          id: "row-start",
          action: "Move to the beginning of the row",
          keys: perPlatform(platforms, {
            windows: ["Home"],
            macos: ["Fn", "Left"],
            linux: ["Home"],
          }),
        },
        {
          id: "sheet-start",
          action: "Move to the beginning of the sheet",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Home"],
            macos: ["Cmd", "Fn", "Left"],
            linux: ["Ctrl", "Home"],
          }),
        },
        {
          id: "row-end",
          action: "Move to the end of the row",
          keys: perPlatform(platforms, {
            windows: ["End"],
            macos: ["Fn", "Right"],
            linux: ["End"],
          }),
        },
        {
          id: "sheet-end",
          action: "Move to the end of the sheet",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "End"],
            macos: ["Cmd", "Fn", "Right"],
            linux: ["Ctrl", "End"],
          }),
        },
        {
          id: "scroll-active-cell",
          action: "Scroll to the active cell",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Backspace"],
            macos: ["Cmd", "Backspace"],
            linux: ["Ctrl", "Backspace"],
          }),
        },
        {
          id: "next-sheet",
          action: "Move to the next sheet",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Down"],
            macos: ["Option", "Down"],
            linux: ["Alt", "Down"],
          }),
          note: "On a MacBook keyboard, Option+Right also works.",
        },
        {
          id: "previous-sheet",
          action: "Move to the previous sheet",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Up"],
            macos: ["Option", "Up"],
            linux: ["Alt", "Up"],
          }),
          note: "On a MacBook keyboard, Option+Left also works.",
        },
        {
          id: "sheet-list",
          action: "Display the list of sheets",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Shift", "K"],
            macos: ["Option", "Shift", "K"],
            linux: ["Alt", "Shift", "K"],
          }),
        },
        {
          id: "open-hyperlink",
          action: "Open the hyperlink in the selected cell",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Enter"],
            macos: ["Option", "Enter"],
            linux: ["Alt", "Enter"],
          }),
        },
        {
          id: "explore",
          action: "Open Explore",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "Shift", "I"],
            macos: ["Cmd", "Option", "Shift", "I"],
            linux: ["Ctrl", "Alt", "Shift", "I"],
          }),
        },
        {
          id: "side-panel",
          action: "Move to the side panel",
          keys: [
            {
              platform: "windows",
              keys: ["Ctrl", "Alt", "."],
              alternatives: [["Ctrl", "Alt", ","]],
            },
            {
              platform: "macos",
              keys: ["Cmd", "Option", "."],
              alternatives: [["Cmd", "Option", ","]],
            },
          ],
        },
        {
          id: "focus-out",
          action: "Move focus out of the spreadsheet",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "Shift", "M"],
            macos: ["Ctrl", "Cmd", "Shift", "M"],
            linux: ["Ctrl", "Alt", "Shift", "M"],
          }),
        },
        {
          id: "quicksum",
          action: "Move to Quick Sum",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Shift", "Q"],
            macos: ["Option", "Shift", "Q"],
            linux: ["Alt", "Shift", "Q"],
          }),
        },
        {
          id: "filtered-cell-menu",
          action: "Open the drop-down menu on a filtered cell",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "R"],
            macos: ["Ctrl", "Cmd", "R"],
            linux: ["Ctrl", "Alt", "R"],
          }),
        },
        {
          id: "revision-history",
          action: "Open revision history",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "Shift", "H"],
            macos: ["Cmd", "Option", "Shift", "H"],
            linux: ["Ctrl", "Alt", "Shift", "H"],
          }),
        },
        {
          id: "close-drawing",
          action: "Close the drawing editor",
          keys: [
            { platform: "windows", keys: ["Shift", "Esc"] },
            { platform: "macos", keys: ["Cmd", "Esc"], alternatives: [["Shift", "Esc"]] },
          ],
        },
      ],
    },
    {
      id: "comments",
      title: "Notes and comments",
      intro:
        "Insert notes, open comment threads, and move through comments with the keyboard when reviewing a shared sheet.",
      shortcuts: [
        {
          id: "note",
          action: "Insert or edit a note",
          keys: combo(platforms, ["Shift", "F2"], ["Shift", "F2"]),
        },
        {
          id: "comment",
          action: "Insert or edit a comment",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "M"],
            macos: ["Cmd", "Option", "M"],
            linux: ["Ctrl", "Alt", "M"],
          }),
        },
        {
          id: "comment-thread",
          action: "Open a comment discussion thread",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "Shift", "A"],
            macos: ["Cmd", "Option", "Shift", "A"],
            linux: ["Ctrl", "Alt", "Shift", "A"],
          }),
        },
        {
          id: "enter-comment",
          action: "Enter the current comment",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "E", "C"],
            macos: ["Ctrl", "Cmd", "E", "C"],
            linux: ["Ctrl", "Alt", "E", "C"],
          }),
        },
        {
          id: "next-comment",
          action: "Move to the next comment",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "N", "C"],
            macos: ["Ctrl", "Cmd", "N", "C"],
            linux: ["Ctrl", "Alt", "N", "C"],
          }),
        },
        {
          id: "previous-comment",
          action: "Move to the previous comment",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "P", "C"],
            macos: ["Ctrl", "Cmd", "P", "C"],
            linux: ["Ctrl", "Alt", "P", "C"],
          }),
        },
        {
          id: "reply-comment",
          action: "Reply to a selected comment",
          keys: combo(platforms, ["R"], ["R"]),
        },
        {
          id: "resolve-comment",
          action: "Resolve a selected comment",
          keys: combo(platforms, ["E"], ["E"]),
        },
        {
          id: "exit-comment",
          action: "Exit the selected comment",
          keys: combo(platforms, ["U"], ["U"]),
        },
      ],
    },
    {
      id: "menus-and-rows",
      title: "Menus, rows, and columns",
      intro:
        "Open menus and insert, delete, hide, group, or ungroup rows and columns. In browsers other than Chrome, add Shift to the Alt menu keys on Windows.",
      shortcuts: [
        {
          id: "file-menu",
          action: "Open the File menu",
          keys: perPlatform(platforms, {
            windows: ["Alt", "F"],
            macos: ["Ctrl", "Option", "F"],
            linux: ["Alt", "Shift", "F"],
          }),
        },
        {
          id: "edit-menu",
          action: "Open the Edit menu",
          keys: perPlatform(platforms, {
            windows: ["Alt", "E"],
            macos: ["Ctrl", "Option", "E"],
            linux: ["Alt", "Shift", "E"],
          }),
        },
        {
          id: "view-menu",
          action: "Open the View menu",
          keys: perPlatform(platforms, {
            windows: ["Alt", "V"],
            macos: ["Ctrl", "Option", "V"],
            linux: ["Alt", "Shift", "V"],
          }),
        },
        {
          id: "insert-menu",
          action: "Open the Insert menu",
          keys: perPlatform(platforms, {
            windows: ["Alt", "I"],
            macos: ["Ctrl", "Option", "I"],
            linux: ["Alt", "Shift", "I"],
          }),
        },
        {
          id: "format-menu",
          action: "Open the Format menu",
          keys: perPlatform(platforms, {
            windows: ["Alt", "O"],
            macos: ["Ctrl", "Option", "O"],
            linux: ["Alt", "Shift", "O"],
          }),
        },
        {
          id: "data-menu",
          action: "Open the Data menu",
          keys: perPlatform(platforms, {
            windows: ["Alt", "D"],
            macos: ["Ctrl", "Option", "D"],
            linux: ["Alt", "Shift", "D"],
          }),
        },
        {
          id: "tools-menu",
          action: "Open the Tools menu",
          keys: perPlatform(platforms, {
            windows: ["Alt", "T"],
            macos: ["Ctrl", "Option", "T"],
            linux: ["Alt", "Shift", "T"],
          }),
        },
        {
          id: "sheet-menu",
          action: "Open the Sheet menu",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Shift", "S"],
            macos: ["Option", "Shift", "S"],
            linux: ["Alt", "Shift", "S"],
          }),
        },
        {
          id: "context-menu",
          action: "Open the context menu",
          keys: [
            {
              platform: "windows",
              keys: ["Ctrl", "Shift", "\\"],
              alternatives: [["Shift", "F10"]],
            },
            { platform: "macos", keys: ["Cmd", "Shift", "\\"], alternatives: [["Shift", "F10"]] },
          ],
        },
        {
          id: "insert-menu-cells",
          action: "Open the insert menu for selected cells",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "="],
            macos: ["Cmd", "Option", "="],
            linux: ["Ctrl", "Alt", "="],
          }),
        },
        {
          id: "delete-menu-cells",
          action: "Open the delete menu for selected cells",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "-"],
            macos: ["Cmd", "Option", "-"],
            linux: ["Ctrl", "Alt", "-"],
          }),
        },
        {
          id: "insert-row-above",
          action: "Insert rows above",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "="],
            macos: ["Cmd", "Option", "="],
            linux: ["Ctrl", "Alt", "="],
          }),
          note: "Select the rows first. Chrome also supports Alt+I, R, R; other Windows browsers use Alt+Shift+I, R, R.",
        },
        {
          id: "insert-row-below",
          action: "Insert rows below",
          keys: perPlatform(platforms, {
            windows: ["Alt", "I", "R", "B"],
            macos: ["Ctrl", "Option", "I", "R", "B"],
            linux: ["Alt", "Shift", "I", "R", "B"],
          }),
        },
        {
          id: "insert-column-left",
          action: "Insert columns to the left",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "="],
            macos: ["Cmd", "Option", "="],
            linux: ["Ctrl", "Alt", "="],
          }),
          note: "Select the columns first.",
        },
        {
          id: "insert-column-right",
          action: "Insert columns to the right",
          keys: perPlatform(platforms, {
            windows: ["Alt", "I", "C", "O"],
            macos: ["Ctrl", "Option", "I", "C", "O"],
            linux: ["Alt", "Shift", "I", "C", "O"],
          }),
        },
        {
          id: "delete-row",
          action: "Delete selected rows",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "-"],
            macos: ["Cmd", "Option", "-"],
            linux: ["Ctrl", "Alt", "-"],
          }),
        },
        {
          id: "delete-column",
          action: "Delete selected columns",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "-"],
            macos: ["Cmd", "Option", "-"],
            linux: ["Ctrl", "Alt", "-"],
          }),
        },
        {
          id: "hide-row",
          action: "Hide the selected row",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "9"],
            macos: ["Cmd", "Option", "9"],
            linux: ["Ctrl", "Alt", "9"],
          }),
        },
        {
          id: "unhide-row",
          action: "Unhide the selected row",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "9"],
            macos: ["Cmd", "Shift", "9"],
            linux: ["Ctrl", "Shift", "9"],
          }),
        },
        {
          id: "hide-column",
          action: "Hide the selected column",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "0"],
            macos: ["Cmd", "Option", "0"],
            linux: ["Ctrl", "Alt", "0"],
          }),
        },
        {
          id: "unhide-column",
          action: "Unhide the selected column",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "0"],
            macos: ["Cmd", "Shift", "0"],
            linux: ["Ctrl", "Shift", "0"],
          }),
        },
        {
          id: "group",
          action: "Group rows or columns",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Shift", "Right"],
            macos: ["Option", "Shift", "Right"],
            linux: ["Alt", "Shift", "Right"],
          }),
        },
        {
          id: "ungroup",
          action: "Ungroup rows or columns",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Shift", "Left"],
            macos: ["Option", "Shift", "Left"],
            linux: ["Alt", "Shift", "Left"],
          }),
        },
        {
          id: "expand-group",
          action: "Expand grouped rows or columns",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Shift", "Down"],
            macos: ["Option", "Shift", "Down"],
            linux: ["Alt", "Shift", "Down"],
          }),
        },
        {
          id: "collapse-group",
          action: "Collapse grouped rows or columns",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Shift", "Up"],
            macos: ["Option", "Shift", "Up"],
            linux: ["Alt", "Shift", "Up"],
          }),
        },
      ],
    },
    {
      id: "formulas-and-accessibility",
      title: "Formulas and accessibility",
      intro:
        "Show formulas, enter arrays, control formula help, and turn on screen reader and braille support.",
      shortcuts: [
        {
          id: "show-formulas",
          action: "Show all formulas",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "~"],
            macos: ["Ctrl", "~"],
            linux: ["Ctrl", "~"],
          }),
        },
        {
          id: "array-formula",
          action: "Insert an array formula",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Enter"],
            macos: ["Cmd", "Shift", "Enter"],
            linux: ["Ctrl", "Shift", "Enter"],
          }),
        },
        {
          id: "collapse-array",
          action: "Collapse an expanded array formula",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "E"],
            macos: ["Cmd", "E"],
            linux: ["Ctrl", "E"],
          }),
        },
        {
          id: "formula-help",
          action: "Show or hide formula help",
          keys: perPlatform(platforms, {
            windows: ["Shift", "F1"],
            macos: ["Shift", "Fn", "F1"],
            linux: ["Shift", "F1"],
          }),
        },
        {
          id: "formula-help-full",
          action: "Toggle full or compact formula help",
          keys: perPlatform(platforms, { windows: ["F1"], macos: ["Fn", "F1"], linux: ["F1"] }),
        },
        {
          id: "absolute-reference",
          action: "Cycle absolute and relative references",
          keys: perPlatform(platforms, { windows: ["F4"], macos: ["Fn", "F4"], linux: ["F4"] }),
        },
        {
          id: "formula-preview",
          action: "Toggle formula result previews",
          keys: perPlatform(platforms, { windows: ["F9"], macos: ["Fn", "F9"], linux: ["F9"] }),
        },
        {
          id: "formula-bar-up-down",
          action: "Move up or down in the formula bar",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Up"],
            macos: ["Ctrl", "Option", "Up"],
            linux: ["Ctrl", "Up"],
          }),
          note: "Use the corresponding down key to move down.",
        },
        {
          id: "formula-range-selection",
          action: "Toggle formula range selection",
          keys: combo(platforms, ["F2"], ["F2"]),
        },
        {
          id: "screen-reader",
          action: "Turn on screen-reader support",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "Z"],
            macos: ["Cmd", "Option", "Z"],
            linux: ["Ctrl", "Alt", "Z"],
          }),
        },
        {
          id: "braille",
          action: "Enable braille support",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "H"],
            macos: ["Cmd", "Option", "H"],
            linux: ["Ctrl", "Alt", "H"],
          }),
        },
        {
          id: "read-column",
          action: "Read the current column",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "Shift", "C"],
            macos: ["Cmd", "Option", "Shift", "C"],
            linux: ["Ctrl", "Alt", "Shift", "C"],
          }),
        },
        {
          id: "read-row",
          action: "Read the current row",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "Shift", "R"],
            macos: ["Cmd", "Option", "Shift", "R"],
            linux: ["Ctrl", "Alt", "Shift", "R"],
          }),
        },
      ],
    },
  ],
};

export default googleSheets;
