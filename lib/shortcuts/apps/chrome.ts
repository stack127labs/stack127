import { combo, perPlatform } from "../build.ts";
import type { AppShortcuts } from "../types.ts";

const platforms = ["windows", "macos", "linux"] as const;

export const chrome: AppShortcuts = {
  slug: "chrome",
  name: "Google Chrome",
  category: "Web browser",
  platforms: [...platforms],
  versionContext:
    "Chrome uses different defaults on Mac and Windows/Linux. Some shortcuts depend on whether the page, address bar, or a dialog has focus.",
  sourceUrl: "https://support.google.com/chrome/answer/157179",
  sourceLabel: "official Chrome keyboard shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "tabs-and-windows",
      title: "Tabs and windows",
      intro: "Open, close, restore, reorder, select, and move between Chrome tabs and windows.",
      shortcuts: [
        { id: "new-tab", action: "New tab", keys: combo(platforms, ["Ctrl", "T"], ["Cmd", "T"]) },
        {
          id: "new-window",
          action: "New window",
          keys: combo(platforms, ["Ctrl", "N"], ["Cmd", "N"]),
        },
        {
          id: "incognito-window",
          action: "New Incognito window",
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
          note: "Ctrl+Page Down also works on Windows and Linux. Cmd+Option+Left, or Ctrl+Shift+Tab, goes back.",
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
          note: "1 through 8 choose a tab by position. 9 goes to the last tab.",
        },
        {
          id: "last-tab",
          action: "Jump to the last tab",
          keys: combo(platforms, ["Ctrl", "9"], ["Cmd", "9"]),
        },
        {
          id: "move-tab-left",
          action: "Move the current tab left",
          keys: combo(platforms, ["Ctrl", "Shift", "Page Up"], ["Ctrl", "Shift", "Page Up"]),
          note: "Use Page Down instead of Page Up to move it right. Chrome documents Ctrl for this command on macOS.",
        },
        {
          id: "select-tabs",
          action: "Select multiple tabs",
          keys: perPlatform(platforms, {
            windows: ["F6", "then", "F6", "then", "Shift", "Arrow"],
            macos: ["Ctrl", "F6", "then", "Shift", "Arrow"],
            linux: ["F6", "then", "F6", "then", "Shift", "Arrow"],
          }),
          note: "Use the arrow keys alone to move between tabs. The exact focus path matters.",
        },
        {
          id: "fullscreen",
          action: "Toggle full-screen mode",
          keys: perPlatform(platforms, { windows: ["F11"], macos: ["Fn", "F"], linux: ["F11"] }),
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
          note: "Chrome's official macOS list does not provide a maximize binding.",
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
          id: "quit",
          action: "Quit Chrome",
          keys: perPlatform(platforms, {
            windows: ["Alt", "F", "X"],
            macos: ["Cmd", "Q"],
            linux: ["Alt", "F", "X"],
          }),
        },
      ],
    },
    {
      id: "navigation",
      title: "Navigation",
      intro:
        "Move through browsing history, reload a page, stop loading, and return to the home page.",
      shortcuts: [
        {
          id: "back",
          action: "Go back one page",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Left"],
            macos: ["Cmd", "["],
            linux: ["Alt", "Left"],
          }),
          note: "Cmd+Left also works on macOS.",
        },
        {
          id: "forward",
          action: "Go forward one page",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Right"],
            macos: ["Cmd", "]"],
            linux: ["Alt", "Right"],
          }),
          note: "Cmd+Right also works on macOS.",
        },
        {
          id: "home-page",
          action: "Open the home page",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Home"],
            macos: ["Cmd", "Shift", "H"],
            linux: ["Alt", "Home"],
          }),
        },
        {
          id: "reload",
          action: "Reload the current page",
          keys: combo(platforms, ["Ctrl", "R"], ["Cmd", "R"]),
          note: "F5 also reloads on Windows and Linux.",
        },
        {
          id: "hard-reload",
          action: "Reload ignoring cached content",
          keys: combo(platforms, ["Ctrl", "Shift", "R"], ["Cmd", "Shift", "R"]),
          note: "Shift+F5 is an equivalent Windows and Linux binding.",
        },
        {
          id: "stop-loading",
          action: "Stop page loading",
          keys: combo(platforms, ["Esc"], ["Cmd", "."]),
        },
      ],
    },
    {
      id: "address-bar",
      title: "Address bar",
      intro:
        "Focus the omnibox, search with another engine, open typed addresses elsewhere, and remove unwanted suggestions.",
      shortcuts: [
        {
          id: "focus-address-bar",
          action: "Focus the address bar",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "L"],
            macos: ["Cmd", "L"],
            linux: ["Ctrl", "L"],
          }),
          note: "F6 or Alt+D also works on Windows and Linux.",
        },
        {
          id: "search-anywhere",
          action: "Search from anywhere on the page",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "K"],
            macos: ["Cmd", "K"],
            linux: ["Ctrl", "K"],
          }),
          note: "Ctrl+E also works on Windows and Linux.",
        },
        {
          id: "search-other-engine",
          action: "Search with another search engine",
          keys: combo(platforms, ["{shortcut name}", "then", "Tab"]),
          note: "Type the engine's shortcut name in the address bar first.",
        },
        {
          id: "add-www-com",
          action: "Add www. and .com to a site name",
          keys: combo(platforms, ["Ctrl", "Enter"], ["Cmd", "Enter"]),
          note: "Type the site name first.",
        },
        {
          id: "address-new-window",
          action: "Open the typed address in a new window",
          keys: combo(platforms, ["Ctrl", "Shift", "Enter"], ["Cmd", "Shift", "Enter"]),
          note: "Type an address in the address bar first.",
        },
        {
          id: "address-new-tab",
          action: "Open the typed address in a new tab",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Enter"],
            macos: ["Cmd", "Return"],
            linux: ["Alt", "Enter"],
          }),
          note: "Type an address or search first.",
        },
        {
          id: "remove-prediction",
          action: "Remove a highlighted address-bar prediction",
          keys: perPlatform(platforms, {
            windows: ["Down", "Shift", "Delete"],
            macos: ["Down", "Shift", "Delete"],
            linux: ["Down", "Shift", "Delete"],
          }),
          note: "Chrome documents Shift+Delete after moving to the prediction; macOS keyboards may use Fn+Delete.",
        },
        {
          id: "address-cursor-start",
          action: "Move the cursor to the beginning of the address bar",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "F5"],
            macos: ["Cmd", "Left"],
            linux: ["Ctrl", "F5"],
          }),
        },
      ],
    },
    {
      id: "page-and-browser-tools",
      title: "Page and browser tools",
      intro:
        "Find, print, save, zoom, scroll, bookmark, inspect, and manage the current browsing session.",
      shortcuts: [
        {
          id: "find",
          action: "Find text on the current page",
          keys: combo(platforms, ["Ctrl", "F"], ["Cmd", "F"]),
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
          action: "Open Chrome Task Manager",
          keys: combo(platforms, ["Shift", "Esc"]),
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
          keys: perPlatform(platforms, {
            windows: ["Home"],
            macos: ["Cmd", "Up"],
            linux: ["Home"],
          }),
        },
        {
          id: "bottom-of-page",
          action: "Go to the bottom of the page",
          keys: perPlatform(platforms, {
            windows: ["End"],
            macos: ["Cmd", "Down"],
            linux: ["End"],
          }),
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
    {
      id: "browser-interface",
      title: "Browser interface and accessibility",
      intro:
        "Reach Chrome's menus, profiles, feedback, caret browsing, content area, and split-view controls.",
      shortcuts: [
        {
          id: "main-menu",
          action: "Open the Chrome menu",
          keys: perPlatform(platforms, {
            windows: ["Alt", "F"],
            macos: ["Control", "F2"],
            linux: ["Alt", "F"],
          }),
          note: "Alt+E also opens the menu on Windows and Linux.",
        },
        {
          id: "profile-menu",
          action: "Open the user or Guest menu",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "M"],
            macos: ["Cmd", "Shift", "M"],
            linux: ["Ctrl", "Shift", "M"],
          }),
        },
        {
          id: "feedback",
          action: "Open the feedback form",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Shift", "I"],
            macos: ["Cmd", "Option", "Shift", "I"],
            linux: ["Alt", "Shift", "I"],
          }),
        },
        {
          id: "caret-browsing",
          action: "Turn caret browsing on or off",
          keys: combo(platforms, ["F7"]),
        },
        {
          id: "skip-web-contents",
          action: "Skip to web contents",
          keys: combo(platforms, ["Ctrl", "F6"]),
        },
        {
          id: "inactive-dialog",
          action: "Move focus to an inactive dialog",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Shift", "A"],
            macos: ["Cmd", "Option", "Shift", "A"],
            linux: ["Alt", "Shift", "A"],
          }),
        },
        {
          id: "split-view",
          action: "Toggle split view",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Alt", "N"],
            macos: ["Cmd", "Option", "N"],
            linux: ["Shift", "Alt", "N"],
          }),
        },
        { id: "help", action: "Open Chrome Help", keys: combo(platforms, ["F1"]) },
      ],
    },
  ],
};

export default chrome;
