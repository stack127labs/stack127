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

export const affinityPhoto: AppShortcuts = {
  slug: "affinity-photo",
  name: "Affinity Photo 2",
  category: "Photo editing",
  platforms: ["windows", "macos"],
  versionContext:
    "Affinity Photo 2 defaults for Windows and macOS. They're based on a UK English keyboard, so key positions can differ on yours.",
  sourceUrl: "https://affinity.help/photo2/English.lproj/pages/Workspace/shortcuts.html",
  sourceLabel: "Affinity Photo 2 keyboard shortcuts help",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "documents-and-layers",
      title: "Documents, editing, and layers",
      intro:
        "These common commands use Control on Windows and Command on macOS. Layer operations act on the current Layers-panel selection.",
      shortcuts: rows([
        ["new", "Create a new document", [["Ctrl", "N"]], [["Cmd", "N"]]],
        ["open", "Open a document", [["Ctrl", "O"]], [["Cmd", "O"]]],
        ["close", "Close the document", [["Ctrl", "W"]], [["Cmd", "W"]]],
        ["save", "Save", [["Ctrl", "S"]], [["Cmd", "S"]]],
        ["print", "Print", [["Ctrl", "P"]], [["Cmd", "P"]]],
        ["undo", "Undo", [["Ctrl", "Z"]], [["Cmd", "Z"]]],
        [
          "redo",
          "Redo",
          [
            ["Ctrl", "Shift", "Z"],
            ["Ctrl", "Y"],
          ],
          [["Cmd", "Shift", "Z"]],
        ],
        ["cut", "Cut", [["Ctrl", "X"]], [["Cmd", "X"]]],
        ["copy", "Copy", [["Ctrl", "C"]], [["Cmd", "C"]]],
        ["paste", "Paste", [["Ctrl", "V"]], [["Cmd", "V"]]],
        ["select-all", "Select all", [["Ctrl", "A"]], [["Cmd", "A"]]],
        ["deselect", "Deselect", [["Ctrl", "D"]], [["Cmd", "D"]]],
        ["merge-down", "Merge the current layer down", [["Ctrl", "E"]], [["Cmd", "E"]]],
        ["duplicate", "Duplicate the current selection", [["Ctrl", "J"]], [["Cmd", "J"]]],
        ["group", "Group selected layers", [["Ctrl", "G"]], [["Cmd", "G"]]],
        ["repeat-filter", "Repeat the last filter", [["Ctrl", "F"]], [["Cmd", "F"]]],
        ["levels", "Open Levels", [["Ctrl", "L"]], [["Cmd", "L"]]],
        ["curves", "Open Curves", [["Ctrl", "M"]], [["Cmd", "M"]]],
        ["hsl", "Open HSL", [["Ctrl", "U"]], [["Cmd", "U"]]],
        ["invert", "Invert", [["Ctrl", "I"]], [["Cmd", "I"]]],
        ["preferences", "Open Settings or Preferences", [["Ctrl", ","]], [["Cmd", ","]]],
        [
          "convert-curves",
          "Convert the selection to curves",
          [["Ctrl", "Enter"]],
          [["Cmd", "Return"]],
        ],
      ]),
    },
    {
      id: "photo-persona-tools",
      title: "Photo Persona tools",
      intro:
        "Press a tool letter again to cycle through its tool family. Hold it for temporary use.",
      shortcuts: rows([
        ["view-tool", "Activate the View tool", [["H"]]],
        ["move-tool", "Activate the Move tool", [["V"]]],
        ["colour-picker", "Activate the Colour Picker tool", [["I"]]],
        ["crop-tool", "Activate the Crop tool", [["C"]]],
        ["selection-tools", "Cycle Selection tools", [["W"]]],
        ["marquee-tools", "Cycle Marquee tools", [["M"]]],
        ["freehand-selection", "Activate the Freehand Selection tool", [["L"]]],
        ["fill-gradient", "Cycle Flood Fill and Gradient tools", [["G"]]],
        ["paint-brush", "Activate the Paint Brush tool", [["B"]]],
        ["colour-replacement", "Activate the Colour Replacement Brush", [["R"]]],
        ["pixel-tool", "Activate the Pixel tool", [["Y"]]],
        ["erase-brushes", "Cycle Erase brushes", [["E"]]],
        ["dodge-burn-sponge", "Cycle Dodge, Burn, and Sponge brushes", [["O"]]],
        ["clone-brush", "Activate the Clone Brush", [["K"]]],
        ["smudge-brush", "Activate the Smudge Brush", [["S"]]],
        ["retouch-tools", "Cycle retouch tools", [["J"]]],
        ["pen-node-tools", "Cycle Pen and Node tools", [["P"]]],
        ["zoom-tool", "Activate the Zoom tool", [["Z"]]],
        ["shape-tools", "Cycle Shape tools", [["U"]]],
        ["text-tools", "Cycle Text tools", [["T"]]],
        ["quick-mask", "Toggle Quick Mask", [["Q"]]],
      ]),
    },
    {
      id: "liquify-persona",
      title: "Liquify Persona",
      intro:
        "Liquify Persona assigns single letters to mesh deformation tools. Add Control or Command to A, D, or I for the liquify mask.",
      shortcuts: rows([
        ["liquify-view", "Activate the View tool", [["H"]]],
        ["liquify-zoom", "Activate the Zoom tool", [["Z"]]],
        ["push-forward", "Activate Push Forward", [["P"]]],
        ["push-left", "Activate Push Left", [["L"]]],
        ["twirl", "Activate Twirl", [["T"]]],
        ["pinch", "Activate Pinch", [["U"]]],
        ["punch", "Activate Punch", [["N"]]],
        ["turbulence", "Activate Turbulence", [["B"]]],
        ["mesh-clone", "Activate Mesh Clone", [["C"]]],
        ["reconstruct", "Activate Reconstruct", [["R"]]],
        ["freeze", "Activate Freeze", [["F"]]],
        ["thaw", "Activate Thaw", [["W"]]],
        ["liquify-mask-all", "Mask all", [["Ctrl", "A"]], [["Cmd", "A"]]],
        ["liquify-clear-mask", "Clear the mask", [["Ctrl", "D"]], [["Cmd", "D"]]],
        ["liquify-invert-mask", "Invert the mask", [["Ctrl", "I"]], [["Cmd", "I"]]],
      ]),
    },
    {
      id: "develop-persona",
      title: "Develop Persona",
      intro:
        "Develop Persona uses its own tools for RAW adjustments. Number keys set brush hardness here rather than opacity.",
      shortcuts: rows([
        ["develop-view", "Activate the View tool", [["H"]]],
        ["develop-zoom", "Activate the Zoom tool", [["Z"]]],
        ["white-balance", "Activate the White Balance tool", [["W"]]],
        ["red-eye", "Activate the Red Eye Removal tool", [["R"]]],
        ["blemish", "Activate the Blemish Removal tool", [["L"]]],
        ["overlay-paint", "Activate the Overlay Paint tool", [["B"]]],
        ["overlay-erase", "Activate the Overlay Erase tool", [["E"]]],
        ["overlay-gradient", "Activate the Overlay Gradient tool", [["G"]]],
        ["develop-crop", "Activate the Crop tool", [["C"]]],
        ["crop-overlay", "Cycle the crop overlay", [["O"]]],
      ]),
    },
    {
      id: "view-brush-and-colour",
      title: "View, brush, and colour controls",
      intro:
        "In Photo Persona, bare number keys set opacity. Add Control or Command to the number keys below for fixed zoom levels.",
      shortcuts: rows([
        ["toggle-ui", "Show or hide the interface", [["Tab"]]],
        ["zoom-in", "Zoom in", [["Ctrl", "="]], [["Cmd", "+"]]],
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
        ["toggle-selector", "Switch the active colour selector", [["X"]]],
        ["default-colours", "Set selectors to black and white", [["D"]]],
        [
          "none",
          "Set the active selector to none",
          [["/"]],
          undefined,
          "On international and selected keyboards only.",
        ],
        ["snapping", "Toggle snapping", [[";"]]],
        ["rulers", "Show or hide rulers", [["Ctrl", "R"]], [["Cmd", "R"]]],
        ["guides", "Show or hide guides", [["Ctrl", ";"]], [["Cmd", ";"]]],
        ["grid", "Show or hide the grid", [["Ctrl", "'"]], [["Cmd", "'"]]],
        ["view-hold", "Temporarily use the View tool", [["Space"]]],
        ["mac-full-screen", "Toggle full-screen mode", null, [["Control", "Cmd", "F"]]],
        ["mac-hide-workspace", "Hide Affinity Photo", null, [["Cmd", "H"]]],
        ["mac-hide-others", "Hide other applications", null, [["Option", "Cmd", "H"]]],
      ]),
    },
    {
      id: "painting-and-selection-modifiers",
      title: "Painting and selection modifiers",
      intro: "Hold these modifiers while painting, selecting, transforming, sampling, or zooming.",
      shortcuts: rows([
        [
          "clone-source",
          "Choose a source for Clone, Healing, or Liquify Mesh Clone",
          [["Alt"]],
          [["Option"]],
        ],
        [
          "opposite-retouch",
          "Temporarily switch Dodge, Burn, Blur, or Sharpen to its opposite",
          [["Alt"]],
          [["Option"]],
        ],
        ["reverse-aspect", "Reverse the aspect-ratio constraint while scaling", [["Shift"]]],
        ["scale-center", "Scale from the center of the selection", [["Ctrl"]], [["Cmd"]]],
        ["ignore-snapping", "Ignore snapping during an operation", [["Alt"]], [["Option"]]],
        ["select-multiple", "Select multiple layers", [["Shift"]]],
        ["select-behind", "Select the layer behind the current selection", [["Alt"]], [["Option"]]],
        ["brush-straight", "Draw a straight line between paint strokes", [["Shift"]]],
        [
          "brush-picker",
          "Temporarily switch a painting tool to Colour Picker",
          [["Alt", "Drag"]],
          [["Option", "Drag"]],
        ],
        [
          "brush-size-hardness",
          "Drag to change brush size and hardness",
          [["Ctrl", "Alt", "Drag"]],
          [["Control", "Option", "Drag"]],
        ],
        ["pixel-add", "Add to a pixel selection", [["Ctrl", "Alt", "Drag"]], [["Control", "Drag"]]],
        ["pixel-remove", "Remove from a pixel selection", [["Alt", "Drag"]], [["Option", "Drag"]]],
        ["zoom-out-tool", "Zoom out with the Zoom tool", [["Alt", "Click"]], [["Option", "Click"]]],
        ["zoom-marquee", "Drag a zoom marquee", [["Alt", "Drag"]], [["Option", "Drag"]]],
      ]),
    },
  ],
};

export default affinityPhoto;
