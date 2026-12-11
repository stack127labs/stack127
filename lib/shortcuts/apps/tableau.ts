import { combo, perPlatform } from "../build.ts";
import type { AppShortcuts } from "../types.ts";

const platforms = ["windows", "macos"] as const;

export const tableau: AppShortcuts = {
  slug: "tableau",
  name: "Tableau",
  category: "Analytics",
  platforms: [...platforms],
  versionContext: "Tableau Desktop. Tableau Server, Cloud, and Prep have their own shortcuts.",
  sourceUrl: "https://help.tableau.com/current/pro/desktop/en-us/shortcut.htm",
  sourceLabel: "official Tableau Desktop keyboard shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "workbooks",
      title: "Workbooks and windows",
      intro:
        "Workbook shortcuts create, open, save, print, close, and move between Tableau Desktop workbooks and worksheets.",
      shortcuts: [
        {
          id: "new-workbook",
          action: "Create a new workbook",
          keys: combo(platforms, ["Ctrl", "N"], ["Cmd", "N"]),
        },
        {
          id: "new-worksheet",
          action: "Create a new worksheet",
          keys: perPlatform(platforms, { windows: ["Ctrl", "M"], macos: ["Cmd", "T"] }),
        },
        {
          id: "open-workbook",
          action: "Open a workbook",
          keys: combo(platforms, ["Ctrl", "O"], ["Cmd", "O"]),
        },
        {
          id: "save-workbook",
          action: "Save a workbook",
          keys: combo(platforms, ["Ctrl", "S"], ["Cmd", "S"]),
        },
        {
          id: "save-public",
          action: "Save a workbook to Tableau Public",
          keys: combo(platforms, ["Ctrl", "Shift", "S"], ["Cmd", "Shift", "S"]),
        },
        {
          id: "close-workbook",
          action: "Close the workbook",
          keys: perPlatform(platforms, { windows: ["Alt", "F4"], macos: ["Cmd", "W"] }),
        },
        { id: "print", action: "Print", keys: combo(platforms, ["Ctrl", "P"], ["Cmd", "P"]) },
        {
          id: "cycle-sheets",
          action: "Cycle through worksheets",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Tab"],
            macos: ["Shift", "Cmd", "]"],
          }).map((entry) =>
            entry.platform === "windows" ? { ...entry, alternatives: [["Ctrl", "F6"]] } : entry,
          ),
        },
        {
          id: "previous-sheet",
          action: "Go to the previous worksheet",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Tab"],
            macos: ["Shift", "Cmd", "["],
          }).map((entry) =>
            entry.platform === "windows"
              ? { ...entry, alternatives: [["Ctrl", "Shift", "F6"]] }
              : entry,
          ),
        },
        {
          id: "presentation",
          action: "Turn Presentation Mode on or off",
          keys: perPlatform(platforms, { windows: ["F7"], macos: ["Option", "Return"] }).map(
            (entry) =>
              entry.platform === "windows" ? { ...entry, alternatives: [["Ctrl", "H"]] } : entry,
          ),
        },
        {
          id: "fullscreen",
          action: "Toggle full screen",
          keys: perPlatform(platforms, { macos: ["Ctrl", "Cmd", "F"] }),
        },
        {
          id: "help",
          action: "Open Help",
          keys: perPlatform(platforms, { windows: ["F1"], macos: ["Ctrl", "Cmd", "?"] }),
        },
      ],
    },
    {
      id: "authoring",
      title: "Authoring and data",
      intro:
        "Authoring shortcuts find fields, refresh data, open Show Me, update views, swap rows and columns, and clear the worksheet.",
      shortcuts: [
        {
          id: "describe",
          action: "Describe the sheet",
          keys: combo(platforms, ["Ctrl", "E"], ["Cmd", "E"]),
        },
        {
          id: "find",
          action: "Find in the Data pane",
          keys: combo(platforms, ["Ctrl", "F"], ["Cmd", "F"]),
        },
        {
          id: "refresh",
          action: "Refresh the data source",
          keys: perPlatform(platforms, { windows: ["F5"], macos: ["Cmd", "R"] }),
        },
        {
          id: "run-updates",
          action: "Run data updates on a view",
          keys: perPlatform(platforms, { windows: ["F9"], macos: ["Shift", "Cmd", "0"] }),
        },
        {
          id: "automatic-updates",
          action: "Turn automatic data updates on or off",
          keys: perPlatform(platforms, { windows: ["F10"], macos: ["Option", "Cmd", "0"] }),
        },
        {
          id: "show-me",
          action: "Open Show Me",
          keys: perPlatform(platforms, { windows: ["Ctrl", "1"], macos: ["Cmd", "1"] }).map(
            (entry) =>
              entry.platform === "windows"
                ? { ...entry, alternatives: [["Ctrl", "Shift", "1"]] }
                : entry,
          ),
        },
        {
          id: "model",
          action: "Open the data model",
          keys: combo(platforms, ["Ctrl", "Shift", "I"], ["Cmd", "Shift", "I"]),
        },
        {
          id: "swap",
          action: "Swap rows and columns",
          keys: perPlatform(platforms, { windows: ["Ctrl", "W"], macos: ["Ctrl", "Cmd", "W"] }),
        },
        {
          id: "grid",
          action: "Turn the dashboard grid on or off",
          keys: perPlatform(platforms, { windows: ["G"], macos: ["G"] }),
        },
        {
          id: "dashboard-layout",
          action: "Switch between the Dashboard and Layout tabs",
          keys: perPlatform(platforms, { windows: ["T"], macos: ["T"] }),
        },
        { id: "undo", action: "Undo", keys: combo(platforms, ["Ctrl", "Z"], ["Cmd", "Z"]) },
        {
          id: "redo",
          action: "Redo",
          keys: perPlatform(platforms, { windows: ["Ctrl", "Y"], macos: ["Cmd", "Shift", "Z"] }),
        },
        {
          id: "clear",
          action: "Clear the current worksheet",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Shift", "Backspace"],
            macos: ["Option", "Shift", "Delete"],
          }),
        },
      ],
    },
    {
      id: "selection-and-marks",
      title: "Selection and marks",
      intro:
        "Selection and mark shortcuts select worksheet content and activate the common mark tools used to inspect and annotate a view.",
      shortcuts: [
        {
          id: "select-all",
          action: "Select all data",
          keys: combo(platforms, ["Ctrl", "A"], ["Cmd", "A"]),
        },
        {
          id: "escape",
          action: "Clear the mark selection",
          keys: perPlatform(platforms, { windows: ["Esc"], macos: ["Esc"] }),
        },
        {
          id: "pages-next",
          action: "Skip forward one page",
          keys: perPlatform(platforms, { windows: ["Ctrl", "."], macos: ["Cmd", "."] }),
        },
        {
          id: "pages-previous",
          action: "Skip backward one page",
          keys: perPlatform(platforms, { windows: ["Ctrl", ","], macos: ["Cmd", ","] }),
        },
        {
          id: "mark-label",
          action: "Use the rectangular selection tool",
          keys: perPlatform(platforms, { windows: ["A"], macos: ["A"] }),
        },
        {
          id: "mark-detail",
          action: "Use the lasso selection tool",
          keys: perPlatform(platforms, { windows: ["D"], macos: ["D"] }),
        },
        {
          id: "mark-size",
          action: "Use the radial selection tool",
          keys: perPlatform(platforms, { windows: ["S"], macos: ["S"] }),
        },
      ],
    },
  ],
};

export default tableau;
