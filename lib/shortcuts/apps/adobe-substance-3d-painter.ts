import type { AppShortcuts, Shortcut } from "../types.ts";

type Row = [
  id: string,
  action: string,
  windows: string[][],
  macos?: string[][] | null,
  note?: string,
];

const rows = (items: Row[]): Shortcut[] =>
  items.map(([id, action, windows, macos = windows, note]) => ({
    id,
    action,
    keys: [
      {
        platform: "windows",
        keys: windows[0],
        ...(windows.length > 1 ? { alternatives: windows.slice(1) } : {}),
      },
      ...(macos
        ? [
            {
              platform: "macos" as const,
              keys: macos[0],
              ...(macos.length > 1 ? { alternatives: macos.slice(1) } : {}),
            },
          ]
        : []),
    ],
    ...(note ? { note } : {}),
  }));

export const adobeSubstance3dPainter: AppShortcuts = {
  slug: "adobe-substance-3d-painter",
  name: "Adobe Substance 3D Painter",
  category: "3D texturing",
  platforms: ["windows", "macos"],
  versionContext:
    "Most keys can be changed in Settings > Shortcuts. Layer keys, material-drag modifiers, and manipulator constraint and mirror modifiers are fixed.",
  sourceUrl:
    "https://experienceleague.adobe.com/en/docs/substance-3d-painter/using/interface/settings/shortcuts",
  sourceLabel: "Adobe Substance 3D Painter shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "application-and-projects",
      title: "Application and projects",
      intro:
        "These editable commands manage files, interface modes, baking, export, and the application's main workspaces.",
      shortcuts: rows([
        ["hide-interface", "Show or hide the interface", [["Tab"]]],
        ["undo", "Undo", [["Ctrl", "Z"]], [["Cmd", "Z"]]],
        ["redo", "Redo", [["Ctrl", "Y"]], [["Cmd", "Y"]]],
        ["baking-mode", "Open Baking mode", [["F8"]]],
        ["painting-mode", "Open Painting mode", [["F9"]]],
        ["rendering-mode", "Open Rendering mode", [["F10"]]],
        ["open", "Open a project", [["Ctrl", "O"]], [["Cmd", "O"]]],
        ["close", "Close the project", [["Ctrl", "F4"]], [["Cmd", "W"]]],
        ["save", "Save the project", [["Ctrl", "S"]], [["Cmd", "S"]]],
        ["new", "Create a new project", [["Ctrl", "N"]], [["Cmd", "N"]]],
        ["quit", "Quit Substance 3D Painter", [["Alt", "F4"]], [["Cmd", "Q"]]],
        ["bake-maps", "Open Bake Mesh Maps", [["Ctrl", "Shift", "B"]], [["Cmd", "Shift", "B"]]],
        [
          "export-textures",
          "Open Export Textures",
          [["Ctrl", "Shift", "E"]],
          [["Cmd", "Shift", "E"]],
        ],
      ]),
    },
    {
      id: "tools-and-manipulator",
      title: "Tools and manipulator",
      intro:
        "Number keys select paint tools. Q, W, E, and R control the transform manipulator, with Shift variants for surface placement and warping.",
      shortcuts: rows([
        ["show-manipulator", "Show or hide the manipulator", [["Q"]]],
        ["manipulator-size-up", "Increase manipulator size", [["+"]]],
        ["manipulator-size-down", "Decrease manipulator size", [["-"]]],
        ["manipulator-space", "Cycle manipulator coordinate spaces", [["T"]]],
        ["warp-manipulator", "Toggle Warp transform and Edit vertices modes", [["Shift", "V"]]],
        ["translate", "Activate translation", [["W"]]],
        ["rotate", "Activate rotation", [["E"]]],
        ["scale", "Activate scaling", [["R"]]],
        ["surface-tool", "Activate the surface tool", [["Shift", "W"]]],
        ["toggle-symmetry", "Toggle symmetry", [["L"]]],
        ["pause-engine", "Pause or resume engine computation", [["Shift", "Esc"]]],
        ["paint", "Activate Paint", [["1"]]],
        ["paint-particles", "Activate Paint with particles", [["Ctrl", "1"]], [["Cmd", "1"]]],
        ["eraser", "Activate Eraser", [["2"]]],
        ["eraser-particles", "Activate Eraser with particles", [["Ctrl", "2"]], [["Cmd", "2"]]],
        ["projection", "Activate Projection", [["3"]]],
        [
          "projection-particles",
          "Activate Projection with particles",
          [["Ctrl", "3"]],
          [["Cmd", "3"]],
        ],
        ["polygon-fill", "Activate Polygon Fill", [["4"]]],
        ["smudge", "Activate Smudge", [["5"]]],
        ["clone-relative", "Activate Clone with a relative source", [["6"]]],
        [
          "clone-absolute",
          "Activate Clone with an absolute source",
          [["Ctrl", "6"]],
          [["Cmd", "6"]],
        ],
      ]),
    },
    {
      id: "painting-and-stencils",
      title: "Painting and stencils",
      intro:
        "These editable keys adjust the active brush, draw constrained strokes, position stencils, and set a clone source.",
      shortcuts: rows([
        ["brush-size-up", "Increase brush size", [["]"]]],
        ["brush-size-down", "Decrease brush size", [["["]]],
        ["invert-grayscale", "Invert the current grayscale value", [["X"]]],
        ["pick-material", "Pick a material", [["P"]]],
        ["lazy-mouse", "Toggle Lazy Mouse", [["D"]]],
        ["paint-stroke", "Paint a stroke", [["Left click"]]],
        ["straight-line", "Paint a straight line", [["Shift", "Left click"]]],
        ["snap-straight-line", "Paint a snapped straight line", [["Ctrl", "Shift", "Left click"]]],
        ["stencil-rotate", "Rotate the stencil", [["S", "Left drag"]]],
        ["stencil-snap-rotate", "Rotate the stencil with snapping", [["Shift", "S", "Left drag"]]],
        ["stencil-translate", "Move the stencil", [["S", "Middle drag"]], null],
        ["stencil-zoom", "Zoom the stencil", [["S", "Right drag"]]],
        [
          "brush-size-hardness",
          "Adjust brush size and hardness",
          [["Ctrl", "Right drag"]],
          [["Cmd", "Right drag"]],
        ],
        [
          "brush-flow-rotation",
          "Adjust brush flow and rotation",
          [["Ctrl", "Left drag"]],
          [["Cmd", "Left drag"]],
        ],
        ["clone-source", "Set the clone source", [["V", "Left click"]]],
        ["ignore-stencil", "Ignore the stencil while painting", [["N"]]],
        ["resume-stroke", "Resume the previous stroke", [["A"]]],
      ]),
    },
    {
      id: "camera-and-viewport",
      title: "Camera and viewport",
      intro:
        "Camera drags use different modifier chords on Windows and macOS. View commands change projection, channel display, layout, or framing.",
      shortcuts: rows([
        ["camera-rotate", "Rotate the camera", [["Alt", "Left drag"]], [["Option", "Left drag"]]],
        [
          "camera-snap-rotate",
          "Rotate the camera with snapping",
          [["Alt", "Shift", "Left drag"]],
          [["Shift", "Cmd", "Left drag"]],
        ],
        [
          "camera-translate",
          "Translate the camera",
          [
            ["Alt", "Middle drag"],
            ["Ctrl", "Alt", "Left drag"],
          ],
          [["Option", "Cmd", "Left drag"]],
        ],
        ["camera-zoom", "Zoom the camera", [["Alt", "Right drag"]], [["Middle drag"]]],
        [
          "hide-excluded-geometry",
          "Hide or ignore geometry excluded by the Geometry Mask",
          [["Alt", "H"]],
          [["Option", "H"]],
        ],
        ["perspective", "Use perspective projection", [["F5"]]],
        ["orthographic", "Use orthographic projection", [["F6"]]],
        ["next-channel", "Display the next channel", [["C"]]],
        ["previous-channel", "Display the previous channel", [["Shift", "C"]]],
        ["material-channel", "Display the full material", [["M"]]],
        ["next-mesh-map", "Display the next mesh map", [["B"]]],
        ["previous-mesh-map", "Display the previous mesh map", [["Shift", "B"]]],
        ["center-mesh", "Center the mesh in the viewport", [["F"]]],
        ["viewport-both", "Show 3D and 2D views", [["F1"]]],
        ["viewport-3d", "Show the 3D view", [["F2"]]],
        ["viewport-2d", "Show the 2D view", [["F3"]]],
        ["swap-viewports", "Swap the 3D and 2D viewports", [["F4"]]],
        [
          "isolate-texture-set",
          "Isolate the current Texture Set",
          [["Alt", "Q"]],
          [["Option", "Q"]],
        ],
        ["rotate-environment", "Rotate the environment", [["Shift", "Right drag"]]],
        ["autofocus", "Set the Depth of Field autofocus point", [["Ctrl", "Middle click"]], null],
        [
          "texture-set-selection",
          "Select a Texture Set from the viewport",
          [["Ctrl", "Alt", "Right click"]],
          [["Option", "Cmd", "Right click"]],
        ],
        ["viewport-context-menu", "Open the viewport context menu", [["Right click"]]],
      ]),
    },
    {
      id: "masks-layers-and-animation",
      title: "Masks, layers, and animation",
      intro:
        "Quick-mask and animation keys are editable. Layer keys are fixed. Hover the layer stack to copy or paste.",
      shortcuts: rows([
        ["quick-mask", "Toggle Quick Mask", [["U"]]],
        ["clear-mask", "Clear the Quick Mask", [["Y"]]],
        ["invert-mask", "Invert the Quick Mask", [["I"]]],
        ["toggle-animation", "Play or pause animation", [["Space"]]],
        ["copy-layer", "Copy the selected layer", [["Ctrl", "C"]], [["Cmd", "C"]]],
        ["cut-layer", "Cut the selected layer", [["Ctrl", "X"]], [["Cmd", "X"]]],
        ["paste-layer", "Paste a layer", [["Ctrl", "V"]], [["Cmd", "V"]]],
        ["delete-layer", "Delete the selected layer", [["Delete"]]],
        ["duplicate-layer", "Duplicate the selected layer", [["Ctrl", "D"]], [["Cmd", "D"]]],
        ["group-layers", "Group selected layers", [["Ctrl", "G"]], [["Cmd", "G"]]],
        ["copy-content", "Copy layer content", [["Ctrl", "Shift", "C"]], [["Option", "Cmd", "C"]]],
        [
          "paste-content",
          "Paste layer content",
          [["Ctrl", "Shift", "V"]],
          [["Option", "Cmd", "V"]],
        ],
        [
          "display-mask",
          "Display a layer mask",
          [["Alt", "Left click"]],
          [["Option", "Left click"]],
        ],
        ["toggle-mask", "Enable or disable a layer mask", [["Shift", "Left click"]]],
        [
          "drag-material",
          "Drag a material onto only part of the model",
          [["Ctrl", "Drag"]],
          [["Cmd", "Drag"]],
        ],
        ["manipulator-constraint", "Constrain or snap the manipulator", [["Shift"]]],
        [
          "manipulator-mirror",
          "Mirror manipulator-point movement around its pivot",
          [["Ctrl"]],
          [["Cmd"]],
        ],
      ]),
    },
  ],
};

export default adobeSubstance3dPainter;
