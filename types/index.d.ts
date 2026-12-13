export type Shown = { png: string; width: number; height: number; path?: string }

declare module 'claude-code' {
  interface PluginState {
    img: {
      shown: Shaped<Shown | null>
      // Folded pictures by key; '*' stands for every picture not named.
      folded: Shaped<Record<string, boolean>>
    }
  }
}
