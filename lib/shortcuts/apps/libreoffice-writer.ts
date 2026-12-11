import { combo, perPlatform } from "../build.ts";
import type { AppShortcuts, Shortcut } from "../types.ts";

const platforms = ["windows", "macos", "linux"] as const;

const mod = (id: string, action: string, keys: string[], note?: string): Shortcut => ({
  id,
  action,
  keys: combo(
    platforms,
    keys,
    keys.map((key) => (key === "Ctrl" ? "Cmd" : key === "Alt" ? "Option" : key)),
  ),
  ...(note ? { note } : {}),
});

const shared = (id: string, action: string, keys: string[], note?: string): Shortcut => ({
  id,
  action,
  keys: combo(platforms, keys),
  ...(note ? { note } : {}),
});

const withMac = (id: string, action: string, keys: string[], macKeys: string[]): Shortcut => ({
  id,
  action,
  keys: combo(platforms, keys, macKeys),
});

export const libreOfficeWriter: AppShortcuts = {
  slug: "libreoffice-writer",
  name: "LibreOffice Writer",
  category: "Word processing",
  platforms: [...platforms],
  versionContext:
    "LibreOffice 26.8 defaults, with Ctrl or Alt on Windows and Linux and Command or Option on macOS. Your desktop can claim a key, and you can change keys in Tools > Customize > Keyboard.",
  sourceUrl: "https://help.libreoffice.org/latest/en-US/text/swriter/04/01020000.html?DbPAR=SHARED",
  sourceLabel: "LibreOffice 26.8 Writer shortcut keys",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "function-keys",
      title: "Function keys",
      intro:
        "Use Writer's function-key commands for fields, styles, navigation, spelling, and list modes.",
      shortcuts: [
        shared("formula-bar", "Focus the formula bar", ["F2"]),
        mod("insert-fields", "Insert fields", ["Ctrl", "F2"]),
        shared("complete-autotext", "Complete AutoText", ["F3"]),
        mod("edit-autotext", "Edit AutoText", ["Ctrl", "F3"]),
        shared("next-frame", "Select the next frame", ["Shift", "F4"]),
        shared("data-source", "Open the Data Source view", ["Ctrl", "Shift", "F4"]),
        shared("navigator", "Toggle the Navigator", ["F5"]),
        shared("last-position", "Move to the last saved cursor position", ["Shift", "F5"]),
        mod("navigator-page", "Open the Navigator and go to a page", ["Ctrl", "Shift", "F5"]),
        shared("spelling", "Check spelling", ["F7"]),
        mod("thesaurus", "Open the thesaurus", ["Ctrl", "F7"]),
        shared("extension-mode", "Toggle extension mode", ["F8"]),
        mod("field-shading", "Toggle field shadings", ["Ctrl", "F8"]),
        shared("additional-selection", "Toggle additional selection mode", ["Shift", "F8"]),
        shared("block-selection", "Toggle block selection mode", ["Ctrl", "Shift", "F8"]),
        shared("update-fields", "Update fields", ["F9"]),
        mod("show-fields", "Show fields", ["Ctrl", "F9"]),
        shared("calculate-table", "Calculate a table", ["Shift", "F9"]),
        mod("update-input-fields", "Update input fields and input lists", ["Ctrl", "Shift", "F9"]),
        mod("nonprinting", "Toggle nonprinting characters", ["Ctrl", "F10"]),
        {
          id: "styles-deck",
          action: "Toggle the Styles deck",
          keys: perPlatform(platforms, { windows: ["F11"], linux: ["F11"], macos: ["Cmd", "T"] }),
        },
        shared("create-style", "Create a style", ["Shift", "F11"]),
        mod("apply-style", "Focus the Apply Style box", ["Ctrl", "F11"]),
        mod("update-style", "Update a style", ["Ctrl", "Shift", "F11"]),
        shared("ordered-list", "Toggle an ordered list", ["F12"]),
        mod("insert-table", "Insert or edit a table", ["Ctrl", "F12"]),
        shared("unordered-list", "Toggle an unordered list", ["Shift", "F12"]),
        mod("lists-off", "Turn ordered and unordered lists off", ["Ctrl", "Shift", "F12"]),
      ],
    },
    {
      id: "editing",
      title: "Editing and text selection",
      intro:
        "Find, repeat, select, move, and delete text with platform-specific modifier forms where they differ.",
      shortcuts: [
        mod("find-replace", "Find and replace", ["Ctrl", "H"]),
        {
          id: "redo",
          action: "Redo the last action",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Y"],
            linux: ["Ctrl", "Y"],
            macos: ["Cmd", "Shift", "Z"],
          }),
        },
        mod("calculate-selection", "Calculate selected text and copy the result", ["Ctrl", "+"]),
        mod(
          "run-macro-field",
          "Run a macro field",
          ["Ctrl", "*"],
          "Use the * key on the numeric keypad.",
        ),
        {
          id: "paste-unformatted",
          action: "Paste unformatted text",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "Shift", "V"],
            linux: ["Ctrl", "Alt", "Shift", "V"],
            macos: ["Cmd", "Option", "Shift", "V"],
          }),
        },
        mod("select-all", "Select all", ["Ctrl", "A"]),
        shared("select-left", "Extend the selection one character left", ["Shift", "Left"]),
        shared("select-right", "Extend the selection one character right", ["Shift", "Right"]),
        withMac(
          "select-word-left",
          "Extend the selection one word left",
          ["Ctrl", "Shift", "Left"],
          ["Option", "Shift", "Left"],
        ),
        withMac(
          "select-word-right",
          "Extend the selection one word right",
          ["Ctrl", "Shift", "Right"],
          ["Option", "Shift", "Right"],
        ),
        withMac(
          "select-paragraph-up",
          "Extend the selection to the start of the paragraph",
          ["Ctrl", "Shift", "Up"],
          ["Option", "Shift", "Up"],
        ),
        withMac(
          "select-paragraph-down",
          "Extend the selection to the end of the paragraph",
          ["Ctrl", "Shift", "Down"],
          ["Option", "Shift", "Down"],
        ),
        shared("select-line-down", "Extend the selection down one line", ["Shift", "Down"]),
        shared("select-line-up", "Extend the selection up one line", ["Shift", "Up"]),
        {
          id: "select-line-start",
          action: "Extend the selection to the start of the line",
          keys: perPlatform(platforms, {
            windows: ["Shift", "Home"],
            linux: ["Shift", "Home"],
            macos: ["Cmd", "Shift", "Left"],
          }),
        },
        {
          id: "select-line-end",
          action: "Extend the selection to the end of the line",
          keys: perPlatform(platforms, {
            windows: ["Shift", "End"],
            linux: ["Shift", "End"],
            macos: ["Cmd", "Shift", "Right"],
          }),
        },
        {
          id: "select-document-start",
          action: "Extend the selection to the start of the document",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Home"],
            linux: ["Ctrl", "Shift", "Home"],
            macos: ["Cmd", "Shift", "Up"],
          }),
        },
        {
          id: "select-document-end",
          action: "Extend the selection to the end of the document",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "End"],
            linux: ["Ctrl", "Shift", "End"],
            macos: ["Cmd", "Shift", "Down"],
          }),
        },
        shared("select-page-down", "Extend the selection one screen down", ["Shift", "Page Down"]),
        shared("select-page-up", "Extend the selection one screen up", ["Shift", "Page Up"]),
        withMac(
          "cursor-left-word",
          "Move to the beginning of the word",
          ["Ctrl", "Left"],
          ["Option", "Left"],
        ),
        withMac(
          "cursor-right-word",
          "Move to the beginning of the next word",
          ["Ctrl", "Right"],
          ["Option", "Right"],
        ),
        shared("cursor-paragraph-up", "Move to the beginning of the paragraph", ["Ctrl", "Up"]),
        withMac(
          "cursor-paragraph-down",
          "Move to the beginning of the next paragraph",
          ["Ctrl", "Down"],
          ["Option", "Down"],
        ),
        {
          id: "cursor-line-start",
          action: "Go to the beginning of the line",
          keys: perPlatform(platforms, {
            windows: ["Home"],
            linux: ["Home"],
            macos: ["Cmd", "Left"],
          }),
        },
        {
          id: "cursor-line-end",
          action: "Go to the end of the line",
          keys: perPlatform(platforms, {
            windows: ["End"],
            linux: ["End"],
            macos: ["Cmd", "Right"],
          }),
        },
        {
          id: "cursor-document-start",
          action: "Go to the start of the document",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Home"],
            linux: ["Ctrl", "Home"],
            macos: ["Cmd", "Up"],
          }),
        },
        {
          id: "cursor-document-end",
          action: "Go to the end of the document",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "End"],
            linux: ["Ctrl", "End"],
            macos: ["Cmd", "Down"],
          }),
        },
        shared("screen-up", "Move up one screen", ["Page Up"]),
        shared("screen-down", "Move down one screen", ["Page Down"]),
        mod("previous-page", "Move to the beginning of the previous page", ["Alt", "Page Up"]),
        mod("next-page", "Move to the beginning of the next page", ["Alt", "Page Down"]),
      ],
    },
    {
      id: "inserting-and-deleting",
      title: "Inserting and deleting",
      intro:
        "Insert special spaces and breaks, change insert mode, and remove text by word or sentence.",
      shortcuts: [
        shared("insert-mode", "Toggle insert mode", ["Insert"]),
        mod("soft-hyphen", "Insert a soft hyphen", ["Ctrl", "-"]),
        mod("nonbreaking-hyphen", "Insert a non-breaking hyphen", ["Ctrl", "Shift", "-"]),
        mod("nonbreaking-space", "Insert a non-breaking space", ["Ctrl", "Shift", "Space"]),
        mod("next-autocomplete", "Use the next AutoComplete suggestion", ["Ctrl", "Tab"]),
        mod("previous-autocomplete", "Use the previous AutoComplete suggestion", [
          "Ctrl",
          "Shift",
          "Tab",
        ]),
        shared("line-break", "Insert a line break without a new paragraph", ["Shift", "Enter"]),
        mod("page-break", "Insert a manual page break", ["Ctrl", "Enter"]),
        mod("column-break", "Insert a column break", ["Ctrl", "Shift", "Enter"]),
        {
          id: "delete-word-end",
          action: "Delete text to the end of the word",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Del"],
            linux: ["Ctrl", "Del"],
            macos: ["Option", "Fn", "Backspace"],
          }),
        },
        withMac(
          "delete-word-start",
          "Delete text to the beginning of the word",
          ["Ctrl", "Backspace"],
          ["Option", "Backspace"],
        ),
        {
          id: "delete-sentence-end",
          action: "Delete text to the end of the sentence",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Del"],
            linux: ["Ctrl", "Shift", "Del"],
            macos: ["Cmd", "Shift", "Fn", "Backspace"],
          }),
        },
        mod("delete-sentence-start", "Delete text to the beginning of the sentence", [
          "Ctrl",
          "Shift",
          "Backspace",
        ]),
      ],
    },
    {
      id: "formatting",
      title: "Formatting and paragraphs",
      intro: "Apply paragraph alignment, text position, and heading styles.",
      shortcuts: [
        mod("justify", "Align text justified", ["Ctrl", "J"]),
        mod("double-underline", "Toggle double underline", ["Ctrl", "D"]),
        mod("center", "Center text", ["Ctrl", "E"]),
        mod("superscript", "Apply superscript", ["Ctrl", "Shift", "P"]),
        mod("align-left", "Align text left", ["Ctrl", "L"]),
        mod("align-right", "Align text right", ["Ctrl", "R"]),
        mod("subscript", "Apply subscript", ["Ctrl", "Shift", "B"]),
        mod("body-text", "Apply the Body Text paragraph style", ["Ctrl", "0"]),
        mod("heading-1", "Apply Heading 1", ["Ctrl", "1"]),
        mod("heading-2", "Apply Heading 2", ["Ctrl", "2"]),
        mod("heading-3", "Apply Heading 3", ["Ctrl", "3"]),
        mod("heading-4", "Apply Heading 4", ["Ctrl", "4"]),
        mod("heading-5", "Apply Heading 5", ["Ctrl", "5"]),
        mod("list-paragraph", "Insert a paragraph inside a list without a bullet", [
          "Alt",
          "Enter",
        ]),
        mod("move-paragraph-up", "Move the active paragraph up", ["Ctrl", "Alt", "Up"]),
        mod("move-paragraph-down", "Move the active paragraph down", ["Ctrl", "Alt", "Down"]),
        shared("move-level-down", "Move a heading or list level down", ["Tab"]),
        shared("move-level-up", "Move a heading or list level up", ["Shift", "Tab"]),
        mod("increase-alignment", "Increase list or heading alignment", ["Ctrl", "Tab"]),
        mod("decrease-alignment", "Decrease list or heading alignment", ["Ctrl", "Shift", "Tab"]),
      ],
    },
    {
      id: "tables-and-objects",
      title: "Tables, frames, and objects",
      intro:
        "Navigate tables and frames, insert paragraphs around them, and resize or move selected objects from the keyboard.",
      shortcuts: [
        mod("table-paragraph", "Insert a paragraph before or after a table", ["Alt", "Enter"]),
        mod("table-select-all", "Select the cell contents or the whole table", ["Ctrl", "A"]),
        mod("table-start", "Go to the beginning of the cell or table", ["Ctrl", "Home"]),
        mod("table-end", "Go to the end of the cell or table", ["Ctrl", "End"]),
        mod("table-tab", "Insert a tab stop in a table", ["Ctrl", "Tab"]),
        mod("table-cell-protection", "Remove cell protection", ["Ctrl", "Shift", "T"]),
        {
          id: "delete-table-content",
          action: "Delete table contents or selected rows",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Shift", "Del"],
            linux: ["Ctrl", "Shift", "Del"],
            macos: ["Shift", "Cmd", "Del"],
          }),
        },
        shared("frame-select", "Select or clear a frame", ["Esc"]),
        shared("frame-edit", "Edit a selected frame", ["F2"]),
        mod("move-object", "Move a selected object", ["Alt", "Arrow keys"]),
        mod("resize-object", "Resize an object from the lower-right corner", [
          "Ctrl",
          "Alt",
          "Arrow keys",
        ]),
        mod("resize-object-top-left", "Resize an object from the top-left corner", [
          "Ctrl",
          "Alt",
          "Shift",
          "Arrow keys",
        ]),
        mod(
          "select-anchor",
          "Select an object's anchor",
          ["Ctrl", "Tab"],
          "Works in Edit Points mode.",
        ),
      ],
    },
  ],
};

export default libreOfficeWriter;
