import { perPlatform } from "../build.ts";
import type { AppShortcuts, Shortcut } from "../types.ts";

const platforms = ["windows", "macos", "linux"] as const;

const all = (id: string, action: string, keys: string[], note?: string): Shortcut => ({
  id,
  action,
  keys: platforms.map((platform) => ({ platform, keys })),
  ...(note ? { note } : {}),
});

const pair = (
  id: string,
  action: string,
  windowsLinux: string[],
  macos: string[],
  note?: string,
): Shortcut => ({
  id,
  action,
  keys: perPlatform(platforms, { windows: windowsLinux, linux: windowsLinux, macos }),
  ...(note ? { note } : {}),
});

const windowsLinuxOnly = (id: string, action: string, keys: string[], note?: string): Shortcut => ({
  id,
  action,
  keys: perPlatform(platforms, { windows: keys, linux: keys }),
  ...(note ? { note } : {}),
});

export const matlab: AppShortcuts = {
  slug: "matlab",
  name: "MATLAB",
  category: "Developer tools",
  platforms: [...platforms],
  versionContext:
    "Keys can vary by MATLAB release and your OS keyboard settings. You can view or change them in Settings.",
  sourceUrl: "https://www.mathworks.com/help/matlab/matlab_prog/editor-keyboard-shortcuts.html",
  sourceLabel: "official MathWorks MATLAB Editor shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "editor-window",
      title: "Editor windows and files",
      intro: "Arrange the Editor, open files, save work, and move between documents.",
      shortcuts: [
        pair(
          "maximize-editor",
          "Maximize or restore the Editor",
          ["Ctrl", "Shift", "M"],
          ["Cmd", "Shift", "M"],
        ),
        all("undock-editor", "Undock the Editor", ["Ctrl", "Shift", "U"]),
        all("dock-editor", "Dock the Editor", ["Ctrl", "Shift", "D"]),
        pair(
          "activate-editor",
          "Activate the Editor",
          ["Ctrl", "Shift", "0"],
          ["Cmd", "Shift", "0"],
        ),
        pair("new-file", "Create a new file", ["Ctrl", "N"], ["Cmd", "N"]),
        pair("open-file", "Open a file", ["Ctrl", "O"], ["Cmd", "O"]),
        pair(
          "open-template",
          "Create a file from a template",
          ["Ctrl", "Shift", "T"],
          ["Cmd", "Shift", "T"],
        ),
        pair("save-file", "Save the current file", ["Ctrl", "S"], ["Cmd", "S"]),
        pair("save-as", "Save the current file as", ["Ctrl", "Shift", "S"], ["Cmd", "Shift", "S"]),
        pair("print", "Print the current file", ["Ctrl", "P"], ["Cmd", "P"]),
        pair("close-file", "Close the current file", ["Ctrl", "W"], ["Cmd", "W"]),
        pair(
          "reopen-file",
          "Reopen the most recently closed file",
          ["Ctrl", "Shift", "T"],
          ["Cmd", "Shift", "T"],
        ),
        pair("undo", "Undo the last edit", ["Ctrl", "Z"], ["Cmd", "Z"]),
        pair("redo", "Redo the last edit", ["Ctrl", "Y"], ["Cmd", "Shift", "Z"]),
      ],
    },
    {
      id: "navigation-and-find",
      title: "Navigation and search",
      intro: "Jump through code, bookmarks, search results, and the current file.",
      shortcuts: [
        pair("go-to-line", "Go to a line number", ["Ctrl", "G"], ["Cmd", "L"]),
        pair("toggle-bookmark", "Set or clear a bookmark", ["Ctrl", "F2"], ["Cmd", "F2"]),
        all("next-bookmark", "Go to the next bookmark", ["F2"]),
        all("previous-bookmark", "Go to the previous bookmark", ["Shift", "F2"]),
        pair("previous-location", "Go back", ["Alt", "Left"], ["Ctrl", "Minus"]),
        pair("next-location", "Go forward", ["Alt", "Right"], ["Ctrl", "Shift", "Minus"]),
        pair(
          "previous-paragraph",
          "Go to the previous variable instance",
          ["Alt", "Up"],
          ["Option", "Up"],
        ),
        pair(
          "next-paragraph",
          "Go to the next variable instance",
          ["Alt", "Down"],
          ["Option", "Down"],
        ),
        pair("find", "Find text", ["Ctrl", "F"], ["Cmd", "F"]),
        pair("find-next", "Find the next match", ["F3"], ["Cmd", "G"]),
        pair("find-previous", "Find the previous match", ["Shift", "F3"], ["Cmd", "Shift", "G"]),
        windowsLinuxOnly("match-case", "Toggle Match case in Find and Replace", ["Alt", "M"]),
        windowsLinuxOnly("match-whole-word", "Toggle Match whole word in Find and Replace", [
          "Alt",
          "W",
        ]),
        windowsLinuxOnly("search-regex", "Toggle regular expression search in Find and Replace", [
          "Alt",
          "X",
        ]),
        windowsLinuxOnly("find-in-selection", "Search within the selection", ["Alt", "S"]),
        pair("replace", "Find and replace", ["Ctrl", "H"], ["Cmd", "Option", "F"]),
        windowsLinuxOnly("replace-match", "Replace the current match", ["Alt", "R"]),
        windowsLinuxOnly("replace-all", "Replace all matches", ["Alt", "A"]),
        all("escape-find", "Close the Find or Replace bar", ["Esc"]),
        pair("find-selection", "Find the selected text", ["Ctrl", "F3"], ["Cmd", "E"]),
      ],
    },
    {
      id: "editing-and-formatting",
      title: "Editing and formatting",
      intro: "Format code, comment blocks, indent lines, and manage the Editor's live-code tools.",
      shortcuts: [
        pair("live-script-section", "Insert a line of text", ["Alt", "Enter"], ["Option", "Enter"]),
        pair(
          "live-editor-settings",
          "Apply Normal text format",
          ["Ctrl", "Alt", "T"],
          ["Ctrl", "Option", "T"],
        ),
        all("format-section-1", "Apply Heading 1 text format", ["Ctrl", "Shift", "1"]),
        all("format-section-2", "Apply Heading 2 text format", ["Ctrl", "Shift", "2"]),
        all("format-section-3", "Apply Heading 3 text format", ["Ctrl", "Shift", "3"]),
        pair(
          "live-code-layout",
          "Apply Title text format",
          ["Ctrl", "Alt", "L"],
          ["Ctrl", "Option", "L"],
        ),
        pair("bold", "Toggle bold text", ["Ctrl", "B"], ["Cmd", "B"]),
        pair("italic", "Toggle italic text", ["Ctrl", "I"], ["Cmd", "I"]),
        pair("underline", "Toggle underlined text", ["Ctrl", "U"], ["Cmd", "U"]),
        pair("comment-lines", "Comment selected lines", ["Ctrl", "R"], ["Cmd", "/"]),
        pair("block-comment", "Uncomment code", ["Ctrl", "Shift", "R"], ["Cmd", "Option", "/"]),
        pair("join-lines", "Wrap comments", ["Ctrl", "J"], ["Cmd", "Shift", "W"]),
        pair("toggle-indent", "Apply smart indentation", ["Ctrl", "I"], ["Cmd", "I"]),
        pair("indent-right", "Indent the selected lines right", ["Ctrl", "]"], ["Cmd", "]"]),
        pair("indent-left", "Indent the selected lines left", ["Ctrl", "["], ["Cmd", "["]),
        pair("clear-line", "Copy the current line", ["Ctrl", "L"], ["Cmd", "C"]),
        pair("delete-line", "Cut the current line", ["Ctrl", "X"], ["Cmd", "X"]),
        pair(
          "copy-line",
          "Duplicate the current line",
          ["Ctrl", "Shift", "C"],
          ["Cmd", "Shift", "C"],
        ),
        pair(
          "select-line",
          "Change the case of the selection",
          ["Ctrl", "Shift", "A"],
          ["Cmd", "Shift", "A"],
        ),
        pair(
          "fold-code",
          "Move focus between code and output",
          ["Ctrl", "Shift", "O"],
          ["Cmd", "Option", "O"],
        ),
        pair(
          "toggle-comment",
          "Open or expand a Code Analyzer message",
          ["Ctrl", "M"],
          ["Cmd", "M"],
        ),
      ],
    },
    {
      id: "sections-and-running",
      title: "Sections and running code",
      intro: "Run the current section or file and move through code sections from the keyboard.",
      shortcuts: [
        pair(
          "insert-section",
          "Insert a new code section",
          ["Ctrl", "Alt", "Enter"],
          ["Cmd", "Option", "Enter"],
        ),
        pair("run-section", "Run the current section", ["Ctrl", "Enter"], ["Cmd", "Enter"]),
        pair(
          "run-and-advance",
          "Run the current section and advance",
          ["Ctrl", "Shift", "Enter"],
          ["Cmd", "Shift", "Enter"],
        ),
        {
          id: "run-file",
          action: "Run the current file",
          keys: perPlatform(platforms, {
            windows: ["F5"],
            linux: ["F5"],
            macos: ["F5"],
          }).map((entry) =>
            entry.platform === "macos"
              ? { ...entry, alternatives: [["Cmd", "Option", "R"]] }
              : entry,
          ),
        },
        pair("pause-running-file", "Pause the running file", ["Ctrl", "F5"], ["Cmd", "F5"]),
        pair(
          "run-selection",
          "Set or clear a breakpoint at the current line",
          ["F12"],
          ["Cmd", "\\"],
        ),
        {
          id: "run-next-line",
          action: "Step",
          keys: perPlatform(platforms, { windows: ["F10"], linux: ["F10"], macos: ["F10"] }).map(
            (entry) =>
              entry.platform === "macos"
                ? { ...entry, alternatives: [["Cmd", "Shift", "O"]] }
                : entry,
          ),
        },
        {
          id: "run-next-section",
          action: "Step in",
          keys: perPlatform(platforms, { windows: ["F11"], linux: ["F11"], macos: ["F11"] }).map(
            (entry) =>
              entry.platform === "macos"
                ? { ...entry, alternatives: [["Cmd", "Shift", "I"]] }
                : entry,
          ),
        },
        {
          id: "step-out",
          action: "Step out",
          keys: perPlatform(platforms, {
            windows: ["Shift", "F11"],
            linux: ["Shift", "F11"],
            macos: ["Shift", "F11"],
          }).map((entry) =>
            entry.platform === "macos"
              ? { ...entry, alternatives: [["Cmd", "Shift", "U"]] }
              : entry,
          ),
        },
        all("stop-running", "Quit execution", ["Shift", "F5"]),
        pair("section-up", "Move to the previous section", ["Ctrl", "Up"], ["Cmd", "Up"]),
        pair("section-down", "Move to the next section", ["Ctrl", "Down"], ["Cmd", "Down"]),
      ],
    },
    {
      id: "view-and-desktop",
      title: "View and desktop focus",
      intro:
        "Change the Editor view, fold code, check spelling, and move focus around the MATLAB desktop.",
      shortcuts: [
        pair(
          "toggle-full-screen",
          "Toggle full-screen Editor mode",
          ["Ctrl", "F11"],
          ["Cmd", "F11"],
        ),
        all("expand-current-fold", "Expand the current fold", ["Ctrl", "Shift", "."]),
        all("collapse-current-fold", "Collapse the current fold", ["Ctrl", "."]),
        all("expand-all-folds", "Expand all folds", ["Ctrl", "Shift", ","]),
        all("collapse-all-folds", "Collapse all folds", ["Ctrl", ","]),
        pair("zoom-reset", "Reset the Editor zoom", ["Ctrl", "Alt", "0"], ["Cmd", "Option", "0"]),
        pair("spell-next", "Find the next spelling issue", ["Alt", "F7"], ["Option", "F7"]),
        pair(
          "spell-previous",
          "Find the previous spelling issue",
          ["Alt", "Shift", "F7"],
          ["Option", "Shift", "F7"],
        ),
        pair("next-desktop-group", "Move to the next desktop group", ["Ctrl", "F6"], ["Cmd", "F6"]),
        pair(
          "previous-desktop-group",
          "Move to the previous desktop group",
          ["Ctrl", "Shift", "F6"],
          ["Cmd", "Shift", "F6"],
        ),
        all("next-control", "Move focus to the next control", ["Tab"]),
        pair(
          "search-desktop",
          "Search the MATLAB desktop",
          ["Ctrl", "Shift", "Space"],
          ["Cmd", "Shift", "Space"],
        ),
        pair("preferences", "Open MATLAB Settings", ["Ctrl", ","], ["Cmd", ","]),
        {
          id: "interrupt",
          action: "Interrupt execution",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "C"],
            linux: ["Ctrl", "C"],
          }).map((entry) =>
            entry.platform === "windows" ? { ...entry, alternatives: [["Ctrl", "Break"]] } : entry,
          ),
        },
        {
          id: "interrupt-macos",
          action: "Interrupt execution",
          keys: [{ platform: "macos", keys: ["Cmd", "."] }],
        },
      ],
    },
  ],
};

export default matlab;
