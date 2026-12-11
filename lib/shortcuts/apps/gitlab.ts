import { combo } from "../build.ts";
import type { AppShortcuts } from "../types.ts";

const platforms = ["windows", "macos"] as const;

const gitlab: AppShortcuts = {
  slug: "gitlab",
  name: "GitLab",
  category: "Code hosting",
  platforms: [...platforms],
  versionContext:
    "GitLab on the web, with macOS keys where they differ. Some commands depend on the current project, issue, or merge request view.",
  sourceUrl: "https://docs.gitlab.com/user/shortcuts/",
  sourceLabel: "official GitLab keyboard shortcuts",
  lastVerified: "2026-11-02",
  groups: [
    {
      id: "global-navigation",
      title: "Global navigation",
      intro:
        "Open common GitLab areas, search, and the shortcut help dialog from any page that accepts global shortcuts.",
      shortcuts: [
        { id: "shortcut-help", action: "Show keyboard shortcuts", keys: combo(platforms, ["?"]) },
        { id: "home", action: "Open the home page", keys: combo(platforms, ["Shift", "H"]) },
        { id: "projects", action: "Open Projects", keys: combo(platforms, ["Shift", "P"]) },
        { id: "groups", action: "Open Groups", keys: combo(platforms, ["Shift", "G"]) },
        { id: "activity", action: "Open Activity", keys: combo(platforms, ["Shift", "A"]) },
        { id: "milestones", action: "Open Milestones", keys: combo(platforms, ["Shift", "L"]) },
        { id: "snippets", action: "Open Snippets", keys: combo(platforms, ["Shift", "S"]) },
        { id: "search", action: "Search GitLab", keys: combo(platforms, ["S"]) },
        { id: "filter", action: "Focus the current list filter", keys: combo(platforms, ["F"]) },
        { id: "issues", action: "Open Issues", keys: combo(platforms, ["Shift", "I"]) },
        {
          id: "merge-requests",
          action: "Open Merge Requests",
          keys: combo(platforms, ["Shift", "M"]),
        },
        {
          id: "review-requests",
          action: "Open Review Requests",
          keys: combo(platforms, ["Shift", "R"]),
        },
        { id: "todo", action: "Open To-Do", keys: combo(platforms, ["Shift", "T"]) },
        {
          id: "performance-bar",
          action: "Open the performance bar",
          keys: combo(platforms, ["P", "B"]),
        },
        {
          id: "hide-overlay",
          action: "Hide tooltips or popovers",
          keys: combo(platforms, ["Esc"]),
        },
        {
          id: "toggle-gitlab-next",
          action: "Toggle GitLab Next",
          keys: combo(platforms, ["G", "X"]),
        },
        { id: "web-ide", action: "Open the Web IDE", keys: combo(platforms, ["."]) },
        { id: "duo-chat", action: "Open GitLab Duo Chat", keys: combo(platforms, ["D"]) },
      ],
    },
    {
      id: "project-navigation",
      title: "Project navigation",
      intro:
        "Jump between project overview, files, commits, pipelines, environments, and collaboration areas with G routes.",
      shortcuts: [
        {
          id: "project-overview",
          action: "Open project overview",
          keys: combo(platforms, ["G", "O"]),
        },
        {
          id: "project-activity",
          action: "Open project activity",
          keys: combo(platforms, ["G", "V"]),
        },
        { id: "releases", action: "Open releases", keys: combo(platforms, ["G", "R"]) },
        { id: "files", action: "Open project files", keys: combo(platforms, ["G", "F"]) },
        { id: "find-file", action: "Search project files", keys: combo(platforms, ["T"]) },
        { id: "commits", action: "Open commits", keys: combo(platforms, ["G", "C"]) },
        { id: "graph", action: "Open the repository graph", keys: combo(platforms, ["G", "N"]) },
        { id: "analytics", action: "Open analytics", keys: combo(platforms, ["G", "D"]) },
        { id: "work-items", action: "Open work items", keys: combo(platforms, ["G", "I"]) },
        { id: "new-issue", action: "Create a new issue", keys: combo(platforms, ["I"]) },
        { id: "boards", action: "Open issue boards", keys: combo(platforms, ["G", "B"]) },
        {
          id: "project-merge-requests",
          action: "Open project merge requests",
          keys: combo(platforms, ["G", "M"]),
        },
        { id: "pipelines", action: "Open pipelines", keys: combo(platforms, ["G", "P"]) },
        { id: "jobs", action: "Open jobs", keys: combo(platforms, ["G", "J"]) },
        { id: "environments", action: "Open environments", keys: combo(platforms, ["G", "E"]) },
        { id: "clusters", action: "Open clusters", keys: combo(platforms, ["G", "K"]) },
        {
          id: "project-snippets",
          action: "Open project snippets",
          keys: combo(platforms, ["G", "S"]),
        },
        { id: "wiki", action: "Open the project wiki", keys: combo(platforms, ["G", "W"]) },
      ],
    },
    {
      id: "issues-and-editor",
      title: "Issues and editor",
      intro:
        "Edit issues, format comments, and submit text from GitLab's issue and merge request editors.",
      shortcuts: [
        { id: "edit-issue", action: "Edit the issue description", keys: combo(platforms, ["E"]) },
        { id: "assign", action: "Change the assignee", keys: combo(platforms, ["A"]) },
        { id: "milestone", action: "Change the milestone", keys: combo(platforms, ["M"]) },
        { id: "label", action: "Change labels", keys: combo(platforms, ["L"]) },
        {
          id: "copy-reference",
          action: "Copy the issue reference",
          keys: combo(platforms, ["C", "R"]),
        },
        { id: "comment", action: "Focus the comment box", keys: combo(platforms, ["R"]) },
        { id: "close-design", action: "Close the design", keys: combo(platforms, ["Esc"]) },
        {
          id: "previous-design",
          action: "Show the previous design item",
          keys: combo(platforms, ["Left"]),
        },
        {
          id: "next-design",
          action: "Show the next design item",
          keys: combo(platforms, ["Right"]),
        },
        {
          id: "preview-markdown",
          action: "Preview Markdown",
          keys: combo(platforms, ["Ctrl", "Shift", "P"], ["Cmd", "Shift", "P"]),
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
          id: "strike",
          action: "Strike selected text",
          keys: combo(platforms, ["Ctrl", "Shift", "X"], ["Cmd", "Shift", "X"]),
        },
        {
          id: "link",
          action: "Insert a link",
          keys: combo(platforms, ["Ctrl", "K"], ["Cmd", "K"]),
        },
        {
          id: "outdent",
          action: "Outdent a list item",
          keys: combo(platforms, ["Ctrl", "["], ["Cmd", "["]),
        },
        {
          id: "indent",
          action: "Indent a list item",
          keys: combo(platforms, ["Ctrl", "]"], ["Cmd", "]"]),
        },
        {
          id: "submit",
          action: "Submit the current form",
          keys: combo(platforms, ["Ctrl", "Enter"], ["Cmd", "Enter"]),
        },
      ],
    },
  ],
};

export default gitlab;
