import type { AppShortcuts } from "../types.ts";

const platforms = ["macos"] as const;
const mac = (keys: string[], alternatives?: string[][]) => [
  { platform: "macos" as const, keys, ...(alternatives ? { alternatives } : {}) },
];

export const sketch: AppShortcuts = {
  slug: "sketch",
  name: "Sketch",
  category: "Design tool",
  platforms: [...platforms],
  versionContext:
    "These shortcuts are for the Mac app on a US English keyboard layout. The Command Bar shortcut differs in the beta.",
  sourceUrl: "https://www.sketch.com/docs/shortcuts/mac/",
  sourceLabel: "official Sketch Mac app shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "general-and-documents",
      title: "General and documents",
      intro:
        "General and document commands open the command bar, manage files and pages, and switch between documents in the Mac app.",
      shortcuts: [
        {
          id: "command-bar",
          action: "Open the Command Bar",
          keys: mac(["Cmd", "K"], [["S"]]),
          note: "In the beta, S inserts a section instead.",
        },
        { id: "settings", action: "Open Settings", keys: mac(["Cmd", ","]) },
        {
          id: "document-settings",
          action: "Open Document Settings",
          keys: mac(["Shift", "Cmd", ","]),
        },
        {
          id: "prototype-preview",
          action: "Open the Prototype Preview window",
          keys: mac(["Cmd", "P"]),
        },
        { id: "run-script", action: "Run a script", keys: mac(["Ctrl", "Shift", "K"]) },
        { id: "last-plugin", action: "Run the last plugin", keys: mac(["Ctrl", "Shift", "R"]) },
        { id: "new-document", action: "Create a new document", keys: mac(["Cmd", "N"]) },
        { id: "open-document", action: "Open a workspace document", keys: mac(["Cmd", "O"]) },
        { id: "open-local", action: "Open a local document", keys: mac(["Shift", "Cmd", "O"]) },
        { id: "close-document", action: "Close a document", keys: mac(["Cmd", "W"]) },
        { id: "next-tab", action: "Show the next tab", keys: mac(["Ctrl", "Tab"]) },
        {
          id: "previous-tab",
          action: "Show the previous tab",
          keys: mac(["Ctrl", "Shift", "Tab"]),
        },
        { id: "save", action: "Save a new or local document", keys: mac(["Cmd", "S"]) },
        {
          id: "new-version",
          action: "Create a version of a workspace document",
          keys: mac(["Ctrl", "Cmd", "S"]),
        },
        {
          id: "duplicate-document",
          action: "Duplicate the current document",
          keys: mac(["Shift", "Cmd", "S"]),
        },
        { id: "save-as", action: "Save As", keys: mac(["Option", "Shift", "Cmd", "S"]) },
        { id: "new-page", action: "Create a new page", keys: mac(["Shift", "Cmd", "N"]) },
        {
          id: "copy-page-link",
          action: "Copy a link to the current page or frame",
          keys: mac(["Shift", "Cmd", "C"]),
        },
      ],
    },
    {
      id: "interface-and-canvas",
      title: "Interface and canvas",
      intro:
        "Interface and canvas commands change views, zoom levels, grids, rulers, and the canvas controls that support precise design work.",
      shortcuts: [
        { id: "canvas-view", action: "Switch to Canvas View", keys: mac(["Ctrl", "1"]) },
        { id: "components-view", action: "Switch to Components View", keys: mac(["Ctrl", "2"]) },
        { id: "toggle-interface", action: "Toggle the interface", keys: mac(["Cmd", "."]) },
        { id: "fullscreen", action: "Toggle full screen", keys: mac(["Ctrl", "Cmd", "F"]) },
        { id: "zoom-in", action: "Zoom in", keys: mac(["Cmd", "+"]) },
        { id: "zoom-out", action: "Zoom out", keys: mac(["Cmd", "-"]) },
        { id: "zoom-100", action: "Zoom to 100 percent", keys: mac(["Cmd", "0"]) },
        { id: "zoom-fit", action: "Zoom to fit all layers", keys: mac(["Cmd", "1"]) },
        { id: "zoom-selection", action: "Zoom to fit the selection", keys: mac(["Cmd", "2"]) },
        {
          id: "center-selection",
          action: "Center the selection in the Canvas",
          keys: mac(["Cmd", "3"]),
        },
        { id: "zoom-frame", action: "Zoom to fit the top-level frame", keys: mac(["Cmd", "4"]) },
        { id: "minimap", action: "Show or hide the minimap", keys: mac(["Ctrl", "M"]) },
        { id: "rulers", action: "Show or hide rulers", keys: mac(["Ctrl", "R"]) },
        { id: "pixel-grid", action: "Show or hide the pixel grid", keys: mac(["Ctrl", "X"]) },
        { id: "grid", action: "Show or hide the grid", keys: mac(["Ctrl", "G"]) },
        { id: "grid-settings", action: "Open grid settings", keys: mac(["Ctrl", "Cmd", "G"]) },
        { id: "layout-grid", action: "Show or hide the layout grid", keys: mac(["Ctrl", "L"]) },
        {
          id: "layout-grid-settings",
          action: "Open layout grid settings",
          keys: mac(["Ctrl", "Cmd", "L"]),
        },
      ],
    },
    {
      id: "comments-and-layers",
      title: "Comments and layers",
      intro:
        "Comments and layer commands insert feedback, select objects, edit layers, and apply the common visibility and arrangement changes.",
      shortcuts: [
        { id: "insert-comment", action: "Insert a comment", keys: mac(["N"]) },
        { id: "submit-comment", action: "Submit a comment", keys: mac(["Cmd", "Return"]) },
        { id: "show-comments", action: "Show or hide comments", keys: mac(["Ctrl", "N"]) },
        { id: "select-all", action: "Select all visible layers", keys: mac(["Cmd", "A"]) },
        {
          id: "select-all-layers",
          action: "Select all layers including hidden and locked layers",
          keys: mac(["Ctrl", "Cmd", "A"]),
        },
        { id: "find-layer", action: "Find a layer", keys: mac(["Option", "Cmd", "F"]) },
        { id: "edit-layer", action: "Edit the selected layer", keys: mac(["Cmd", "Return"]) },
        { id: "undo", action: "Undo", keys: mac(["Cmd", "Z"]) },
        { id: "redo", action: "Redo", keys: mac(["Shift", "Cmd", "Z"]) },
        { id: "cut", action: "Cut", keys: mac(["Cmd", "X"]) },
        { id: "copy", action: "Copy", keys: mac(["Cmd", "C"]) },
        { id: "paste", action: "Paste", keys: mac(["Cmd", "V"]) },
        { id: "duplicate", action: "Duplicate", keys: mac(["Cmd", "D"]) },
        { id: "rename-layer", action: "Rename selected layers", keys: mac(["Cmd", "R"]) },
        { id: "delete-layer", action: "Delete a layer", keys: mac(["Backspace"]) },
        { id: "hide-layer", action: "Hide or show a layer", keys: mac(["Shift", "Cmd", "H"]) },
        { id: "lock-layer", action: "Lock or unlock a layer", keys: mac(["Shift", "Cmd", "L"]) },
        {
          id: "export-selection",
          action: "Mark a selection as exportable or export it",
          keys: mac(["Cmd", "E"]),
        },
        { id: "export-all", action: "Export all assets", keys: mac(["Shift", "Cmd", "E"]) },
      ],
    },
    {
      id: "text-and-arrange",
      title: "Text and arrange",
      intro:
        "Text and arrange commands style text, group layers, change stacking order, and apply common alignment actions in the Mac app.",
      shortcuts: [
        { id: "bold", action: "Bold text", keys: mac(["Cmd", "B"]) },
        { id: "italic", action: "Italic text", keys: mac(["Cmd", "I"]) },
        { id: "underline", action: "Underline text", keys: mac(["Cmd", "U"]) },
        { id: "larger-text", action: "Increase font size", keys: mac(["Option", "Cmd", "+"]) },
        { id: "smaller-text", action: "Decrease font size", keys: mac(["Option", "Cmd", "-"]) },
        { id: "group-frame", action: "Group in a frame", keys: mac(["Cmd", "F"]) },
        { id: "group", action: "Group in a group", keys: mac(["Cmd", "G"]) },
        { id: "ungroup", action: "Ungroup a container", keys: mac(["Shift", "Cmd", "G"]) },
        { id: "bring-forward", action: "Bring a layer forward", keys: mac(["Cmd", "]"]) },
        {
          id: "bring-front",
          action: "Bring a layer to the front",
          keys: mac(["Option", "Cmd", "]"]),
        },
        { id: "send-backward", action: "Send a layer backward", keys: mac(["Cmd", "["]) },
        { id: "send-back", action: "Send a layer to the back", keys: mac(["Option", "Cmd", "["]) },
        { id: "union", action: "Union selected shapes", keys: mac(["Option", "Cmd", "U"]) },
        { id: "subtract", action: "Subtract selected shapes", keys: mac(["Option", "Cmd", "S"]) },
        { id: "intersect", action: "Intersect selected shapes", keys: mac(["Option", "Cmd", "I"]) },
        {
          id: "difference",
          action: "Difference selected shapes",
          keys: mac(["Option", "Cmd", "X"]),
        },
      ],
    },
  ],
};

export default sketch;
