import { combo, perPlatform } from "../build.ts";
import type { AppShortcuts } from "../types.ts";

const platforms = ["windows", "macos", "linux"] as const;

export const notion: AppShortcuts = {
  slug: "notion",
  name: "Notion",
  category: "Notes and docs",
  platforms: [...platforms],
  versionContext:
    "These shortcuts use Command on Mac and Control on Windows and Linux. They assume an English QWERTY keyboard.",
  sourceUrl: "https://www.notion.com/help/keyboard-shortcuts",
  sourceLabel: "official Notion keyboard shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "popular-and-desktop",
      title: "Popular and desktop shortcuts",
      intro:
        "Search, copy a page link, move through page history, and open new pages, windows, and tabs from the desktop app.",
      shortcuts: [
        {
          id: "search-page",
          action: "Search inside the current page",
          keys: combo(platforms, ["Ctrl", "F"], ["Cmd", "F"]),
        },
        {
          id: "open-search",
          action: "Open workspace search",
          keys: combo(platforms, ["Ctrl", "P"], ["Cmd", "P"]),
        },
        {
          id: "recent-pages",
          action: "Jump to a recently viewed page",
          keys: combo(platforms, ["Ctrl", "K"], ["Cmd", "K"]),
        },
        {
          id: "copy-url",
          action: "Copy the current page URL",
          keys: combo(platforms, ["Ctrl", "L"], ["Cmd", "L"]),
        },
        {
          id: "back-page",
          action: "Go back a page",
          keys: combo(platforms, ["Ctrl", "["], ["Cmd", "["]),
        },
        {
          id: "forward-page",
          action: "Go forward a page",
          keys: combo(platforms, ["Ctrl", "]"], ["Cmd", "]"]),
        },
        {
          id: "toggle-theme",
          action: "Toggle dark and light mode",
          keys: combo(platforms, ["Ctrl", "Shift", "L"], ["Cmd", "Shift", "L"]),
        },
        {
          id: "new-page",
          action: "Create a new page",
          keys: combo(platforms, ["Ctrl", "N"], ["Cmd", "N"]),
        },
        {
          id: "new-window",
          action: "Open a new Notion window",
          keys: combo(platforms, ["Ctrl", "Shift", "N"], ["Cmd", "Shift", "N"]),
        },
        {
          id: "new-tab",
          action: "Create a new Notion tab",
          keys: combo(platforms, ["Ctrl", "T"], ["Cmd", "T"]),
        },
        {
          id: "open-link-new-tab",
          action: "Open a link as a new Notion tab",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Click"],
            macos: ["Cmd", "Click"],
            linux: ["Ctrl", "Click"],
          }),
        },
        {
          id: "open-page-new-window",
          action: "Open a page as a new window",
          keys: perPlatform(platforms, { macos: ["Option", "Shift", "Click"] }),
        },
        {
          id: "emoji-picker",
          action: "Open the system emoji picker",
          keys: perPlatform(platforms, {
            windows: ["Win", "."],
            macos: ["Ctrl", "Cmd", "Space"],
          }),
          note: "Windows also supports Win+;.",
        },
      ],
    },
    {
      id: "markdown-and-formatting",
      title: "Markdown and formatting",
      intro:
        "Use typed Markdown markers, selected-text formatting, and block-type chords to create structure without opening the toolbar.",
      shortcuts: [
        {
          id: "typed-bold",
          action: "Type bold Markdown",
          keys: combo(platforms, ["*", "*", "then", "{text}", "then", "*", "*"]),
        },
        {
          id: "typed-italic",
          action: "Type italic Markdown",
          keys: combo(platforms, ["*", "then", "{text}", "then", "*"]),
        },
        {
          id: "typed-inline-code",
          action: "Type inline code Markdown",
          keys: combo(platforms, ["`", "then", "{text}", "then", "`"]),
        },
        {
          id: "typed-strikethrough",
          action: "Type strikethrough Markdown",
          keys: combo(platforms, ["~", "then", "{text}", "then", "~"]),
        },
        {
          id: "typed-bullet",
          action: "Start a bulleted list",
          keys: combo(platforms, ["*", "Space"]),
          note: "A hyphen or plus sign followed by Space works too.",
        },
        {
          id: "typed-todo",
          action: "Start a to-do checkbox",
          keys: combo(platforms, ["[", "]", "Space"]),
        },
        {
          id: "typed-numbered",
          action: "Start a numbered list",
          keys: combo(platforms, ["1", ".", "Space"]),
          note: "a. and i. followed by Space also create numbered lists.",
        },
        {
          id: "typed-heading1",
          action: "Start a Heading 1",
          keys: combo(platforms, ["#", "Space"]),
        },
        {
          id: "typed-heading2",
          action: "Start a Heading 2",
          keys: combo(platforms, ["#", "#", "Space"]),
        },
        {
          id: "typed-heading3",
          action: "Start a Heading 3",
          keys: combo(platforms, ["#", "#", "#", "Space"]),
        },
        {
          id: "typed-toggle",
          action: "Start a toggle list",
          keys: combo(platforms, [">", "Space"]),
        },
        {
          id: "typed-quote",
          action: "Start a quote block",
          keys: combo(platforms, ['"', "Space"]),
        },
        {
          id: "bold",
          action: "Bold selected text",
          keys: combo(platforms, ["Ctrl", "B"], ["Cmd", "B"]),
        },
        {
          id: "italic",
          action: "Italicize selected text",
          keys: combo(platforms, ["Ctrl", "I"], ["Cmd", "I"]),
        },
        {
          id: "underline",
          action: "Underline selected text",
          keys: combo(platforms, ["Ctrl", "U"], ["Cmd", "U"]),
        },
        {
          id: "strikethrough",
          action: "Strikethrough selected text",
          keys: combo(platforms, ["Ctrl", "Shift", "S"], ["Cmd", "Shift", "S"]),
        },
        {
          id: "inline-code",
          action: "Format selected text as inline code",
          keys: combo(platforms, ["Ctrl", "E"], ["Cmd", "E"]),
        },
        {
          id: "link-selection",
          action: "Add a link to selected text",
          keys: combo(platforms, ["Ctrl", "K"], ["Cmd", "K"]),
          note: "Paste a URL with Ctrl+V or Cmd+V to link selected text too.",
        },
        { id: "indent-block", action: "Indent and nest content", keys: combo(platforms, ["Tab"]) },
        {
          id: "outdent-block",
          action: "Un-nest content",
          keys: combo(platforms, ["Shift", "Tab"]),
        },
        { id: "divider", action: "Create a divider", keys: combo(platforms, ["-", "-", "-"]) },
      ],
    },
    {
      id: "create-and-style",
      title: "Create and style content",
      intro: "Insert lines and comments, change block types, and add structure from the keyboard.",
      shortcuts: [
        { id: "new-block", action: "Insert a line of text", keys: combo(platforms, ["Enter"]) },
        {
          id: "shift-enter",
          action: "Insert a line break within a block",
          keys: combo(platforms, ["Shift", "Enter"]),
        },
        {
          id: "comment",
          action: "Create a comment",
          keys: combo(platforms, ["Ctrl", "Shift", "M"], ["Cmd", "Shift", "M"]),
        },
        {
          id: "block-text",
          action: "Create a text block",
          keys: combo(platforms, ["Ctrl", "Shift", "0"], ["Cmd", "Option", "0"]),
        },
        {
          id: "block-heading1",
          action: "Create a Heading 1 block",
          keys: combo(platforms, ["Ctrl", "Shift", "1"], ["Cmd", "Option", "1"]),
        },
        {
          id: "block-heading2",
          action: "Create a Heading 2 block",
          keys: combo(platforms, ["Ctrl", "Shift", "2"], ["Cmd", "Option", "2"]),
        },
        {
          id: "block-heading3",
          action: "Create a Heading 3 block",
          keys: combo(platforms, ["Ctrl", "Shift", "3"], ["Cmd", "Option", "3"]),
        },
        {
          id: "block-todo",
          action: "Create a to-do block",
          keys: combo(platforms, ["Ctrl", "Shift", "4"], ["Cmd", "Option", "4"]),
        },
        {
          id: "block-bullet",
          action: "Create a bulleted list block",
          keys: combo(platforms, ["Ctrl", "Shift", "5"], ["Cmd", "Option", "5"]),
        },
        {
          id: "block-numbered",
          action: "Create a numbered list block",
          keys: combo(platforms, ["Ctrl", "Shift", "6"], ["Cmd", "Option", "6"]),
        },
        {
          id: "block-toggle",
          action: "Create a toggle list block",
          keys: combo(platforms, ["Ctrl", "Shift", "7"], ["Cmd", "Option", "7"]),
        },
        {
          id: "block-code",
          action: "Create a code block",
          keys: combo(platforms, ["Ctrl", "Shift", "8"], ["Cmd", "Option", "8"]),
        },
        {
          id: "block-page",
          action: "Create a new page block",
          keys: combo(platforms, ["Ctrl", "Shift", "9"], ["Cmd", "Option", "9"]),
        },
        { id: "zoom-in", action: "Zoom in", keys: combo(platforms, ["Ctrl", "+"], ["Cmd", "+"]) },
        { id: "zoom-out", action: "Zoom out", keys: combo(platforms, ["Ctrl", "-"], ["Cmd", "-"]) },
        {
          id: "page-up-level",
          action: "Go up one level in the page hierarchy",
          keys: combo(platforms, ["Ctrl", "Shift", "U"], ["Cmd", "Shift", "U"]),
        },
        {
          id: "fill-right",
          action: "Fill selected table cells to the right",
          keys: combo(platforms, ["Ctrl", "R"], ["Cmd", "R"]),
        },
        {
          id: "fill-down",
          action: "Fill selected table cells down",
          keys: combo(platforms, ["Ctrl", "D"], ["Cmd", "D"]),
        },
      ],
    },
    {
      id: "edit-and-move-blocks",
      title: "Edit and move blocks",
      intro:
        "Select blocks, change their type, move them around the page, and apply actions to a whole selection.",
      shortcuts: [
        {
          id: "select-block",
          action: "Select the current block or clear selected blocks",
          keys: combo(platforms, ["Esc"]),
        },
        {
          id: "select-block-once",
          action: "Select the block containing the cursor",
          keys: combo(platforms, ["Ctrl", "A"], ["Cmd", "A"]),
        },
        {
          id: "select-block-range",
          action: "Expand the block selection up or down",
          keys: combo(platforms, ["Shift", "Up"]),
          note: "Shift+Down expands it down.",
        },
        {
          id: "move-between-blocks",
          action: "Select a different block",
          keys: combo(platforms, ["Arrow keys"]),
        },
        {
          id: "open-selected-image",
          action: "Open a selected image full-screen",
          keys: combo(platforms, ["Space"]),
        },
        {
          id: "delete-block",
          action: "Delete selected blocks",
          keys: combo(platforms, ["Backspace"]),
          note: "Delete works too.",
        },
        {
          id: "duplicate-block",
          action: "Duplicate selected blocks",
          keys: combo(platforms, ["Ctrl", "D"], ["Cmd", "D"]),
        },
        {
          id: "edit-selected-block",
          action: "Edit text inside a selected block or open its page",
          keys: combo(platforms, ["Enter"]),
        },
        {
          id: "change-block",
          action: "Change the type or color of selected blocks",
          keys: combo(platforms, ["Ctrl", "/"], ["Cmd", "/"]),
        },
        {
          id: "move-block-up",
          action: "Move selected blocks up",
          keys: combo(platforms, ["Ctrl", "Shift", "Up"], ["Cmd", "Shift", "Up"]),
          note: "Ctrl+Shift+Down or Cmd+Shift+Down moves them down.",
        },
        {
          id: "toggle-all-toggles",
          action: "Expand or close all toggles in a list",
          keys: combo(platforms, ["Ctrl", "Alt", "T"], ["Cmd", "Option", "T"]),
        },
        {
          id: "last-color",
          action: "Apply the last text or highlight color",
          keys: combo(platforms, ["Ctrl", "Shift", "H"], ["Cmd", "Shift", "H"]),
        },
        {
          id: "modify-block",
          action:
            "Open a page, check or uncheck a to-do, open or close a toggle, or make an embed full-screen",
          keys: combo(platforms, ["Ctrl", "Enter"], ["Cmd", "Enter"]),
        },
        {
          id: "select-whole-block",
          action: "Select or deselect an entire block with the mouse",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Shift", "Click"],
            macos: ["Cmd", "Shift", "Click"],
            linux: ["Alt", "Shift", "Click"],
          }),
        },
        {
          id: "duplicate-by-drag",
          action: "Duplicate content while dragging",
          keys: perPlatform(platforms, {
            windows: ["Alt", "Drag"],
            macos: ["Option", "Drag"],
            linux: ["Alt", "Drag"],
          }),
        },
      ],
    },
    {
      id: "database-and-commands",
      title: "Database and typed commands",
      intro:
        "Use database peek navigation and the @, [[, +, and / command layers to add links, pages, media, and structured blocks.",
      shortcuts: [
        {
          id: "database-previous",
          action: "Go to the previous database page in peek view",
          keys: perPlatform(platforms, { windows: ["Ctrl", "K"], macos: ["Ctrl", "Shift", "K"] }),
        },
        {
          id: "database-next",
          action: "Go to the next database page in peek view",
          keys: perPlatform(platforms, { windows: ["Ctrl", "J"], macos: ["Ctrl", "Shift", "J"] }),
        },
        {
          id: "mention-command",
          action: "Open the mention and date command layer",
          keys: combo(platforms, ["@"]),
          note: "Type a person, page, date, or remind command, then press Esc to dismiss it.",
        },
        {
          id: "page-link-command",
          action: "Open page-linking choices first",
          keys: combo(platforms, ["[", "["]),
        },
        {
          id: "page-create-command",
          action: "Open page-creation choices first",
          keys: combo(platforms, ["+"]),
        },
        {
          id: "slash-menu",
          action: "Open the slash-command menu",
          keys: combo(platforms, ["/"]),
          note: "Press Esc to clear the menu.",
        },
        {
          id: "slash-page",
          action: "Slash command: create a page",
          keys: combo(platforms, ["/", "page", "Enter"]),
        },
        {
          id: "slash-todo",
          action: "Slash command: create a to-do list",
          keys: combo(platforms, ["/", "todo", "Enter"]),
        },
        {
          id: "slash-toggle",
          action: "Slash command: create a toggle list",
          keys: combo(platforms, ["/", "toggle", "Enter"]),
        },
        {
          id: "slash-quote",
          action: "Slash command: create a quote block",
          keys: combo(platforms, ["/", "quote", "Enter"]),
        },
        {
          id: "slash-code",
          action: "Slash command: create a code block",
          keys: combo(platforms, ["/", "code", "Enter"]),
        },
        {
          id: "slash-image",
          action: "Slash command: add an image",
          keys: combo(platforms, ["/", "image", "Enter"]),
        },
        {
          id: "slash-file",
          action: "Slash command: upload or embed a file",
          keys: combo(platforms, ["/", "file", "Enter"]),
        },
        {
          id: "slash-embed",
          action: "Slash command: add an embed",
          keys: combo(platforms, ["/", "embed", "Enter"]),
        },
        {
          id: "slash-duplicate",
          action: "Slash command: duplicate the current block",
          keys: combo(platforms, ["/", "duplicate", "Enter"]),
        },
        {
          id: "slash-move",
          action: "Slash command: move the current block",
          keys: combo(platforms, ["/", "moveto", "Enter"]),
        },
        {
          id: "slash-delete",
          action: "Slash command: delete the current block",
          keys: combo(platforms, ["/", "delete", "Enter"]),
        },
        {
          id: "slash-table-of-contents",
          action: "Slash command: add a table of contents",
          keys: combo(platforms, ["/", "toc", "Enter"]),
        },
      ],
    },
  ],
};

export default notion;
