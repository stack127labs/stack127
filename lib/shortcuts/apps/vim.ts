import { combo } from "../build.ts";
import type { AppShortcuts } from "../types.ts";

const platforms = ["windows", "macos", "linux"] as const;

export const vim: AppShortcuts = {
  slug: "vim",
  name: "Vim",
  category: "Text editor",
  platforms: [...platforms],
  versionContext:
    "These core Vim 9.2 commands work on Windows, macOS, and Linux. Terminal or GUI mappings can change them.",
  sourceUrl: "https://vimhelp.org/quickref.txt.html",
  sourceLabel: "official Vim quick reference",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "modes-and-movement",
      title: "Modes and movement",
      intro:
        "Start in normal mode, move by character or text object, and use the same motions as building blocks for operators.",
      shortcuts: [
        { id: "insert-before", action: "Insert before the cursor", keys: combo(platforms, ["i"]) },
        { id: "insert-after", action: "Insert after the cursor", keys: combo(platforms, ["a"]) },
        {
          id: "insert-line-start",
          action: "Insert at the first non-blank character",
          keys: combo(platforms, ["I"]),
        },
        {
          id: "insert-line-end",
          action: "Append at the end of the line",
          keys: combo(platforms, ["A"]),
        },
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
        {
          id: "word-forward",
          action: "Move to the next word start",
          keys: combo(platforms, ["w"]),
        },
        {
          id: "word-back",
          action: "Move to the previous word start",
          keys: combo(platforms, ["b"]),
        },
        { id: "word-end", action: "Move to the next word end", keys: combo(platforms, ["e"]) },
        {
          id: "file-start",
          action: "Move to the start of the file",
          keys: combo(platforms, ["g", "g"]),
        },
        { id: "file-end", action: "Move to the end of the file", keys: combo(platforms, ["G"]) },
        {
          id: "matching-pair",
          action: "Jump to the matching bracket or parenthesis",
          keys: combo(platforms, ["%"]),
        },
        {
          id: "previous-position",
          action: "Jump to the older cursor position",
          keys: combo(platforms, ["Ctrl", "o"]),
          note: "Ctrl+i jumps forward through the jump list.",
        },
        {
          id: "find-character",
          action: "Find a character forward on the line",
          keys: combo(platforms, ["f", "then", "{char}"]),
          note: "t lands just before the character; F and T search backward.",
        },
      ],
    },
    {
      id: "editing",
      title: "Editing and registers",
      intro:
        "Use operators with motions, change or delete text, work with registers, and repeat edits in normal mode.",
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
          note: "X deletes the character before the cursor.",
        },
        {
          id: "delete-to-line-end",
          action: "Delete from the cursor to line end",
          keys: combo(platforms, ["D"]),
        },
        {
          id: "change-word",
          action: "Change the word under the cursor",
          keys: combo(platforms, ["c", "i", "w"]),
          note: "The ci text-object pattern also works with parentheses, quotes, and other objects.",
        },
        { id: "change-line", action: "Change the whole line", keys: combo(platforms, ["c", "c"]) },
        {
          id: "change-to-line-end",
          action: "Change from the cursor to line end",
          keys: combo(platforms, ["C"]),
        },
        {
          id: "replace-character",
          action: "Replace one character",
          keys: combo(platforms, ["r", "then", "{char}"]),
        },
        {
          id: "join-lines",
          action: "Join the current line with the next",
          keys: combo(platforms, ["J"]),
        },
        {
          id: "yank-line",
          action: "Copy (yank) the current line",
          keys: combo(platforms, ["y", "y"]),
        },
        {
          id: "yank-motion",
          action: "Copy text covered by a motion",
          keys: combo(platforms, ["y", "then", "{motion}"]),
          note: "For example yw or y$.",
        },
        {
          id: "paste-after",
          action: "Paste after the cursor",
          keys: combo(platforms, ["p"]),
          note: "P pastes before the cursor.",
        },
        { id: "undo", action: "Undo the last change", keys: combo(platforms, ["u"]) },
        { id: "redo", action: "Redo an undone change", keys: combo(platforms, ["Ctrl", "r"]) },
        { id: "repeat-change", action: "Repeat the last change", keys: combo(platforms, ["."]) },
        {
          id: "toggle-case",
          action: "Toggle the case of the character",
          keys: combo(platforms, ["~"]),
        },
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
          id: "indent-right",
          action: "Indent the selected or motion range right",
          keys: combo(platforms, [">"]),
        },
        {
          id: "indent-left",
          action: "Indent the selected or motion range left",
          keys: combo(platforms, ["<"]),
        },
      ],
    },
    {
      id: "search-and-folds",
      title: "Search, replace, and folds",
      intro:
        "Search forward or backward, move through matches, replace text, and reveal or hide folded code.",
      shortcuts: [
        {
          id: "search-forward",
          action: "Search forward",
          keys: combo(platforms, ["/", "then", "{pattern}", "then", "Enter"]),
          note: "? searches backward.",
        },
        {
          id: "search-next",
          action: "Go to the next search match",
          keys: combo(platforms, ["n"]),
          note: "N goes to the previous match.",
        },
        {
          id: "search-word-forward",
          action: "Search forward for the word under the cursor",
          keys: combo(platforms, ["*"]),
          note: "# searches backward.",
        },
        {
          id: "clear-search-highlight",
          action: "Clear search highlighting",
          keys: combo(platforms, [":", "nohlsearch"]),
        },
        {
          id: "substitute-line",
          action: "Replace text on the current line",
          keys: combo(platforms, [":", "s"]),
          note: "For example, :s/old/new/g replaces every match on the line.",
        },
        {
          id: "substitute-file",
          action: "Replace text across the file",
          keys: combo(platforms, [":", "%", "s"]),
          note: "For example, :%s/old/new/g replaces every match in the file.",
        },
        {
          id: "toggle-fold",
          action: "Open or close the fold under the cursor",
          keys: combo(platforms, ["z", "a"]),
        },
        {
          id: "close-fold",
          action: "Close the fold under the cursor",
          keys: combo(platforms, ["z", "c"]),
        },
        {
          id: "open-fold",
          action: "Open the fold under the cursor",
          keys: combo(platforms, ["z", "o"]),
        },
        { id: "open-all-folds", action: "Open all folds", keys: combo(platforms, ["z", "R"]) },
        { id: "close-all-folds", action: "Close all folds", keys: combo(platforms, ["z", "M"]) },
      ],
    },
    {
      id: "windows-files-and-commands",
      title: "Windows, files, and commands",
      intro:
        "The Ctrl+w prefix manages windows; command-line entries save, quit, edit, and move through files and buffers.",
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
          id: "close-window",
          action: "Close the current window",
          keys: combo(platforms, ["Ctrl", "w", "q"]),
        },
        {
          id: "equalize-windows",
          action: "Equalize window sizes",
          keys: combo(platforms, ["Ctrl", "w", "="]),
        },
        { id: "save", action: "Write the current file", keys: combo(platforms, [":", "w"]) },
        {
          id: "quit",
          action: "Quit Vim",
          keys: combo(platforms, [":", "q"]),
          note: ":wq or :x writes and quits; :q! quits without saving.",
        },
        { id: "write-quit", action: "Write and quit", keys: combo(platforms, [":", "w", "q"]) },
        {
          id: "quit-without-saving",
          action: "Quit without saving",
          keys: combo(platforms, [":", "q", "!"]),
        },
        {
          id: "edit-file",
          action: "Edit a file",
          keys: combo(platforms, [":", "e", "then", "Space", "then", "{path}", "then", "Enter"]),
        },
        { id: "next-buffer", action: "Edit the next buffer", keys: combo(platforms, [":", "bn"]) },
        {
          id: "previous-buffer",
          action: "Edit the previous buffer",
          keys: combo(platforms, [":", "bp"]),
        },
        {
          id: "command-line",
          action: "Open the command-line prompt",
          keys: combo(platforms, [":"]),
        },
      ],
    },
  ],
};

export default vim;
