import { combo, perPlatform } from "../build.ts";
import type { AppShortcuts } from "../types.ts";

const platforms = ["windows", "macos"] as const;
const win = (keys: string[]) => [{ platform: "windows" as const, keys }];
const mac = (keys: string[]) => [{ platform: "macos" as const, keys }];

export const excel: AppShortcuts = {
  slug: "excel",
  name: "Microsoft Excel",
  category: "Spreadsheet",
  platforms: [...platforms],
  versionContext:
    "Microsoft 365 and recent Excel desktop releases, using a US keyboard layout. Mac settings and function-key preferences can change some shortcuts.",
  sourceUrl: "https://support.microsoft.com/en-us/accessibility/excel/keyboard-shortcuts-in-excel",
  sourceLabel: "official Microsoft Excel shortcut reference",
  lastVerified: "2026-11-03",
  groups: [
    {
      id: "common",
      title: "Common workbook actions",
      intro:
        "Save, open, close, print, edit, and reach the most-used Excel commands from either desktop platform.",
      shortcuts: [
        {
          id: "save",
          action: "Save the workbook",
          keys: combo(platforms, ["Ctrl", "S"], ["Cmd", "S"]),
        },
        {
          id: "open",
          action: "Open a workbook",
          keys: combo(platforms, ["Ctrl", "O"], ["Cmd", "O"]),
        },
        {
          id: "close",
          action: "Close the active workbook window",
          keys: combo(platforms, ["Ctrl", "W"], ["Cmd", "W"]),
        },
        {
          id: "quit",
          action: "Quit Excel",
          keys: mac(["Cmd", "Q"]),
          note: "The Excel reference lists Cmd+Q for Mac; close Excel on Windows with Alt+F4.",
        },
        {
          id: "save-as",
          action: "Open Save As",
          keys: perPlatform(platforms, { windows: ["F12"], macos: ["Cmd", "Shift", "S"] }),
        },
        {
          id: "print",
          action: "Print the workbook",
          keys: combo(platforms, ["Ctrl", "P"], ["Cmd", "P"]),
        },
        {
          id: "copy",
          action: "Copy the selection",
          keys: combo(platforms, ["Ctrl", "C"], ["Cmd", "C"]),
        },
        {
          id: "cut",
          action: "Cut the selection",
          keys: combo(platforms, ["Ctrl", "X"], ["Cmd", "X"]),
        },
        {
          id: "paste",
          action: "Paste the selection",
          keys: combo(platforms, ["Ctrl", "V"], ["Cmd", "V"]),
        },
        {
          id: "undo",
          action: "Undo the last action",
          keys: combo(platforms, ["Ctrl", "Z"], ["Cmd", "Z"]),
        },
        {
          id: "redo",
          action: "Redo the last action",
          keys: perPlatform(platforms, { windows: ["Ctrl", "Y"], macos: ["Cmd", "Y"] }),
          note: "Cmd+Shift+Z is also documented on Mac.",
        },
        {
          id: "clear",
          action: "Remove cell contents",
          keys: combo(platforms, ["Delete"], ["Delete"]),
        },
        { id: "find", action: "Open Find", keys: combo(platforms, ["Ctrl", "F"], ["Cmd", "F"]) },
        {
          id: "replace",
          action: "Open Replace",
          keys: perPlatform(platforms, { windows: ["Ctrl", "H"], macos: ["Cmd", "Shift", "H"] }),
        },
        {
          id: "format-cells",
          action: "Open Format Cells",
          keys: combo(platforms, ["Ctrl", "1"], ["Cmd", "1"]),
        },
        {
          id: "select-all",
          action: "Select the current region or worksheet",
          keys: perPlatform(platforms, { windows: ["Ctrl", "A"], macos: ["Cmd", "A"] }),
          note: "Press again to extend the selection; Cmd+Shift+Space is also documented on Mac.",
        },
        {
          id: "context-menu",
          action: "Open the context menu",
          keys: perPlatform(platforms, { windows: ["Shift", "F10"], macos: ["Shift", "F10"] }),
          note: "Shift+F10 also works on Mac.",
        },
      ],
    },
    {
      id: "ribbon",
      title: "Ribbon and command access",
      intro:
        "Use Key Tips and focus movement to reach Excel commands without scanning the ribbon with a mouse.",
      shortcuts: [
        {
          id: "ribbon-focus",
          action: "Activate ribbon Key Tips",
          keys: win(["Alt"]),
          note: "F10 is an alternative on Windows.",
        },
        { id: "search-ribbon", action: "Move to the Search field", keys: win(["Alt", "Q"]) },
        { id: "file-tab", action: "Open the File tab", keys: win(["Alt", "F"]) },
        { id: "home-tab", action: "Open the Home tab", keys: win(["Alt", "H"]) },
        { id: "insert-tab", action: "Open the Insert tab", keys: win(["Alt", "N"]) },
        { id: "page-layout-tab", action: "Open the Page Layout tab", keys: win(["Alt", "P"]) },
        { id: "formulas-tab", action: "Open the Formulas tab", keys: win(["Alt", "M"]) },
        { id: "data-tab", action: "Open the Data tab", keys: win(["Alt", "A"]) },
        { id: "review-tab", action: "Open the Review tab", keys: win(["Alt", "R"]) },
        { id: "view-tab", action: "Open the View tab", keys: win(["Alt", "W"]) },
        { id: "ribbon-next", action: "Move to the next ribbon command", keys: win(["Tab"]) },
        {
          id: "ribbon-previous",
          action: "Move to the previous ribbon command",
          keys: win(["Shift", "Tab"]),
        },
        {
          id: "ribbon-tooltip",
          action: "Show the focused ribbon tooltip",
          keys: win(["Ctrl", "Shift", "F10"]),
        },
        {
          id: "toggle-ribbon",
          action: "Expand or collapse the ribbon",
          keys: combo(platforms, ["Ctrl", "F1"], ["Cmd", "Option", "R"]),
        },
        {
          id: "activate-command",
          action: "Activate the focused ribbon command",
          keys: win(["Space"]),
          note: "Enter is also documented.",
        },
      ],
    },
    {
      id: "navigation",
      title: "Cells, sheets, and workbooks",
      intro:
        "Move across a worksheet, jump to the data edge or a specific cell, switch sheets, and navigate screen-sized ranges.",
      shortcuts: [
        { id: "cell-up", action: "Move one cell up", keys: combo(platforms, ["Up"], ["Up"]) },
        {
          id: "cell-down",
          action: "Move one cell down",
          keys: combo(platforms, ["Down"], ["Down"]),
        },
        {
          id: "cell-left",
          action: "Move one cell left",
          keys: combo(platforms, ["Left"], ["Left"]),
        },
        {
          id: "cell-right",
          action: "Move one cell right",
          keys: combo(platforms, ["Right"], ["Right"]),
        },
        {
          id: "data-edge",
          action: "Move to the edge of the current data region",
          keys: combo(platforms, ["Ctrl", "Arrow"], ["Cmd", "Arrow"]),
        },
        {
          id: "worksheet-start",
          action: "Move to the beginning of the worksheet",
          keys: combo(platforms, ["Ctrl", "Home"], ["Ctrl", "Home"]),
        },
        {
          id: "last-cell",
          action: "Move to the last used cell",
          keys: combo(platforms, ["Ctrl", "End"], ["Ctrl", "End"]),
        },
        {
          id: "page-down",
          action: "Move one screen down",
          keys: combo(platforms, ["Page Down"], ["Page Down"]),
        },
        {
          id: "page-up",
          action: "Move one screen up",
          keys: combo(platforms, ["Page Up"], ["Page Up"]),
        },
        {
          id: "screen-right",
          action: "Move one screen right",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Page Down"],
            macos: ["Option", "Page Down"],
          }),
        },
        {
          id: "screen-left",
          action: "Move one screen left",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Page Up"],
            macos: ["Option", "Page Up"],
          }),
        },
        {
          id: "next-sheet",
          action: "Move to the next worksheet",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Page Down"],
            macos: ["Ctrl", "Page Down"],
          }),
          note: "Option+Right also moves to the next sheet on Mac.",
        },
        {
          id: "previous-sheet",
          action: "Move to the previous worksheet",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Page Up"],
            macos: ["Ctrl", "Page Up"],
          }),
          note: "Option+Left also moves to the previous sheet on Mac.",
        },
        {
          id: "next-cell",
          action: "Move right or between unlocked cells",
          keys: combo(platforms, ["Tab"], ["Tab"]),
        },
        {
          id: "previous-cell",
          action: "Move to the previous cell",
          keys: combo(platforms, ["Shift", "Tab"], ["Shift", "Tab"]),
        },
        {
          id: "validation-list",
          action: "Open a cell validation list",
          keys: combo(platforms, ["Alt", "Down"], ["Option", "Down"]),
        },
        {
          id: "goto",
          action: "Open the Go To dialog",
          keys: perPlatform(platforms, { windows: ["F5"], macos: ["Ctrl", "G"] }),
        },
        {
          id: "zoom-in",
          action: "Zoom in",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "="],
            macos: ["Ctrl", "Alt", "="],
          }),
        },
        {
          id: "zoom-out",
          action: "Zoom out",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "-"],
            macos: ["Ctrl", "Alt", "-"],
          }),
        },
      ],
    },
    {
      id: "selection-and-entry",
      title: "Selection and cell entry",
      intro:
        "Extend or add to selections, enter values across a range, insert line breaks, and cancel or complete a cell entry.",
      shortcuts: [
        {
          id: "select-row",
          action: "Select the entire row",
          keys: combo(platforms, ["Shift", "Space"], ["Shift", "Space"]),
        },
        {
          id: "select-column",
          action: "Select the entire column",
          keys: combo(platforms, ["Ctrl", "Space"], ["Ctrl", "Space"]),
        },
        {
          id: "extend-one-cell",
          action: "Extend the selection by one cell",
          keys: combo(platforms, ["Shift", "Arrow"], ["Shift", "Arrow"]),
        },
        {
          id: "extend-data-edge",
          action: "Extend the selection to the data edge",
          keys: combo(platforms, ["Ctrl", "Shift", "Arrow"], ["Ctrl", "Shift", "Arrow"]),
        },
        {
          id: "extend-mode",
          action: "Turn Extend mode on or off",
          keys: perPlatform(platforms, { windows: ["F8"], macos: ["F8"] }),
          note: "F8 also works on Mac.",
        },
        {
          id: "add-selection",
          action: "Add a non-adjacent range to the selection",
          keys: perPlatform(platforms, { windows: ["Shift", "F8"], macos: ["Shift", "F8"] }),
          note: "Shift+F8 also works on Mac.",
        },
        {
          id: "new-line-cell",
          action: "Insert a line break in the same cell",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Enter"],
            macos: ["Cmd", "Option", "Return"],
          }),
        },
        {
          id: "fill-range",
          action: "Fill the selected range with the current entry",
          keys: perPlatform(platforms, { windows: ["Ctrl", "Enter"], macos: ["Cmd", "Return"] }),
        },
        {
          id: "complete-up",
          action: "Complete entry and select the cell above",
          keys: combo(platforms, ["Shift", "Enter"], ["Shift", "Return"]),
        },
        { id: "edit-cell", action: "Edit the active cell", keys: combo(platforms, ["F2"], ["F2"]) },
        {
          id: "cancel-entry",
          action: "Cancel a cell or formula-bar entry",
          keys: combo(platforms, ["Esc"], ["Esc"]),
        },
        {
          id: "complete-entry",
          action: "Complete a cell entry",
          keys: combo(platforms, ["Enter"], ["Return"]),
        },
        {
          id: "select-current-region",
          action: "Select the current data region",
          keys: perPlatform(platforms, { windows: ["Ctrl", "Shift", "*"], macos: ["Cmd", "A"] }),
          note: "Press Cmd+A again to expand the selection.",
        },
        {
          id: "select-worksheet",
          action: "Select the entire worksheet",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Space"],
            macos: ["Cmd", "Shift", "Space"],
          }),
        },
      ],
    },
    {
      id: "formatting",
      title: "Formatting and cell commands",
      intro:
        "Format text and numbers, set borders, create tables, and reach the dialogs that change how a selection behaves.",
      shortcuts: [
        { id: "bold", action: "Toggle bold", keys: combo(platforms, ["Ctrl", "B"], ["Cmd", "B"]) },
        {
          id: "italic",
          action: "Toggle italic",
          keys: combo(platforms, ["Ctrl", "I"], ["Cmd", "I"]),
        },
        {
          id: "underline",
          action: "Toggle underline",
          keys: combo(platforms, ["Ctrl", "U"], ["Cmd", "U"]),
        },
        {
          id: "strikethrough",
          action: "Toggle strikethrough",
          keys: perPlatform(platforms, { windows: ["Ctrl", "5"], macos: ["Shift", "Cmd", "X"] }),
        },
        {
          id: "general-format",
          action: "Apply the General number format",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "~"],
            macos: ["Ctrl", "Shift", "~"],
          }),
        },
        {
          id: "currency-format",
          action: "Apply the Currency format",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "$"],
            macos: ["Ctrl", "Shift", "$"],
          }),
        },
        {
          id: "percent-format",
          action: "Apply the Percentage format",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "%"],
            macos: ["Ctrl", "Shift", "%"],
          }),
        },
        {
          id: "date-format",
          action: "Apply the Date format",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "#"],
            macos: ["Ctrl", "Shift", "#"],
          }),
        },
        {
          id: "time-format",
          action: "Apply the Time format",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "@"],
            macos: ["Ctrl", "Shift", "@"],
          }),
        },
        {
          id: "outline-border",
          action: "Apply an outline border",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "&"],
            macos: ["Cmd", "Option", "0"],
          }),
          note: "Cmd+Option+0 is the Mac binding.",
        },
        {
          id: "remove-outline-border",
          action: "Remove the outline border",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "_"],
            macos: ["Cmd", "Option", "-"],
          }),
          note: "Cmd+Option+- is the Mac binding.",
        },
        {
          id: "show-formulas",
          action: "Show values or formulas",
          keys: perPlatform(platforms, { windows: ["Ctrl", "`"], macos: ["Ctrl", "`"] }),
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
          id: "insert-cells",
          action: "Open the Insert Cells dialog",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "+"],
            macos: ["Ctrl", "Shift", "="],
          }),
          note: "On Mac, use Ctrl+Shift+=.",
        },
        {
          id: "delete-cells",
          action: "Open the Delete Cells dialog",
          keys: perPlatform(platforms, { windows: ["Ctrl", "-"], macos: ["Cmd", "-"] }),
        },
        {
          id: "insert-hyperlink",
          action: "Open Insert Hyperlink",
          keys: combo(platforms, ["Ctrl", "K"], ["Cmd", "K"]),
        },
        {
          id: "create-table",
          action: "Open Create Table",
          keys: combo(platforms, ["Ctrl", "T"], ["Cmd", "T"]),
        },
        {
          id: "quick-analysis",
          action: "Show Quick Analysis options",
          keys: win(["Ctrl", "Q"]),
          note: "There is no separate Mac shortcut for this command.",
        },
      ],
    },
    {
      id: "data-and-formulas",
      title: "Data, formulas, and refresh",
      intro:
        "Enter formulas, calculate workbooks, use Flash Fill, insert functions, refresh external data, and open the main Excel data tools.",
      shortcuts: [
        {
          id: "insert-date",
          action: "Enter the current date",
          keys: combo(platforms, ["Ctrl", ";"], ["Ctrl", ";"]),
        },
        {
          id: "insert-time",
          action: "Enter the current time",
          keys: perPlatform(platforms, { windows: ["Ctrl", "Shift", ";"], macos: ["Cmd", ";"] }),
        },
        {
          id: "autosum",
          action: "Insert an AutoSum formula",
          keys: perPlatform(platforms, { windows: ["Alt", "="], macos: ["Shift", "Cmd", "T"] }),
        },
        {
          id: "insert-function",
          action: "Open Insert Function or Formula Builder",
          keys: perPlatform(platforms, { windows: ["Shift", "F3"], macos: ["Shift", "F3"] }),
        },
        {
          id: "formula-bar",
          action: "Expand or collapse the formula bar",
          keys: combo(platforms, ["Ctrl", "Shift", "U"], ["Ctrl", "Shift", "U"]),
        },
        {
          id: "formula-help",
          action: "Show formula tooltips",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "P"],
            macos: ["Ctrl", "Option", "P"],
          }),
        },
        { id: "flash-fill", action: "Invoke Flash Fill", keys: win(["Ctrl", "E"]) },
        {
          id: "cycle-references",
          action: "Cycle absolute and relative references",
          keys: combo(platforms, ["F4"], ["F4"]),
        },
        {
          id: "calculate-all",
          action: "Calculate all open workbooks",
          keys: perPlatform(platforms, { windows: ["F9"], macos: ["Cmd", "="] }),
        },
        {
          id: "calculate-active",
          action: "Calculate the active worksheet",
          keys: combo(platforms, ["Shift", "F9"], ["Shift", "F9"]),
        },
        {
          id: "calculate-full",
          action: "Force a full calculation",
          keys: win(["Ctrl", "Alt", "F9"]),
        },
        {
          id: "insert-chart",
          action: "Create an embedded chart",
          keys: win(["Alt", "F1"]),
          note: "F11 creates a chart sheet.",
        },
        {
          id: "macro-dialog",
          action: "Open the Macro dialog",
          keys: perPlatform(platforms, { windows: ["Alt", "F8"], macos: ["Option", "F8"] }),
        },
        {
          id: "visual-basic",
          action: "Open the Visual Basic editor",
          keys: perPlatform(platforms, { windows: ["Alt", "F11"], macos: ["Option", "F11"] }),
        },
        {
          id: "power-query",
          action: "Open Power Query Editor",
          keys: perPlatform(platforms, { windows: ["Alt", "F12"], macos: ["Option", "F12"] }),
        },
        {
          id: "refresh-sheet",
          action: "Refresh data in the current worksheet",
          keys: win(["Ctrl", "F5"]),
        },
        {
          id: "refresh-all",
          action: "Refresh all workbook data",
          keys: win(["Ctrl", "Alt", "F5"]),
        },
        {
          id: "filter-toggle",
          action: "Add or remove filter buttons",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "L"],
            macos: ["Cmd", "Shift", "F"],
          }),
        },
        {
          id: "hide-rows",
          action: "Hide selected rows",
          keys: perPlatform(platforms, { windows: ["Ctrl", "9"], macos: ["Ctrl", "9"] }),
        },
        {
          id: "hide-columns",
          action: "Hide selected columns",
          keys: perPlatform(platforms, { windows: ["Ctrl", "0"], macos: ["Cmd", "0"] }),
        },
      ],
    },
    {
      id: "function-keys-and-copilot",
      title: "Function keys and Copilot",
      intro:
        "Use function keys for help, navigation, selection, spelling, calculation, and the Copilot pane in current Excel desktop releases.",
      shortcuts: [
        {
          id: "help",
          action: "Open Excel Help",
          keys: mac(["F1"]),
          note: "F1 is also the Windows binding.",
        },
        {
          id: "go-to-dialog",
          action: "Open Go To",
          keys: perPlatform(platforms, { windows: ["F5"], macos: ["F5"] }),
          note: "F5 is also documented for Mac.",
        },
        {
          id: "spelling",
          action: "Check spelling",
          keys: perPlatform(platforms, { windows: ["F7"], macos: ["F7"] }),
          note: "F7 is also documented for Mac.",
        },
        {
          id: "extend-selection",
          action: "Turn Extend mode on or off",
          keys: perPlatform(platforms, { windows: ["F8"], macos: ["F8"] }),
          note: "F8 is also documented for Mac.",
        },
        { id: "minimize-window", action: "Minimize the active window", keys: mac(["Ctrl", "F9"]) },
        {
          id: "maximize-window",
          action: "Maximize or restore the active window",
          keys: mac(["Ctrl", "F10"]),
        },
        {
          id: "open-copilot",
          action: "Open Copilot in Excel",
          keys: perPlatform(platforms, { windows: ["Alt", "C"], macos: ["Cmd", "Ctrl", "I"] }),
        },
        {
          id: "send-copilot",
          action: "Send a Copilot prompt",
          keys: perPlatform(platforms, { windows: ["Enter"], macos: ["Return"] }),
        },
        {
          id: "cancel-copilot",
          action: "Cancel a Copilot request",
          keys: combo(platforms, ["Esc"], ["Esc"]),
        },
        {
          id: "accept-copilot",
          action: "Accept Copilot changes",
          keys: perPlatform(platforms, { windows: ["Ctrl", "Enter"], macos: ["Cmd", "Return"] }),
        },
        {
          id: "copilot-mode",
          action: "Switch Copilot edit, chat, and plan mode",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "M"],
            macos: ["Cmd", "Shift", "M"],
          }),
        },
        {
          id: "copilot-response",
          action: "Navigate Copilot responses",
          keys: perPlatform(platforms, { windows: ["Alt", "C"], macos: ["Option", "C"] }),
        },
        {
          id: "copilot-files",
          action: "Confirm selected Copilot files",
          keys: perPlatform(platforms, { windows: ["Ctrl", "J"], macos: ["Cmd", "J"] }),
        },
        {
          id: "copilot-focus",
          action: "Move focus between the grid and Copilot",
          keys: perPlatform(platforms, { windows: ["F6"], macos: ["Shift", "F6"] }),
        },
      ],
    },
  ],
};

export default excel;
