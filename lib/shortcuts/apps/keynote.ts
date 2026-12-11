import { combo } from "../build.ts";
import type { AppShortcuts } from "../types.ts";

const platforms = ["macos"] as const;

export const keynote: AppShortcuts = {
  slug: "keynote",
  name: "Keynote",
  category: "Presentation software",
  platforms: [...platforms],
  versionContext:
    "Keynote for Mac. Some commands depend on context, and presentation keys work only while a slideshow is running.",
  sourceUrl: "https://support.apple.com/guide/keynote/keyboard-shortcuts-tanfde4a3e6d/mac",
  sourceLabel: "Apple Keynote for Mac keyboard shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "files-and-window",
      title: "Files and window",
      intro: "Create, save, print, close, and change the view of a Keynote presentation.",
      shortcuts: [
        { id: "dictation", action: "Start dictation", keys: combo(platforms, ["Fn", "D"]) },
        {
          id: "new-presentation",
          action: "Open the theme chooser",
          keys: combo(platforms, ["Cmd", "N"]),
        },
        {
          id: "new-presentation-language",
          action: "Open the theme chooser with language options",
          keys: combo(platforms, ["Option", "Cmd", "N"]),
        },
        {
          id: "close-theme-chooser",
          action: "Close the theme chooser",
          keys: combo(platforms, ["Esc"]),
        },
        {
          id: "open",
          action: "Open an existing presentation",
          keys: combo(platforms, ["Cmd", "O"]),
        },
        { id: "save", action: "Save the presentation", keys: combo(platforms, ["Cmd", "S"]) },
        {
          id: "save-as",
          action: "Save the presentation as a new file",
          keys: combo(platforms, ["Option", "Shift", "Cmd", "S"]),
        },
        {
          id: "duplicate",
          action: "Duplicate the presentation",
          keys: combo(platforms, ["Shift", "Cmd", "S"]),
        },
        { id: "print", action: "Print the presentation", keys: combo(platforms, ["Cmd", "P"]) },
        {
          id: "close-window",
          action: "Close the Keynote window",
          keys: combo(platforms, ["Cmd", "W"]),
        },
        {
          id: "close-all-windows",
          action: "Close all Keynote windows",
          keys: combo(platforms, ["Option", "Cmd", "W"]),
        },
        { id: "minimize", action: "Minimize the window", keys: combo(platforms, ["Cmd", "M"]) },
        {
          id: "minimize-all",
          action: "Minimize all Keynote windows",
          keys: combo(platforms, ["Option", "Cmd", "M"]),
        },
        {
          id: "full-screen",
          action: "Enter full-screen view",
          keys: combo(platforms, ["Ctrl", "Cmd", "F"]),
        },
        { id: "zoom-in", action: "Zoom in", keys: combo(platforms, ["Shift", "Cmd", ">"]) },
        { id: "zoom-out", action: "Zoom out", keys: combo(platforms, ["Shift", "Cmd", "<"]) },
        {
          id: "zoom-selection",
          action: "Zoom to the selection",
          keys: combo(platforms, ["Shift", "Cmd", "0"]),
        },
        {
          id: "fit-content",
          action: "Fit the content in the window",
          keys: combo(platforms, ["Option", "Shift", "Cmd", "0"]),
        },
        {
          id: "fit-slide",
          action: "Fit the slide in the window",
          keys: combo(platforms, ["Option", "Cmd", "0"]),
        },
        { id: "actual-size", action: "View at actual size", keys: combo(platforms, ["Cmd", "0"]) },
        { id: "rulers", action: "Show the rulers", keys: combo(platforms, ["Cmd", "R"]) },
        {
          id: "insert-file",
          action: "Insert a file",
          keys: combo(platforms, ["Shift", "Cmd", "V"]),
        },
        {
          id: "colors",
          action: "Open the Colors window",
          keys: combo(platforms, ["Shift", "Cmd", "C"]),
        },
        {
          id: "toolbar",
          action: "Show or hide the toolbar",
          keys: combo(platforms, ["Option", "Cmd", "T"]),
        },
        {
          id: "inspectors",
          action: "Show or hide the inspectors",
          keys: combo(platforms, ["Option", "Cmd", "I"]),
        },
        {
          id: "object-list",
          action: "Show or hide the object list",
          keys: combo(platforms, ["Shift", "Cmd", "L"]),
        },
        {
          id: "edit-layouts",
          action: "Edit slide layouts",
          keys: combo(platforms, ["Shift", "Cmd", "E"]),
        },
        {
          id: "add-layout",
          action: "Add a slide layout in Edit Slide Layouts view",
          keys: combo(platforms, ["Shift", "Cmd", "N"]),
        },
        { id: "hide", action: "Hide Keynote", keys: combo(platforms, ["Cmd", "H"]) },
        {
          id: "hide-others",
          action: "Hide other windows",
          keys: combo(platforms, ["Option", "Cmd", "H"]),
        },
        { id: "undo", action: "Undo", keys: combo(platforms, ["Cmd", "Z"]) },
        { id: "redo", action: "Redo", keys: combo(platforms, ["Shift", "Cmd", "Z"]) },
        { id: "quit", action: "Quit Keynote", keys: combo(platforms, ["Cmd", "Q"]) },
      ],
    },
    {
      id: "slide-navigation",
      title: "Slide navigation",
      intro:
        "Move through slides and jump to a slide. Keys that organize slides work in Navigator view.",
      shortcuts: [
        {
          id: "next-slide",
          action: "Go to the next slide",
          keys: combo(platforms, ["Fn", "Down"]),
        },
        {
          id: "previous-slide",
          action: "Go to the previous slide",
          keys: combo(platforms, ["Fn", "Up"]),
        },
        {
          id: "first-slide",
          action: "Go to the first slide",
          keys: combo(platforms, ["Fn", "Left"]),
        },
        {
          id: "last-slide",
          action: "Go to the last slide",
          keys: combo(platforms, ["Fn", "Right"]),
        },
        {
          id: "specific-slide",
          action: "Go to a specific slide",
          keys: combo(platforms, ["Ctrl", "Cmd", "G"]),
        },
        {
          id: "new-slide",
          action: "Create a new slide in Navigator view",
          keys: combo(platforms, ["Return"]).map((entry) => ({
            ...entry,
            alternatives: [["Shift", "Cmd", "N"]],
          })),
        },
        { id: "indent-slide", action: "Indent a slide", keys: combo(platforms, ["Tab"]) },
        {
          id: "outdent-slide",
          action: "Outdent a slide",
          keys: combo(platforms, ["Shift", "Tab"]),
        },
        {
          id: "duplicate-slide",
          action: "Duplicate a slide",
          keys: combo(platforms, ["Cmd", "D"]),
        },
        {
          id: "delete-slide",
          action: "Delete selected slides",
          keys: combo(platforms, ["Delete"]),
        },
        {
          id: "expand-slide-group",
          action: "Expand a slide group",
          keys: combo(platforms, ["Right"]),
        },
        {
          id: "collapse-slide-group",
          action: "Collapse a slide group",
          keys: combo(platforms, ["Left"]),
        },
        {
          id: "skip-slide",
          action: "Skip a slide in the presentation",
          keys: combo(platforms, ["Shift", "Cmd", "H"]),
        },
      ],
    },
    {
      id: "text-editing",
      title: "Text editing and formatting",
      intro:
        "Move through text, format a selection, change paragraph layout, and work with links and the clipboard.",
      shortcuts: [
        {
          id: "move-character-back",
          action: "Move back one character",
          keys: combo(platforms, ["Ctrl", "B"]),
        },
        {
          id: "move-character-forward",
          action: "Move forward one character",
          keys: combo(platforms, ["Ctrl", "F"]),
        },
        {
          id: "move-word-back",
          action: "Move back one word",
          keys: combo(platforms, ["Option", "Left"]),
        },
        {
          id: "move-word-forward",
          action: "Move forward one word",
          keys: combo(platforms, ["Option", "Right"]),
        },
        {
          id: "line-start",
          action: "Move to the beginning of the line",
          keys: combo(platforms, ["Cmd", "Left"]),
        },
        {
          id: "line-end",
          action: "Move to the end of the line",
          keys: combo(platforms, ["Cmd", "Right"]),
        },
        {
          id: "paragraph-up",
          action: "Move to the beginning of the paragraph",
          keys: combo(platforms, ["Option", "Up"]),
        },
        {
          id: "paragraph-down",
          action: "Move to the end of the paragraph",
          keys: combo(platforms, ["Option", "Down"]),
        },
        {
          id: "text-area-start",
          action: "Move to the beginning of the text area",
          keys: combo(platforms, ["Cmd", "Up"]),
        },
        {
          id: "text-area-end",
          action: "Move to the end of the text area",
          keys: combo(platforms, ["Cmd", "Down"]),
        },
        {
          id: "center-insertion",
          action: "Center the insertion point",
          keys: combo(platforms, ["Ctrl", "L"]),
        },
        { id: "bold", action: "Bold selected text", keys: combo(platforms, ["Cmd", "B"]) },
        { id: "italic", action: "Italicize selected text", keys: combo(platforms, ["Cmd", "I"]) },
        {
          id: "underline",
          action: "Underline selected text",
          keys: combo(platforms, ["Cmd", "U"]),
        },
        {
          id: "forward-delete",
          action: "Delete the character after the insertion point",
          keys: combo(platforms, ["Fn", "Delete"]),
        },
        {
          id: "delete-previous-word",
          action: "Delete the previous word",
          keys: combo(platforms, ["Option", "Delete"]),
        },
        {
          id: "delete-next-word",
          action: "Delete the next word",
          keys: combo(platforms, ["Option", "Forward Delete"]),
        },
        { id: "font-panel", action: "Open the Fonts window", keys: combo(platforms, ["Cmd", "T"]) },
        { id: "font-size-up", action: "Increase font size", keys: combo(platforms, ["Cmd", "+"]) },
        {
          id: "font-size-down",
          action: "Decrease font size",
          keys: combo(platforms, ["Cmd", "-"]),
        },
        { id: "align-left", action: "Align text left", keys: combo(platforms, ["Cmd", "{"]) },
        { id: "align-center", action: "Center text", keys: combo(platforms, ["Cmd", "|"]) },
        { id: "align-right", action: "Align text right", keys: combo(platforms, ["Cmd", "}"]) },
        { id: "justify", action: "Justify text", keys: combo(platforms, ["Option", "Cmd", "|"]) },
        {
          id: "decrease-indent",
          action: "Decrease the paragraph indent",
          keys: combo(platforms, ["Cmd", "["]),
        },
        {
          id: "increase-indent",
          action: "Increase the paragraph indent",
          keys: combo(platforms, ["Cmd", "]"]),
        },
        {
          id: "list-outdent",
          action: "Outdent a list item",
          keys: combo(platforms, ["Shift", "Tab"]),
        },
        { id: "list-indent", action: "Indent a list item", keys: combo(platforms, ["Tab"]) },
        { id: "link", action: "Add a link", keys: combo(platforms, ["Cmd", "K"]) },
        { id: "cut", action: "Cut the selection", keys: combo(platforms, ["Cmd", "X"]) },
        { id: "copy", action: "Copy the selection", keys: combo(platforms, ["Cmd", "C"]) },
        { id: "paste", action: "Paste from the clipboard", keys: combo(platforms, ["Cmd", "V"]) },
        {
          id: "copy-style",
          action: "Copy paragraph style",
          keys: combo(platforms, ["Option", "Cmd", "C"]),
        },
        {
          id: "paste-style",
          action: "Paste paragraph style",
          keys: combo(platforms, ["Option", "Cmd", "V"]),
        },
        {
          id: "match-style",
          action: "Paste and match style",
          keys: combo(platforms, ["Option", "Shift", "Cmd", "V"]),
        },
        {
          id: "special-characters",
          action: "Open the special characters window",
          keys: combo(platforms, ["Ctrl", "Cmd", "Space"]),
        },
        {
          id: "transpose",
          action: "Transpose the characters around the insertion point",
          keys: combo(platforms, ["Ctrl", "T"]),
        },
      ],
    },
    {
      id: "find-comments-objects",
      title: "Find, comments, and objects",
      intro:
        "Search a presentation, add comments, select objects, and change their stacking and grouping.",
      shortcuts: [
        { id: "find", action: "Find text", keys: combo(platforms, ["Cmd", "F"]) },
        { id: "find-next", action: "Find the next match", keys: combo(platforms, ["Cmd", "G"]) },
        {
          id: "find-previous",
          action: "Find the previous match",
          keys: combo(platforms, ["Shift", "Cmd", "G"]),
        },
        {
          id: "find-selection",
          action: "Find the selected text",
          keys: combo(platforms, ["Cmd", "E"]),
        },
        { id: "replace", action: "Replace the current match", keys: combo(platforms, ["Return"]) },
        { id: "hide-find", action: "Hide the Find window", keys: combo(platforms, ["Esc"]) },
        {
          id: "lookup",
          action: "Look up the selected word",
          keys: combo(platforms, ["Ctrl", "Cmd", "D"]),
        },
        {
          id: "spelling",
          action: "Show spelling and grammar",
          keys: combo(platforms, ["Shift", "Cmd", ":"]),
        },
        { id: "comment", action: "Add a comment", keys: combo(platforms, ["Shift", "Cmd", "K"]) },
        { id: "save-comment", action: "Save a comment", keys: combo(platforms, ["Cmd", "Return"]) },
        {
          id: "next-comment",
          action: "Go to the next comment",
          keys: combo(platforms, ["Option", "Cmd", "K"]),
        },
        {
          id: "previous-comment",
          action: "Go to the previous comment",
          keys: combo(platforms, ["Option", "Shift", "Cmd", "K"]),
        },
        {
          id: "select-all-objects",
          action: "Select all objects",
          keys: combo(platforms, ["Cmd", "A"]),
        },
        {
          id: "deselect-objects",
          action: "Deselect all objects",
          keys: combo(platforms, ["Shift", "Cmd", "A"]),
        },
        { id: "next-object", action: "Select the next object", keys: combo(platforms, ["Tab"]) },
        {
          id: "previous-object",
          action: "Select the previous object",
          keys: combo(platforms, ["Shift", "Tab"]),
        },
        {
          id: "send-back",
          action: "Send an object to the back",
          keys: combo(platforms, ["Shift", "Cmd", "B"]),
        },
        {
          id: "send-back-one",
          action: "Send an object back one layer",
          keys: combo(platforms, ["Option", "Shift", "Cmd", "B"]),
        },
        {
          id: "bring-front",
          action: "Bring an object to the front",
          keys: combo(platforms, ["Shift", "Cmd", "F"]),
        },
        {
          id: "bring-forward-one",
          action: "Bring an object forward one layer",
          keys: combo(platforms, ["Option", "Shift", "Cmd", "F"]),
        },
        {
          id: "group",
          action: "Group selected objects",
          keys: combo(platforms, ["Option", "Cmd", "G"]),
        },
        {
          id: "ungroup",
          action: "Ungroup selected objects",
          keys: combo(platforms, ["Option", "Shift", "Cmd", "G"]),
        },
        { id: "lock", action: "Lock selected objects", keys: combo(platforms, ["Cmd", "L"]) },
        {
          id: "unlock",
          action: "Unlock selected objects",
          keys: combo(platforms, ["Option", "Cmd", "L"]),
        },
        {
          id: "duplicate-object",
          action: "Duplicate a selected object",
          keys: combo(platforms, ["Cmd", "D"]),
        },
        {
          id: "mask",
          action: "Mask or unmask an object",
          keys: combo(platforms, ["Shift", "Cmd", "M"]),
        },
        {
          id: "exit-object-editing",
          action: "Exit object text editing",
          keys: combo(platforms, ["Cmd", "Return"]),
        },
        {
          id: "placeholder-image",
          action: "Set a media placeholder",
          keys: combo(platforms, ["Ctrl", "Option", "Cmd", "I"]),
        },
        {
          id: "placeholder-text",
          action: "Set a text placeholder",
          keys: combo(platforms, ["Ctrl", "Option", "Cmd", "T"]),
        },
      ],
    },
    {
      id: "tables-and-presentation",
      title: "Tables and presentation mode",
      intro:
        "Insert equations and rows, then use the live presentation and video controls while presenting.",
      shortcuts: [
        {
          id: "equation",
          action: "Insert an equation",
          keys: combo(platforms, ["Option", "Cmd", "E"]),
        },
        {
          id: "add-row-above",
          action: "Add a row above the selected row",
          keys: combo(platforms, ["Option", "Up"]),
        },
        {
          id: "add-row-below",
          action: "Add a row below the selected row",
          keys: combo(platforms, ["Option", "Down"]),
        },
        {
          id: "select-table",
          action: "Select all content in a table",
          keys: combo(platforms, ["Cmd", "A"]),
        },
        {
          id: "stop-cell-editing",
          action: "Stop editing a table cell",
          keys: combo(platforms, ["Cmd", "Return"]),
        },
        {
          id: "play-presentation",
          action: "Play the presentation",
          keys: combo(platforms, ["Option", "Cmd", "P"]),
        },
        {
          id: "next-build",
          action: "Advance to the next build or slide",
          keys: combo(platforms, ["Right"]),
        },
        {
          id: "previous-build",
          action: "Go to the previous slide",
          keys: combo(platforms, ["Left"]),
        },
        {
          id: "next-no-animation",
          action: "Advance without animation",
          keys: combo(platforms, ["Shift", "Right"]),
        },
        {
          id: "next-slide-no-build",
          action: "Advance to the next slide without builds",
          keys: combo(platforms, ["Shift", "Down"]),
        },
        {
          id: "back-through-slides",
          action: "Go back through viewed slides",
          keys: combo(platforms, ["Z"]),
        },
        {
          id: "pause-presentation",
          action: "Pause the presentation",
          keys: combo(platforms, ["F"]),
        },
        { id: "black-screen", action: "Show a black screen", keys: combo(platforms, ["B"]) },
        { id: "white-screen", action: "Show a white screen", keys: combo(platforms, ["W"]) },
        { id: "pointer", action: "Show or hide the pointer", keys: combo(platforms, ["C"]) },
        { id: "slide-number", action: "Show the slide number", keys: combo(platforms, ["S"]) },
        {
          id: "presentation-help",
          action: "Show or hide presentation shortcuts",
          keys: combo(platforms, ["?"]),
        },
        { id: "end-presentation", action: "End the presentation", keys: combo(platforms, ["Esc"]) },
        { id: "video-play-pause", action: "Play a video", keys: combo(platforms, ["Space"]) },
        { id: "video-rewind", action: "Rewind a video", keys: combo(platforms, ["J"]) },
        { id: "video-forward", action: "Fast-forward a video", keys: combo(platforms, ["L"]) },
        {
          id: "video-beginning",
          action: "Go to the beginning of a video",
          keys: combo(platforms, ["I"]),
        },
        { id: "video-end", action: "Go to the end of a video", keys: combo(platforms, ["O"]) },
      ],
    },
  ],
};

export default keynote;
