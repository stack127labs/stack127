import type { AppShortcuts, Shortcut, ShortcutKey } from "../types.ts";

const binding = (
  platform: "windows" | "macos",
  keys: string[],
  alternatives?: string[][],
): ShortcutKey => ({
  platform,
  keys,
  ...(alternatives ? { alternatives } : {}),
});

const both = (
  id: string,
  action: string,
  keys: string[],
  alternatives?: string[][],
  note?: string,
): Shortcut => ({
  id,
  action,
  keys: [binding("windows", keys, alternatives), binding("macos", keys, alternatives)],
  ...(note ? { note } : {}),
});

const toMac = (keys: string[]) => keys.map((key) => (key === "Ctrl" ? "Cmd" : key));

/** Balsamiq's reference prints Ctrl and shows Cmd in its place on a Mac. */
const ctrl = (
  id: string,
  action: string,
  keys: string[],
  alternatives?: string[][],
  note?: string,
): Shortcut => ({
  id,
  action,
  keys: [
    binding("windows", keys, alternatives),
    binding("macos", toMac(keys), alternatives?.map(toMac)),
  ],
  ...(note ? { note } : {}),
});

const split = (
  id: string,
  action: string,
  windows: string[],
  macos: string[],
  windowsAlternatives?: string[][],
  macosAlternatives?: string[][],
): Shortcut => ({
  id,
  action,
  keys: [
    binding("windows", windows, windowsAlternatives),
    binding("macos", macos, macosAlternatives),
  ],
});

export const balsamiqWireframes: AppShortcuts = {
  slug: "balsamiq-wireframes",
  name: "Balsamiq Wireframes",
  category: "Wireframing",
  platforms: ["windows", "macos"],
  versionContext: "Control on Windows is Command on a Mac. Web support varies by browser and OS.",
  sourceUrl: "https://balsamiq.com/support/creating-and-editing/shortcuts/",
  sourceLabel: "Balsamiq Wireframes keyboard shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "select-and-transform",
      title: "Select, move, and resize",
      intro:
        "Modifier keys in this group are held while clicking, dragging, or resizing. Arrow-key amounts are one pixel normally and ten pixels with Shift.",
      shortcuts: [
        both("edit-text", "Edit the selected control's text", ["Enter"], [["F2"]]),
        both("add-selection", "Add a control to the selection", ["Shift", "Click"]),
        ctrl("toggle-selection", "Toggle a control in the selection", ["Ctrl", "Click"]),
        ctrl("select-all", "Select all controls", ["Ctrl", "A"]),
        ctrl("deselect-all", "Deselect all controls", ["Ctrl", "Shift", "A"]),
        both("ignore-control", "Ignore the control under the pointer while selecting", [
          "Alt",
          "Hold",
        ]),
        both("keep-ratio", "Keep the aspect ratio while resizing", ["Shift", "Resize"]),
        both("axis-drag", "Move only horizontally or vertically while dragging", ["Shift", "Drag"]),
        ctrl("disable-snapping", "Disable snapping while moving or resizing", ["Ctrl", "Drag"]),
        both("nudge", "Move the selection by one pixel", ["Arrow keys"]),
        both("nudge-ten", "Move the selection by ten pixels", ["Shift", "Arrow keys"]),
        ctrl("resize-one", "Resize the selection by one pixel", ["Ctrl", "Alt", "Arrow keys"]),
        ctrl("resize-ten", "Resize the selection by ten pixels", [
          "Ctrl",
          "Alt",
          "Shift",
          "Arrow keys",
        ]),
        ctrl("auto-size", "Restore the selection's automatic size", ["Ctrl", "Alt", "0"]),
        both("pan", "Pan the canvas", ["Space", "Drag"]),
        ctrl("grow", "Grow the selected control", ["Ctrl", "]"]),
        ctrl("shrink", "Shrink the selected control", ["Ctrl", "["]),
      ],
    },
    {
      id: "arrange-and-edit",
      title: "Arrange and edit controls",
      intro:
        "Layer commands change the selected control's stacking order. Paste in place retains the copied control's original canvas coordinates.",
      shortcuts: [
        ctrl("bring-front", "Bring the selection to the front", ["Ctrl", "Shift", "Up"]),
        ctrl("send-back", "Send the selection to the back", ["Ctrl", "Shift", "Down"]),
        ctrl("bring-forward", "Bring the selection forward one layer", ["Ctrl", "Up"]),
        ctrl("send-backward", "Send the selection backward one layer", ["Ctrl", "Down"]),
        both("drag-copy", "Duplicate while dragging", ["Alt", "Drag"]),
        ctrl("undo", "Undo", ["Ctrl", "Z"]),
        ctrl("redo", "Redo", ["Ctrl", "Y"], [["Ctrl", "Shift", "Z"]]),
        ctrl("cut", "Cut", ["Ctrl", "X"], [["Shift", "Delete"]]),
        ctrl("copy", "Copy", ["Ctrl", "C"], [["Ctrl", "Insert"]]),
        ctrl("paste", "Paste", ["Ctrl", "V"], [["Shift", "Insert"]]),
        ctrl("paste-place", "Paste in place", ["Ctrl", "Shift", "V"]),
        both("delete", "Delete the selection", ["Delete"], [["Backspace"]]),
        ctrl("duplicate", "Duplicate the selection", ["Ctrl", "D"]),
        ctrl("lock", "Lock the selection", ["Ctrl", "2"]),
        ctrl("unlock", "Unlock the selection", ["Ctrl", "3"]),
        ctrl("transform", "Transform the selected control", ["Ctrl", "Alt", "T"]),
        ctrl("find", "Find controls", ["Ctrl", "F"]),
        ctrl("find-next", "Find and replace", ["Ctrl", "Alt", "F"]),
      ],
    },
    {
      id: "group-and-align",
      title: "Group and align",
      intro: "Alignment number keys act on a multi-control selection.",
      shortcuts: [
        ctrl("group", "Group selected controls", ["Ctrl", "G"]),
        ctrl("ungroup", "Ungroup selected controls", ["Ctrl", "Shift", "G"]),
        ctrl("align-left", "Align selected controls left", ["Ctrl", "Alt", "1"]),
        ctrl("align-center", "Align selected controls horizontally", ["Ctrl", "Alt", "2"]),
        ctrl("align-right", "Align selected controls right", ["Ctrl", "Alt", "3"]),
        ctrl("align-top", "Align selected controls to the top", ["Ctrl", "Alt", "4"]),
        ctrl("align-middle", "Align selected controls vertically", ["Ctrl", "Alt", "5"]),
        ctrl("align-bottom", "Align selected controls to the bottom", ["Ctrl", "Alt", "6"]),
      ],
    },
    {
      id: "text-icons-and-drawing",
      title: "Text, icons, and drawing",
      intro:
        "Drawing letters create a control when held while dragging. Text-entry completion differs between single-line and multiline controls.",
      shortcuts: [
        both("icon-previous", "Select the previous icon", ["Left"]),
        both("icon-next", "Select the next icon", ["Right"]),
        both("icon-choose", "Choose the highlighted icon", ["Enter"]),
        both("icon-cancel", "Close the icon selector", ["Esc"]),
        ctrl("icon-smaller", "Make the icon smaller", ["Ctrl", "["]),
        ctrl("icon-larger", "Make the icon larger", ["Ctrl", "]"]),
        both("commit-single-line", "Finish editing a single-line control", ["Enter"]),
        ctrl("commit-multiline", "Finish editing a multiline control", ["Ctrl", "Enter"]),
        both("cancel-text", "Cancel text editing", ["Esc"]),
        both("quick-add", "Open Quick Add", ["/"], [["+"]]),
        both("quick-add-move", "Move through Quick Add results", ["Arrow keys"]),
        both("quick-add-close", "Close Quick Add", ["Esc"]),
        both("quick-add-insert", "Add a control at the pointer", ["Shift", "Enter"]),
        both("draw-rectangle", "Draw a rectangle", ["R", "Drag"]),
        both("draw-text", "Draw text", ["T", "Drag"]),
        both("draw-link", "Draw a link", ["Y", "Drag"]),
        both("draw-image", "Draw an image", ["I", "Drag"]),
        both("draw-icon", "Draw an icon", ["A", "Drag"]),
      ],
    },
    {
      id: "projects-and-boards",
      title: "Projects and boards",
      intro:
        "Project commands create, open, export, rename, or close files. Board navigation has different native Windows and macOS bindings.",
      shortcuts: [
        ctrl("new-board", "Create a new board", ["Ctrl", "N"]),
        ctrl("duplicate-board", "Duplicate the current board", ["Ctrl", "Shift", "N"]),
        ctrl("new-project", "Create a new project", ["Ctrl", "Alt", "N"]),
        ctrl("open-project", "Open a project", ["Ctrl", "O"]),
        ctrl("save-as", "Save the project as", ["Ctrl", "Shift", "S"]),
        ctrl("rename-board", "Rename the current board", ["F2"], [["Ctrl", "Alt", "R"]]),
        ctrl("close", "Close the current project or tab", ["Ctrl", "W"], [["Ctrl", "F4"]]),
        ctrl("export", "Export the project", ["Ctrl", "E"]),
        ctrl("export-pdf", "Export as PDF", ["Ctrl", "P"]),
        ctrl("export-png", "Export as PNG", ["Ctrl", "R"]),
        ctrl("snapshot", "Copy a bitmap to the clipboard", ["Ctrl", "Shift", "C"]),
        ctrl("quit", "Quit Balsamiq Wireframes", ["Ctrl", "Q"]),
        split(
          "next-board",
          "Go to the next board",
          ["Ctrl", "Tab"],
          ["Cmd", "Page Down"],
          undefined,
          [["Fn", "Cmd", "Down"]],
        ),
        split(
          "previous-board",
          "Go to the previous board",
          ["Ctrl", "Shift", "Tab"],
          ["Cmd", "Page Up"],
          undefined,
          [["Fn", "Cmd", "Up"]],
        ),
        split("first-board", "Go to the first board", ["Home"], ["Fn", "Shift", "Up"]),
        split("last-board", "Go to the last board", ["End"], ["Fn", "Shift", "Down"]),
      ],
    },
    {
      id: "views-and-presentation",
      title: "Views and presentation mode",
      intro:
        "Panel commands use Control/Command pairs. Single-key presentation commands work only after presentation mode is active.",
      shortcuts: [
        ctrl("ui-library", "Toggle the UI Library", ["Ctrl", "L"], [["Ctrl", "F1"]]),
        ctrl("comments-panel", "Toggle the Comments panel", ["Ctrl", "."]),
        ctrl("boards-panel", "Toggle the Boards panel", ["Ctrl", "J"]),
        ctrl("zoom-in", "Zoom in", ["Ctrl", "+"], [["Ctrl", "Scroll Up"]]),
        ctrl("zoom-out", "Zoom out", ["Ctrl", "-"], [["Ctrl", "Scroll Down"]]),
        ctrl("zoom-fit", "Zoom to fit", ["Ctrl", "0"], [["0"]]),
        ctrl("zoom-selection", "Zoom to the selection", ["Ctrl", "8"], [["8"]]),
        ctrl("zoom-width", "Zoom to board width", ["Ctrl", "9"], [["9"]]),
        ctrl("actual-size", "Use actual size", ["Ctrl", "1"], [["1"]]),
        ctrl("presentation", "Enter presentation mode", ["Ctrl", "Shift", "F"], [["F5"]]),
        both("presentation-exit", "Exit presentation mode", ["Esc"]),
        both("presentation-edit", "Edit the current board", ["E"]),
        both("presentation-symbols", "Show symbols", ["S"]),
        both("presentation-comments", "Show comments", ["J"]),
        both("presentation-notes", "Show notes", ["N"]),
        both("presentation-center", "Center the current board", ["C"]),
        both("presentation-links", "Show links", ["L"]),
        both("presentation-browser", "Open the browser", ["B"]),
        both("presentation-zoom", "Toggle zoom", ["Z"]),
        split(
          "presentation-next",
          "Go to the next board in presentation mode",
          ["Page Down"],
          ["Option", "Down"],
        ),
        split(
          "presentation-previous",
          "Go to the previous board in presentation mode",
          ["Page Up"],
          ["Option", "Up"],
        ),
        both("presentation-back", "Go back in presentation history", ["Left"]),
        both("presentation-forward", "Go forward in presentation history", ["Right"]),
      ],
    },
  ],
};

export default balsamiqWireframes;
