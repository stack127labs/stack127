import { combo, perPlatform } from "../build.ts";
import type { AppShortcuts } from "../types.ts";

const platforms = ["windows", "macos"] as const;

export const tallyForms: AppShortcuts = {
  slug: "tally-forms",
  name: "Tally Forms",
  category: "Forms",
  platforms: [...platforms],
  versionContext: "Shortcuts for the Tally editor. Use Cmd on Mac and Ctrl on Windows.",
  sourceUrl: "https://tally.so/help/keyboard-shortcuts",
  sourceLabel: "official Tally keyboard shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "editing",
      title: "Editing and block movement",
      intro:
        "Editing shortcuts select, open, move, duplicate, copy, paste, and delete blocks while a form is being built.",
      shortcuts: [
        {
          id: "escape",
          action: "Select the current block",
          keys: combo(platforms, ["Esc"], ["Esc"]),
        },
        { id: "edit-block", action: "Edit the selected block", keys: combo(platforms, ["Enter"]) },
        {
          id: "select-up",
          action: "Select the block above",
          keys: combo(platforms, ["Up"], ["Up"]),
        },
        {
          id: "select-down",
          action: "Select the block below",
          keys: combo(platforms, ["Down"], ["Down"]),
        },
        {
          id: "move-up",
          action: "Move a block up",
          keys: combo(platforms, ["Ctrl", "Shift", "Up"], ["Cmd", "Shift", "Up"]),
        },
        {
          id: "move-down",
          action: "Move a block down",
          keys: combo(platforms, ["Ctrl", "Shift", "Down"], ["Cmd", "Shift", "Down"]),
        },
        {
          id: "delete",
          action: "Delete selected blocks",
          keys: combo(platforms, ["Backspace"], ["Backspace"]),
          note: "Delete also works.",
        },
        { id: "copy", action: "Copy a block", keys: combo(platforms, ["Ctrl", "C"], ["Cmd", "C"]) },
        {
          id: "paste",
          action: "Paste a block",
          keys: combo(platforms, ["Ctrl", "V"], ["Cmd", "V"]),
        },
        {
          id: "duplicate",
          action: "Duplicate a block",
          keys: combo(platforms, ["Ctrl", "D"], ["Cmd", "D"]),
        },
        { id: "undo", action: "Undo", keys: combo(platforms, ["Ctrl", "Z"], ["Cmd", "Z"]) },
        {
          id: "redo",
          action: "Redo",
          keys: perPlatform(platforms, { windows: ["Ctrl", "Y"], macos: ["Cmd", "Shift", "Z"] }),
        },
      ],
    },
    {
      id: "text-and-commands",
      title: "Text and commands",
      intro:
        "Text shortcuts insert lines and formatting, open the block menu or command menu, and apply common Markdown-style constructs.",
      shortcuts: [
        {
          id: "new-line",
          action: "Insert a line break",
          keys: combo(platforms, ["Shift", "Enter"]),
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
          id: "link",
          action: "Add or edit a link",
          keys: combo(platforms, ["Ctrl", "K"], ["Cmd", "K"]),
        },
        { id: "block-menu", action: "Open the block menu", keys: combo(platforms, ["/"], ["/"]) },
        {
          id: "command-menu",
          action: "Open the command menu",
          keys: combo(platforms, ["Ctrl", "K"], ["Cmd", "K"]),
        },
        {
          id: "heading-1",
          action: "Create a heading 1 with Markdown input",
          keys: combo(platforms, ["#", "then", "Space"]),
        },
        {
          id: "heading-2",
          action: "Create a heading 2 with Markdown input",
          keys: combo(platforms, ["#", "then", "#", "then", "Space"]),
        },
        {
          id: "checklist",
          action: "Create a checkbox with Markdown input",
          keys: combo(platforms, ["[", "then", "]"]),
        },
        { id: "mention", action: "Open the mention picker", keys: combo(platforms, ["@"], ["@"]) },
      ],
    },
    {
      id: "block-options",
      title: "Block options",
      intro:
        "Block option shortcuts toggle required and hidden settings and insert conditional logic.",
      shortcuts: [
        {
          id: "required",
          action: "Toggle the required option",
          keys: combo(platforms, ["Ctrl", "Shift", "R"], ["Cmd", "Shift", "R"]),
        },
        {
          id: "hidden",
          action: "Toggle the hidden option",
          keys: combo(platforms, ["Ctrl", "Shift", "H"], ["Cmd", "Shift", "H"]),
        },
        {
          id: "logic",
          action: "Insert conditional logic below the block",
          keys: combo(platforms, ["Ctrl", "Shift", "L"], ["Cmd", "Shift", "L"]),
        },
      ],
    },
  ],
};

export default tallyForms;
