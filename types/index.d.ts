export type Shown = { png: string; width: number; height: number; alt: string }

declare module 'claude-code' {
  interface PluginState {
    img: { shown: Shaped<Shown | null> }
  }
}
