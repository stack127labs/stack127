import { combo, perPlatform } from "../build.ts";
import type { AppShortcuts } from "../types.ts";

const platforms = ["windows", "macos", "linux"] as const;

export const brave: AppShortcuts = {
  slug: "brave",
  name: "Brave",
  category: "Web browser",
  platforms: [...platforms],
  versionContext:
    "Windows and Linux share the same keys; macOS has its own. You can change shortcuts in Settings > System > Shortcuts.",
  sourceUrl:
    "https://support.brave.app/hc/en-us/articles/360032272171-What-keyboard-shortcuts-can-I-use-in-Brave",
  sourceLabel: "official Brave keyboard shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "tabs-and-windows",
      title: "Tabs and windows",
      intro:
        "Create, close, restore, move, and resize browser windows without losing the page you are reading.",
      shortcuts: [
        { id: "new-tab", action: "New tab", keys: combo(platforms, ["Ctrl", "T"], ["Cmd", "T"]) },
        {
          id: "new-window",
          action: "New window",
          keys: combo(platforms, ["Ctrl", "N"], ["Cmd", "N"]),
        },
        {
          id: "private-window",
          action: "New private window",
          keys: combo(platforms, ["Ctrl", "Shift", "N"], ["Cmd", "Shift", "N"]),
        },
        {
          id: "reopen-tab",
          action: "Reopen the last closed tab",
          keys: combo(platforms, ["Ctrl", "Shift", "T"], ["Cmd", "Shift", "T"]),
        },
        {
          id: "next-tab",
          action: "Open the next tab",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Tab"],
            macos: ["Cmd", "Option", "Right"],
            linux: ["Ctrl", "Tab"],
          }),
          note: "Ctrl+Page Down also works on Windows and Linux. Cmd+Option+Left, or Ctrl+Shift+Tab, goes to the previous tab.",
        },
        {
          id: "previous-tab",
          action: "Open the previous tab",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Tab"],
            macos: ["Cmd", "Option", "Left"],
            linux: ["Ctrl", "Shift", "Tab"],
          }),
          note: "Ctrl+Page Up also works on Windows and Linux.",
        },
        {
          id: "tab-by-number",
          action: "Jump to a tab by position",
          keys: combo(platforms, ["Ctrl", "1"], ["Cmd", "1"]),
          note: "1 through 8 choose a position. 9 goes to the last tab.",
        },
        {
          id: "go-home",
          action: "Open the home page",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Home"],
            macos: ["Cmd", "Shift", "H"],
            linux: ["Alt", "Home"],
          }),
        },
        {
          id: "close-tab",
          action: "Close the current tab",
          keys: combo(platforms, ["Ctrl", "W"], ["Cmd", "W"]),
          note: "Ctrl+F4 also closes a tab on Windows and Linux.",
        },
        {
          id: "close-window",
          action: "Close the current window",
          keys: combo(platforms, ["Ctrl", "Shift", "W"], ["Cmd", "Shift", "W"]),
        },
        {
          id: "minimize-window",
          action: "Minimize the current window",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Space", "N"],
            macos: ["Cmd", "M"],
            linux: ["Alt", "Space", "N"],
          }),
        },
        {
          id: "maximize-window",
          action: "Maximize the current window",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Space", "X"],
            linux: ["Alt", "Space", "X"],
          }),
          note: "Brave doesn't list a macOS shortcut for this.",
        },
        {
          id: "quit",
          action: "Quit Brave",
          keys: perPlatform(platforms, {
            windows: ["Alt", "F", "then", "X"],
            macos: ["Cmd", "Q"],
            linux: ["Alt", "F", "then", "X"],
          }),
        },
      ],
    },
    {
      id: "browser-tools",
      title: "Browser tools",
      intro:
        "Open bookmarks, history, downloads, developer tools, settings, and other Brave controls from the keyboard.",
      shortcuts: [
        {
          id: "menu",
          action: "Open the Brave menu",
          keys: perPlatform(platforms, { windows: ["Alt", "F"], linux: ["Alt", "F"] }),
          note: "Alt+E or F10 then Enter also opens the menu on Windows and Linux.",
        },
        {
          id: "bookmarks-bar",
          action: "Show or hide the bookmarks bar",
          keys: combo(platforms, ["Ctrl", "Shift", "B"], ["Cmd", "Shift", "B"]),
        },
        {
          id: "bookmark-manager",
          action: "Open Bookmark Manager",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "O"],
            macos: ["Cmd", "Option", "B"],
            linux: ["Ctrl", "Shift", "O"],
          }),
        },
        {
          id: "history",
          action: "Open history",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "H"],
            macos: ["Cmd", "Y"],
            linux: ["Ctrl", "H"],
          }),
        },
        {
          id: "downloads",
          action: "Open downloads",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "J"],
            macos: ["Cmd", "Shift", "J"],
            linux: ["Ctrl", "J"],
          }),
        },
        {
          id: "task-manager",
          action: "Open the Brave Task Manager",
          keys: perPlatform(platforms, { windows: ["Shift", "Esc"], linux: ["Shift", "Esc"] }),
        },
        {
          id: "first-toolbar",
          action: "Focus the first item in the toolbar",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "T"],
            linux: ["Shift", "Alt", "T"],
          }),
          note: "Brave does not list a macOS equivalent for this action.",
        },
        {
          id: "last-toolbar",
          action: "Focus the rightmost item in the toolbar",
          keys: perPlatform(platforms, { windows: ["F10"], linux: ["F10"] }),
          note: "Brave does not list a macOS equivalent for this action.",
        },
        {
          id: "cycle-focus",
          action: "Move focus between unfocused dialogs and toolbars",
          keys: perPlatform(platforms, { windows: ["F6"], linux: ["F6"] }),
          note: "Brave doesn't list a macOS shortcut for this.",
        },
        {
          id: "clear-data",
          action: "Open Clear Browsing Data",
          keys: combo(platforms, ["Ctrl", "Shift", "Delete"], ["Cmd", "Shift", "Delete"]),
        },
        {
          id: "devtools",
          action: "Open Developer Tools",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "J"],
            macos: ["Cmd", "Option", "I"],
            linux: ["Ctrl", "Shift", "J"],
          }),
          note: "F12 also opens Developer Tools on Windows and Linux.",
        },
        {
          id: "help",
          action: "Open Brave Help",
          keys: perPlatform(platforms, { windows: ["F1"], linux: ["F1"] }),
        },
        {
          id: "profile",
          action: "Open the profile menu",
          keys: combo(platforms, ["Ctrl", "Shift", "M"], ["Cmd", "Shift", "M"]),
        },
      ],
    },
    {
      id: "address-bar-and-search",
      title: "Address bar and search",
      intro:
        "Focus the address bar, choose a search engine, remove suggestions, and move through page-search matches.",
      shortcuts: [
        {
          id: "focus-address-bar",
          action: "Focus the address bar",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "L"],
            macos: ["Cmd", "L"],
            linux: ["Ctrl", "L"],
          }),
          note: "Alt+D or F6 also works on Windows and Linux.",
        },
        {
          id: "search-anywhere",
          action: "Search from anywhere on the page",
          keys: perPlatform(platforms, { windows: ["Ctrl", "K"], linux: ["Ctrl", "K"] }),
          note: "Ctrl+E also works on Windows and Linux.",
        },
        {
          id: "search-other-engine",
          action: "Search with another search engine",
          keys: combo(platforms, ["{shortcut name}", "then", "Tab"]),
          note: "Type the engine's shortcut name in the address bar first.",
        },
        {
          id: "address-www-com",
          action: "Add www. and .com to a site name",
          keys: combo(platforms, ["Ctrl", "Enter"], ["Ctrl", "Return"]),
        },
        {
          id: "address-new-tab",
          action: "Open an address-bar search in a new tab",
          keys: perPlatform(platforms, { windows: ["Alt", "Enter"], linux: ["Alt", "Enter"] }),
        },
        {
          id: "remove-prediction",
          action: "Remove a highlighted address-bar prediction",
          keys: perPlatform(platforms, {
            windows: ["Down", "Shift", "Delete"],
            macos: ["Down", "Shift", "Fn", "Delete"],
            linux: ["Down", "Shift", "Delete"],
          }),
        },
        {
          id: "find",
          action: "Find text on the current page",
          keys: combo(platforms, ["Ctrl", "F"], ["Cmd", "F"]),
          note: "F3 also opens Find on Windows and Linux.",
        },
        {
          id: "find-next",
          action: "Go to the next find match",
          keys: combo(platforms, ["Ctrl", "G"], ["Cmd", "G"]),
        },
        {
          id: "find-previous",
          action: "Go to the previous find match",
          keys: combo(platforms, ["Ctrl", "Shift", "G"], ["Cmd", "Shift", "G"]),
        },
      ],
    },
    {
      id: "page-and-editing",
      title: "Page and editing",
      intro:
        "Reload, print, save, zoom, scroll, focus links, and edit text fields without reaching for the page menu.",
      shortcuts: [
        {
          id: "back",
          action: "Go back one page",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Left"],
            macos: ["Cmd", "["],
            linux: ["Alt", "Left"],
          }),
        },
        {
          id: "forward",
          action: "Go forward one page",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Right"],
            macos: ["Cmd", "]"],
            linux: ["Alt", "Right"],
          }),
        },
        {
          id: "reload",
          action: "Reload the current page",
          keys: perPlatform(platforms, { windows: ["Ctrl", "R"], linux: ["Ctrl", "R"] }),
          note: "F5 also reloads on Windows and Linux.",
        },
        {
          id: "hard-reload",
          action: "Reload ignoring cached content",
          keys: combo(platforms, ["Ctrl", "Shift", "R"], ["Cmd", "Shift", "R"]),
          note: "Shift+F5 is an equivalent Windows and Linux binding.",
        },
        { id: "stop-loading", action: "Stop page loading", keys: combo(platforms, ["Esc"]) },
        {
          id: "print",
          action: "Print the current page",
          keys: combo(platforms, ["Ctrl", "P"], ["Cmd", "P"]),
        },
        {
          id: "save-page",
          action: "Save the current page",
          keys: combo(platforms, ["Ctrl", "S"], ["Cmd", "S"]),
        },
        {
          id: "open-file",
          action: "Open a file from the computer",
          keys: combo(platforms, ["Ctrl", "O"], ["Cmd", "O"]),
        },
        {
          id: "view-source",
          action: "View the page source",
          keys: combo(platforms, ["Ctrl", "U"], ["Cmd", "Option", "U"]),
        },
        {
          id: "bookmark-page",
          action: "Bookmark the current page",
          keys: combo(platforms, ["Ctrl", "D"], ["Cmd", "D"]),
        },
        {
          id: "bookmark-all-tabs",
          action: "Bookmark all open tabs",
          keys: combo(platforms, ["Ctrl", "Shift", "D"], ["Cmd", "Shift", "D"]),
        },
        {
          id: "fullscreen",
          action: "Toggle full-screen mode",
          keys: perPlatform(platforms, {
            windows: ["F11"],
            macos: ["Cmd", "Ctrl", "F"],
            linux: ["F11"],
          }),
        },
        { id: "zoom-in", action: "Zoom in", keys: combo(platforms, ["Ctrl", "+"], ["Cmd", "+"]) },
        { id: "zoom-out", action: "Zoom out", keys: combo(platforms, ["Ctrl", "-"], ["Cmd", "-"]) },
        {
          id: "zoom-reset",
          action: "Reset page zoom",
          keys: combo(platforms, ["Ctrl", "0"], ["Cmd", "0"]),
        },
        {
          id: "focus-next",
          action: "Move focus to the next link or control",
          keys: combo(platforms, ["Tab"]),
        },
        {
          id: "focus-previous",
          action: "Move focus to the previous link or control",
          keys: combo(platforms, ["Shift", "Tab"]),
        },
        {
          id: "scroll-page-down",
          action: "Scroll down one screen",
          keys: combo(platforms, ["Space"]),
        },
        {
          id: "scroll-page-up",
          action: "Scroll up one screen",
          keys: combo(platforms, ["Shift", "Space"]),
        },
        {
          id: "top-of-page",
          action: "Go to the top of the page",
          keys: perPlatform(platforms, { windows: ["Home"], linux: ["Home"] }),
        },
        {
          id: "bottom-of-page",
          action: "Go to the bottom of the page",
          keys: combo(platforms, ["End"]),
        },
        {
          id: "word-back",
          action: "Move back one word in a text field",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Left"],
            macos: ["Option", "Left"],
            linux: ["Ctrl", "Left"],
          }),
        },
        {
          id: "word-forward",
          action: "Move forward one word in a text field",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Right"],
            macos: ["Option", "Right"],
            linux: ["Ctrl", "Right"],
          }),
        },
        {
          id: "delete-word-back",
          action: "Delete the previous word in a text field",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Backspace"],
            macos: ["Option", "Delete"],
            linux: ["Ctrl", "Backspace"],
          }),
        },
      ],
    },
  ],
};

export default brave;
