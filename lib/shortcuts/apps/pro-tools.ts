import { perPlatform } from "../build.ts";
import type { AppShortcuts, Shortcut } from "../types.ts";

const platforms = ["windows", "macos"] as const;

const dual = (
  id: string,
  action: string,
  mac: string[],
  windows: string[],
  note?: string,
): Shortcut => ({
  id,
  action,
  keys: perPlatform(platforms, { macos: mac, windows }),
  ...(note ? { note } : {}),
});

const same = (id: string, action: string, keys: string[], note?: string): Shortcut =>
  dual(id, action, keys, keys, note);

export const proTools: AppShortcuts = {
  slug: "pro-tools",
  name: "Pro Tools",
  category: "Music production",
  platforms: [...platforms],
  versionContext:
    "Pro Tools 2026.4. You can customize most commands, and some need Pro Tools Ultimate or Studio, a numeric keypad, or a certain transport mode.",
  sourceUrl: "https://resources.avid.com/SupportFiles/PT/Pro_Tools_Shortcuts_2026.4.pdf",
  sourceLabel: "official Avid Pro Tools Shortcuts Guide",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "search-and-focus",
      title: "Search and shortcut focus",
      intro:
        "Open Pro Tools search, inspect shortcut assignments, and enable command focus in the Edit or Groups List window.",
      shortcuts: [
        dual(
          "edit-command-focus",
          "Enable or disable Edit window Commands Keyboard Focus",
          ["Cmd", "Option", "1"],
          ["Ctrl", "Alt", "1"],
        ),
        dual(
          "groups-command-focus",
          "Move keyboard focus to the Groups List",
          ["Cmd", "Option", "3"],
          ["Ctrl", "Alt", "3"],
        ),
        dual("search", "Open Pro Tools Search", ["Control", "Shift", "S"], ["Start", "Shift", "S"]),
        dual(
          "shortcut-window",
          "Open the Keyboard Shortcuts window",
          ["Control", "Shift", "K"],
          ["Start", "Shift", "K"],
        ),
        same("search-confirm", "Execute the selected search result", ["Return"]),
        same(
          "search-move",
          "Move through search results",
          ["Up Arrow"],
          "Down Arrow moves in the opposite direction.",
        ),
      ],
    },
    {
      id: "playback",
      title: "Playback",
      intro:
        "Start, stop, loop, pause, and move playback around the Edit selection with these Pro Tools transport commands.",
      shortcuts: [
        same("play-stop", "Start or stop playback", ["Space"]),
        same("half-speed-playback", "Play at half speed", ["Shift", "Space"]),
        dual("pause", "Pause and pre-prime the deck", ["Control", "Space"], ["Start", "Space"]),
        dual("online-playback", "Enable or disable online playback", ["Cmd", "J"], ["Ctrl", "J"]),
        dual("play-edit-selection", "Play the Edit selection", ["Option", "["], ["Alt", "["]),
        dual(
          "loop-playback",
          "Toggle loop playback",
          ["Cmd", "Shift", "L"],
          ["Ctrl", "Shift", "L"],
        ),
        dual(
          "dynamic-transport",
          "Toggle Dynamic Transport Mode",
          ["Cmd", "Control", "P"],
          ["Ctrl", "Start", "P"],
        ),
        dual("transport-master", "Toggle the transport master", ["Cmd", "\\"], ["Ctrl", "\\"]),
        same(
          "center-selection",
          "Center on the selection start or end",
          ["Left Arrow"],
          "Right Arrow centers on the opposite end when the selection exceeds the window.",
        ),
      ],
    },
    {
      id: "recording",
      title: "Recording",
      intro:
        "Start and stop recording, switch recording modes, and set loop or punch behavior from the Pro Tools transport.",
      shortcuts: [
        dual(
          "start-record",
          "Start recording",
          ["Cmd", "Space"],
          ["Ctrl", "Space"],
          "F12 and numeric keypad 3 also work.",
        ),
        dual("discard-take", "Stop recording and discard the take", ["Cmd", "."], ["Ctrl", "."]),
        dual(
          "half-speed-record",
          "Record at half speed",
          ["Cmd", "Shift", "Space"],
          ["Ctrl", "Shift", "Space"],
          "Shift+F12 also works.",
        ),
        dual(
          "online-record",
          "Enable or disable online record",
          ["Cmd", "Option", "Space"],
          ["Ctrl", "Alt", "Space"],
        ),
        dual("loop-record", "Toggle loop record", ["Option", "L"], ["Alt", "L"]),
        dual(
          "track-punch",
          "Toggle TrackPunch",
          ["Cmd", "Shift", "T"],
          ["Ctrl", "Shift", "T"],
          "Available in Pro Tools Ultimate only.",
        ),
        dual("quick-punch", "Toggle QuickPunch", ["Cmd", "Shift", "P"], ["Ctrl", "Shift", "P"]),
        same(
          "numeric-play-stop",
          "Play or stop in numeric keypad transport mode",
          ["0"],
          "Select Numeric Keypad: Transport in Operations Preferences first.",
        ),
        same("numeric-rewind", "Rewind in numeric keypad transport mode", ["1"]),
        same("numeric-forward", "Fast forward in numeric keypad transport mode", ["2"]),
        same("numeric-record", "Enable recording in numeric keypad transport mode", ["3"]),
        same("numeric-loop-playback", "Toggle loop playback in numeric keypad transport mode", [
          "4",
        ]),
        same("numeric-loop-record", "Toggle loop record in numeric keypad transport mode", ["5"]),
        same("numeric-quick-punch", "Toggle QuickPunch in numeric keypad transport mode", ["6"]),
        same("numeric-click", "Toggle click in numeric keypad transport mode", ["7"]),
        same("numeric-countoff", "Toggle countoff in numeric keypad transport mode", ["8"]),
        same(
          "numeric-midi-merge",
          "Toggle MIDI Merge or Replace in numeric keypad transport mode",
          ["9"],
        ),
      ],
    },
    {
      id: "edit-tools",
      title: "Edit modes and tools",
      intro:
        "Choose an Edit mode or tool, cycle modes, and switch Snap to Grid with computer-keyboard commands.",
      shortcuts: [
        dual("shuffle-mode", "Use Shuffle mode", ["F1"], ["F1"]),
        dual("slip-mode", "Use Slip mode", ["F2"], ["F2"]),
        dual("spot-mode", "Use Spot mode", ["F3"], ["F3"]),
        dual("grid-mode", "Use Grid mode", ["F4"], ["F4"]),
        same("snap-grid", "Enable Snap to Grid while in another Edit mode", ["Shift", "F4"]),
        same("cycle-edit-modes", "Cycle through Edit modes", ["`"], "This is the key above Tab."),
        same("cycle-edit-tools", "Cycle through Edit tools", ["Escape"]),
        dual("zoomer-tool", "Use the Zoomer tool", ["F5"], ["F5"]),
        dual("trimmer-tool", "Use the Trimmer tool", ["F6"], ["F6"]),
        dual("selector-tool", "Use the Selector tool", ["F7"], ["F7"]),
        dual("grabber-tool", "Use the Grabber tool", ["F8"], ["F8"]),
        dual("scrubber-tool", "Use the Scrubber tool", ["F9"], ["F9"]),
        dual("pencil-tool", "Use the Pencil tool", ["F10"], ["F10"]),
        dual("smart-tool", "Use the Smart Tool", ["Cmd", "7"], ["Ctrl", "7"]),
      ],
    },
    {
      id: "selection-and-navigation",
      title: "Selection and navigation",
      intro:
        "Move the Edit cursor, extend selections, jump between clips, and return to session boundaries with these navigation keys.",
      shortcuts: [
        dual(
          "tab-transients",
          "Enable or disable Tab to Transients",
          ["Cmd", "Option", "Tab"],
          ["Ctrl", "Alt", "T"],
        ),
        same(
          "next-transient",
          "Locate the cursor to the next transient",
          ["Tab"],
          "Tab to Transients must be enabled.",
        ),
        dual(
          "previous-transient",
          "Locate the cursor to the previous transient",
          ["Option", "Tab"],
          ["Ctrl", "Tab"],
          "Tab to Transients must be enabled.",
        ),
        dual("next-clip", "Go to and select the next clip", ["Control", "Tab"], ["Start", "Tab"]),
        dual(
          "previous-clip",
          "Go to and select the previous clip",
          ["Control", "Option", "Tab"],
          ["Ctrl", "Start", "Tab"],
        ),
        dual("song-start", "Go to the song start", ["Control", "Return"], ["Start", "Enter"]),
        dual("session-start", "Return to the start of the session", ["Return"], ["Enter"]),
        dual(
          "session-end",
          "Go to the end of the session",
          ["Option", "Return"],
          ["Ctrl", "Enter"],
        ),
        dual(
          "extend-session-start",
          "Extend the selection to the start of the session",
          ["Shift", "Return"],
          ["Shift", "Enter"],
        ),
        dual(
          "extend-session-end",
          "Extend the selection to the end of the session",
          ["Option", "Shift", "Return"],
          ["Ctrl", "Shift", "Enter"],
        ),
        same("extend-next-boundary", "Extend the selection to the next clip boundary", [
          "Shift",
          "Tab",
        ]),
        dual(
          "extend-previous-boundary",
          "Extend the selection to the previous clip boundary",
          ["Option", "Shift", "Tab"],
          ["Ctrl", "Shift", "Tab"],
        ),
        same("link-timeline-edit", "Link Timeline and Edit selection", ["Shift", "/"]),
        same("link-track-edit", "Link Track and Edit selection", ["Shift", "T"]),
        dual(
          "move-insertion-start",
          "Move insertion to the beginning of the Edit selection",
          ["Down Arrow"],
          ["Down Arrow"],
        ),
        dual(
          "move-insertion-end",
          "Move insertion to the end of the Edit selection",
          ["Up Arrow"],
          ["Up Arrow"],
        ),
      ],
    },
    {
      id: "editing-and-nudging",
      title: "Editing, nudging, and trimming",
      intro:
        "Nudge selections, trim clips, and remove playlist content with these Edit window commands.",
      shortcuts: [
        dual(
          "grid-value",
          "Change the Grid value",
          ["Control", "Option", "+"],
          ["Start", "Alt", "+"],
        ),
        dual("nudge-value", "Change the Nudge value", ["Cmd", "Option", "+"], ["Ctrl", "Alt", "+"]),
        same("nudge-back", "Nudge the Edit selection back", ["Numpad -"]),
        same("nudge-forward", "Nudge the Edit selection forward", ["Numpad +"]),
        dual("trim-left-edge", "Trim the left edge of a clip", ["Option", "+"], ["Alt", "+"]),
        dual("trim-right-edge", "Trim the right edge of a clip", ["Cmd", "+"], ["Ctrl", "+"]),
        same(
          "delete-selection",
          "Delete the selection in the playlist",
          ["Delete"],
          "Backspace also works.",
        ),
        dual(
          "snap-next",
          "Snap a clip to the next clip",
          ["Option", "Control", "."],
          ["Alt", "Start", "."],
        ),
        dual(
          "snap-previous",
          "Snap a clip to the previous clip",
          ["Option", "Control", ","],
          ["Alt", "Start", ","],
        ),
      ],
    },
    {
      id: "midi-and-clip-gain",
      title: "MIDI and clip gain",
      intro:
        "Transpose MIDI notes, adjust velocity, and edit clip gain with the Pro Tools editor shortcuts.",
      shortcuts: [
        same("midi-up", "Transpose a MIDI note up one semitone", ["Up Arrow"]),
        same("midi-down", "Transpose a MIDI note down one semitone", ["Down Arrow"]),
        dual(
          "midi-copy-up",
          "Copy and transpose a MIDI note up one semitone",
          ["Option", "Up Arrow"],
          ["Alt", "Up Arrow"],
        ),
        dual(
          "midi-copy-down",
          "Copy and transpose a MIDI note down one semitone",
          ["Option", "Down Arrow"],
          ["Alt", "Down Arrow"],
        ),
        same("midi-octave-up", "Transpose a MIDI note up one octave", ["Shift", "Up Arrow"]),
        same("midi-octave-down", "Transpose a MIDI note down one octave", ["Shift", "Down Arrow"]),
        dual(
          "midi-velocity-up",
          "Increase velocity by five",
          ["Cmd", "Up Arrow"],
          ["Ctrl", "Up Arrow"],
        ),
        dual(
          "midi-velocity-down",
          "Decrease velocity by five",
          ["Cmd", "Down Arrow"],
          ["Ctrl", "Down Arrow"],
        ),
        dual(
          "clip-gain-line",
          "Show or hide the Clip Gain line",
          ["Control", "Shift", "-"],
          ["Start", "Shift", "-"],
        ),
        dual(
          "clip-gain-breakpoint",
          "Add a Clip Gain breakpoint",
          ["Control", "Shift", "E"],
          ["Start", "Shift", "E"],
        ),
        dual(
          "clear-clip-gain",
          "Clear Clip Gain",
          ["Control", "Shift", "B"],
          ["Start", "Shift", "B"],
        ),
        dual("cut-clip-gain", "Cut Clip Gain", ["Control", "Shift", "X"], ["Start", "Shift", "X"]),
        dual(
          "copy-clip-gain",
          "Copy Clip Gain",
          ["Control", "Shift", "C"],
          ["Start", "Shift", "C"],
        ),
      ],
    },
    {
      id: "menus-and-dashboard",
      title: "Dashboard and menus",
      intro:
        "Open sessions, save work, and use the core Pro Tools menu commands from the dashboard and application menus.",
      shortcuts: [
        dual("open-dashboard", "Open the Dashboard", ["Cmd", "Option", "O"], ["Ctrl", "Alt", "O"]),
        dual("new-session", "Create a new session", ["Cmd", "N"], ["Ctrl", "N"]),
        dual("open-session", "Open a session", ["Cmd", "O"], ["Ctrl", "O"]),
        dual(
          "close-session",
          "Close the current session",
          ["Cmd", "Shift", "W"],
          ["Ctrl", "Shift", "W"],
        ),
        dual("save-session", "Save the session", ["Cmd", "S"], ["Ctrl", "S"]),
        dual("save-as", "Save the session as", ["Cmd", "Control", "S"], ["Ctrl", "Start", "S"]),
        dual("undo", "Undo", ["Cmd", "Z"], ["Ctrl", "Z"]),
        dual("redo", "Redo", ["Cmd", "Shift", "Z"], ["Ctrl", "Shift", "Z"]),
        dual("cut", "Cut", ["Cmd", "X"], ["Ctrl", "X"]),
        dual("copy", "Copy", ["Cmd", "C"], ["Ctrl", "C"]),
        dual("paste", "Paste", ["Cmd", "V"], ["Ctrl", "V"]),
        dual("select-all", "Select all", ["Cmd", "A"], ["Ctrl", "A"]),
      ],
    },
  ],
};

export default proTools;
