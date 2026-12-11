import { combo, perPlatform } from "../build.ts";
import type { AppShortcuts } from "../types.ts";

const platforms = ["windows", "macos"] as const;

export const gmail: AppShortcuts = {
  slug: "gmail",
  name: "Gmail",
  category: "Email",
  platforms: [...platforms],
  versionContext:
    "Turn on keyboard shortcuts in Gmail's Settings first. Enable Custom keyboard shortcuts under Advanced to change single-key actions. Your language or keyboard layout can affect which keys work.",
  sourceUrl: "https://support.google.com/mail/answer/6594",
  sourceLabel: "official Gmail keyboard shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "compose-and-chat",
      title: "Compose and chat",
      intro:
        "Move focus through compose or chat, send a message, add recipients, and use the compose editor's formatting controls.",
      shortcuts: [
        {
          id: "previous-open-message",
          action: "Move to the previous message in an open conversation",
          keys: combo(platforms, ["p"]),
        },
        {
          id: "next-open-message",
          action: "Move to the next message in an open conversation",
          keys: combo(platforms, ["n"]),
        },
        {
          id: "focus-main",
          action: "Focus the main window",
          keys: combo(platforms, ["Shift", "Esc"]),
        },
        {
          id: "focus-compose-chat",
          action: "Focus the latest chat or compose window",
          keys: combo(platforms, ["Esc"]),
        },
        {
          id: "next-compose-chat",
          action: "Advance to the next chat or compose window",
          keys: combo(platforms, ["Ctrl", "."]),
        },
        {
          id: "previous-compose-chat",
          action: "Advance to the previous chat or compose window",
          keys: combo(platforms, ["Ctrl", ","]),
        },
        {
          id: "send",
          action: "Send the message",
          keys: combo(platforms, ["Ctrl", "Enter"], ["Cmd", "Enter"]),
        },
        {
          id: "add-cc",
          action: "Add Cc recipients",
          keys: combo(platforms, ["Ctrl", "Shift", "C"], ["Cmd", "Shift", "C"]),
        },
        {
          id: "add-bcc",
          action: "Add Bcc recipients",
          keys: combo(platforms, ["Ctrl", "Shift", "B"], ["Cmd", "Shift", "B"]),
        },
        {
          id: "custom-from",
          action: "Access the custom From field",
          keys: combo(platforms, ["Ctrl", "Shift", "F"], ["Cmd", "Shift", "F"]),
        },
        {
          id: "insert-link",
          action: "Insert a link",
          keys: combo(platforms, ["Ctrl", "K"], ["Cmd", "K"]),
        },
        {
          id: "spell-next",
          action: "Go to the next misspelled word",
          keys: perPlatform(platforms, { macos: ["Cmd", ";"] }),
          note: "Mac only.",
        },
        {
          id: "spell-suggestions",
          action: "Open spelling suggestions",
          keys: combo(platforms, ["Ctrl", "M"], ["Cmd", "M"]),
        },
      ],
    },
    {
      id: "formatting",
      title: "Formatting text",
      intro:
        "Format the message body, change text size or font, align text, and remove formatting while composing.",
      shortcuts: [
        {
          id: "previous-font",
          action: "Choose the previous font",
          keys: combo(platforms, ["Ctrl", "Shift", "5"], ["Cmd", "Shift", "5"]),
        },
        {
          id: "next-font",
          action: "Choose the next font",
          keys: combo(platforms, ["Ctrl", "Shift", "6"], ["Cmd", "Shift", "6"]),
        },
        {
          id: "decrease-size",
          action: "Decrease text size",
          keys: combo(platforms, ["Ctrl", "Shift", "-"], ["Cmd", "Shift", "-"]),
        },
        {
          id: "increase-size",
          action: "Increase text size",
          keys: combo(platforms, ["Ctrl", "Shift", "+"], ["Cmd", "Shift", "+"]),
        },
        { id: "bold", action: "Bold", keys: combo(platforms, ["Ctrl", "B"], ["Cmd", "B"]) },
        { id: "italic", action: "Italic", keys: combo(platforms, ["Ctrl", "I"], ["Cmd", "I"]) },
        {
          id: "underline",
          action: "Underline",
          keys: combo(platforms, ["Ctrl", "U"], ["Cmd", "U"]),
        },
        {
          id: "numbered-list",
          action: "Numbered list",
          keys: combo(platforms, ["Ctrl", "Shift", "7"], ["Cmd", "Shift", "7"]),
        },
        {
          id: "bulleted-list",
          action: "Bulleted list",
          keys: combo(platforms, ["Ctrl", "Shift", "8"], ["Cmd", "Shift", "8"]),
        },
        {
          id: "quote",
          action: "Quote",
          keys: combo(platforms, ["Ctrl", "Shift", "9"], ["Cmd", "Shift", "9"]),
        },
        {
          id: "indent-less",
          action: "Indent less",
          keys: combo(platforms, ["Ctrl", "["], ["Cmd", "["]),
        },
        {
          id: "indent-more",
          action: "Indent more",
          keys: combo(platforms, ["Ctrl", "]"], ["Cmd", "]"]),
        },
        {
          id: "align-left",
          action: "Align left",
          keys: combo(platforms, ["Ctrl", "Shift", "L"], ["Cmd", "Shift", "L"]),
        },
        {
          id: "align-center",
          action: "Align center",
          keys: combo(platforms, ["Ctrl", "Shift", "E"], ["Cmd", "Shift", "E"]),
        },
        {
          id: "align-right",
          action: "Align right",
          keys: combo(platforms, ["Ctrl", "Shift", "R"], ["Cmd", "Shift", "R"]),
        },
        {
          id: "remove-formatting",
          action: "Remove formatting",
          keys: combo(platforms, ["Ctrl", "\\"], ["Cmd", "\\"]),
        },
      ],
    },
    {
      id: "actions",
      title: "Inbox actions",
      intro:
        "These single-key actions apply to the selected conversation and only work after Gmail keyboard shortcuts are enabled.",
      shortcuts: [
        { id: "focus-toolbar", action: "Move focus to the toolbar", keys: combo(platforms, [","]) },
        {
          id: "select-conversation",
          action: "Select or deselect a conversation",
          keys: combo(platforms, ["x"]),
        },
        { id: "toggle-star", action: "Toggle or rotate the star", keys: combo(platforms, ["s"]) },
        { id: "archive", action: "Archive the conversation", keys: combo(platforms, ["e"]) },
        { id: "mute", action: "Mute the conversation", keys: combo(platforms, ["m"]) },
        {
          id: "report-spam",
          action: "Report the conversation as spam",
          keys: combo(platforms, ["!"]),
        },
        { id: "delete", action: "Delete the conversation", keys: combo(platforms, ["#"]) },
        { id: "reply", action: "Reply", keys: combo(platforms, ["r"]) },
        {
          id: "reply-new-window",
          action: "Reply in a new window",
          keys: combo(platforms, ["Shift", "r"]),
        },
        { id: "reply-all", action: "Reply all", keys: combo(platforms, ["a"]) },
        {
          id: "reply-all-new-window",
          action: "Reply all in a new window",
          keys: combo(platforms, ["Shift", "a"]),
        },
        { id: "forward", action: "Forward", keys: combo(platforms, ["f"]) },
        {
          id: "forward-new-window",
          action: "Forward in a new window",
          keys: combo(platforms, ["Shift", "f"]),
        },
        {
          id: "update-conversation",
          action: "Update the conversation",
          keys: combo(platforms, ["Shift", "n"]),
        },
        {
          id: "archive-next",
          action: "Archive and move to the previous or next conversation",
          keys: combo(platforms, ["]"]).map((entry) => ({ ...entry, alternatives: [["["]] })),
        },
        { id: "undo", action: "Undo the last action", keys: combo(platforms, ["z"]) },
        { id: "mark-read", action: "Mark as read", keys: combo(platforms, ["Shift", "i"]) },
        { id: "mark-unread", action: "Mark as unread", keys: combo(platforms, ["Shift", "u"]) },
        {
          id: "mark-unread-selected-message",
          action: "Mark unread from the selected message",
          keys: combo(platforms, ["_"]),
        },
        {
          id: "mark-important",
          action: "Mark as important",
          keys: combo(platforms, ["+"]).map((entry) => ({ ...entry, alternatives: [["="]] })),
        },
        {
          id: "mark-not-important",
          action: "Mark as not important",
          keys: combo(platforms, ["-"]),
        },
        {
          id: "snooze",
          action: "Snooze the conversation",
          keys: combo(platforms, ["b"]),
          note: "Not available in classic Gmail.",
        },
        {
          id: "expand-conversation",
          action: "Expand the entire conversation",
          keys: combo(platforms, [";"]),
        },
        {
          id: "collapse-conversation",
          action: "Collapse the entire conversation",
          keys: combo(platforms, [":"]),
        },
        {
          id: "add-task",
          action: "Add the conversation to Tasks",
          keys: combo(platforms, ["Shift", "t"]),
        },
      ],
    },
    {
      id: "jumping",
      title: "Jumping",
      intro:
        "Type g followed by the second key to jump directly to a Gmail view, or use the application navigation shortcuts.",
      shortcuts: [
        { id: "go-inbox", action: "Go to Inbox", keys: combo(platforms, ["g", "i"]) },
        { id: "go-starred", action: "Go to Starred", keys: combo(platforms, ["g", "s"]) },
        { id: "go-snoozed", action: "Go to Snoozed", keys: combo(platforms, ["g", "b"]) },
        { id: "go-sent", action: "Go to Sent", keys: combo(platforms, ["g", "t"]) },
        { id: "go-drafts", action: "Go to Drafts", keys: combo(platforms, ["g", "d"]) },
        { id: "go-all-mail", action: "Go to All Mail", keys: combo(platforms, ["g", "a"]) },
        { id: "go-tasks", action: "Go to Tasks", keys: combo(platforms, ["g", "k"]) },
        { id: "go-label", action: "Go to a label", keys: combo(platforms, ["g", "l"]) },
        {
          id: "side-panel-next",
          action: "Switch between the side panel and inbox",
          keys: perPlatform(platforms, {
            windows: ["Ctrl", "Alt", "."],
            macos: ["Cmd", "Alt", "."],
          }).map((entry) => ({
            ...entry,
            alternatives: [[entry.platform === "macos" ? "Cmd" : "Ctrl", "Alt", ","]],
          })),
        },
      ],
    },
    {
      id: "threadlist-and-navigation",
      title: "Thread list and navigation",
      intro:
        "Select groups of conversations, move through pages or threads, open messages, and move between inbox sections.",
      shortcuts: [
        {
          id: "select-all",
          action: "Select all conversations",
          keys: combo(platforms, ["*", "a"]),
        },
        {
          id: "deselect-all",
          action: "Deselect all conversations",
          keys: combo(platforms, ["*", "n"]),
        },
        {
          id: "select-read",
          action: "Select read conversations",
          keys: combo(platforms, ["*", "r"]),
        },
        {
          id: "select-unread",
          action: "Select unread conversations",
          keys: combo(platforms, ["*", "u"]),
        },
        {
          id: "select-starred",
          action: "Select starred conversations",
          keys: combo(platforms, ["*", "s"]),
        },
        {
          id: "select-unstarred",
          action: "Select unstarred conversations",
          keys: combo(platforms, ["*", "t"]),
        },
        { id: "next-page", action: "Go to the next page", keys: combo(platforms, ["g", "n"]) },
        {
          id: "previous-page",
          action: "Go to the previous page",
          keys: combo(platforms, ["g", "p"]),
        },
        {
          id: "back-to-threadlist",
          action: "Return to the thread list",
          keys: combo(platforms, ["u"]),
        },
        {
          id: "newer-conversation",
          action: "Move to a newer conversation",
          keys: combo(platforms, ["k"]),
        },
        {
          id: "older-conversation",
          action: "Move to an older conversation",
          keys: combo(platforms, ["j"]),
        },
        {
          id: "open-conversation",
          action: "Open the selected conversation",
          keys: combo(platforms, ["o"]).map((entry) => ({ ...entry, alternatives: [["Enter"]] })),
        },
        {
          id: "next-inbox-section",
          action: "Go to the next Inbox section",
          keys: combo(platforms, ["`"]),
        },
        {
          id: "previous-inbox-section",
          action: "Go to the previous Inbox section",
          keys: combo(platforms, ["~"]),
        },
      ],
    },
    {
      id: "application",
      title: "Application shortcuts",
      intro:
        "Open compose, search, menus, labels, and keyboard shortcut help from anywhere in Gmail.",
      shortcuts: [
        { id: "compose", action: "Compose a new message", keys: combo(platforms, ["c"]) },
        { id: "compose-new-tab", action: "Compose in a new tab", keys: combo(platforms, ["d"]) },
        { id: "search-mail", action: "Search mail", keys: combo(platforms, ["/"]) },
        { id: "search-chat", action: "Search chat contacts", keys: combo(platforms, ["q"]) },
        { id: "more-actions", action: "Open the More actions menu", keys: combo(platforms, ["."]) },
        { id: "move-to", action: "Open the Move to menu", keys: combo(platforms, ["v"]) },
        { id: "label-as", action: "Open the Label as menu", keys: combo(platforms, ["l"]) },
        {
          id: "shortcut-help",
          action: "Open keyboard shortcut help",
          keys: combo(platforms, ["?"]),
        },
      ],
    },
  ],
};

export default gmail;
