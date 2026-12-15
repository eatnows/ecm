export type Shown = { png: string; width: number; height: number; path?: string; full?: { png: string; width: number; height: number } }

declare module 'claude-code' {
  interface PluginState {
    ecm: {
      shown: Shaped<Shown | null>
      // The picture the zoom pane shows.
      zoomed: Shaped<Shown | null>
      // Folded pictures by key; '*' stands for every picture not named.
      folded: Shaped<Record<string, boolean>>
      // Whether you/claude labels are drawn; also kept in $.store across sessions.
      labels: Shaped<boolean>
      // Whether the person's text is a right bubble and Claude's a left one (on by default); also kept in $.store.
      bubbles: Shaped<boolean>
      // The look of a bubble's thin lines: 'solid' (default), 'dashed', 'cloud' or 'cloud2'; also kept in $.store as bubbleStyle.
      bubbleStyle: Shaped<string>
      // When the copy icons show: 'hover', 'always' or 'off'; also kept in $.store.
      // Whether Claude's reply has a bold yellow line down its left; also kept in $.store.
      quote: Shaped<boolean>
      copy: Shaped<string>
      // How the copy-as-picture card is drawn: 'rendered' (markdown, the default) or 'raw'; also kept in $.store as cardMode.
      cardMode: Shaped<string>
      // The character of the copy icon (one or two cells); also kept in $.store as copyGlyph.
      copyGlyph: Shaped<string>
    }
  }
}
