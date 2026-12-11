import type { AppShortcuts } from "../types.ts";

const win = (keys: string[]) => [{ platform: "windows" as const, keys }];

export const windows: AppShortcuts = {
  slug: "windows",
  name: "Windows",
  category: "Operating system",
  platforms: ["windows"],
  versionContext:
    "Windows 11 and Windows 10 defaults, with some keys only on Windows 11. Apps can override general keys, and some depend on a feature or setting.",
  sourceUrl:
    "https://support.microsoft.com/en-us/accessibility/windows/keyboard-shortcuts-in-windows",
  sourceLabel: "official Microsoft Windows shortcut reference",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "text-editing",
      title: "Text editing",
      intro:
        "Use these defaults in text fields and applications that follow the standard Windows editing conventions.",
      shortcuts: [
        { id: "backspace", action: "Delete the character to the left", keys: win(["Backspace"]) },
        { id: "delete", action: "Delete the character to the right", keys: win(["Delete"]) },
        { id: "select-all-text", action: "Select all text", keys: win(["Ctrl", "A"]) },
        {
          id: "copy-text",
          action: "Copy selected text",
          keys: win(["Ctrl", "C"]),
          note: "Ctrl+Insert also works.",
        },
        { id: "cut-text", action: "Cut selected text", keys: win(["Ctrl", "X"]) },
        {
          id: "paste-text",
          action: "Paste clipboard text",
          keys: win(["Ctrl", "V"]),
          note: "Shift+Insert also works.",
        },
        {
          id: "paste-plain-text",
          action: "Paste as plain text",
          keys: win(["Ctrl", "Shift", "V"]),
        },
        { id: "undo-text", action: "Undo the last typing", keys: win(["Ctrl", "Z"]) },
        { id: "redo-text", action: "Redo typing that was undone", keys: win(["Ctrl", "Y"]) },
        { id: "bold-text", action: "Apply bold formatting", keys: win(["Ctrl", "B"]) },
        { id: "italic-text", action: "Apply italic formatting", keys: win(["Ctrl", "I"]) },
        { id: "underline-text", action: "Apply underline formatting", keys: win(["Ctrl", "U"]) },
        { id: "find-text", action: "Find text", keys: win(["Ctrl", "F"]) },
        { id: "replace-text", action: "Find and replace text", keys: win(["Ctrl", "H"]) },
        {
          id: "word-left",
          action: "Move to the beginning of the previous word",
          keys: win(["Ctrl", "Left"]),
        },
        {
          id: "word-right",
          action: "Move to the beginning of the next word",
          keys: win(["Ctrl", "Right"]),
        },
        {
          id: "paragraph-up",
          action: "Move to the beginning of the previous paragraph",
          keys: win(["Ctrl", "Up"]),
        },
        {
          id: "paragraph-down",
          action: "Move to the beginning of the next paragraph",
          keys: win(["Ctrl", "Down"]),
        },
        {
          id: "document-start",
          action: "Move to the beginning of the document",
          keys: win(["Ctrl", "Home"]),
        },
        {
          id: "document-end",
          action: "Move to the end of the document",
          keys: win(["Ctrl", "End"]),
        },
        { id: "line-start", action: "Move to the beginning of the line", keys: win(["Home"]) },
        { id: "line-end", action: "Move to the end of the line", keys: win(["End"]) },
        {
          id: "select-word-left",
          action: "Select words backward",
          keys: win(["Ctrl", "Shift", "Left"]),
        },
        {
          id: "select-word-right",
          action: "Select words forward",
          keys: win(["Ctrl", "Shift", "Right"]),
        },
        {
          id: "select-document-start",
          action: "Select to the beginning of the document",
          keys: win(["Ctrl", "Shift", "Home"]),
        },
        {
          id: "select-document-end",
          action: "Select to the end of the document",
          keys: win(["Ctrl", "Shift", "End"]),
        },
        {
          id: "select-line-left",
          action: "Select to the beginning of the line",
          keys: win(["Shift", "Home"]),
        },
        {
          id: "select-line-right",
          action: "Select to the end of the line",
          keys: win(["Shift", "End"]),
        },
        { id: "select-page-up", action: "Select one page upward", keys: win(["Shift", "Page Up"]) },
        {
          id: "select-page-down",
          action: "Select one page downward",
          keys: win(["Shift", "Page Down"]),
        },
      ],
    },
    {
      id: "desktop",
      title: "Desktop and system",
      intro:
        "Open system surfaces, switch applications, manage windows, refresh a view, and reach security or task-management controls.",
      shortcuts: [
        { id: "start", action: "Open or close Start", keys: win(["Win"]) },
        { id: "switch-apps", action: "Switch between open apps", keys: win(["Alt", "Tab"]) },
        {
          id: "switch-apps-all",
          action: "View all open apps and switch with arrows",
          keys: win(["Ctrl", "Alt", "Tab"]),
        },
        {
          id: "cycle-opened",
          action: "Cycle through windows in opening order",
          keys: win(["Alt", "Esc"]),
        },
        { id: "close-window", action: "Close the active window", keys: win(["Alt", "F4"]) },
        {
          id: "window-menu",
          action: "Open the active window's context menu",
          keys: win(["Alt", "Space"]),
        },
        { id: "go-back", action: "Go back", keys: win(["Alt", "Left"]) },
        { id: "go-forward", action: "Go forward", keys: win(["Alt", "Right"]) },
        { id: "screen-up", action: "Move up one screen", keys: win(["Alt", "Page Up"]) },
        { id: "screen-down", action: "Move down one screen", keys: win(["Alt", "Page Down"]) },
        {
          id: "refresh",
          action: "Refresh the current window",
          keys: win(["Ctrl", "R"]),
          note: "F5 also works.",
        },
        { id: "task-manager", action: "Open Task Manager", keys: win(["Ctrl", "Shift", "Esc"]) },
        {
          id: "security-screen",
          action: "Open the Windows security screen",
          keys: win(["Ctrl", "Alt", "Delete"]),
        },
        { id: "stop-task", action: "Stop or leave the current task", keys: win(["Esc"]) },
        { id: "menu-bar", action: "Activate the menu bar", keys: win(["F10"]) },
        { id: "cycle-elements", action: "Cycle through elements in a window", keys: win(["F6"]) },
        {
          id: "print-screen",
          action: "Capture the screen or open screen snipping",
          keys: win(["PrtScn"]),
          note: "The exact behavior depends on the Print Screen setting.",
        },
        {
          id: "shift-delete",
          action: "Delete without moving to the Recycle Bin",
          keys: win(["Shift", "Delete"]),
        },
        {
          id: "context-menu",
          action: "Open the selected item's shortcut menu",
          keys: win(["Shift", "F10"]),
        },
      ],
    },
    {
      id: "windows-key",
      title: "Windows key shortcuts",
      intro:
        "Use the Windows key to open system tools, arrange windows, switch input and notifications, and reach built-in Windows features.",
      shortcuts: [
        { id: "action-center", action: "Open Action Center", keys: win(["Win", "A"]) },
        { id: "notification-area", action: "Focus the notification area", keys: win(["Win", "B"]) },
        {
          id: "copilot",
          action: "Open Copilot or Windows Search",
          keys: win(["Win", "C"]),
          note: "The result depends on Copilot availability and its current setting.",
        },
        { id: "hdr", action: "Toggle HDR", keys: win(["Win", "Alt", "B"]) },
        {
          id: "date-time",
          action: "Show or hide the date and time",
          keys: win(["Win", "Alt", "D"]),
        },
        {
          id: "snap-bottom",
          action: "Snap the active window to the bottom half",
          keys: win(["Win", "Alt", "Down"]),
        },
        {
          id: "snap-top",
          action: "Snap the active window to the top half",
          keys: win(["Win", "Alt", "Up"]),
        },
        { id: "peek-desktop", action: "Temporarily peek at the desktop", keys: win(["Win", ","]) },
        {
          id: "color-filters",
          action: "Toggle color filters",
          keys: win(["Win", "Ctrl", "C"]),
          note: "Color filters must be enabled in Settings first.",
        },
        { id: "narrator", action: "Open Narrator", keys: win(["Win", "Ctrl", "Enter"]) },
        {
          id: "network-devices",
          action: "Search for devices on a network",
          keys: win(["Win", "Ctrl", "F"]),
        },
        { id: "quick-assist", action: "Open Quick Assist", keys: win(["Win", "Ctrl", "Q"]) },
        {
          id: "wake-display",
          action: "Wake a blank or black screen",
          keys: win(["Win", "Ctrl", "Shift", "B"]),
        },
        {
          id: "sound-output",
          action: "Open sound output quick settings",
          keys: win(["Win", "Ctrl", "V"]),
        },
        { id: "show-desktop", action: "Show or hide the desktop", keys: win(["Win", "D"]) },
        { id: "file-explorer", action: "Open File Explorer", keys: win(["Win", "E"]) },
        { id: "feedback", action: "Open Feedback Hub", keys: win(["Win", "F"]) },
        { id: "game-bar", action: "Open Game Bar", keys: win(["Win", "G"]) },
        { id: "dictation", action: "Open voice dictation", keys: win(["Win", "H"]) },
        {
          id: "window-except-active",
          action: "Minimize or restore all other windows",
          keys: win(["Win", "Home"]),
        },
        { id: "settings", action: "Open Settings", keys: win(["Win", "I"]) },
        { id: "connect", action: "Open Cast or the Connect quick action", keys: win(["Win", "K"]) },
        { id: "lock", action: "Lock the PC or switch accounts", keys: win(["Win", "L"]) },
        { id: "minimize-all", action: "Minimize all windows", keys: win(["Win", "M"]) },
        { id: "orientation", action: "Lock device orientation", keys: win(["Win", "O"]) },
        {
          id: "presentation",
          action: "Choose a presentation display mode",
          keys: win(["Win", "P"]),
        },
        { id: "run", action: "Open the Run dialog", keys: win(["Win", "R"]) },
        {
          id: "screen-capture",
          action: "Select a region for a screen capture",
          keys: win(["Win", "Shift", "S"]),
        },
        {
          id: "input-language-back",
          action: "Switch backward through input languages",
          keys: win(["Win", "Shift", "Space"]),
        },
        {
          id: "stretch-window",
          action: "Stretch the window from top to bottom",
          keys: win(["Win", "Shift", "Up"]),
        },
        {
          id: "notifications-cycle",
          action: "Cycle through notifications",
          keys: win(["Win", "Shift", "V"]),
        },
        {
          id: "input-language-forward",
          action: "Switch forward through input languages",
          keys: win(["Win", "Space"]),
        },
        { id: "task-view", action: "Open Task View", keys: win(["Win", "Tab"]) },
        { id: "maximize", action: "Maximize the active window", keys: win(["Win", "Up"]) },
        {
          id: "clipboard-history",
          action: "Open clipboard history",
          keys: win(["Win", "V"]),
          note: "Clipboard history must be enabled the first time.",
        },
        { id: "widgets", action: "Open Widgets", keys: win(["Win", "W"]) },
        { id: "quick-link", action: "Open the Quick Link menu", keys: win(["Win", "X"]) },
        { id: "snap-layouts", action: "Open snap layouts", keys: win(["Win", "Z"]) },
      ],
    },
    {
      id: "command-prompt",
      title: "Command Prompt",
      intro:
        "These bindings apply to the Windows Command Prompt, including its selection, scrolling, mark mode, and command-line history behavior.",
      shortcuts: [
        {
          id: "prompt-copy",
          action: "Copy selected text",
          keys: win(["Ctrl", "C"]),
          note: "Ctrl+Insert also works.",
        },
        {
          id: "prompt-paste",
          action: "Paste selected text",
          keys: win(["Ctrl", "V"]),
          note: "Shift+Insert also works.",
        },
        { id: "mark-mode", action: "Enter Mark mode", keys: win(["Ctrl", "M"]) },
        {
          id: "block-selection",
          action: "Begin block selection",
          keys: win(["Alt", "Selection key"]),
        },
        { id: "prompt-page-up", action: "Move the cursor one page up", keys: win(["Page Up"]) },
        {
          id: "prompt-page-down",
          action: "Move the cursor one page down",
          keys: win(["Page Down"]),
        },
        {
          id: "buffer-start",
          action: "Move to the buffer beginning in Mark mode",
          keys: win(["Ctrl", "Home"]),
        },
        {
          id: "buffer-end",
          action: "Move to the buffer end in Mark mode",
          keys: win(["Ctrl", "End"]),
        },
        {
          id: "history-line-up",
          action: "Move up one line in output history",
          keys: win(["Ctrl", "Up"]),
        },
        {
          id: "history-line-down",
          action: "Move down one line in output history",
          keys: win(["Ctrl", "Down"]),
        },
        {
          id: "command-line-left",
          action: "Delete to the left when the command line is active",
          keys: win(["Ctrl", "Home"]),
        },
        {
          id: "command-line-right",
          action: "Delete to the right when the command line is active",
          keys: win(["Ctrl", "End"]),
        },
      ],
    },
    {
      id: "file-explorer-and-dialogs",
      title: "File Explorer and dialogs",
      intro:
        "Move through folders, tabs, search, panes, and selected files in File Explorer, and through controls in dialog boxes.",
      shortcuts: [
        {
          id: "address-bar",
          action: "Select the File Explorer address bar",
          keys: win(["Alt", "D"]),
          note: "Ctrl+L or F4 also focuses it.",
        },
        {
          id: "explorer-search",
          action: "Select the File Explorer search box",
          keys: win(["Ctrl", "E"]),
          note: "Ctrl+F also works.",
        },
        {
          id: "new-explorer-window",
          action: "Open a new File Explorer window",
          keys: win(["Ctrl", "N"]),
        },
        {
          id: "new-explorer-tab",
          action: "Open a new File Explorer tab",
          keys: win(["Ctrl", "T"]),
        },
        {
          id: "close-explorer-tab",
          action: "Close the active File Explorer tab",
          keys: win(["Ctrl", "W"]),
        },
        {
          id: "next-explorer-tab",
          action: "Move to the next File Explorer tab",
          keys: win(["Ctrl", "Tab"]),
        },
        {
          id: "previous-explorer-tab",
          action: "Move to the previous File Explorer tab",
          keys: win(["Ctrl", "Shift", "Tab"]),
        },
        {
          id: "explorer-tab-number",
          action: "Move to a File Explorer tab by number",
          keys: win(["Ctrl", "1-9"]),
        },
        { id: "preview-pane", action: "Show or hide the preview pane", keys: win(["Alt", "P"]) },
        {
          id: "details-pane",
          action: "Show or hide the details pane",
          keys: win(["Alt", "Shift", "P"]),
        },
        { id: "parent-folder", action: "Move up one folder level", keys: win(["Alt", "Up"]) },
        {
          id: "previous-folder",
          action: "View the previous folder",
          keys: win(["Alt", "Left"]),
          note: "Backspace also works.",
        },
        { id: "next-folder", action: "View the next folder", keys: win(["Alt", "Right"]) },
        {
          id: "expand-tree",
          action:
            "Expand all folders in the navigation pane (Windows 11); display folders above the selection (Windows 10)",
          keys: win(["Ctrl", "Shift", "E"]),
        },
        { id: "new-folder", action: "Create a new folder", keys: win(["Ctrl", "Shift", "N"]) },
        { id: "rename-item", action: "Rename the selected item", keys: win(["F2"]) },
        { id: "search-file", action: "Search for a file or folder", keys: win(["F3"]) },
        { id: "refresh-explorer", action: "Refresh File Explorer", keys: win(["F5"]) },
        {
          id: "explorer-elements",
          action: "Cycle through File Explorer elements",
          keys: win(["F6"]),
        },
        {
          id: "maximize-explorer",
          action: "Maximize or minimize the active window",
          keys: win(["F11"]),
        },
        {
          id: "dialog-next-tab",
          action: "Move forward through dialog tabs",
          keys: win(["Ctrl", "Tab"]),
        },
        {
          id: "dialog-previous-tab",
          action: "Move backward through dialog tabs",
          keys: win(["Ctrl", "Shift", "Tab"]),
        },
        {
          id: "dialog-tab-number",
          action: "Move to a dialog tab by number",
          keys: win(["Ctrl", "1-9"]),
        },
        {
          id: "dialog-next-option",
          action: "Move forward through dialog options",
          keys: win(["Tab"]),
        },
        {
          id: "dialog-previous-option",
          action: "Move backward through dialog options",
          keys: win(["Shift", "Tab"]),
        },
      ],
    },
    {
      id: "desktops-taskbar-and-settings",
      title: "Virtual desktops, taskbar, and Settings",
      intro:
        "Create and move between virtual desktops, focus pinned taskbar apps, and navigate the Settings app with keyboard-only controls.",
      shortcuts: [
        { id: "new-desktop", action: "Create a virtual desktop", keys: win(["Win", "Ctrl", "D"]) },
        {
          id: "desktop-right",
          action: "Switch to the virtual desktop on the right",
          keys: win(["Win", "Ctrl", "Right"]),
        },
        {
          id: "desktop-left",
          action: "Switch to the virtual desktop on the left",
          keys: win(["Win", "Ctrl", "Left"]),
        },
        {
          id: "close-desktop",
          action: "Close the current virtual desktop",
          keys: win(["Win", "Ctrl", "F4"]),
        },
        {
          id: "taskbar-focus",
          action: "Focus the first notification-area icon",
          keys: win(["Win", "B"]),
        },
        {
          id: "taskbar-app",
          action: "Open or switch to a pinned taskbar app",
          keys: win(["Win", "0-9"]),
        },
        {
          id: "taskbar-new-instance",
          action: "Start another pinned app instance",
          keys: win(["Win", "Shift", "0-9"]),
        },
        {
          id: "taskbar-jump-list",
          action: "Open a pinned app's jump list",
          keys: win(["Win", "Alt", "0-9"]),
        },
        {
          id: "taskbar-last-window",
          action: "Switch to a pinned app's last active window",
          keys: win(["Win", "Ctrl", "0-9"]),
        },
        {
          id: "taskbar-admin",
          action: "Open a new pinned app instance as administrator",
          keys: win(["Win", "Ctrl", "Shift", "0-9"]),
        },
        { id: "taskbar-cycle", action: "Cycle through taskbar apps", keys: win(["Win", "T"]) },
        {
          id: "taskbar-cycle-back",
          action: "Cycle backward through taskbar apps",
          keys: win(["Win", "Shift", "T"]),
        },
        { id: "settings-back", action: "Navigate back in Settings", keys: win(["Backspace"]) },
        {
          id: "settings-focus",
          action: "Cycle forward through Settings regions",
          keys: win(["Tab"]),
        },
        { id: "settings-select", action: "Select the focused Settings item", keys: win(["Enter"]) },
      ],
    },
  ],
};

export default windows;
