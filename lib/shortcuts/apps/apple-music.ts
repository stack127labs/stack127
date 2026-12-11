import type { AppShortcuts, Shortcut } from "../types.ts";

type Row = [
  id: string,
  action: string,
  windows: string[][] | null,
  macos: string[][] | null,
  note?: string,
];

const rows = (items: Row[]): Shortcut[] =>
  items.map(([id, action, windows, macos, note]) => ({
    id,
    action,
    keys: [
      ...(windows
        ? [
            {
              platform: "windows" as const,
              keys: windows[0],
              ...(windows.length > 1 ? { alternatives: windows.slice(1) } : {}),
            },
          ]
        : []),
      ...(macos
        ? [
            {
              platform: "macos" as const,
              keys: macos[0],
              ...(macos.length > 1 ? { alternatives: macos.slice(1) } : {}),
            },
          ]
        : []),
    ],
    ...(note ? { note } : {}),
  }));

export const appleMusic: AppShortcuts = {
  slug: "apple-music",
  name: "Apple Music",
  category: "Music streaming and library",
  platforms: ["windows", "macos"],
  versionContext:
    "These shortcuts are for Apple Music on Mac and Windows. Keys can vary with your language and keyboard layout; Windows access keys use Alt followed by the listed letters.",
  sourceUrl: "https://support.apple.com/guide/music/keyboard-shortcuts-mus1019/mac",
  sourceLabel: "Apple Music keyboard shortcuts for Windows and Mac",
  lastVerified: "2026-11-03",
  groups: [
    {
      id: "playback",
      title: "Playback",
      intro:
        "Playback differs sharply between platforms: Windows uses Control chords, while macOS assigns several transport actions to bare arrow or Space keys.",
      shortcuts: rows([
        [
          "play-pause",
          "Play or pause the selected song",
          [
            ["Ctrl", "Space"],
            ["Alt", "L", "P"],
          ],
          [["Space"]],
        ],
        ["play-from-start", "Play the selected song from the beginning", null, [["Return"]]],
        [
          "seek",
          "Move forward or backward within the song",
          [
            ["Alt", "Ctrl", "Right"],
            ["Alt", "Ctrl", "Left"],
          ],
          [
            ["Option", "Cmd", "Right"],
            ["Option", "Cmd", "Left"],
          ],
        ],
        ["stop", "Stop playing the selected song", [["Ctrl", "."]], [["Cmd", "."]]],
        [
          "next-song",
          "Play the next song in the list",
          [
            ["Ctrl", "Right"],
            ["Alt", "L", "N"],
          ],
          [["Right"]],
        ],
        [
          "previous-song",
          "Play the previous song in the list",
          [
            ["Ctrl", "Left"],
            ["Alt", "L", "B"],
          ],
          [["Left"]],
        ],
        [
          "now-playing",
          "Show the currently playing song in the list",
          [["Ctrl", "L"]],
          [["Cmd", "L"]],
        ],
        ["queue", "Show the queue", null, [["Option", "Cmd", "U"]]],
        [
          "next-previous-album",
          "Play the next or previous album",
          null,
          [
            ["Option", "Right"],
            ["Option", "Left"],
          ],
        ],
        ["volume-up", "Increase the volume", [["Ctrl", "Up"]], [["Cmd", "Up"]]],
        ["volume-down", "Decrease the volume", [["Ctrl", "Down"]], [["Cmd", "Down"]]],
        ["equalizer", "Open the equalizer", [["Ctrl", "Shift", "E"]], [["Option", "Cmd", "E"]]],
        [
          "next-previous-chapter",
          "Go to the next or previous chapter",
          null,
          [
            ["Shift", "Cmd", "Right"],
            ["Shift", "Cmd", "Left"],
          ],
        ],
        ["stream-url", "Stream an audio file from a URL", null, [["Cmd", "U"]]],
      ]),
    },
    {
      id: "playlists-and-library",
      title: "Playlists and library",
      intro:
        "macOS supplies playlist creation and deletion variants that are absent from Apple's Windows table. Shared clipboard commands apply while editing song information or artwork.",
      shortcuts: rows([
        ["new-playlist", "Create a new playlist", null, [["Cmd", "N"]]],
        [
          "playlist-from-selection",
          "Create a playlist from selected songs",
          null,
          [["Shift", "Cmd", "N"]],
        ],
        ["smart-playlist", "Create a Smart Playlist", null, [["Option", "Cmd", "N"]]],
        ["genius-shuffle", "Start Genius Shuffle", null, [["Option", "Space"]]],
        ["refresh-genius-playlist", "Refresh the selected Genius Playlist", null, [["Cmd", "R"]]],
        [
          "delete-song",
          "Delete the selected song from the playlist or library",
          [["Backspace"]],
          [["Delete"]],
        ],
        [
          "delete-no-confirm",
          "Delete the selected song without confirmation",
          null,
          [["Cmd", "Delete"]],
        ],
        [
          "delete-everywhere",
          "Delete the selected song from the library and all playlists",
          null,
          [["Option", "Delete"]],
        ],
        ["import", "Add a file to the library", [["Ctrl", "O"]], [["Cmd", "O"]]],
        ["show-file", "Show the selected song file in its folder", null, [["Shift", "Cmd", "R"]]],
        [
          "undo-info",
          "Undo the last typing change in item information",
          [["Ctrl", "Z"]],
          [["Cmd", "Z"]],
        ],
        ["cut-info", "Cut selected song information or artwork", [["Ctrl", "X"]], [["Cmd", "X"]]],
        ["copy-info", "Copy selected song information or artwork", [["Ctrl", "C"]], [["Cmd", "C"]]],
        ["paste-info", "Paste song information or artwork", [["Ctrl", "V"]], [["Cmd", "V"]]],
        ["select-all", "Select all songs in the list", [["Ctrl", "A"]], [["Cmd", "A"]]],
        ["deselect-all", "Deselect all songs in the list", null, [["Shift", "Cmd", "A"]]],
        ["context-menu", "Open the selected item's context menu", [["Shift", "F10"]], null],
      ]),
    },
    {
      id: "windows-and-view",
      title: "Windows and view",
      intro:
        "Player windows and library views use platform-specific commands. The macOS MiniPlayer has two documented alternatives.",
      shortcuts: rows([
        [
          "mini-player",
          "Open MiniPlayer, or open and close it on macOS",
          [["Shift", "Ctrl", "M"]],
          [
            ["Option", "Cmd", "M"],
            ["Shift", "Cmd", "M"],
          ],
        ],
        [
          "full-screen-player",
          "Open Full-Screen Player, or open and close it on macOS",
          [["Shift", "Ctrl", "F"]],
          [["Shift", "Cmd", "F"]],
        ],
        ["column-browser", "Show or hide the column browser", null, [["Cmd", "B"]]],
        ["status-bar", "Show or hide the status bar", null, [["Cmd", "/"]]],
        ["song-info", "Open the selected song's Info window", null, [["Cmd", "I"]]],
        [
          "info-next-previous",
          "Show the next or previous song in the Info window",
          null,
          [
            ["Cmd", "]"],
            ["Cmd", "["],
          ],
        ],
        ["view-options", "Open View Options for the selected source", null, [["Cmd", "J"]]],
        ["visualizer", "Turn the visualizer on or off", null, [["Cmd", "T"]]],
        [
          "visualizer-options",
          "Show the available options for the current visual effect",
          null,
          [["?"]],
          "Press ?, then press the key shown for the option. Not every visual effect supports options.",
        ],
        ["refresh", "Refresh Apple Music or the iTunes Store", null, [["Cmd", "R"]]],
        ["music-window", "Open the Music window", null, [["Cmd", "0"]]],
        ["close-window", "Close the Music window", null, [["Cmd", "W"]]],
        ["minimize", "Minimize the Music window", null, [["Cmd", "M"]]],
        ["hide", "Hide Music", null, [["Cmd", "H"]]],
        ["hide-others", "Hide other applications", null, [["Option", "Cmd", "H"]]],
        ["back", "Go back to the previous screen", [["Alt", "Left"]], null],
        [
          "store-search",
          "Start an iTunes Store search",
          null,
          [["Option", "Return"]],
          "Type a word or phrase in the iTunes Store search field before pressing Option+Return.",
        ],
        ["store-next-page", "Go to the next iTunes Store page", null, [["Cmd", "]"]]],
        ["store-previous-page", "Go to the previous iTunes Store page", null, [["Cmd", "["]]],
        ["settings", "Open Apple Music settings", [["Ctrl", ","]], [["Cmd", ","]]],
        ["help", "Open Apple Music Help", [["F1"]], [["Cmd", "?"]]],
        ["eject-cd", "Eject a CD", null, [["Cmd", "E"]]],
        ["quit", "Quit Music", null, [["Cmd", "Q"]]],
      ]),
    },
    {
      id: "windows-access-navigation",
      title: "Windows access keys: navigation",
      intro:
        "These are Windows access-key sequences, not simultaneous chords. Press Alt, release it, then type the two letters in order.",
      shortcuts: rows([
        ["access-sidebar-actions", "Select Sidebar Actions", [["Alt", "M", "M"]], null],
        ["access-search", "Enter the search field", [["Alt", "N", "F"]], [["Cmd", "F"]]],
        ["access-home", "Open Home", [["Alt", "N", "H"]], null],
        ["access-new", "Open New", [["Alt", "N", "B"]], null],
        ["access-radio", "Open Radio", [["Alt", "N", "R"]], null],
        ["access-recent", "Open Recently Added", [["Alt", "N", "N"]], null],
        ["access-artists", "Open Artists", [["Alt", "N", "T"]], null],
        ["access-albums", "Open Albums", [["Alt", "N", "A"]], null],
        ["access-songs", "Open Songs", [["Alt", "N", "S"]], null],
        ["access-genres", "Open Genres", [["Alt", "N", "G"]], null],
        ["access-compilations", "Open Compilations", [["Alt", "N", "O"]], null],
        ["access-composers", "Open Composers", [["Alt", "N", "C"]], null],
        ["access-videos", "Open Music Videos", [["Alt", "N", "M"]], null],
        ["access-tv", "Open TV & Movies", [["Alt", "N", "V"]], null],
        ["access-made-for-you", "Open Made For You", [["Alt", "N", "Y"]], null],
        ["access-store", "Open the iTunes Store", [["Alt", "N", "I"]], null],
        ["access-playlists", "Open All Playlists", [["Alt", "N", "P"]], null],
        ["access-account", "Open the account menu", [["Alt", "N", "U"]], null],
      ]),
    },
    {
      id: "windows-access-playback",
      title: "Windows access keys: playback and lists",
      intro:
        "These Windows sequences target transport controls, lyrics, queue, filters, and sorting after Alt activates access keys.",
      shortcuts: rows([
        ["access-shuffle", "Turn on shuffle", [["Alt", "L", "S"]], null],
        ["access-queue", "Show or hide the queue", [["Alt", "L", "Q"]], null],
        ["access-repeat", "Repeat the current song or album", [["Alt", "L", "R"]], null],
        [
          "access-volume",
          "Focus the volume control",
          [["Alt", "L", "V"]],
          null,
          "Use Left or Right after focusing the control to decrease or increase volume.",
        ],
        ["access-airplay", "Open the AirPlay menu", [["Alt", "L", "A"]], null],
        ["access-lyrics", "Show or hide lyrics", [["Alt", "L", "L"]], null],
        ["access-filter", "Filter the current items", [["Alt", "C", "F"]], null],
        ["access-sort", "Sort the current items", [["Alt", "C", "O"]], null],
      ]),
    },
  ],
};

export default appleMusic;
