import { combo, perPlatform } from "../build.ts";
import type { AppShortcuts } from "../types.ts";

const platforms = ["windows", "macos", "linux"] as const;

export const firefox: AppShortcuts = {
  slug: "firefox",
  name: "Mozilla Firefox",
  category: "Web browser",
  platforms: [...platforms],
  versionContext:
    "Some shortcuts depend on Firefox settings or can be taken over by your desktop environment.",
  sourceUrl:
    "https://support.mozilla.org/en-US/kb/keyboard-shortcuts-perform-firefox-tasks-quickly",
  sourceLabel: "official Firefox keyboard shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "navigation",
      title: "Navigation and page movement",
      intro:
        "Move through history, reload or stop a page, open a local file, and move to the top or bottom of the current document.",
      shortcuts: [
        {
          id: "back",
          action: "Go back one page",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Left"],
            macos: ["Cmd", "Left"],
            linux: ["Alt", "Left"],
          }),
          note: "Cmd+[ also works on macOS; Ctrl+[ works on Windows and Linux. Backspace depends on the browser preference.",
        },
        {
          id: "forward",
          action: "Go forward one page",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Right"],
            macos: ["Cmd", "Right"],
            linux: ["Alt", "Right"],
          }),
          note: "Cmd+] also works on macOS; Ctrl+] works on Windows and Linux. Shift+Backspace depends on the browser preference.",
        },
        {
          id: "home-page",
          action: "Open the home page",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Home"],
            macos: ["Option", "Home"],
            linux: ["Alt", "Home"],
          }),
        },
        {
          id: "open-file",
          action: "Open a file",
          keys: combo(platforms, ["Ctrl", "O"], ["Cmd", "O"]),
        },
        {
          id: "reload",
          action: "Reload the current page",
          keys: perPlatform(platforms, { windows: ["F5"], macos: ["Cmd", "R"], linux: ["F5"] }),
          note: "Ctrl+R also reloads on Windows and Linux.",
        },
        {
          id: "reload-override",
          action: "Reload while overriding the cache",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "F5"],
            macos: ["Cmd", "Shift", "R"],
            linux: ["Ctrl", "Shift", "R"],
          }),
        },
        {
          id: "stop-loading",
          action: "Stop page loading",
          keys: perPlatform(platforms, { windows: ["Esc"], macos: ["Cmd", "."], linux: ["Esc"] }),
        },
        {
          id: "page-top",
          action: "Go to the top of the page",
          keys: perPlatform(platforms, {
            windows: ["Home"],
            macos: ["Cmd", "Up"],
            linux: ["Ctrl", "Up"],
          }),
        },
        {
          id: "page-bottom",
          action: "Go to the bottom of the page",
          keys: perPlatform(platforms, {
            windows: ["End"],
            macos: ["Cmd", "Down"],
            linux: ["Ctrl", "Down"],
          }),
        },
        {
          id: "scroll-down",
          action: "Scroll down one screen",
          keys: combo(platforms, ["Page Down"], ["Fn", "Down"]),
          note: "Space also scrolls down.",
        },
        {
          id: "scroll-up",
          action: "Scroll up one screen",
          keys: combo(platforms, ["Page Up"], ["Fn", "Up"]),
          note: "Shift+Space also scrolls up.",
        },
        {
          id: "next-frame",
          action: "Move to the next frame or pop-up",
          keys: combo(platforms, ["F6"]),
        },
        {
          id: "previous-frame",
          action: "Move to the previous frame or pop-up",
          keys: combo(platforms, ["Shift", "F6"]),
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
          id: "save-link",
          action: "Save a focused link",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Enter"],
            macos: ["Option", "Return"],
            linux: ["Alt", "Enter"],
          }),
          note: "Requires the relevant Firefox preference and a focused link.",
        },
        { id: "zoom-in", action: "Zoom in", keys: combo(platforms, ["Ctrl", "+"], ["Cmd", "+"]) },
        { id: "zoom-out", action: "Zoom out", keys: combo(platforms, ["Ctrl", "-"], ["Cmd", "-"]) },
        {
          id: "zoom-reset",
          action: "Reset page zoom",
          keys: combo(platforms, ["Ctrl", "0"], ["Cmd", "0"]),
        },
      ],
    },
    {
      id: "editing-and-search",
      title: "Editing and search",
      intro:
        "Edit text fields, find content, move between matches, and switch the search engine or search surface.",
      shortcuts: [
        {
          id: "copy",
          action: "Copy the selection",
          keys: combo(platforms, ["Ctrl", "C"], ["Cmd", "C"]),
        },
        {
          id: "cut",
          action: "Cut the selection",
          keys: combo(platforms, ["Ctrl", "X"], ["Cmd", "X"]),
        },
        { id: "paste", action: "Paste", keys: combo(platforms, ["Ctrl", "V"], ["Cmd", "V"]) },
        {
          id: "paste-plain",
          action: "Paste without formatting",
          keys: combo(platforms, ["Ctrl", "Shift", "V"], ["Cmd", "Shift", "V"]),
        },
        {
          id: "delete-word-left",
          action: "Delete the previous word",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Backspace"],
            linux: ["Ctrl", "Backspace"],
          }),
        },
        {
          id: "delete-word-right",
          action: "Delete the next word",
          keys: perPlatform(platforms, { windows: ["Ctrl", "Delete"], linux: ["Ctrl", "Delete"] }),
        },
        {
          id: "word-left",
          action: "Move left one word",
          keys: perPlatform(platforms, { windows: ["Ctrl", "Left"], linux: ["Ctrl", "Left"] }),
        },
        {
          id: "word-right",
          action: "Move right one word",
          keys: perPlatform(platforms, { windows: ["Ctrl", "Right"], linux: ["Ctrl", "Right"] }),
        },
        {
          id: "select-all",
          action: "Select all",
          keys: combo(platforms, ["Ctrl", "A"], ["Cmd", "A"]),
        },
        { id: "undo", action: "Undo", keys: combo(platforms, ["Ctrl", "Z"], ["Cmd", "Z"]) },
        {
          id: "redo",
          action: "Redo",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Y"],
            macos: ["Cmd", "Shift", "Z"],
            linux: ["Ctrl", "Shift", "Z"],
          }),
        },
        {
          id: "find",
          action: "Find text on the current page",
          keys: combo(platforms, ["Ctrl", "F"], ["Cmd", "F"]),
        },
        {
          id: "find-next",
          action: "Find the next match",
          keys: combo(platforms, ["F3"], ["Cmd", "G"]),
          note: "Ctrl+G also moves to the next match on Windows and Linux.",
        },
        {
          id: "find-previous",
          action: "Find the previous match",
          keys: combo(platforms, ["Shift", "F3"], ["Cmd", "Shift", "G"]),
          note: "Ctrl+Shift+G also moves to the previous match on Windows and Linux.",
        },
        { id: "quick-find-links", action: "Quick-find links only", keys: combo(platforms, ["'"]) },
        { id: "quick-find", action: "Quick-find within page text", keys: combo(platforms, ["/"]) },
        {
          id: "close-find",
          action: "Close the Find bar or quick-find bar",
          keys: combo(platforms, ["Esc"]),
        },
        {
          id: "search-engine-next",
          action: "Choose the next search engine",
          keys: combo(platforms, ["Alt", "Down"], ["Option", "Down"]),
        },
        {
          id: "search-engine-previous",
          action: "Choose the previous search engine",
          keys: combo(platforms, ["Alt", "Up"], ["Option", "Up"]),
        },
        {
          id: "search-web",
          action: "Search the web from the current page",
          keys: combo(platforms, ["?"]),
        },
        {
          id: "focus-search",
          action: "Focus the search field",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "K"],
            macos: ["Cmd", "K"],
            linux: ["Ctrl", "K"],
          }),
          note: "Ctrl+E and Ctrl+J also work on Windows and Linux; Cmd+Option+F is the macOS web-search binding.",
        },
      ],
    },
    {
      id: "tabs-and-windows",
      title: "Tabs and windows",
      intro:
        "Open, close, restore, reorder, mute, and switch tabs or windows, including the tab-opening variants from a focused link or address.",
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
          keys: combo(platforms, ["Ctrl", "Shift", "P"], ["Cmd", "Shift", "P"]),
        },
        {
          id: "close-tab",
          action: "Close the current tab",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "W"],
            macos: ["Cmd", "W"],
            linux: ["Ctrl", "W"],
          }),
          note: "Ctrl+F4 also closes on Windows and Linux.",
        },
        {
          id: "close-window",
          action: "Close the current window",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "W"],
            macos: ["Cmd", "Shift", "W"],
            linux: ["Ctrl", "Shift", "W"],
          }),
          note: "Alt+F4 also closes on Windows and Linux.",
        },
        {
          id: "recent-tabs",
          action: "Switch through tabs in recent-use order",
          keys: combo(platforms, ["Ctrl", "Tab"]),
        },
        {
          id: "quit",
          action: "Quit Firefox",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Q"],
            macos: ["Cmd", "Q"],
            linux: ["Ctrl", "Q"],
          }),
        },
        {
          id: "previous-tab",
          action: "Move to the previous tab",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Page Up"],
            macos: ["Cmd", "Option", "Left"],
            linux: ["Ctrl", "Page Up"],
          }),
          note: "Ctrl+Shift+Tab also works on Windows and Linux; Cmd+Option+Up also works on macOS.",
        },
        {
          id: "next-tab",
          action: "Move to the next tab",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Page Down"],
            macos: ["Cmd", "Option", "Right"],
            linux: ["Ctrl", "Page Down"],
          }),
          note: "Ctrl+Tab also works on Windows and Linux; Cmd+Option+Down also works on macOS.",
        },
        {
          id: "tab-by-number",
          action: "Jump to a tab by position",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "1"],
            macos: ["Cmd", "1"],
            linux: ["Alt", "1"],
          }),
          note: "1 through 8 select by position; 9 selects the last tab.",
        },
        {
          id: "move-tab",
          action: "Move the current tab left or right",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Page Up"],
            linux: ["Ctrl", "Shift", "Page Up"],
          }),
          note: "Use Page Down to move right.",
        },
        {
          id: "move-tab-start",
          action: "Move the current tab to the beginning",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Home"],
            macos: ["Cmd", "Shift", "Home"],
            linux: ["Ctrl", "Shift", "Home"],
          }),
        },
        {
          id: "move-tab-end",
          action: "Move the current tab to the end",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "End"],
            macos: ["Cmd", "Shift", "End"],
            linux: ["Ctrl", "Shift", "End"],
          }),
        },
        {
          id: "mute-tab",
          action: "Mute or unmute the current tab",
          keys: combo(platforms, ["Ctrl", "M"]),
        },
        {
          id: "open-link-background",
          action: "Open a focused link in a background tab",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Shift", "Enter"],
            macos: ["Option", "Shift", "Return"],
            linux: ["Alt", "Shift", "Enter"],
          }),
        },
        {
          id: "open-link-foreground",
          action: "Open a focused link in a foreground tab",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Enter"],
            macos: ["Option", "Return"],
            linux: ["Alt", "Enter"],
          }),
        },
        {
          id: "open-link-window",
          action: "Open a focused link in a new window",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Enter"],
            macos: ["Shift", "Return"],
            linux: ["Shift", "Enter"],
          }),
        },
        {
          id: "search-background",
          action: "Search in a background tab",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Enter"],
            macos: ["Cmd", "Shift", "Return"],
            linux: ["Ctrl", "Enter"],
          }),
        },
        {
          id: "search-foreground",
          action: "Search in a foreground tab",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Enter"],
            macos: ["Cmd", "Return"],
            linux: ["Ctrl", "Shift", "Enter"],
          }),
        },
        {
          id: "open-focused-link",
          action: "Open a focused link or bookmark",
          keys: combo(platforms, ["Enter"], ["Return"]),
        },
        {
          id: "show-all-tabs",
          action: "Show all tabs",
          keys: combo(platforms, ["Ctrl", "Shift", "Tab"]),
          note: "On Windows and Linux this depends on the tab-order preference; Control+Shift+Tab is the macOS binding.",
        },
        {
          id: "vertical-tabs",
          action: "Expand or collapse vertical tabs",
          keys: perPlatform(platforms, { windows: ["Ctrl", "Alt", "Z"], macos: ["Ctrl", "Z"] }),
        },
        {
          id: "undo-closed-tab",
          action: "Undo closing a tab",
          keys: combo(platforms, ["Ctrl", "Shift", "T"], ["Cmd", "Shift", "T"]),
        },
        {
          id: "undo-closed-window",
          action: "Undo closing a window",
          keys: combo(platforms, ["Ctrl", "Shift", "N"], ["Cmd", "Shift", "N"]),
        },
        {
          id: "move-url",
          action: "Move the current URL to another tab",
          keys: combo(platforms, ["Ctrl", "Shift", "X"], ["Cmd", "Shift", "X"]),
        },
      ],
    },
    {
      id: "history-bookmarks-and-tools",
      title: "History, bookmarks, and tools",
      intro:
        "Open history, bookmarks, downloads, add-ons, developer tools, page information, accessibility controls, and Firefox's library surfaces.",
      shortcuts: [
        {
          id: "history",
          action: "Open the History sidebar",
          keys: perPlatform(platforms, { windows: ["Ctrl", "H"], macos: ["Cmd", "Shift", "H"] }),
        },
        {
          id: "recent-history",
          action: "Open the History library window",
          keys: perPlatform(platforms, { windows: ["Ctrl", "Shift", "H"] }),
        },
        {
          id: "clear-history",
          action: "Clear recent history",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Delete"],
            macos: ["Cmd", "Shift", "Delete"],
          }),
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
          id: "bookmarks-sidebar",
          action: "Show or hide the bookmarks sidebar",
          keys: combo(platforms, ["Ctrl", "B"], ["Cmd", "B"]),
        },
        {
          id: "bookmarks-toolbar",
          action: "Show or hide the bookmarks toolbar",
          keys: combo(platforms, ["Ctrl", "Shift", "B"], ["Cmd", "Shift", "B"]),
        },
        {
          id: "bookmark-manager",
          action: "Open the bookmark library",
          keys: combo(platforms, ["Ctrl", "Shift", "O"], ["Cmd", "Shift", "O"]),
        },
        {
          id: "downloads",
          action: "Open downloads",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "J"],
            macos: ["Cmd", "J"],
            linux: ["Ctrl", "J"],
          }),
          note: "Ctrl+Shift+Y also opens downloads on Windows and Linux.",
        },
        {
          id: "add-ons",
          action: "Open Add-ons Manager",
          keys: combo(platforms, ["Ctrl", "Shift", "A"], ["Cmd", "Shift", "A"]),
        },
        {
          id: "developer-tools",
          action: "Open Developer Tools",
          keys: perPlatform(platforms, {
            windows: ["F12"],
            macos: ["Cmd", "Option", "I"],
            linux: ["F12"],
          }),
          note: "Ctrl+Shift+I on Windows and Linux also opens Developer Tools.",
        },
        {
          id: "web-console",
          action: "Open the Web Console",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "K"],
            macos: ["Cmd", "Option", "K"],
            linux: ["Ctrl", "Shift", "K"],
          }),
        },
        {
          id: "inspector",
          action: "Open the Inspector",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "C"],
            macos: ["Cmd", "Option", "C"],
            linux: ["Ctrl", "Shift", "C"],
          }),
        },
        {
          id: "screenshot",
          action: "Take a screenshot",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "S"],
            macos: ["Cmd", "Shift", "S"],
            linux: ["Ctrl", "Shift", "S"],
          }),
        },
        {
          id: "style-editor",
          action: "Open the Style Editor",
          keys: combo(platforms, ["Shift", "F7"]),
        },
        {
          id: "task-manager",
          action: "Open the Firefox Task Manager",
          keys: combo(platforms, ["Shift", "Esc"]),
        },
        {
          id: "profiler",
          action: "Open the performance profiler",
          keys: combo(platforms, ["Shift", "F5"]),
        },
        {
          id: "network-monitor",
          action: "Open the Network Monitor",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "E"],
            macos: ["Cmd", "Option", "E"],
            linux: ["Ctrl", "Shift", "E"],
          }),
        },
        {
          id: "responsive-design",
          action: "Open Responsive Design Mode",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "M"],
            macos: ["Cmd", "Option", "M"],
            linux: ["Ctrl", "Shift", "M"],
          }),
        },
        {
          id: "view-source",
          action: "View page source",
          keys: combo(platforms, ["Ctrl", "U"], ["Cmd", "U"]),
        },
        {
          id: "page-info",
          action: "Open Page Info",
          keys: combo(platforms, ["Ctrl", "I"], ["Cmd", "I"]),
        },
        {
          id: "browser-console",
          action: "Open the Browser Console",
          keys: combo(platforms, ["Ctrl", "Shift", "J"], ["Cmd", "Shift", "J"]),
        },
        {
          id: "reader-mode",
          action: "Toggle Reader View",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "R"],
            macos: ["Ctrl", "R"],
            linux: ["Ctrl", "Alt", "R"],
          }),
          note: "F9 also works on Windows and Linux.",
        },
        { id: "caret-browsing", action: "Toggle caret browsing", keys: combo(platforms, ["F7"]) },
        {
          id: "focus-address-bar",
          action: "Focus the address bar",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "L"],
            macos: ["Cmd", "L"],
            linux: ["Ctrl", "L"],
          }),
          note: "F6 and Alt+D also work on Windows and Linux.",
        },
        {
          id: "library-search",
          action: "Search the Library",
          keys: perPlatform(platforms, { windows: ["Ctrl", "F"], macos: ["Cmd", "F"] }),
        },
        {
          id: "close-panel",
          action: "Close a panel, dialog, or menu",
          keys: combo(platforms, ["Esc"]),
        },
      ],
    },
    {
      id: "pdf-and-media",
      title: "PDF and media",
      intro:
        "Navigate Firefox's built-in PDF viewer and control HTML media when the page is focused on playback.",
      shortcuts: [
        {
          id: "pdf-next-page",
          action: "Go to the next PDF page",
          keys: combo(platforms, ["N"]),
          note: "J and Right also work.",
        },
        {
          id: "pdf-previous-page",
          action: "Go to the previous PDF page",
          keys: combo(platforms, ["P"]),
          note: "K and Left also work.",
        },
        {
          id: "pdf-zoom-in",
          action: "Zoom in on a PDF",
          keys: combo(platforms, ["Ctrl", "+"], ["Cmd", "+"]),
        },
        {
          id: "pdf-zoom-out",
          action: "Zoom out on a PDF",
          keys: combo(platforms, ["Ctrl", "-"], ["Cmd", "-"]),
        },
        {
          id: "pdf-zoom-reset",
          action: "Reset PDF zoom",
          keys: combo(platforms, ["Ctrl", "0"], ["Cmd", "0"]),
        },
        {
          id: "pdf-rotate",
          action: "Rotate a PDF clockwise",
          keys: combo(platforms, ["R"]),
          note: "Shift+R rotates counterclockwise.",
        },
        {
          id: "pdf-presentation",
          action: "Toggle PDF presentation mode",
          keys: combo(platforms, ["Ctrl", "Alt", "P"], ["Cmd", "Alt", "P"]),
        },
        {
          id: "pdf-page-number",
          action: "Focus the PDF page-number field",
          keys: combo(platforms, ["Ctrl", "Alt", "G"], ["Cmd", "Alt", "G"]),
        },
        {
          id: "media-play-pause",
          action: "Play or pause media",
          keys: combo(platforms, ["Space"]),
        },
        {
          id: "media-volume-up",
          action: "Increase media volume",
          keys: combo(platforms, ["Up"]),
          note: "Down decreases volume.",
        },
        {
          id: "media-volume-down",
          action: "Decrease media volume",
          keys: combo(platforms, ["Down"]),
        },
        {
          id: "media-mute",
          action: "Mute or unmute media",
          keys: combo(platforms, ["Ctrl", "Down"], ["Cmd", "Down"]),
        },
        {
          id: "media-seek-back",
          action: "Seek backward through media",
          keys: combo(platforms, ["Left"]),
          note: "Right seeks forward.",
        },
        {
          id: "media-seek-forward",
          action: "Seek forward through media",
          keys: combo(platforms, ["Right"]),
        },
        {
          id: "media-start-end",
          action: "Jump to the start or end of media",
          keys: combo(platforms, ["Home", "End"]),
        },
      ],
    },
  ],
};

export default firefox;
