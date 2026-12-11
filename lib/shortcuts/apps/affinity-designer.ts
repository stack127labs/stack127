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

export const affinityDesigner: AppShortcuts = {
  slug: "affinity-designer",
  name: "Affinity Designer 2",
  category: "Vector design",
  platforms: ["windows", "macos"],
  versionContext:
    "Affinity Designer 2 defaults for Windows and macOS, based on an English UK keyboard. Key positions can differ on other layouts, and custom shortcuts aren't listed.",
  sourceUrl: "https://affinity.help/designer2/English.lproj/pages/Workspace/shortcuts.html",
  sourceLabel: "Affinity Designer 2 keyboard shortcuts help",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "documents-and-editing",
      title: "Documents and editing",
      intro:
        "These commands use Control on Windows and Command on macOS. Return converts the current object to curves without a modifier.",
      shortcuts: rows([
        ["new", "Create a new document", [["Ctrl", "N"]], [["Cmd", "N"]]],
        ["open", "Open a document", [["Ctrl", "O"]], [["Cmd", "O"]]],
        ["close", "Close the document", [["Ctrl", "W"]], [["Cmd", "W"]]],
        ["save", "Save", [["Ctrl", "S"]], [["Cmd", "S"]]],
        ["print", "Print", [["Ctrl", "P"]], [["Cmd", "P"]]],
        ["undo", "Undo", [["Ctrl", "Z"]], [["Cmd", "Z"]]],
        ["redo", "Redo", [["Ctrl", "Y"]], [["Cmd", "Y"]]],
        ["cut", "Cut", [["Ctrl", "X"]], [["Cmd", "X"]]],
        ["copy", "Copy", [["Ctrl", "C"]], [["Cmd", "C"]]],
        ["paste", "Paste", [["Ctrl", "V"]], [["Cmd", "V"]]],
        ["select-all", "Select all", [["Ctrl", "A"]], [["Cmd", "A"]]],
        ["deselect", "Deselect", [["Ctrl", "D"]], [["Cmd", "D"]]],
        ["duplicate", "Duplicate", [["Ctrl", "J"]], [["Cmd", "J"]]],
        ["group", "Group selected objects", [["Ctrl", "G"]], [["Cmd", "G"]]],
        ["lock", "Lock the selection", [["Ctrl", "L"]], [["Cmd", "L"]]],
        ["preferences", "Open Settings or Preferences", [["Ctrl", ","]], [["Cmd", ","]]],
        ["convert-curves", "Convert the selection to curves", [["Enter"]], [["Return"]]],
      ]),
    },
    {
      id: "designer-tools",
      title: "Designer Persona tools",
      intro:
        "These single-letter defaults select vector tools in the Designer Persona. Pressing a letter again cycles through that tool family.",
      shortcuts: rows([
        ["move-tool", "Activate the Move tool", [["V"]]],
        ["node-tool", "Activate the Node tool", [["A"]]],
        ["point-transform-tool", "Activate the Point Transform tool", [["F"]]],
        ["contour-tool", "Activate the Contour tool", [["O"]]],
        ["corner-tool", "Activate the Corner tool", [["C"]]],
        ["pen-tool", "Activate the Pen tool", [["P"]]],
        ["pencil-tool", "Activate the Pencil tool", [["N"]]],
        ["stroke-width-tool", "Activate the Stroke Width tool", [["W"]]],
        ["knife-tool", "Activate the Knife tool", [["K"]]],
        ["vector-brush-tool", "Activate the Vector Brush tool", [["B"]]],
        ["gradient-tool", "Activate the Gradient tool", [["G"]]],
        ["transparency-tool", "Activate the Transparency tool", [["Y"]]],
        ["vector-flood-fill", "Activate the Vector Flood Fill tool", [["R"]]],
        ["shape-tools", "Cycle Shape tools", [["M"]]],
        ["shape-builder", "Activate the Shape Builder tool", [["S"]]],
        ["text-tools", "Cycle Text tools", [["T"]]],
        ["colour-picker", "Activate the Colour Picker tool", [["I"]]],
        ["view-tool", "Activate the View tool", [["H"]]],
        ["zoom-tool", "Activate the Zoom tool", [["Z"]]],
      ]),
    },
    {
      id: "pixel-tools",
      title: "Pixel Persona tools",
      intro:
        "Pixel Persona reuses several vector keys but assigns its own selection, paint, erase, fill, and retouch tools.",
      shortcuts: rows([
        ["pixel-move", "Activate the Move tool", [["V"]]],
        ["pixel-marquees", "Cycle Marquee tools", [["M"]]],
        ["freehand-selection", "Activate the Freehand Selection tool", [["L"]]],
        ["selection-tools", "Cycle Selection Brush and Flood Select", [["W"]]],
        ["pixel-tool", "Activate the Pixel tool", [["Y"]]],
        ["paint-brush", "Activate the Paint Brush tool", [["B"]]],
        ["erase-brush", "Activate the Erase Brush tool", [["E"]]],
        ["flood-fill", "Activate the Flood Fill tool", [["G"]]],
        ["dodge-burn", "Cycle Dodge and Burn brushes", [["O"]]],
        ["pixel-picker", "Activate the Colour Picker tool", [["I"]]],
        ["pixel-view", "Activate the View tool", [["H"]]],
        ["pixel-zoom", "Activate the Zoom tool", [["Z"]]],
      ]),
    },
    {
      id: "view-and-colour",
      title: "View, colour, and brush controls",
      intro:
        "Number keys set opacity when no Control or Command modifier is held. Modified number keys select fixed zoom levels.",
      shortcuts: rows([
        ["toggle-ui", "Show or hide the interface", [["Tab"]]],
        ["zoom-in", "Zoom in", [["Ctrl", "+"]], [["Cmd", "+"]]],
        ["zoom-out", "Zoom out", [["Ctrl", "-"]], [["Cmd", "-"]]],
        ["zoom-fit", "Zoom to fit", [["Ctrl", "0"]], [["Cmd", "0"]]],
        ["zoom-100", "Zoom to 100%", [["Ctrl", "1"]], [["Cmd", "1"]]],
        ["zoom-200", "Zoom to 200%", [["Ctrl", "2"]], [["Cmd", "2"]]],
        ["zoom-400", "Zoom to 400%", [["Ctrl", "3"]], [["Cmd", "3"]]],
        ["zoom-800", "Zoom to 800%", [["Ctrl", "4"]], [["Cmd", "4"]]],
        [
          "opacity",
          "Set opacity via numeric keys",
          [["Number keys"]],
          undefined,
          "Type one or more digits for the target percentage; for example, 43 sets opacity to 43%.",
        ],
        ["brush-smaller", "Decrease brush size", [["["]]],
        ["brush-larger", "Increase brush size", [["]"]]],
        ["toggle-selector", "Switch the active fill or stroke selector", [["X"]]],
        ["default-colours", "Set selectors to black and white", [["D"]]],
        ["none", "Set fill or stroke to none", [["/"]]],
        ["snapping", "Toggle snapping", [[";"]]],
        ["rulers", "Show or hide rulers", [["Ctrl", "R"]], [["Cmd", "R"]]],
        ["guides", "Show or hide guides", [["Ctrl", ";"]], [["Cmd", ";"]]],
        ["grid", "Show or hide the grid", [["Ctrl", "'"]], [["Cmd", "'"]]],
        ["view-hold", "Temporarily use the View tool", [["Space"]]],
        ["mac-full-screen", "Toggle full-screen mode", null, [["Control", "Cmd", "F"]]],
        ["mac-hide-workspace", "Hide Affinity Designer", null, [["Cmd", "H"]]],
        ["mac-hide-others", "Hide other applications", null, [["Option", "Cmd", "H"]]],
      ]),
    },
    {
      id: "drawing-and-selection-modifiers",
      title: "Drawing and selection modifiers",
      intro:
        "Hold these modifiers while drawing, transforming, selecting, painting, or zooming. Windows and macOS use different center-scaling and overlap-selection keys.",
      shortcuts: rows([
        [
          "temporary-picker",
          "Temporarily switch a drawing or painting tool to Colour Picker",
          [["Alt"]],
          [["Option"]],
        ],
        ["reverse-aspect", "Reverse the aspect-ratio constraint while scaling", [["Shift"]]],
        ["scale-center", "Scale from the center of the selection", [["Ctrl"]], [["Cmd"]]],
        ["ignore-snapping", "Ignore snapping during an operation", [["Alt"]], [["Option"]]],
        ["select-multiple", "Select multiple objects or layers", [["Shift"]]],
        [
          "select-behind",
          "Select an object or layer behind the current selection",
          [["Alt"]],
          [["Option"]],
        ],
        ["brush-straight", "Draw a straight line between pixel-brush strokes", [["Shift"]]],
        [
          "brush-size-hardness",
          "Drag to change pixel-brush size and hardness",
          [["Ctrl", "Alt", "Drag"]],
          [["Control", "Option", "Drag"]],
        ],
        ["zoom-out-tool", "Zoom out with the Zoom tool", [["Alt", "Click"]], [["Option", "Click"]]],
        ["zoom-marquee", "Drag a zoom marquee", [["Alt", "Drag"]], [["Option", "Drag"]]],
      ]),
    },
  ],
};

export default affinityDesigner;
