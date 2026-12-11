import { combo } from "../build.ts";
import type { AppShortcuts } from "../types.ts";

const platforms = ["windows", "macos", "linux"] as const;

export const neovim: AppShortcuts = {
  slug: "neovim",
  name: "Neovim",
  category: "Text editor",
  platforms: [...platforms],
  versionContext:
    "Neovim 0.12 built-in keys. LSP keys act once a language server attaches, and your config or plugins can change any key.",
  sourceUrl: "https://neovim.io/doc/user/quickref/",
  sourceLabel: "Neovim quick reference and LSP defaults",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "modes-and-movement",
      title: "Modes and movement",
      intro:
        "Move through a buffer in normal mode, enter or leave insert mode, and use motions as the grammar for edits.",
      shortcuts: [
        { id: "insert-before", action: "Insert before the cursor", keys: combo(platforms, ["i"]) },
        { id: "insert-after", action: "Insert after the cursor", keys: combo(platforms, ["a"]) },
        { id: "open-below", action: "Open a new line below", keys: combo(platforms, ["o"]) },
        { id: "open-above", action: "Open a new line above", keys: combo(platforms, ["O"]) },
        { id: "normal-mode", action: "Return to normal mode", keys: combo(platforms, ["Esc"]) },
        { id: "move-left", action: "Move left", keys: combo(platforms, ["h"]) },
        { id: "move-down", action: "Move down", keys: combo(platforms, ["j"]) },
        { id: "move-up", action: "Move up", keys: combo(platforms, ["k"]) },
        { id: "move-right", action: "Move right", keys: combo(platforms, ["l"]) },
        {
          id: "line-start",
          action: "Move to the first non-blank character",
          keys: combo(platforms, ["^"]),
          note: "0 moves to column one.",
        },
        { id: "line-end", action: "Move to the end of the line", keys: combo(platforms, ["$"]) },
        { id: "word-forward", action: "Move to the next word", keys: combo(platforms, ["w"]) },
        { id: "word-back", action: "Move to the previous word", keys: combo(platforms, ["b"]) },
        {
          id: "file-start",
          action: "Move to the start of the file",
          keys: combo(platforms, ["g", "g"]),
        },
        { id: "file-end", action: "Move to the end of the file", keys: combo(platforms, ["G"]) },
        {
          id: "matching-pair",
          action: "Jump to a matching bracket",
          keys: combo(platforms, ["%"]),
        },
      ],
    },
    {
      id: "editing-and-search",
      title: "Editing and search",
      intro:
        "Delete, yank, paste, undo, select, search, and fold text with the commands inherited from Vim.",
      shortcuts: [
        {
          id: "delete-line",
          action: "Delete the current line",
          keys: combo(platforms, ["d", "d"]),
        },
        {
          id: "delete-character",
          action: "Delete the character under the cursor",
          keys: combo(platforms, ["x"]),
          note: "X deletes backward.",
        },
        {
          id: "change-word",
          action: "Change the word under the cursor",
          keys: combo(platforms, ["c", "i", "w"]),
        },
        {
          id: "yank-line",
          action: "Copy (yank) the current line",
          keys: combo(platforms, ["y", "y"]),
        },
        {
          id: "paste-after",
          action: "Paste after the cursor",
          keys: combo(platforms, ["p"]),
          note: "P pastes before the cursor.",
        },
        { id: "undo", action: "Undo", keys: combo(platforms, ["u"]) },
        { id: "redo", action: "Redo", keys: combo(platforms, ["Ctrl", "r"]) },
        { id: "repeat", action: "Repeat the last change", keys: combo(platforms, ["."]) },
        {
          id: "visual-char",
          action: "Start character-wise visual mode",
          keys: combo(platforms, ["v"]),
        },
        { id: "visual-line", action: "Start line-wise visual mode", keys: combo(platforms, ["V"]) },
        {
          id: "visual-block",
          action: "Start block-wise visual mode",
          keys: combo(platforms, ["Ctrl", "v"]),
        },
        {
          id: "search-forward",
          action: "Search forward",
          keys: combo(platforms, ["/"]),
          note: "? searches backward; n and N move through matches.",
        },
        {
          id: "search-word",
          action: "Search forward for the word under the cursor",
          keys: combo(platforms, ["*"]),
          note: "# searches backward.",
        },
        {
          id: "toggle-fold",
          action: "Open or close the fold under the cursor",
          keys: combo(platforms, ["z", "a"]),
        },
      ],
    },
    {
      id: "lsp",
      title: "Language server defaults",
      intro:
        "When a language server attaches, these built-in keys rename, find references, run code actions, list symbols, and show hover and signature help.",
      shortcuts: [
        {
          id: "lsp-rename",
          action: "Rename the symbol under the cursor",
          keys: combo(platforms, ["g", "r", "n"]),
        },
        {
          id: "lsp-references",
          action: "List references to the symbol",
          keys: combo(platforms, ["g", "r", "r"]),
        },
        {
          id: "lsp-implementation",
          action: "List implementations",
          keys: combo(platforms, ["g", "r", "i"]),
        },
        {
          id: "lsp-type-definition",
          action: "Go to the type definition",
          keys: combo(platforms, ["g", "r", "t"]),
        },
        {
          id: "lsp-codelens",
          action: "Run the code lens under the cursor",
          keys: combo(platforms, ["g", "r", "x"]),
        },
        { id: "lsp-hover", action: "Show hover information", keys: combo(platforms, ["K"]) },
        {
          id: "lsp-code-action",
          action: "Select a code action",
          keys: combo(platforms, ["g", "r", "a"]),
        },
        {
          id: "document-symbols",
          action: "Open document symbols",
          keys: combo(platforms, ["g", "O"]),
        },
        {
          id: "lsp-document-link",
          action: "Open the document link under the cursor",
          keys: combo(platforms, ["g", "x"]),
        },
        {
          id: "lsp-signature-help",
          action: "Show signature help in Insert mode",
          keys: combo(platforms, ["Ctrl", "s"]),
        },
        {
          id: "lsp-tag-jump",
          action: "Jump to the tag or definition under the cursor",
          keys: combo(platforms, ["Ctrl", "]"]),
          note: "Uses the language server when one is attached.",
        },
        {
          id: "lsp-tag-split",
          action: "Open the tag or definition in a split",
          keys: combo(platforms, ["Ctrl", "w", "]"]),
          note: "Uses the language server when one is attached.",
        },
        {
          id: "lsp-tag-preview",
          action: "Preview the tag or definition in a new window",
          keys: combo(platforms, ["Ctrl", "w", "}"]),
          note: "Uses the language server when one is attached.",
        },
        {
          id: "lsp-format",
          action: "Format lines through the attached language server",
          keys: combo(platforms, ["g", "q"]),
          note: "Uses the language server when it supports formatting. gw formats without it.",
        },
        {
          id: "lsp-completion",
          action: "Trigger omnifunc completion",
          keys: combo(platforms, ["Ctrl", "x", "Ctrl", "o"]),
          note: "Uses the language server when it supports completion.",
        },
      ],
    },
    {
      id: "commenting-and-diagnostics",
      title: "Commenting and diagnostics",
      intro:
        "Use Neovim's built-in commenting and diagnostic mappings when the filetype or attached language tooling provides the required support.",
      shortcuts: [
        {
          id: "comment-line",
          action: "Toggle the comment on the current line",
          keys: combo(platforms, ["g", "c", "c"]),
        },
        {
          id: "comment-motion",
          action: "Toggle comments over a motion or selection",
          keys: combo(platforms, ["g", "c"]),
          note: "Use a motion or Visual selection to choose the range.",
        },
        {
          id: "diagnostic-prev",
          action: "Jump to the previous diagnostic",
          keys: combo(platforms, ["[", "d"]),
          note: "]d jumps to the next one.",
        },
        {
          id: "diagnostic-first",
          action: "Jump to the first diagnostic in the buffer",
          keys: combo(platforms, ["[", "D"]),
          note: "]D jumps to the last diagnostic.",
        },
        {
          id: "diagnostic-last",
          action: "Jump to the last diagnostic in the buffer",
          keys: combo(platforms, ["]", "D"]),
          note: "[D jumps to the first diagnostic.",
        },
        {
          id: "diagnostic-float",
          action: "Show diagnostics in a floating window",
          keys: combo(platforms, ["Ctrl", "w", "d"]),
        },
        {
          id: "quickfix-prev",
          action: "Jump to the previous quickfix item",
          keys: combo(platforms, ["[", "q"]),
          note: "]q jumps to the next quickfix item.",
        },
        {
          id: "quickfix-next",
          action: "Jump to the next quickfix item",
          keys: combo(platforms, ["]", "q"]),
          note: "[q jumps to the previous quickfix item.",
        },
      ],
    },
    {
      id: "treesitter-defaults",
      title: "Treesitter selection defaults",
      intro:
        "With a Treesitter parser, these Visual-mode mappings select syntax nodes; Neovim can fall back to LSP selection ranges for the parent and child commands.",
      shortcuts: [
        {
          id: "treesitter-parent",
          action: "Select the parent syntax node",
          keys: combo(platforms, ["v", "a", "n"]),
          note: "an is the Visual-mode command; it expands to a parent node.",
        },
        {
          id: "treesitter-child",
          action: "Select the previous or first child syntax node",
          keys: combo(platforms, ["v", "i", "n"]),
          note: "in is the Visual-mode command; it narrows to a child node.",
        },
        {
          id: "treesitter-next",
          action: "Select the next syntax node",
          keys: combo(platforms, ["v", "]", "n"]),
        },
        {
          id: "treesitter-prev",
          action: "Select the previous syntax node",
          keys: combo(platforms, ["v", "[", "n"]),
        },
        {
          id: "treesitter-expand-next",
          action: "Expand the selection to the next syntax node",
          keys: combo(platforms, ["v", "]", "N"]),
        },
        {
          id: "treesitter-expand-prev",
          action: "Expand the selection to the previous syntax node",
          keys: combo(platforms, ["v", "[", "N"]),
        },
      ],
    },
    {
      id: "windows-and-terminal",
      title: "Windows and terminal mode",
      intro:
        "Split the editor and move between windows, then leave terminal mode when a running program has captured the keyboard.",
      shortcuts: [
        {
          id: "split-horizontal",
          action: "Split the window horizontally",
          keys: combo(platforms, ["Ctrl", "w", "s"]),
        },
        {
          id: "split-vertical",
          action: "Split the window vertically",
          keys: combo(platforms, ["Ctrl", "w", "v"]),
        },
        {
          id: "next-window",
          action: "Move to the next window",
          keys: combo(platforms, ["Ctrl", "w", "w"]),
        },
        {
          id: "window-left",
          action: "Move to the window on the left",
          keys: combo(platforms, ["Ctrl", "w", "h"]),
        },
        {
          id: "window-down",
          action: "Move to the window below",
          keys: combo(platforms, ["Ctrl", "w", "j"]),
        },
        {
          id: "window-up",
          action: "Move to the window above",
          keys: combo(platforms, ["Ctrl", "w", "k"]),
        },
        {
          id: "window-right",
          action: "Move to the window on the right",
          keys: combo(platforms, ["Ctrl", "w", "l"]),
        },
        {
          id: "open-terminal",
          action: "Open a terminal buffer",
          keys: combo(platforms, [":", "terminal", "then", "Enter"]),
        },
        {
          id: "terminal-to-normal",
          action: "Leave terminal mode for normal mode",
          keys: combo(platforms, ["Ctrl", "\\", "Ctrl", "n"]),
        },
        {
          id: "shell-command-prev",
          action: "Jump to the previous shell command",
          keys: combo(platforms, ["[", "["]),
          note: "Requires shell integration that emits OSC 133 markers.",
        },
        {
          id: "shell-command-next",
          action: "Jump to the next shell command",
          keys: combo(platforms, ["]", "]"]),
          note: "Requires shell integration that emits OSC 133 markers.",
        },
      ],
    },
  ],
};

export default neovim;
