import type { AppShortcuts, Shortcut } from "../types.ts";

type Row = [
  id: string,
  action: string,
  windows: string[][] | null,
  macos?: string[][] | null,
  note?: string,
];

const rows = (items: Row[]): Shortcut[] =>
  items.map(([id, action, windows, macos = windows, note]) => ({
    id,
    action,
    keys: [
      ...(windows
        ? [
            {
              platform: "windows" as const,
              keys: windows[0],
              ...(windows.length > 1 ? { alternatives: windows.slice(1) } : {}),
            },
          ]
        : []),
      ...(macos !== null && (macos ?? windows)
        ? [
            {
              platform: "macos" as const,
              keys: (macos ?? windows)![0],
              ...((macos ?? windows)!.length > 1
                ? { alternatives: (macos ?? windows)!.slice(1) }
                : {}),
            },
          ]
        : []),
    ],
    ...(note ? { note } : {}),
  }));

export const adobeXd: AppShortcuts = {
  slug: "adobe-xd",
  name: "Adobe XD",
  category: "Interface design and prototyping",
  platforms: ["windows", "macos"],
  versionContext:
    "Adobe XD desktop defaults for Windows and macOS. XD is in maintenance mode, with no new features. Mouse, trackpad, and touch gestures are not listed.",
  sourceUrl: "https://helpx.adobe.com/xd/desktop/introduction/keyboard-shortcuts.html",
  sourceLabel: "Adobe XD keyboard shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "files-and-editing",
      title: "Files and editing",
      intro:
        "These application commands manage documents, clipboard actions, imports, and exports. Third-party export has no Windows shortcut.",
      shortcuts: rows([
        ["quit", "Quit Adobe XD", [["Alt", "F4"]], [["Cmd", "Q"]]],
        ["undo", "Undo", [["Ctrl", "Z"]], [["Cmd", "Z"]]],
        ["redo", "Redo", [["Ctrl", "Shift", "Z"]], [["Shift", "Cmd", "Z"]]],
        ["cut", "Cut", [["Ctrl", "X"]], [["Cmd", "X"]]],
        ["copy", "Copy", [["Ctrl", "C"]], [["Cmd", "C"]]],
        ["paste", "Paste", [["Ctrl", "V"]], [["Cmd", "V"]]],
        [
          "paste-appearance",
          "Paste Appearance in Design mode or Interaction in Prototype mode",
          [["Ctrl", "Alt", "V"]],
          [["Cmd", "Option", "V"]],
        ],
        ["duplicate", "Duplicate", [["Ctrl", "D"]], [["Cmd", "D"]]],
        ["delete", "Delete", [["Delete"]], [["Backspace"]]],
        ["select-all", "Select all", [["Ctrl", "A"]], [["Cmd", "A"]]],
        ["deselect-all", "Deselect all", [["Ctrl", "Shift", "A"]], [["Shift", "Cmd", "A"]]],
        ["new", "Create a new document", [["Ctrl", "N"]], [["Cmd", "N"]]],
        ["open", "Open a document", [["Ctrl", "Shift", "O"]], [["Cmd", "Shift", "O"]]],
        ["close", "Close the document", [["Alt", "F4"]], [["Cmd", "W"]]],
        ["save", "Save", [["Ctrl", "S"]], [["Cmd", "S"]]],
        ["save-as", "Save as", [["Ctrl", "Shift", "S"]], [["Shift", "Cmd", "S"]]],
        [
          "save-local",
          "Save as a local document",
          [["Shift", "Ctrl", "Alt", "S"]],
          [["Option", "Shift", "Cmd", "S"]],
        ],
        ["export-batch", "Export a batch", [["Ctrl", "Shift", "E"]], [["Shift", "Cmd", "E"]]],
        ["export-selected", "Export the selection", [["Ctrl", "E"]], [["Cmd", "E"]]],
        [
          "export-integrated-app",
          "Export to an installed third-party integration",
          null,
          [["Option", "Cmd", "E"]],
        ],
        ["import", "Import", [["Ctrl", "Shift", "I"]], [["Shift", "Cmd", "I"]]],
      ]),
    },
    {
      id: "tools-and-paths",
      title: "Tools and vector paths",
      intro:
        "Single letters select drawing tools. Path operations combine or convert the current vector selection.",
      shortcuts: rows([
        ["select-tool", "Activate Select", [["V"]]],
        ["rectangle-tool", "Activate Rectangle", [["R"]]],
        ["ellipse-tool", "Activate Ellipse", [["E"]]],
        ["polygon-tool", "Activate Polygon", [["Y"]]],
        ["line-tool", "Activate Line", [["L"]]],
        ["pen-tool", "Activate Pen", [["P"]]],
        ["text-tool", "Activate Text", [["T"]]],
        ["artboard-tool", "Activate Artboard", [["A"]]],
        ["zoom-tool", "Enter Zoom mode", [["Z"]]],
        ["eyedropper", "Activate Eyedropper", [["I"]]],
        ["convert-point", "Convert a path point", [["Double-click"]]],
        ["asymmetric-point", "Create an asymmetric control point", [["Alt"]], [["Option"]]],
        ["snap-control-angle", "Snap a control-point angle", [["Shift"]]],
        ["snap-anchor-angle", "Snap an anchor-point angle", [["Shift"]]],
        ["boolean-add", "Add shapes", [["Ctrl", "Alt", "U"]], [["Option", "Cmd", "U"]]],
        ["boolean-subtract", "Subtract shapes", [["Ctrl", "Alt", "S"]], [["Option", "Cmd", "S"]]],
        ["boolean-intersect", "Intersect shapes", [["Ctrl", "Alt", "I"]], [["Option", "Cmd", "I"]]],
        ["boolean-exclude", "Exclude overlap", [["Ctrl", "Alt", "X"]], [["Option", "Cmd", "X"]]],
        ["convert-path", "Convert the selection to a path", [["Ctrl", "8"]], [["Cmd", "8"]]],
        ["edit-vector", "Start editing the selected vector", [["Enter"]]],
        ["stop-vector-edit", "Stop editing the selected vector", [["Esc"]]],
        [
          "disconnect-handle",
          "Disconnect a control-point handle",
          [["Alt", "Drag"]],
          [["Option", "Drag"]],
        ],
      ]),
    },
    {
      id: "layers-and-artboards",
      title: "Layers, components, and artboards",
      intro:
        "These commands change the layer hierarchy, component state, repeat grids, guides, and selected object geometry.",
      shortcuts: rows([
        ["group", "Group layers", [["Ctrl", "G"]], [["Cmd", "G"]]],
        ["ungroup", "Ungroup layers", [["Ctrl", "Shift", "G"]], [["Shift", "Cmd", "G"]]],
        ["make-component", "Make a component", [["Ctrl", "K"]], [["Cmd", "K"]]],
        [
          "edit-main-component",
          "Edit the main component",
          [["Shift", "Ctrl", "K"]],
          [["Shift", "Cmd", "K"]],
        ],
        [
          "previous-instance",
          "Return to the previous component instance",
          [["Shift", "Alt", "K"]],
          [["Shift", "Option", "K"]],
        ],
        ["lock-layer", "Lock or unlock a layer", [["Ctrl", "L"]], [["Cmd", "L"]]],
        ["hide-layer", "Hide or show a layer", [["Ctrl", ","]], [["Cmd", ","]]],
        ["mask-shape", "Mask with a shape", [["Shift", "Ctrl", "M"]], [["Shift", "Cmd", "M"]]],
        ["repeat-grid", "Make a repeat grid", [["Ctrl", "R"]], [["Cmd", "R"]]],
        [
          "direct-select",
          "Directly select a layer inside a group or component",
          [["Ctrl", "Click"]],
          [["Cmd", "Click"]],
        ],
        ["opacity", "Set layer opacity to 10% through 100%", [["1-9", "or", "0"]]],
        ["show-guides", "Show or hide artboard guides", [["Ctrl", ";"]], [["Cmd", ";"]]],
        ["lock-guides", "Lock artboard guides", [["Shift", "Ctrl", ";"]], [["Shift", "Cmd", ";"]]],
        ["move-ten", "Move an element by 10 pixels", [["Shift", "Arrow keys"]]],
        [
          "resize-one",
          "Resize an element by 1 pixel",
          [["Alt", "Arrow keys"]],
          [["Cmd", "Arrow keys"]],
        ],
        [
          "resize-ten",
          "Resize an element by 10 pixels",
          [["Alt", "Shift", "Arrow keys"]],
          [["Cmd", "Shift", "Arrow keys"]],
        ],
        ["mirror-padding", "Mirror padding on opposing sides", [["Alt", "S"]], [["Option", "S"]]],
        ["edit-all-padding", "Edit padding on all sides", [["Shift", "S"]]],
        [
          "horizontal-scroll-group",
          "Create a horizontal scroll group",
          [["Shift", "Alt", "H"]],
          [["Shift", "Cmd", "H"]],
        ],
        [
          "vertical-scroll-group",
          "Create a vertical scroll group",
          [["Shift", "Alt", "V"]],
          [["Shift", "Cmd", "V"]],
        ],
        [
          "both-scroll-group",
          "Create a horizontal and vertical scroll group",
          [["Shift", "Alt", "D"]],
          [["Shift", "Cmd", "D"]],
        ],
        [
          "add-color-assets",
          "Add the selected color to Assets",
          [["Shift", "Ctrl", "C"]],
          [["Shift", "Cmd", "C"]],
        ],
        [
          "rename-layers",
          "Rename selected layers",
          [["Ctrl", "Alt", "R"]],
          [["Cmd", "Option", "R"]],
        ],
      ]),
    },
    {
      id: "operation-modifiers",
      title: "Operation modifiers",
      intro:
        "Hold these keys while drawing, rotating, editing text, or selecting paths; the active operation determines the result.",
      shortcuts: rows([
        ["from-center", "Transform from the center", [["Alt"]], [["Option"]]],
        ["constrain-operation", "Constrain the active operation", [["Shift"]]],
        ["edit-text", "Edit the selected text object", [["Enter"]]],
        ["constrain-rotation", "Constrain rotation to 15-degree increments", [["Shift"]]],
        ["constrain-line-rotation", "Constrain line rotation to 45-degree increments", [["Shift"]]],
        [
          "constrain-from-center",
          "Constrain an operation from the center",
          [["Shift", "Alt"]],
          [["Shift", "Option"]],
        ],
        ["direct-select-modifier", "Temporarily direct-select", [["Ctrl"]], [["Cmd"]]],
      ]),
    },
    {
      id: "align-arrange-text",
      title: "Align, arrange, distribute, and text",
      intro:
        "Alignment differs substantially between platforms, while arrange and text formatting follow the usual Control or Command pattern.",
      shortcuts: rows([
        ["align-left", "Align left", [["Ctrl", "Shift", "Left"]], [["Control", "Cmd", "Left"]]],
        ["align-center", "Align horizontal centers", [["Shift", "C"]], [["Control", "Cmd", "C"]]],
        ["align-right", "Align right", [["Ctrl", "Shift", "Right"]], [["Control", "Cmd", "Right"]]],
        ["align-top", "Align top", [["Ctrl", "Shift", "Up"]], [["Control", "Cmd", "Up"]]],
        ["align-middle", "Align vertical centers", [["Shift", "M"]], [["Control", "Cmd", "M"]]],
        ["align-bottom", "Align bottom", [["Ctrl", "Shift", "Down"]], [["Control", "Cmd", "Down"]]],
        ["front", "Bring to front", [["Shift", "Ctrl", "]"]], [["Shift", "Cmd", "]"]]],
        ["forward", "Bring forward", [["Ctrl", "]"]], [["Cmd", "]"]]],
        ["backward", "Send backward", [["Ctrl", "["]], [["Cmd", "["]]],
        ["back", "Send to back", [["Shift", "Ctrl", "["]], [["Shift", "Cmd", "["]]],
        [
          "distribute-horizontal",
          "Distribute horizontally",
          [["Ctrl", "Shift", "H"]],
          [["Control", "Cmd", "H"]],
        ],
        [
          "distribute-vertical",
          "Distribute vertically",
          [["Ctrl", "Shift", "V"]],
          [["Control", "Cmd", "V"]],
        ],
        ["bold", "Apply bold", [["Ctrl", "B"]], [["Cmd", "B"]]],
        ["italic", "Apply italic", [["Ctrl", "I"]], [["Cmd", "I"]]],
        ["underline", "Apply underline", [["Ctrl", "U"]], [["Cmd", "U"]]],
        ["font-larger", "Increase font size", [["Ctrl", "Shift", ">"]], [["Shift", "Cmd", ">"]]],
        ["font-smaller", "Decrease font size", [["Ctrl", "Shift", "<"]], [["Shift", "Cmd", "<"]]],
      ]),
    },
    {
      id: "interface-and-view",
      title: "Interface and view",
      intro:
        "View commands switch XD modes, zoom the canvas, open panels, and adjust numeric fields. Full screen and window switching work only on macOS.",
      shortcuts: rows([
        ["design-mode", "Switch to Design mode", [["Alt", "1"]], [["Option", "1"]]],
        ["prototype-mode", "Switch to Prototype mode", [["Alt", "2"]], [["Option", "2"]]],
        ["share-mode", "Switch to Share mode", [["Alt", "3"]], [["Option", "3"]]],
        ["zoom-in", "Zoom in", [["Ctrl", "+"]], [["Cmd", "+"]]],
        ["zoom-out", "Zoom out", [["Ctrl", "-"]], [["Cmd", "-"]]],
        ["zoom-selection", "Zoom to the selection", [["Ctrl", "3"]], [["Cmd", "3"]]],
        ["zoom-fit", "Zoom to fit", [["Ctrl", "0"]], [["Cmd", "0"]]],
        ["zoom-100", "Zoom to 100%", [["Ctrl", "1"]], [["Cmd", "1"]]],
        ["zoom-200", "Zoom to 200%", [["Ctrl", "2"]], [["Cmd", "2"]]],
        ["pan", "Temporarily pan the canvas", [["Space"]]],
        ["assets-panel", "Open Assets", [["Ctrl", "Shift", "Y"]], [["Shift", "Cmd", "Y"]]],
        ["layers-panel", "Open Layers", [["Ctrl", "Y"]], [["Cmd", "Y"]]],
        ["layout-grid", "Show the layout grid", [["Shift", "Ctrl", "'"]], [["Shift", "Cmd", "'"]]],
        ["square-grid", "Show the square grid", [["Ctrl", "'"]], [["Cmd", "'"]]],
        ["full-screen", "Toggle full-screen mode", null, [["Control", "Cmd", "F"]]],
        ["switch-windows", "Switch between open XD documents", null, [["Cmd", "~"]]],
        ["maximize-window", "Maximize the XD window", [["Windows", "Up"]], null],
        ["minimize-window", "Minimize the XD window", [["Windows", "Down"]], [["Cmd", "M"]]],
        ["switch-design-prototype", "Switch between Design and Prototype modes", [["Ctrl", "Tab"]]],
        ["value-one", "Increase or decrease a field value by 1", [["Up"], ["Down"]]],
        [
          "value-ten",
          "Increase or decrease a field value by 10",
          [
            ["Shift", "Up"],
            ["Shift", "Down"],
          ],
        ],
      ]),
    },
    {
      id: "preview-and-prototyping",
      title: "Preview, specs, and prototyping",
      intro:
        "These bindings apply in the desktop preview, shared prototype, or Design Specs view. Preview recording is available only on macOS.",
      shortcuts: rows([
        ["preview", "Open Preview", [["Ctrl", "Enter"]], [["Cmd", "Enter"]]],
        ["measure", "Show measurements for the selection", [["Alt"]], [["Option"]]],
        [
          "relative-measure",
          "Measure within the selected group",
          [["Ctrl", "Alt"]],
          [["Option", "Cmd"]],
        ],
        [
          "spec-zoom",
          "Zoom in or out in Design Specs",
          [
            ["Ctrl", "+"],
            ["Ctrl", "-"],
          ],
          [
            ["Cmd", "+"],
            ["Cmd", "-"],
          ],
        ],
        ["spec-reset-zoom", "Reset zoom in Design Specs", [["Ctrl", "0"]], [["Cmd", "0"]]],
        ["spec-pan", "Pan in Design Specs", [["Up"], ["Down"], ["Left"], ["Right"]]],
        ["spec-faster-pan", "Pan faster in Design Specs", [["Shift", "Arrow keys"]]],
        ["spec-clear-focus", "Remove focus from an artboard in Design Specs", [["Esc"]]],
        ["linked-artboards", "Navigate across linked artboards", [["Shift", "Click"]]],
        [
          "prototype-connections",
          "Show all connections in Prototype mode",
          [["Ctrl", "A"]],
          [["Cmd", "A"]],
        ],
        ["hide-wires", "Temporarily hide all prototype wires", [["Alt"]], [["Option"]]],
        ["record-preview", "Start or stop recording the preview", null, [["Cmd", "Control", "R"]]],
        ["stop-recording", "Stop recording the preview", null, [["Esc"]]],
        ["navigate-preview", "Move between artboards in Preview", [["Left"], ["Right"]]],
        [
          "comment-new-line",
          "Insert a new line in a shared-prototype comment",
          [["Enter"], ["Shift", "Enter"]],
        ],
        [
          "submit-comment",
          "Submit a shared-prototype comment",
          [["Ctrl", "Enter"]],
          [["Cmd", "Enter"]],
        ],
      ]),
    },
  ],
};

export default adobeXd;
