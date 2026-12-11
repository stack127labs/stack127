import type { AppShortcuts, Shortcut, ShortcutKey } from "../types.ts";

const binding = (
  platform: "windows" | "macos" | "linux",
  keys: string[],
  alternatives?: string[][],
): ShortcutKey => ({ platform, keys, ...(alternatives ? { alternatives } : {}) });
const macKeys = (keys: string[]): string[] =>
  keys.map((value) => (value === "Ctrl" ? "Cmd" : value === "Alt" ? "Option" : value));
const common = (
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
    binding("macos", macKeys(keys), alternatives?.map(macKeys)),
    binding("linux", keys, alternatives),
  ],
  ...(note ? { note } : {}),
});
const same = (
  id: string,
  action: string,
  keys: string[],
  alternatives?: string[][],
  note?: string,
): Shortcut => ({
  id,
  action,
  keys: (["windows", "macos", "linux"] as const).map((platform) =>
    binding(platform, keys, alternatives),
  ),
  ...(note ? { note } : {}),
});

export const drawIoDiagramsNet: AppShortcuts = {
  slug: "draw-io-diagrams-net",
  name: "draw.io",
  category: "Diagramming",
  platforms: ["windows", "macos", "linux"],
  versionContext:
    "These are draw.io's documented defaults. On Mac, use Command for Control and Option for Alt; Linux has a separate redo shortcut.",
  sourceUrl: "https://app.diagrams.net/shortcuts.svg",
  sourceLabel: "draw.io printable keyboard shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "document-and-tools",
      title: "Document and tools",
      intro:
        "Document commands save, print, undo, redo, or cancel. Single letters insert the five published basic elements when focus is on the canvas.",
      shortcuts: [
        common(
          "save",
          "Save",
          ["Ctrl", "S"],
          [["Ctrl", "Shift", "S"]],
          "The Shift alternative opens Save As.",
        ),
        common("undo", "Undo", ["Ctrl", "Z"]),
        {
          id: "redo",
          action: "Redo",
          keys: [
            binding("windows", ["Ctrl", "Y"]),
            binding("macos", ["Cmd", "Shift", "Z"]),
            binding("linux", ["Ctrl", "Shift", "Z"]),
          ],
        },
        common("print", "Print", ["Ctrl", "P"]),
        common("grid", "Toggle the grid", ["Ctrl", "Shift", "G"]),
        common("connection-arrows", "Toggle connection arrows", ["Alt", "Shift", "A"]),
        same("ignore-handles", "Ignore handles under the pointer", ["Alt", "Hold"]),
        same("add-text", "Add text", ["A"]),
        same("add-note", "Add a note", ["S"]),
        same("add-rectangle", "Add a rectangle", ["D"]),
        same("add-ellipse", "Add an ellipse", ["F"]),
        same("add-line", "Add a line", ["C"]),
        same("freehand", "Toggle Freehand mode", ["X"]),
        common("context-menu", "Open the context menu", ["Ctrl"], [["Right click"]]),
        same(
          "cancel",
          "Cancel editing or the current action",
          ["Esc"],
          [
            ["Ctrl", "Esc"],
            ["Shift", "Esc"],
          ],
        ),
        common("open-drawio", "Open in draw.io", ["Ctrl", "Shift", "K"]),
      ],
    },
    {
      id: "canvas-and-view",
      title: "Canvas and view",
      intro:
        "Wheel commands scroll or zoom the canvas. Fit and zoom commands change only the viewport, while Space or right-drag pans it.",
      shortcuts: [
        same(
          "zoom-wheel",
          "Zoom the canvas with the mouse wheel",
          ["Alt", "Wheel"],
          [["Ctrl", "Shift", "Wheel"]],
        ),
        same("scroll-vertical", "Scroll the canvas vertically", ["Wheel"]),
        same("scroll-horizontal", "Scroll the canvas horizontally", ["Shift", "Wheel"]),
        same(
          "pan",
          "Pan the drawing canvas",
          ["Space", "Drag"],
          [
            ["Right click", "Drag"],
            ["Mouse wheel", "Drag"],
          ],
        ),
        common("create-space", "Create or remove space in the diagram", [
          "Alt",
          "Ctrl",
          "Shift",
          "Drag",
        ]),
        common("ignore-grid", "Move or resize while ignoring the grid", ["Alt", "Drag"]),
        same("home", "Go to the canvas home position", ["Home"]),
        same("refresh", "Refresh the canvas", ["Shift", "Home"]),
        same("reset-view", "Reset the view", ["End"]),
        same("fit-window", "Fit the diagram to the window", ["Enter"]),
        same("fit-page", "Fit one page", ["Home"]),
        common("fit-two-pages", "Fit two pages", ["Ctrl", "Shift", "H"]),
        common("custom-zoom", "Open custom zoom", ["Ctrl", "J"]),
        common("zoom-in", "Zoom in", ["Ctrl", "+"]),
        common("zoom-out", "Zoom out", ["Ctrl", "-"]),
        common("zoom-actual", "Reset zoom", ["Ctrl", "0"]),
        common("toggle-layers", "Toggle the Layers panel", ["Ctrl", "Shift", "L"]),
        common("toggle-outline", "Toggle the Outline panel", ["Ctrl", "Shift", "O"]),
        common("metadata", "Edit diagram metadata", ["Ctrl", "M"]),
        common("format-panel", "Toggle the Format panel", ["Ctrl", "Shift", "P"]),
        common("vertex-geometry", "Edit vertex geometry", ["Ctrl", "Shift", "M"]),
        common("tags", "Toggle Tags", ["Ctrl", "K"]),
        common("find-replace", "Find or replace", ["Ctrl", "F"]),
        common("toggle-shapes", "Toggle the Shapes panel", ["Ctrl", "Shift", "K"]),
      ],
    },
    {
      id: "selection-and-movement",
      title: "Selection and movement",
      intro:
        "Tab cycles selection; cursor keys move selected cells or pan when nothing is selected. Control and Shift change movement to resizing or page selection.",
      shortcuts: [
        same("select-next", "Select the next cell", ["Tab"]),
        same("select-previous", "Select the previous cell", ["Shift", "Tab"]),
        common("select-parent", "Select the parent", ["Alt", "Shift", "P"], [["Alt", "Tab"]]),
        common(
          "select-children",
          "Select children or siblings",
          ["Alt", "Shift", "X"],
          [
            ["Alt", "Shift", "C"],
            ["Alt", "Shift", "S"],
          ],
        ),
        same("selection-box", "Start a selection box or select intersecting shapes", [
          "Alt",
          "Drag",
        ]),
        common(
          "select-all-none",
          "Select all or deselect all",
          ["Ctrl", "A"],
          [["Ctrl", "Shift", "A"]],
        ),
        common(
          "select-types",
          "Select all vertices or all edges",
          ["Ctrl", "Shift", "I"],
          [["Ctrl", "Shift", "E"]],
        ),
        common(
          "toggle-selection",
          "Toggle a shape's selection state",
          ["Ctrl", "Click"],
          [
            ["Shift", "Click"],
            ["Ctrl", "Drag"],
            ["Shift", "Drag"],
          ],
        ),
        common("select-below", "Select the cell beneath the current cell", ["Alt", "Click"]),
        same("move-point", "Move a selected cell by one point or scroll", ["Arrow keys"]),
        same("move-grid", "Move a selected cell by one grid step or select a page", [
          "Shift",
          "Arrow keys",
        ]),
        common("resize-point", "Resize a selected cell by one point", ["Ctrl", "Arrow keys"]),
        common("resize-grid", "Resize a selected cell by one grid step", [
          "Ctrl",
          "Shift",
          "Arrow keys",
        ]),
        common("clone-connect", "Clone and connect in the arrow direction", [
          "Alt",
          "Shift",
          "Arrow keys",
        ]),
        common("scroll-page", "Scroll the page", ["Alt", "Arrow keys"]),
        common("previous-page", "Go to the previous page", ["Ctrl", "Shift", "Page Up"]),
        common("next-page", "Go to the next page", ["Ctrl", "Shift", "Page Down"]),
      ],
    },
    {
      id: "shapes-and-arrangement",
      title: "Shapes and arrangement",
      intro:
        "These commands act on selected cells. Rows that combine several closely related actions retain the exact alternatives grouped in the official one-page reference.",
      shortcuts: [
        common("cut", "Cut selected cells", ["Ctrl", "X"]),
        common("copy", "Copy selected cells", ["Ctrl", "C"]),
        common("copy-image", "Copy selected cells as an image", ["Ctrl", "Alt", "X"]),
        common("paste", "Paste", ["Ctrl", "V"]),
        common("paste-unformatted", "Paste unformatted text", ["Ctrl", "Shift", "V"]),
        common("group", "Group selected cells", ["Ctrl", "G"]),
        common("ungroup", "Ungroup selected cells", ["Ctrl", "Shift", "U"]),
        common("lock-link", "Lock, unlock, or edit a link", ["Ctrl", "L"], [["Alt", "Shift", "L"]]),
        common("duplicate", "Duplicate selected cells", ["Ctrl", "Enter"], [["D"]]),
        same("delete", "Delete selected cells", ["Backspace"], [["Delete"]]),
        common(
          "delete-related",
          "Delete selected cells with connections or labels",
          ["Ctrl", "Delete"],
          [["Shift", "Delete"]],
        ),
        common("rotate", "Turn or rotate selected cells 90 degrees clockwise", ["Ctrl", "R"]),
        same("proportional-resize", "Maintain proportions while resizing", ["Shift", "Resize"]),
        common("centered-resize", "Resize around the center", ["Ctrl", "Resize"]),
        common("collapse", "Collapse the selected container", ["Ctrl", "Home"]),
        common("expand", "Expand the selected container", ["Ctrl", "End"]),
        common(
          "enter-exit-group",
          "Enter or exit the selected group",
          ["Ctrl", "Shift", "End"],
          [["Ctrl", "Shift", "Home"]],
        ),
        common(
          "front-back",
          "Bring to front or send to back",
          ["Alt", "Ctrl", "Shift", "F"],
          [["Alt", "Ctrl", "Shift", "B"]],
        ),
        common(
          "forward-backward",
          "Bring forward or send backward",
          ["Ctrl", "Shift", "F"],
          [["Ctrl", "Shift", "B"]],
        ),
        common(
          "size-data",
          "Copy or paste size or data",
          ["Alt", "Shift", "F"],
          [
            ["Alt", "Shift", "V"],
            ["Alt", "Shift", "B"],
            ["Alt", "Shift", "E"],
          ],
        ),
        common(
          "waypoint-tooltip-note",
          "Clear waypoints or edit a tooltip or note",
          ["Alt", "Shift", "R"],
          [
            ["Alt", "Shift", "T"],
            ["Alt", "Shift", "N"],
          ],
        ),
        common("autosize", "Autosize selected cells", ["Ctrl", "Shift", "Y"]),
        common(
          "clone-swap-constrain",
          "Clone, swap, or constrain while dragging",
          ["Ctrl", "Drag"],
          [["Shift", "Drag"]],
        ),
        common("remote-move", "Move selected remote shapes and connectors", [
          "Shift",
          "Alt",
          "Drag",
        ]),
        common(
          "font-size",
          "Increase or decrease selected text size",
          ["Ctrl", "Shift", "Num +"],
          [["Ctrl", "Shift", "Num -"]],
        ),
        common("shape-size", "Increase or decrease the selected shape size", [
          "Ctrl",
          "Shift",
          "Arrow keys",
        ]),
        common("clear-waypoints", "Clear all extra connector waypoints", ["Alt", "Shift", "R"]),
      ],
    },
    {
      id: "labels-and-styles",
      title: "Labels and styles",
      intro:
        "Label commands require text editing or a selected cell. Style commands copy appearance without copying the underlying shape content.",
      shortcuts: [
        same(
          "label-new-line",
          "Insert a new line in a formatted label",
          ["Enter"],
          [["Shift", "Enter"]],
        ),
        same(
          "label-break-tab",
          "Insert a line break, tab, or indent in a label",
          ["Enter"],
          [["Tab"]],
        ),
        same("label-edit", "Start editing the selected cell's label", ["Enter"], [["F2"]]),
        common(
          "label-stop",
          "Stop editing the label",
          ["Ctrl", "Enter"],
          [["Shift", "Tab"], ["F2"], ["Esc"]],
        ),
        common("label-bold", "Toggle bold on selected label text", ["Ctrl", "B"]),
        common("label-italic", "Toggle italic on selected label text", ["Ctrl", "I"]),
        common("label-underline", "Toggle underline on selected label text", ["Ctrl", "U"]),
        common("label-super", "Apply superscript to selected label text", ["Ctrl", "."]),
        common("label-sub", "Apply subscript to selected label text", ["Ctrl", ","]),
        common("clear-default-style", "Clear the default style", ["Ctrl", "Shift", "R"]),
        common("edit-style", "Edit the selected shape or connector style", ["Ctrl", "E"]),
        common("set-default-style", "Set the selected cell's style as the default", [
          "Ctrl",
          "Shift",
          "D",
        ]),
        common("copy-style", "Copy style", ["Alt", "C"]),
        common("paste-style", "Paste style", ["Alt", "V"]),
      ],
    },
    {
      id: "libraries-and-connectors",
      title: "Shape libraries and connectors",
      intro:
        "These commands combine a modifier with clicking or dragging a library shape or connector endpoint. Mac uses Option where Windows and Linux use Alt.",
      shortcuts: [
        common(
          "library-overlap",
          "Disable replace and connect behavior on drop targets",
          ["Alt", "Drag"],
          [["Alt", "Shift", "Drag"]],
        ),
        common(
          "library-insert-connect",
          "Insert and connect the selected library item",
          ["Alt", "Click"],
          [
            ["Alt", "Shift", "Click"],
            ["Alt", "Ctrl", "Click"],
          ],
        ),
        same("library-replace", "Replace the selected shape with a library shape", [
          "Shift",
          "Click",
        ]),
        same("library-edge", "Connect a library shape to an unconnected selected edge", ["Click"]),
        common(
          "connector-target",
          "Ignore a shape or connect to a fixed point",
          ["Alt", "Connect"],
          [["Shift", "Connect"]],
        ),
        common("clone-shape", "Clone a shape", ["Ctrl", "Drag"]),
      ],
    },
    {
      id: "tables",
      title: "Table shapes",
      intro:
        "Table shortcuts require a selected row, column, cell, or entire table. Modifier-drag operations resize, duplicate, distribute, or overlay table contents.",
      shortcuts: [
        same("table-resize-border", "Resize a row or column border", ["Shift", "Drag"]),
        common("table-resize-all", "Resize all rows or columns equally", ["Ctrl", "Drag"]),
        common("table-distribute", "Distribute all rows or columns equally", [
          "Shift",
          "Ctrl",
          "Drag",
        ]),
        same("table-duplicate-row", "Duplicate the selected row", ["Enter"]),
        common("table-drag-copy", "Duplicate a selected row or column while moving it", [
          "Ctrl",
          "Drag",
        ]),
        common("table-duplicate", "Duplicate the entire selected table", ["Ctrl", "Enter"]),
        same("table-delete", "Delete the selected row or column", ["Delete"]),
        common("table-overlay", "Overlay a shape on a table cell", ["Alt", "Drag"]),
      ],
    },
  ],
};

export default drawIoDiagramsNet;
