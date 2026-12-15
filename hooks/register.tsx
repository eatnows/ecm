import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderSurface } from 'claude-code'

import type { Shown } from '../types'

// The copy icon's default glyph. ⧉ (U+29C9) is in neither JetBrains Mono (Ghostty's default
// font) nor Menlo, so the terminal draws it from a fallback font whose glyph can be wider than
// a cell. Under the pointer the terminal inverts the icon's block, and a block of one cell
// cut it off. So the label has room to spare (see `iconLabel`): spaces after the glyph take
// whatever spills to the right, in the same inverted colour. The glyph can be changed with
// /ecm copy glyph, for a terminal font that draws another one better.
const DEFAULT_COPY_GLYPH = '⿻'

const shown = atom({ plugin: 'ecm', key: 'shown' } as const, null, {
  shape: 'shown-3',
})
// The picture the zoom pane shows (a click on a picture's `zoom`, /ecm zoom), and the pane's id.
const ZOOM_ID = 'ecm-zoom'
const zoomed = atom({ plugin: 'ecm', key: 'zoomed' } as const, null, {
  shape: 'zoomed-1',
})
// Which pictures are folded, by key; '*' is every picture not named. Absent: open.
// Whether `you` / `claude` labels are drawn. Off by default; /ecm labels on|off.
// Also kept in $.store, which outlives the session: $.state alone would start
// every new session with it off.
const labels = atom({ plugin: 'ecm', key: 'labels' } as const, false, {
  shape: 'labels-1',
})
// Whether the person's text is a bubble on the right and Claude's on the left.
// On by default, so a new install looks like a chat; /ecm bubbles on|off. Kept in $.store like
// `labels`: a saved value, on or off, is what it starts as, so turning them off sticks.
const bubbles = atom({ plugin: 'ecm', key: 'bubbles' } as const, true, {
  shape: 'bubbles-1',
})
// The look of a bubble's thin lines: `solid`, `dashed`, `cloud` or `cloud2` (BUBBLE_STYLES). Kept in $.store.
const bubbleStyle = atom({ plugin: 'ecm', key: 'bubbleStyle' } as const, 'solid', {
  shape: 'bubble-style-1',
})
// The copy icon on a message, a code block and a picture: shown while the pointer is
// over it (`hover`), dimmed all the time (`always`), or not drawn (`off`). Kept in
// $.store; the /ecm copy commands work whatever it is.
type CopyMode = 'hover' | 'always' | 'off'
const COPY_MODES: readonly string[] = ['hover', 'always', 'off']
const copyIcons = atom({ plugin: 'ecm', key: 'copy' } as const, 'hover', {
  shape: 'copy-2',
})
// The glyph of the copy icon, one character; also kept in $.store (key `copyGlyph`).
const copyGlyph = atom({ plugin: 'ecm', key: 'copyGlyph' } as const, DEFAULT_COPY_GLYPH, {
  shape: 'glyph-1',
})
// How a message copied as a picture (the card) is drawn: `rendered` reads its markdown (bold, headings, lists, quotes, code,
// links), `raw` draws the text as written. Kept in $.store (key `cardMode`).
const CARD_MODES: readonly string[] = ['rendered', 'raw']
const cardMode = atom({ plugin: 'ecm', key: 'cardMode' } as const, 'rendered', {
  shape: 'card-mode-1',
})
// Whether Claude's reply has a bold line down its left edge, like a markdown quote (>).
// On by default (it is there to tell Claude's text from yours at a glance); kept in $.store.
const quote = atom({ plugin: 'ecm', key: 'quote' } as const, true, {
  shape: 'quote-1',
})
const folded = atom({ plugin: 'ecm', key: 'folded' } as const, {}, {
  shape: 'folded-1',
})

// Image bytes are capped at 2 MiB decoded (ImageProps); the box is cells.
const MAX_BYTES = 2 * 1024 * 1024
const MAX_ROWS = 20
const MAX_PER_ROW = 3
// ponytail: a cell is assumed ~8x16 px; tune if pictures look squashed.
const CELL_W = 8
const CELL_H = 16
// Fallback sizes (longest side) when a converted PNG is still over MAX_BYTES.
const SIZES = [1600, 1000, 600]
// A picture drawn on the screen has at most this many pixels along its longest side: a few bytes can hold a great many pixels, and a
// terminal that is sent 3500 pixels or more of one picture may draw nothing at all (1800 is seen to draw). The box is at most 255 cells
// of CELL_W (2040 px), so nothing larger could look larger.
const LONGEST_MAX = 1800
// Equal width, so the engine's own `❯` and `⏺` marks line up under each other.
const LABEL_YOU = 'you    '
const LABEL_CLAUDE = 'claude '
const MIN_BUBBLE_COLUMNS = 40
// One design language for what is Claude's and what is yours. Claude is Claude's signature
// orange; you are a neutral mid grey (both read on a dark and a light terminal). Claude's text
// is marked by a bold bar: the quote line down a reply when there is no bubble (bubbles off, or
// the terminal too narrow for one), the left edge of Claude's bubble when there is one; your
// bubble has the same bar as its right edge. The labels, the quote line and both bubbles use
// these two colours and this one bar.
const CLAUDE_COLOR = '#D97757'
const USER_COLOR = '#8A8A8A'
// How thick the bar is, as a share of a cell: `three-quarter` (a left 6/8 block, 75%, the default),
// `full` (a whole cell) or `line` (a heavy line, about a tenth). All are drawn by the terminal
// itself, so no font is involved. The right-hand bar of your bubble needs the right 6/8 of a cell,
// which no character is; the left 2/8 block, `▎`, printed with its colours swapped (`inverse`),
// fills exactly that: its shape takes the background and the rest of the cell takes the colour.
// The ends of the bar: a bar has to be the same thickness all the way, but a block only stops at
// the middle of a row (where the thin lines run) when it is a half block, and there is no half block
// that is 75% wide: a `▄` is the whole cell, which made the ends thicker than the body. So the
// `three-quarter` bar is only on the rows between the thin top and bottom lines, and those two lines
// run across the bar's column too, over the bar's end. `full` (`▄`/`▀` caps, a whole cell wide like
// its body) and `line` (corner characters) end at the lines exactly and keep their caps.
type BarStyle = 'three-quarter' | 'full' | 'line'
const BAR_STYLE: BarStyle = 'three-quarter'
const BARS = {
  'three-quarter': {
    left: { body: '▊', top: '─', bottom: '─', inverse: false },
    right: { body: '▎', top: '─', bottom: '─', inverse: true },
  },
  full: {
    left: { body: '█', top: '▄', bottom: '▀', inverse: false },
    right: { body: '█', top: '▄', bottom: '▀', inverse: false },
  },
  line: {
    left: { body: '┃', top: '┎', bottom: '┖', inverse: false },
    right: { body: '┃', top: '┒', bottom: '┚', inverse: false },
  },
}[BAR_STYLE]
// The code block's background: a dark grey a little lighter than a dark terminal's own (#1e1e1e to #282828) and
// close to the engine's background behind your message (#373737), so code stands out without glaring. A plugin
// cannot read the terminal's theme, so it is made for dark themes. The engine draws no background of its own behind
// code, only syntax colours on the text.
const CODE_BG = '#303030'
// A message copied as a picture ("card"): its second icon, its width in cells and its height limit. The glyph is one
// cell in JetBrains Mono (Ghostty's default font), like the copy icon's padding assumes of a one-cell glyph.
const CARD_GLYPH = '◫'
// The card icon is a small picture (a frame with a sun and two mountains, one grey, 32x32, 324 bytes) drawn in two cells by
// one row. Where the terminal draws no pictures it shows the glyph above instead (the Image's alt). The Button holds the
// Image (a card, in the Button docs), so pressing it works like pressing the copy icon beside it.
// The copy icon, the pair of the card icon: two overlapping squares, the same grey, line and size (32x32, 332 bytes).
const COPY_ICON_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAACAAAAAgBAMAAACBVGfHAAAAHlBMVEWioqL///99fX2cnJybm5sAAACampqdnZ0AAAAAAABoIgS4AAAACHRSTlMWAQLfuAD0EFiIepIAAADVSURBVHjaXdKxCoMwEAbg2GJda6h7tWQvBO4FCp1j4HAVCrpaqPr6TS6nUX8Q5PPCn6gCDxHuyikRZLiTcSKbfdYJ9esoT8tQvgLoMkDddBmt6VK1QEqPIEKS57K6Q5LkDGNRu4cwUnUANPMAGVUTyOa9Vge4wVpNoKZ2mLl6AVyqaR8O/HnllWHEqa/9gGEYhssGsNIfDVtQZ9e3Bbc5sVuC7hzTfqI6HQCLqbUH6ONOGYTLKesY7AO0D+gvBjAQ30dYbARFIYPlz2YXQFtRcIX4O/wBpr+StotQJtIAAAAASUVORK5CYII='
// The same two icons in white, laid over the grey ones while the pointer is on them (see `iconButton`).
const COPY_ICON_HOT_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAACAAAAAgBAMAAACBVGfHAAAAD1BMVEX///////////////8AAACRyXUHAAAABHRSTlPfuAP0lxQFOwAAAFlJREFUeNqt0dEJgDAMBNDDW0BwgbYuIGb/3dQGD5PP1vsKD8JBgpaCIajWswhWBwjMJ8vAWdhU7VCpaof9VHUEjgIOMEC5+wK0vPIz2AuFeELoL/zeY/q3F1CVQ9Oeny2nAAAAAElFTkSuQmCC'
const CARD_ICON_HOT_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAACAAAAAgBAMAAACBVGfHAAAAD1BMVEX///////////////8AAACRyXUHAAAABHRSTlME9p1YLOfTPgAAAGtJREFUeNpjYBgooCgIB0IgPpMgElAACjAKIxQzCkAJAzQBRkEDVAFFsF58KpiVQTxjJEPBQBBZQAnkHgWEABPQEENBYYSAIpADdCeSLYKCIB8owARgPhGGChjC/QYREELyrQA272ME0IAAAON8CvVd/ne3AAAAAElFTkSuQmCC'
const CARD_ICON_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAACAAAAAgBAMAAACBVGfHAAAAHlBMVEWfn5////9/f3+hoaGampqYmJgAAACampoAAAAAAACaaVFXAAAACHRSTlMVAQLwnVgA+L7Uq1MAAADNSURBVHjanZExD4IwEIXPYI5Zh86gSWeThjAbFFejUddrxc4koPx9C5RDjJNv/Pru7t0V7JfgP7BgiQ7g+EyiBQQsbB3RoWHVMwFUpCOocgQbJgBDVVgaEGFp6eib3nuwDNUpbqfGa+/Iqly6OOywgbqi1VYMQD/25PJdiIFLLE3UIA6A5I5MoXIGsnBNzk1CHhBlzZNcUPRjMXDp56kL7gFVfpWkL3ndeLlg04J6XFY5BxXqY/2tBD05EMofJ7RyPLLujmxWLPn3V07AG0j0or80eZ72AAAAAElFTkSuQmCC'
const CARD_COLS = 80
const CARD_MAX_ROWS = 200
const OPENABLE = /\.(?:png|jpe?g|gif|webp|heic|bmp|tiff?)$/i
// An absolute or ~ path to a picture; not the tail of a URL.
const PATH = /(?<![\w:/.])(?:~|\/)[^\s'"`()<>[\]]*\.(?:png|jpe?g|gif|webp)(?![\w/])/gi

// `full`: the picture as it was, when what is drawn is a smaller one made of it: the size shown beside it and the picture copied are its.
type Pic = { png: string; width: number; height: number; full?: { png: string; width: number; height: number } }
type Call = EngineInterface

// Per-load memo: a row is redrawn often, a sips run is not cheap.
// ponytail: lost on reload and never trimmed; a bounded LRU if sessions get huge.
const memo = new Map<string, Promise<Pic | null>>()
let home = ''

// Read's file_path by tool_use_id: a Read result carries bytes, not the path.
// ponytail: lost on reload, so a result drawn after a reload shows a bare alt.
const readPaths = new Map<string, string>()

// What stands where the picture cannot be drawn (the terminal is not known to
// the engine as one that can, e.g. inside Herdr): the name and how to open it.
const altFor = (path?: string, size?: Pic) => {
  if (path === undefined) return '[image]'
  const quoted = /\s/.test(path) ? `"${path}"` : path
  const whole = size?.full ?? size
  const dims = whole === undefined ? '' : ` ${whole.width}x${whole.height}`

  return `[img: ${path.split('/').pop()}${dims} · /ecm img --open ${quoted}]`
}

const isFolded = (rec: Record<string, boolean>, key: string) => rec[key] ?? rec['*'] ?? false

const toggle = ($: Call, key: string) =>
  update($, folded, rec => ({ ...rec, [key]: !isFolded(rec, key) }))

type Item = { key: string; pic: Pic; path?: string; hotkey?: string; copyHotkey?: string; zoomHotkey?: string }
type Elements = ReturnType<Call['ui']['resolve']>

// Each picture is a button line (name, size, what a press does) and, unless it
// is folded, the picture under it. `key` names it in `folded`: a Read's
// tool_use_id, a reply's id and path, or 'band'.
const pictureRows = (
  $: Call,
  { Box, Button, Image }: Elements,
  rec: Record<string, boolean>,
  items: Item[],
  columns: number,
  maxRows: number,
  mode: CopyMode,
  iconText: string,
) =>
  items.map(({ key, pic, path, hotkey, copyHotkey, zoomHotkey }) => {
    const isOpen = !isFolded(rec, key)
    const fit = fitCells(pic, columns, maxRows)
    const name = path === undefined ? 'image' : path.split('/').pop()
    // A hotkey works only where the plugin's site (the band) holds the focus.
    const hint = hotkey === undefined ? '' : ` [${hotkey}]`
    const label = `${isOpen ? '▾' : '▸'} ${name} ${(pic.full ?? pic).width}x${(pic.full ?? pic).height} — ${isOpen ? 'fold' : 'expand'}${hint}`
    const keys = hotkey === undefined ? {} : { hotkey }
    const copyKeys = copyHotkey === undefined ? {} : { hotkey: copyHotkey }
    // The icon alone: where it sits (by a message, a code block, a picture) says what it copies.
    const copyLabel = iconText
    const zoomKeys = zoomHotkey === undefined ? {} : { hotkey: zoomHotkey }
    // `zoom` is a word, not a glyph: no font to guess; it goes where the copy icon goes (a picture is not a Button that can be pressed).
    const zoomButton = <Button key={`zoom:${key}`} label="zoom" plain dimColor onPress={() => zoomIn($, pic, path)} {...zoomKeys} />
    const copyButton = (
      <Button
        key={`copy-image:${key}`}
        label={copyLabel}
        plain
        dimColor
        onPress={press => copyImage($, pic, press.surface)}
        {...copyKeys}
      />
    )

    // The picture is the hover scope: the pointer over it shows the icon. A fold line is a Button, and the
    // terminal does not count the pointer over a Button (or the row it sits in) as over the scope, so an
    // icon beside it could not be reached: moving the pointer to it from the picture hid it first. The
    // icon goes on a row of its own below the picture, inside the scope, as a message's icon does; that row
    // is kept (empty) so showing the icon moves nothing. With `always` the icon is beside the fold line.
    return (
      <Box key={`hv:pic:${key}`} flexDirection="column">
        <Box gap={1}>
          <Button key={`fold:${key}`} label={label} onPress={() => toggle($, key)} {...keys} />
          {mode === 'always' ? copyButton : null}
          {mode === 'always' ? zoomButton : null}
        </Box>
        {isOpen && (
          <Image source={{ png: pic.png }} columns={fit.columns} rows={fit.rows} alt={altFor(path, pic)} />
        )}
        {mode === 'hover' ? (
          <Box height={1}>
            <Box display="none" hover={{ display: 'flex' }}>
              <Box gap={1}>
                {copyButton}
                {zoomButton}
              </Box>
            </Box>
          </Box>
        ) : null}
      </Box>
    )
  })

// The picture most recently made, for /ecm copy image.
// ponytail: lost on reload; the pictures themselves are redrawn from the transcript.
let lastPicture: Pic | null = null

const once = (key: string, make: () => Promise<Pic | null>) => {
  if (!memo.has(key)) {
    memo.set(
      key,
      make().then(
        pic => {
          if (pic !== null) lastPicture = pic

          return pic
        },
        () => null,
      ),
    )
  }

  return memo.get(key)!
}

// Width and height from a PNG's IHDR; null when the bytes are not a PNG.
const pngSize = (b64: string) => {
  const s = atob(b64.slice(0, 44))
  if (!s.startsWith('\x89PNG')) return null
  const u32 = (i: number) =>
    ((s.charCodeAt(i) << 24) | (s.charCodeAt(i + 1) << 16) | (s.charCodeAt(i + 2) << 8) | s.charCodeAt(i + 3)) >>> 0

  return { width: u32(16), height: u32(20) }
}

const fits = (b64: string) => (b64.length * 3) / 4 <= MAX_BYTES

// A PNG of at most 2 MiB and LONGEST_MAX pixels from a file (`path`) or from bytes (`base64`): as is
// when it already is one, else through sips (macOS), shrinking until it fits. A picture only too large in pixels
// is kept whole in `full` (for the size shown and for copying).
const toPng = async ($: Call, { path, base64 }: { path?: string; base64?: string }): Promise<Pic | null> => {
  let b64 = base64
  if (b64 === undefined && path !== undefined) {
    // Over 4 MiB `$.fs.read` rejects; sips below takes the path itself.
    b64 = await $.fs.read(path, { as: 'bytes' }).then(r => r.base64, () => undefined)
  }
  const size = b64 === undefined ? null : pngSize(b64)
  const whole: Pic | undefined = b64 !== undefined && size !== null && fits(b64) ? { png: b64, ...size } : undefined
  const big = whole !== undefined && Math.max(whole.width, whole.height) > LONGEST_MAX
  if (whole !== undefined && !big) return whole

  const convert = async (): Promise<Pic | null> => {
    const tmp = (await $.process.run(['mktemp', '-d'])).stdout.trim()
    const inFile = `${tmp}/in`
    const outFile = `${tmp}/out.png`
    try {
      let input = path
      if (input === undefined) {
        input = inFile
        await $.fs.write(input, { base64: b64 ?? '' })
      }
      // A source over MAX_BYTES starts at the shrunk sizes: a full-size PNG of it
      // can pass what `$.fs.read` takes (4 MiB), and costs seconds to write.
      const origin = b64 !== undefined ? (b64.length * 3) / 4 : path === undefined ? 0 : await $.fs.stat(path).then(s => s.size, () => 0)
      let longest = Infinity
      let kept = big ? whole : undefined
      for (const max of origin > MAX_BYTES ? SIZES : big ? [LONGEST_MAX, ...SIZES] : [0, ...SIZES]) {
        if (max >= longest) continue
        const resize = max === 0 ? [] : ['-Z', String(max)]
        const ran = await $.process.run(['sips', '-s', 'format', 'png', ...resize, input, '--out', outFile])
        if (ran.exitCode !== 0) return null
        const { size } = await $.fs.stat(outFile)
        const { base64: png } = await $.fs.read(outFile, { as: 'bytes', offset: 0, length: Math.min(size, MAX_BYTES) })
        const out = pngSize(png)
        if (out === null) return null
        longest = Math.max(out.width, out.height)
        if (size <= MAX_BYTES && longest <= LONGEST_MAX) return { png, ...out, ...(kept === undefined ? {} : { full: kept }) }
        if (size <= MAX_BYTES) kept ??= { png, ...out } // a PNG of it that is small in bytes only
      }

      return null
    } finally {
      for (const file of [inFile, outFile]) await $.fs.remove(file).catch(() => undefined)
      await $.fs.remove(tmp).catch(() => undefined)
    }
  }
  // Where sips is not there or fails, a picture only too large in pixels is drawn as it is, as it was.
  const made = await convert().catch(error => {
    if (big) return null
    throw error
  })

  return made ?? (big ? whole! : null)
}

const expand = async ($: Call, path: string) => {
  if (!path.startsWith('~/')) return path
  if (home === '') home = (await $.process.run(['sh', '-c', 'printf %s "$HOME"'])).stdout

  return home + path.slice(1)
}

// Cells for a picture, keeping its aspect: no wider than the terminal (255 at
// most), no taller than MAX_ROWS, and no bigger than its pixels ask for.
const fitCells = ({ width, height }: Pic, maxCols: number, maxRows: number) => {
  const cols = Math.min(255, maxCols, Math.ceil(width / CELL_W))
  const rows = Math.min(255, maxRows, Math.ceil(height / CELL_H))
  const scale = Math.min(cols / (width / CELL_W), rows / (height / CELL_H))

  return {
    columns: Math.max(1, Math.round((width / CELL_W) * scale)),
    rows: Math.max(1, Math.round((height / CELL_H) * scale)),
  }
}

// Cells for a picture in a box, as large as the box lets it be, keeping its aspect (a small picture is made larger).
const fillCells = ({ width, height }: Pic, maxCols: number, maxRows: number) => {
  const scale = Math.min(maxCols / (width / CELL_W), maxRows / (height / CELL_H))

  return {
    columns: Math.min(255, Math.max(1, Math.round((width / CELL_W) * scale))),
    rows: Math.min(255, Math.max(1, Math.round((height / CELL_H) * scale))),
  }
}

// The picture as it was in the Preview app (macOS): its file when it has one, else a PNG of it in a temp folder (left there: the app
// reads it later). Closed with ⌘W.
const openOriginal = async ($: Call, pic: Pic, path?: string): Promise<string> => {
  let target = path !== undefined && path.startsWith('/') && OPENABLE.test(path) ? path : undefined
  if (target === undefined) {
    const tmp = await $.process.run(['mktemp', '-d']).then(r => r.stdout.trim(), () => '')
    if (tmp === '') return 'zoom: no temp folder'
    target = `${tmp}/image.png`
    await $.fs.write(target, { base64: (pic.full ?? pic).png }).catch(() => undefined)
  }
  const ran = await $.process.run(['open', target]).catch(() => null)

  return ran !== null && ran.exitCode === 0 ? `zoom: opened ${target.split('/').pop()}` : 'zoom: could not open the picture (needs macOS `open`)'
}

// Shows a picture large: in the zoom pane (a press or a command is the person's ask, so it is placed at any width, the whole window when
// the terminal can give it); where the pane is not drawn, in the Preview app instead. One pane: another picture replaces the picture.
const zoomIn = async ($: Call, pic: Pic, path?: string): Promise<string> => {
  const say = (message: string) => {
    $.ui.toast(message)

    return message
  }
  await update($, zoomed, () => ({ ...pic, ...(path === undefined ? {} : { path }) }))
  const opened = await $.ui.open({ id: ZOOM_ID, title: path === undefined ? 'image' : path.split('/').pop()!, focus: true, closeOnEscape: true, placement: 'full' }).catch(() => null)
  if (opened !== null && opened.isPlaced) return 'zoom'
  // Not drawn (waiting undrawn, or no surface): do not leave it open to appear later.
  if (opened !== null) await $.ui.close({ id: ZOOM_ID }).catch(() => undefined)

  return say(await openOriginal($, pic, path))
}

// What Read's `output` holds for a picture (BuiltinToolResults.Read, image).
const readImage = (output: unknown): string | undefined => {
  const o = output as { type?: string; file?: { base64?: unknown } } | undefined

  return o?.type === 'image' && typeof o.file?.base64 === 'string' ? o.file.base64 : undefined
}

// Inside Herdr the engine reads the terminal as "libghostty", which it does not
// know as a picture-capable one, so it draws the alt text, though Herdr passes
// kitty graphics. The engine's switch is CLAUDE_CODE_FORCE_TERMINAL_IMAGES, read
// at launch: setting it from here (`$.env.set`) is too late, so one toast says
// how to start with it; nothing is changed.
const herdrHint = async ($: Call) => {
  // A failed read means "not in Herdr": never let a hint stop session.start.
  if ((await $.env.get('HERDR_ENV').catch(() => undefined)) !== '1') return
  if ((await $.env.get('CLAUDE_CODE_FORCE_TERMINAL_IMAGES').catch(() => undefined)) !== undefined) return
  $.ui.toast('In Herdr, pictures show as text only. Start Claude Code with CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1, or use /ecm img --open <path>.')
}

// Does this terminal draw pictures? Claude Code's own test is not readable from here, so this is a guess from what is: the
// override is set, or the terminal names itself as one that draws them (Ghostty, kitty, WezTerm, iTerm2) and it is not
// Herdr, which answers Claude Code as `libghostty` and so gets no pictures without the override (see `herdrHint`).
const picturesDrawn = async ($: Call) => {
  const force = await $.env.get('CLAUDE_CODE_FORCE_TERMINAL_IMAGES').catch(() => undefined)
  if (force !== undefined && force !== '' && force !== '0') return true
  if ((await $.env.get('HERDR_ENV').catch(() => undefined)) === '1') return false
  const program = ((await $.env.get('TERM_PROGRAM').catch(() => undefined)) ?? '').toLowerCase()

  return ['ghostty', 'wezterm', 'iterm.app', 'kitty'].includes(program) || (await $.env.get('KITTY_WINDOW_ID').catch(() => undefined)) !== undefined
}

// An icon button: a small picture where pictures are drawn (the Image sits in the Button, so a press anywhere on it
// copies), else the glyph as text. A picture that is not drawn paints nothing, not even its alt, so the choice is made
// here. Both icons are the same size, colour and line, so they read as a pair.
// Under the pointer the terminal bars a picture button's left column (a `┃` in the theme's accent colour) and keeps
// that column for it always. The icon is two cells in a Box two cells wide that cuts what is outside it, and the Button
// is pulled one cell left inside, so the bar's column is cut off and never shows, and the icon is at the wall.
// A picture does not light up under the pointer as a glyph does (the terminal inverts a text button), so the white one
// is laid over the grey one while the pointer is on the icon: a Box with a key of its own is the hover scope, the white
// Button sits in an absolute Box drawn `display: none` that the hover reveals, and it is pressed the same way.
const iconButton = (ui: Elements, key: string, png: string, hotPng: string, glyph: string, isPicture: boolean, onPress: (surface?: RenderSurface) => void) => {
  const { Box, Button, Image } = ui
  const picture = (source: string, buttonKey: string) => (
    <Box marginLeft={-1}>
      <Button key={buttonKey} plain onPress={press => onPress(press.surface)}>
        <Image source={{ png: source }} columns={2} rows={1} alt={glyph} />
      </Button>
    </Box>
  )

  return isPicture ? (
    <Box key={`lit:${key}`} width={2} flexShrink={0} overflow="hidden">
      {picture(png, key)}
      <Box position="absolute" left={0} top={0} display="none" hover={{ display: 'flex' }}>
        {picture(hotPng, `${key}:lit`)}
      </Box>
    </Box>
  ) : (
    <Button key={key} label={labelFor(glyph)} plain dimColor onPress={press => onPress(press.surface)} />
  )
}

// The fenced code blocks of a markdown text, their bodies only: no fence lines,
// no language. CommonMark's rules: a fence is three or more backticks or tildes
// (a backtick fence's info string has no backtick, so ```x``` on one line is
// inline code); it closes on a bare fence of the same character, at least as
// long, so a shorter fence line inside stays code; one left open runs to the end.
// Indented code and inline code are not blocks.
const codeBlocks = (text: string): string[] => {
  const blocks: string[] = []
  let open: { mark: string; length: number; indent: number; lines: string[] } | null = null
  const close = () => {
    if (open !== null && open.lines.some(line => line.trim() !== '')) blocks.push(open.lines.join('\n'))
    open = null
  }

  for (const line of text.split('\n')) {
    if (open === null) {
      const fence = /^( *)(`{3,}|~{3,})(.*)$/.exec(line)
      if (fence === null || (fence[2]![0] === '`' && fence[3]!.includes('`'))) continue
      open = { mark: fence[2]![0]!, length: fence[2]!.length, indent: fence[1]!.length, lines: [] }
      continue
    }
    const end = /^ {0,3}(`{3,}|~{3,}) *$/.exec(line)
    if (end !== null && end[1]![0] === open.mark && end[1]!.length >= open.length) {
      close()
      continue
    }
    // The block's own indent comes off, as a list item's does.
    open.lines.push(line.replace(new RegExp(`^ {0,${open.indent}}`), ''))
  }
  close()

  return blocks
}

// Put `text` on the clipboard and say so in a toast; the words come back too, for
// a command's reply. `surface` is the pressed one; a command has none.
const copyText = async ($: Call, text: string, what: string, surface?: RenderSurface) => {
  const done = await $.ui.copy(surface === undefined ? { text } : { text, surface }).catch(() => null)
  const message =
    done === null ? `could not copy ${what}` : done.isCopied ? `copied ${what}` : `could not copy ${what}: ${done.reason}`
  $.ui.toast(message)

  return message
}

// A picture on the clipboard as an image: PNG bytes to a temp file, then
// AppleScript reads it as «class PNGf». macOS only (and the Mac running Claude
// Code, not the one you SSH from); the file and its folder are removed after.
// A message as a picture, drawn on macOS by `osascript -l JavaScript` (AppKit and CoreGraphics, nothing to install).
// The layout is done here, in cells, so the script only draws: each character at its column, a code line on a darker
// band, the bar on the side the message sits (Claude's left, yours right). The text is shown as written: markdown is
// not interpreted, except that the fence lines of a code block are left out and its lines get the code background.
// A character of a card: the character, its column, its width in cells and, when it has any, its style (the ST_ flags).
type CardChar = [string, number, number] | [string, number, number, number]
// A line of a table drawn as a grid carries `grid`: the columns of its vertical lines and, for a line that is only a rule, which
// (the top, between rows, the bottom).
type CardGrid = { bars: number[]; rule?: 'top' | 'mid' | 'bot' }
type Card = { cols: number; side: 'left' | 'right'; lines: { cs: CardChar[]; code: boolean; quote?: true; grid?: CardGrid; chart?: Shape[]; pad?: true }[]; truncated: boolean }

// What a character of a card is besides plain: the drawing script (CARD_JS) turns each flag into a font, a colour or a mark.
const ST_BOLD = 1
const ST_ITALIC = 2
const ST_CODE = 4
const ST_LINK = 8
const ST_HEAD = 16
const ST_BOX = 32 // a line, block or triangle that the drawing script draws itself (see `isDrawn`)

// The arms of each box drawing character U+2500 to U+257F, four digits each in the order left, right, up, down: 0 none, 1 light,
// 2 heavy, 3 double (from the characters' Unicode names; a dashed line is drawn as a solid one, a diagonal has none).
const BOX_ARMS = '11002200001100221100220000110022110022000011002201010201010202021001200110022002011002100120022010102010102020200111021101210112012202210212022210112011102110121022202120122022110121011201220111022102120222021110211012102210112021201220222011112111121122111121111211222121122121121212222122122122122222221100220000110022330000330301010303033001100330030310013003303010103030300311013303333011103330333301110333033310113033303311113333330101100110100110000000000000100000100100000120000020020000021200001221000021'

// The characters the drawing script draws as lines and shapes rather than as glyphs, so that they meet at the cell's edges whatever
// the font: box drawing, the block elements (U+2580 to U+259F) and the solid triangles. In a card of `rendered` only.
const isDrawn = (ch: string) => {
  const c = ch.codePointAt(0)!

  return (c >= 0x2500 && c < 0x25a0) || c === 0x25b2 || c === 0x25b6 || c === 0x25ba || c === 0x25bc || c === 0x25c0 || c === 0x25c4
}

// One line cut to the card's width: at the last space that fits (the space is dropped), else at the edge; a code line is
// always cut at the edge. The line starts at column `first` and each further part at `hang` (a list item's text hangs under
// its first word). Each part keeps (character, column, style) triples counted from its own start; `cardSpec` then adds the
// character's width in cells (2 for Hangul and the like), which the drawing script needs to size and centre a wide one.
const wrapCells = (chars: [string, number][], isCode: boolean, first = 0, hang = 0, limit = CARD_COLS) => {
  const out: [string, number, number][][] = []
  let cur: [string, number, number][] = []
  let col = first
  for (const [ch, st] of chars) {
    const w = cells(ch)
    if (w === 0) continue
    if (col + w > limit) {
      const at = isCode ? -1 : cur.map(([c]) => c).lastIndexOf(' ')
      const head = at > 0 ? cur.slice(0, at) : cur
      const tail = at > 0 ? cur.slice(at + 1) : []
      out.push(head)
      const shift = tail.length > 0 ? tail[0]![1] : 0
      cur = tail.map(([c, x, t]) => [c, x - shift + hang, t] as [string, number, number])
      col = cur.length > 0 ? cur[cur.length - 1]![1] + cells(cur[cur.length - 1]![0]) : hang
    }
    cur.push([ch, col, st])
    col += w
  }
  out.push(cur)

  return out
}

// The characters of one line of markdown with what each is: `**bold**` and `__bold__`, `*italic*` and `_italic_` (an underscore
// inside a word, as in snake_case, is not one), `code`, [a link](url) (its text only), and a backslash before a mark. What is
// not closed, or not understood, stays as written.
const inlineChars = (src: string): [string, number][] => {
  const out: [string, number][] = []
  const isWord = (c: string | undefined) => c !== undefined && /[\p{L}\p{N}]/u.test(c)
  const walk = (s: string, st: number) => {
    let i = 0
    while (i < s.length) {
      const c = s[i]!
      if (c === '\\' && i + 1 < s.length && /[\\`*_{}[\]()#+\-.!|~>]/.test(s[i + 1]!)) {
        out.push([s[i + 1]!, st])
        i += 2
        continue
      }
      if (c === '`') {
        const j = s.indexOf('`', i + 1)
        if (j > i + 1) {
          for (const ch of Array.from(s.slice(i + 1, j))) out.push([ch, st | ST_CODE])
          i = j + 1
          continue
        }
      }
      if (c === '[') {
        const m = /^\[([^\]]+)\]\(([^)\s]+)\)/.exec(s.slice(i))
        if (m !== null) {
          walk(m[1]!, st | ST_LINK)
          i += m[0].length
          continue
        }
      }
      if (c === '*' || c === '_') {
        const len = s[i + 1] === c ? 2 : 1
        const mark = c.repeat(len)
        const after = s[i + len]
        if (after !== undefined && !/\s/.test(after) && (c === '*' || !isWord(s[i - 1]))) {
          let j = s.indexOf(mark, i + len + 1)
          while (j > 0 && (/\s/.test(s[j - 1]!) || (c === '_' && isWord(s[j + len])) || (len === 1 && s[j + 1] === c))) j = s.indexOf(mark, j + 1)
          if (j > 0) {
            walk(s.slice(i + len, j), st | (len === 2 ? ST_BOLD : ST_ITALIC))
            i = j + len
            continue
          }
        }
      }
      const ch = String.fromCodePoint(s.codePointAt(i)!)
      out.push([ch, st])
      i += ch.length
    }
  }
  walk(src, 0)

  return out
}

// What a line of a card is, apart from its plain text: a quote (`>`, a bar down its left), a heading (`#`, bold and coloured), a
// list item (`-`, `*`, `+` or `1.`, with a bullet and its text hanging under the first word). A table row that `cardTable` did not
// take (inside a quote, or not a table after all) is drawn as written, and a line that is none of these is a paragraph line with
// its inline marks.
const cardBlock = (raw: string) => {
  let body = raw
  let quote = false
  while (/^\s*>/.test(body)) {
    quote = true
    body = body.replace(/^\s*>\s?/, '')
  }
  const base = quote ? 2 : 0
  const plain = (chars: [string, number][], hang = 0) => ({ chars, first: base, hang: base + hang, quote })
  if (/^\s*\|/.test(body)) return plain(Array.from(body).map(ch => [ch, 0] as [string, number]))
  const heading = /^ {0,3}#{1,6}\s+(.*?)(?:\s+#+)?\s*$/.exec(body)
  if (heading !== null) return plain(inlineChars(heading[1]!).map(([ch, st]) => [ch, st | ST_BOLD | ST_HEAD] as [string, number]))
  const item = /^(\s*)([-*+]|\d{1,3}[.)])\s+(.*)$/.exec(body)
  if (item !== null) {
    const indent = item[1]!.length
    const marker = /^[-*+]$/.test(item[2]!) ? (indent >= 2 ? '◦' : '•') : item[2]!
    const lead = Array.from(' '.repeat(indent) + marker + ' ').map(ch => [ch, 0] as [string, number])

    return plain([...lead, ...inlineChars(item[3]!)], indent + cells(marker) + 1)
  }

  return plain(inlineChars(body))
}

// The cells of one row of a table: between the unescaped pipes, the outer ones left out.
const tableCells = (line: string) => line.trim().replace(/^\||(?<!\\)\|$/g, '').split(/(?<!\\)\|/).map(cell => cell.trim())

// A markdown table (its lines, the first starting with a pipe) as a grid: a rule above, between the rows and below, a vertical line
// between the columns, the header bold, a cell's text aligned as the `:--`, `:-:` and `--:` of the second line say, and a cell's
// inline marks read as in a paragraph. A column is as wide as its widest cell; when the table is wider than the card the widest
// columns are cut down a cell at a time and the text of a cell wraps inside its column. Not a table (no line of dashes under the header, or a different count of columns), or too many columns to leave each four
// cells, gives undefined: the lines are drawn as written.
const cardTable = (lines: string[]): Card['lines'] | undefined => {
  if (lines.length < 2) return undefined
  const head = tableCells(lines[0]!)
  const delim = tableCells(lines[1]!)
  const n = head.length
  if (delim.length !== n || !delim.every(cell => /^:?-+:?$/.test(cell))) return undefined
  const budget = CARD_COLS - 3 * n - 1
  if (budget < 4 * n) return undefined
  const align = delim.map(cell => (cell.startsWith(':') && cell.endsWith(':') ? 'c' : cell.endsWith(':') ? 'r' : 'l'))
  const body = [head, ...lines.slice(2).map(tableCells)].map((row, r) =>
    Array.from({ length: n }, (_, i) => inlineChars(row[i] ?? '').map(([ch, st]) => [ch, r === 0 ? st | ST_BOLD : st] as [string, number])),
  )
  const width = (cell: [string, number][]) => cell.reduce((sum, [ch]) => sum + cells(ch), 0)
  const w = Array.from({ length: n }, (_, i) => Math.max(1, ...body.map(row => width(row[i]!))))
  for (let sum = w.reduce((a, b) => a + b, 0); sum > budget; sum--) w[w.indexOf(Math.max(...w))]!--
  const bars = [0]
  for (const x of w) bars.push(bars[bars.length - 1]! + x + 3)

  const wrapped = body.map(row => row.map((cell, i) => wrapCells(cell, false, 0, 0, w[i]!)))
  const out: Card['lines'] = []
  const rule = (kind: 'top' | 'mid' | 'bot') => out.push({ cs: [], code: false, grid: { bars, rule: kind } })
  rule('top')
  wrapped.forEach((row, r) => {
    for (let k = 0; k < Math.max(...row.map(cell => cell.length)); k++) {
      const cs: CardChar[] = []
      row.forEach((cell, i) => {
        const part = cell[k] ?? []
        const last = part[part.length - 1]
        const free = w[i]! - (last === undefined ? 0 : last[1] + cells(last[0]))
        const shift = align[i] === 'r' ? free : align[i] === 'c' ? Math.floor(free / 2) : 0
        for (const [ch, col, st] of part) {
          if (ch !== ' ') cs.push((st === 0 ? [ch, bars[i]! + 2 + shift + col, cells(ch)] : [ch, bars[i]! + 2 + shift + col, cells(ch), st]) as CardChar)
        }
      })
      out.push({ cs, code: false, grid: { bars } })
    }
    if (r < wrapped.length - 1) rule('mid')
  })
  rule('bot')

  return out
}

// A chart block: a fenced block whose info string is `chart`, drawn as a bar, horizontal bar, line or pie chart.
//
//   ```chart
//   type: bar            bar, hbar, line or pie (required)
//   title: Sales         optional
//   unit: USD            optional, shown after the title
//   series: 2023, 2024   optional names when a row has several values (not for pie)
//   Q1: 120, 150         one row per label: `label: value` or `label: value, value`
//   Q2: 90, 110
//   ```
//
// Anything else (an unknown type, a value that is not a number, no rows, too many rows or series, a pie with a negative value or
// more than one series) is not a chart: the block is drawn as code, as written. The shapes are drawn by the script (CHART_JS);
// every word and number is a character of the card (so the Hangul is two cells wide as everywhere), and a chart takes a block of
// lines of the card, a blank one before and after: the first line carries the shapes in `chart`, the others are marked `pad`.
type Chart = { kind: 'bar' | 'hbar' | 'line' | 'pie'; title: string; unit: string; names: string[]; labels: string[]; raw: string[][]; range?: [number, number] } // range: the axis wanted (else from 0 to the highest value)
// A shape in cells (column, line from the top of the chart; a radius in points): ['r', x, y, w, h, colour], ['l', x1, y1, x2, y2, colour,
// width], ['p', points, colour, width], ['f', points, colour], ['d', x, y, radius, colour], ['s', x, y, radius, from, to, colour]. A
// colour is an index of the script's palette: 0 to 7 the series, 8 a grid line, 9 the axis, 10 the card's background.
type Shape = (string | number | number[][])[]
const CHART_MAX = { bar: 12, line: 12, hbar: 20, pie: 8 }

const parseChart = (body: string[]): Chart | undefined => {
  let kind = ''
  let title = ''
  let unit = ''
  let names: string[] = []
  const labels: string[] = []
  const raw: string[][] = []
  for (const line of body.map(l => l.trim())) {
    if (line === '') continue
    const key = /^(type|title|unit|series)\s*:\s*(.*)$/i.exec(line)
    if (key !== null) {
      const k = key[1]!.toLowerCase()
      if (k === 'type') kind = key[2]!.trim().toLowerCase()
      else if (k === 'title') title = key[2]!.trim()
      else if (k === 'unit') unit = key[2]!.trim()
      else names = key[2]!.split(',').map(name => name.trim())
      continue
    }
    const at = line.lastIndexOf(':')
    if (at < 1) return undefined
    const tokens = line.slice(at + 1).split(',').map(token => token.trim())
    if (!tokens.every(token => /^-?\d{1,12}(?:\.\d{1,6})?$/.test(token))) return undefined
    labels.push(line.slice(0, at).trim())
    raw.push(tokens)
  }
  if (kind !== 'bar' && kind !== 'hbar' && kind !== 'line' && kind !== 'pie') return undefined
  const n = raw[0]?.length ?? 0
  if (labels.length === 0 || labels.length > CHART_MAX[kind] || n > 4 || raw.some(row => row.length !== n)) return undefined
  if (names.length === 0) names = n === 1 ? [''] : raw[0]!.map((_, i) => String(i + 1))
  if (names.length !== n) return undefined
  if (kind === 'pie' && (n !== 1 || raw.some(row => Number(row[0]) < 0) || raw.every(row => Number(row[0]) === 0))) return undefined

  return { kind, title, unit, names, labels, raw }
}

// The axis for a range: 0 is always in it (unless `zero` is false: then the range is the axis, widened to whole steps), the step is 1, 2, 2.5, 5 or 10 times a power of ten, about four steps.
const niceScale = (lo: number, hi: number, zero = true) => {
  const min = zero ? Math.min(0, lo) : lo
  const max = (zero ? Math.max(0, hi) : hi) === min ? min + 1 : zero ? Math.max(0, hi) : hi
  const raw = (max - min) / 4
  const mag = 10 ** Math.floor(Math.log10(raw))
  const f = raw / mag
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag
  const lowest = Math.floor(min / step + 1e-9) * step
  const highest = Math.max(Math.ceil(max / step - 1e-9) * step, lowest + step)

  return { min: lowest, max: highest, step, n: Math.round((highest - lowest) / step) }
}
const tidy = (v: number) => String(+v.toFixed(6))

// Cut to `room` cells, with an ellipsis when something is left out.
const clip = (text: string, room: number) => {
  if (cells(text) <= room) return text
  let out = ''
  for (const ch of Array.from(text)) {
    if (cells(out + ch) > room - 1) break
    out += ch
  }

  return out + '…'
}

// What a drawing on the grid (a chart, a flowchart) is made of: characters put at a row and column of the card, and shapes in cells
// (see `Shape`). `finish` gives the card's lines: the shapes ride on the first, the others are padded, a blank line after.
const canvas = () => {
  const out: CardChar[][] = []
  const shapes: Shape[] = []
  const put = (row: number, col: number, text: string, st = 0) => {
    while (out.length <= row) out.push([])
    let at = col
    for (const ch of Array.from(text)) {
      const w = cells(ch)
      if (w === 0) continue
      if (ch !== ' ') out[row]!.push((st === 0 ? [ch, at, w] : [ch, at, w, st]) as CardChar)
      at += w
    }
  }
  const fit = (rows: number) => {
    while (out.length < rows) out.push([])
  }
  // A word written over the lines of the drawing: on a patch of the card's colour, so that a line does not strike it out.
  const tag = (row: number, col: number, text: string) => {
    shapes.push(['r', col - 0.15, row + 0.18, cells(text) + 0.3, 0.64, 10])
    put(row, col, text)
  }
  const finish = (): Card['lines'] => {
    out.push([])

    return out.map((cs, r) => ({ cs, code: false, ...(r === 0 ? { chart: shapes } : { pad: true as const }) }))
  }

  return { shapes, put, fit, tag, finish }
}

// The lines of the card for a chart (see `Chart`), or undefined when it does not fit the card.
const cardChart = (body: string[]): Card['lines'] | undefined => {
  const chart = parseChart(body)

  return chart === undefined ? undefined : drawChart(chart)
}

// The drawing of a `Chart`, which a mermaid `pie` is turned into as well; undefined when it does not fit the card.
const drawChart = (chart: Chart): Card['lines'] | undefined => {
  const { kind, names, labels, raw } = chart
  const vals = raw.map(row => row.map(Number))
  const ns = names.length
  const all = vals.flat()
  const { shapes, put, fit, tag, finish } = canvas()
  const center = (row: number, middle: number, text: string, st = 0) => put(row, Math.max(0, Math.round(middle - cells(text) / 2)), text, st)
  const tagAt = (row: number, middle: number, text: string) => tag(row, Math.max(0, Math.round(middle - cells(text) / 2)), text)

  // The title (with the unit) and, for several series, the legend.
  let top = 1
  const heading = chart.title + (chart.unit === '' ? '' : (chart.title === '' ? '' : ' ') + `(${chart.unit})`)
  if (heading !== '') put(top++, 0, clip(heading, CARD_COLS), ST_BOLD)
  if (ns > 1 && kind !== 'pie') {
    let col = 0
    for (let s = 0; s < ns; s++) {
      const name = clip(names[s]!, 24)
      if (col > 0 && col + 2 + cells(name) > CARD_COLS) {
        col = 0
        top++
      }
      shapes.push(['r', col + 0.1, top + 0.22, 0.8, 0.56, s])
      put(top, col + 2, name)
      col += 2 + cells(name) + 2
    }
    top++
  }

  if (kind === 'pie') {
    const total = vals.reduce((sum, row) => sum + row[0]!, 0)
    const cx = 11.5
    const cy = top + 5.5
    const radius = 5.2 * 19
    let from = -90
    vals.forEach((row, i) => {
      const to = from + (row[0]! / total) * 360
      if (row[0]! > 0) shapes.push(['s', cx, cy, radius, from, to, i % 8])
      from = to
    })
    const room = Math.min(24, Math.max(...labels.map(label => cells(label))))
    const widest = Math.max(...raw.map(row => row[0]!.length))
    const first = top + Math.max(0, Math.floor((11 - labels.length) / 2))
    labels.forEach((label, i) => {
      const row = first + i
      shapes.push(['r', 25.1, row + 0.22, 0.8, 0.56, i % 8])
      put(row, 27, clip(label, room))
      put(row, 27 + room + 2 + widest - raw[i]![0]!.length, raw[i]![0]!)
      put(row, 27 + room + 3 + widest, `(${((vals[i]![0]! / total) * 100).toFixed(1)}%)`)
    })
    fit(top + 11)
  } else if (kind === 'hbar') {
    const scale = chart.range === undefined ? niceScale(Math.min(...all), Math.max(...all)) : niceScale(chart.range[0], chart.range[1], false)
    const base = Math.min(Math.max(0, scale.min), scale.max) // where the bars start: 0, or the end of the axis nearest it
    const lw = Math.min(16, Math.max(...labels.map(label => cells(label))))
    const vw = Math.max(...raw.flat().map(token => token.length))
    const left = lw + 2
    const width = CARD_COLS - 1 - vw - 1 - left
    const x = (v: number) => left + ((v - scale.min) / (scale.max - scale.min)) * width
    const block = ns > 1 ? ns + 1 : 1
    const bottom = top + block * labels.length - (ns > 1 ? 1 : 0)
    for (let t = 0; t <= scale.n; t++) {
      const v = scale.min + t * scale.step
      shapes.push(['l', x(v), top, x(v), bottom, v === base ? 9 : 8, 1])
      center(bottom, x(v), tidy(v))
    }
    labels.forEach((label, i) => {
      const first = top + i * block
      put(first, 0, clip(label, lw))
      vals[i]!.forEach((v, s) => {
        const row = first + s
        shapes.push(['r', Math.min(x(base), x(v)), row + 0.15, Math.abs(x(v) - x(base)), 0.7, s])
        tag(row, v >= base ? Math.ceil(x(v)) + 1 : Math.ceil(x(base)) + 1, raw[i]![s]!)
      })
    })
    fit(bottom + 1)
  } else {
    // bar and line: the values up the left, a line across at each, the labels along the bottom.
    const scale = chart.range === undefined ? niceScale(Math.min(...all), Math.max(...all)) : niceScale(chart.range[0], chart.range[1], false)
    const base = Math.min(Math.max(0, scale.min), scale.max) // where the bars start: 0, or the end of the axis nearest it
    const rowsPer = Math.max(1, Math.floor(12 / scale.n))
    const plot = scale.n * rowsPer
    const ticks = Array.from({ length: scale.n + 1 }, (_, t) => scale.max - t * scale.step)
    const tw = Math.max(...ticks.map(v => cells(tidy(v))))
    if (tw > 14) return undefined
    const left = tw + 1
    const slot = (CARD_COLS - 1 - left) / labels.length
    const y = (v: number) => top + 0.5 + ((scale.max - v) / (scale.max - scale.min)) * plot
    top++ // a blank line above the highest value
    ticks.forEach((v, t) => {
      const row = top + t * rowsPer
      put(row, tw - cells(tidy(v)), tidy(v))
      shapes.push(['l', left - 0.2, row + 0.5, CARD_COLS - 1, row + 0.5, 8, 1])
    })
    shapes.push(['l', left - 0.2, top + 0.5, left - 0.2, top + plot + 0.5, 9, 1])
    const negative = all.some(v => v < base)
    const labelRow = top + plot + 1 + (negative ? 1 : 0)
    labels.forEach((label, i) => center(labelRow, left + (i + 0.5) * slot, clip(label, Math.max(2, Math.floor(slot) - 1))))
    const mid = (i: number) => left + (i + 0.5) * slot
    const above = (v: number) => Math.floor(y(v) - 0.8)
    const below = (v: number) => Math.ceil(y(v) - 0.2)
    if (kind === 'bar') {
      const group = Math.min(slot * 0.78, ns === 1 ? 8 : 12)
      const bw = group / ns
      vals.forEach((row, i) => {
        row.forEach((v, s) => {
          const bx = mid(i) - group / 2 + s * bw
          shapes.push(['r', bx + (ns > 1 ? 0.08 : 0), Math.min(y(v), y(base)), bw - (ns > 1 ? 0.16 : 0), Math.abs(y(v) - y(base)), s])
          const text = raw[i]![s]!
          if (cells(text) <= (ns === 1 ? slot - 0.5 : bw)) tagAt(v >= base ? above(v) : below(v), bx + bw / 2, text)
        })
      })
    } else {
      for (let s = 0; s < ns; s++) {
        const pts = vals.map((row, i) => [mid(i), y(row[s]!)])
        shapes.push(['p', pts, s, 1.5])
        for (const [px, py] of pts) shapes.push(['d', px!, py!, 3, s])
      }
      vals.forEach((row, i) => {
        // The highest of the values at a place is written above its point and the lowest below, the others not at all.
        const hi = Math.max(...row)
        const lo = Math.min(...row)
        row.forEach((v, s) => {
          const text = raw[i]![s]!
          if (cells(text) > slot - 0.5) return
          if (v === hi && row.indexOf(v) === s) tagAt(above(v), mid(i), text)
          else if (v === lo && row.lastIndexOf(v) === s && ns > 1) tagAt(below(v), mid(i), text)
        })
      })
    }
    shapes.push(['l', left - 0.2, y(base), CARD_COLS - 1, y(base), 9, 1.5])
    fit(labelRow + 1)
  }

  return finish()
}

// A pie chart: a fenced block whose first line is `pie` (and `showData`, and `title …`), drawn as the chart block's pie.
//
//   ```mermaid
//   pie showData title Pets
//   "Dogs" : 386
//   "Cats" : 85.5
//   ```
//
// Each slice is a quoted label, a colon and a number (not negative, 12 digits at most; not all zero), up to 8 slices. The values are
// always written beside the labels, with the percentage, with or without `showData`. Anything else is not drawn: the block stays code, as
// written (a label not in quotes, a value that is not a number, `accTitle`, `accDescr`, more than 8 slices, no slice).
const parsePie = (body: string[]): Chart | undefined => {
  const src = body.map(line => line.trim()).filter(line => line !== '' && !line.startsWith('%%'))
  const head = /^pie(?:\s+showData)?(?:\s+title\s+(.+))?$/i.exec(src[0] ?? '')
  if (head === null) return undefined
  let title = head[1]?.trim() ?? ''
  const labels: string[] = []
  const raw: string[][] = []
  for (const line of src.slice(1)) {
    const t = /^title\s+(.+)$/i.exec(line)
    if (t !== null) {
      if (title !== '') return undefined
      title = t[1]!.trim()
      continue
    }
    const m = /^(["'])(.+?)\1\s*:\s*(\S+)$/.exec(line)
    if (m === null || !/^\d{1,12}(?:\.\d{1,6})?$/.test(m[3]!)) return undefined
    labels.push(m[2]!.trim())
    raw.push([m[3]!])
  }
  if (labels.length === 0 || labels.length > CHART_MAX.pie || labels.includes('') || raw.every(row => Number(row[0]) === 0)) return undefined

  return { kind: 'pie', title, unit: '', names: [''], labels, raw }
}

// An XY chart: a fenced block whose first line is `xychart-beta` (or `xychart`; and `horizontal`), drawn as the chart block's bars or lines.
//
//   ```mermaid
//   xychart-beta
//   title "Sales"
//   x-axis [jan, feb, "mar 24"]          the labels; a title before them is left out
//   y-axis "Revenue" 0 --> 100           the unit shown with the title, and the axis wanted (both may be left out)
//   bar [10, 40, 25]                     bar or line, a number for each label (more than one of the same kind: a series each)
//   ```
//
// `horizontal` turns bars to bars across (hbar). Anything else is not drawn: the block stays code, as written (bars and lines together,
// `horizontal` with a line, an x axis of numbers (`x-axis 1 --> 10`), a missing x axis or series, a number that is not one, a count that is
// not the labels', values outside the y axis, an axis from a higher number to a lower, more than 4 series, more than 12 labels (20 across),
// `accTitle`, `accDescr`, `config`).
const parseXY = (body: string[]): Chart | undefined => {
  const src = body.map(line => line.trim()).filter(line => line !== '' && !line.startsWith('%%'))
  const head = /^xychart(?:-beta)?(\s+horizontal)?$/i.exec(src[0] ?? '')
  if (head === null) return undefined
  const unquote = (text: string) => text.trim().replace(/^"(.*)"$/, '$1')
  const list = (text: string) => text.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(unquote)
  let title = ''
  let unit = ''
  let labels: string[] | undefined
  let range: [number, number] | undefined
  const series: { kind: string; values: string[] }[] = []
  for (const line of src.slice(1)) {
    let m: RegExpExecArray | null
    if ((m = /^title\s+(.+)$/i.exec(line)) !== null) title = unquote(m[1]!)
    else if ((m = /^x-axis(?:\s+("[^"]*"|[^\s[]+))?\s*\[(.*)\]$/.exec(line)) !== null) {
      if (labels !== undefined) return undefined
      labels = list(m[2]!)
    } else if ((m = /^y-axis(?:\s+("[^"]*"|[^\s\d-][^\s]*))?(?:\s+(-?\d+(?:\.\d+)?)\s*-->\s*(-?\d+(?:\.\d+)?))?$/.exec(line)) !== null) {
      unit = unquote(m[1] ?? '')
      if (m[2] !== undefined) range = [Number(m[2]), Number(m[3])]
    } else if ((m = /^(bar|line)\s+\[(.*)\]$/i.exec(line)) !== null) series.push({ kind: m[1]!.toLowerCase(), values: list(m[2]!) })
    else return undefined
  }
  if (labels === undefined || series.length === 0 || series.length > 4 || series.some(x => x.kind !== series[0]!.kind)) return undefined
  const horizontal = head[1] !== undefined
  const kind = series[0]!.kind === 'bar' ? (horizontal ? 'hbar' : 'bar') : horizontal ? undefined : 'line'
  if (kind === undefined || labels.length === 0 || labels.length > CHART_MAX[kind] || labels.some(label => label === '')) return undefined
  if (series.some(x => x.values.length !== labels!.length || !x.values.every(v => /^-?\d{1,12}(?:\.\d{1,6})?$/.test(v)))) return undefined
  if (range !== undefined && (range[0] >= range[1] || series.some(x => x.values.some(v => Number(v) < range![0] || Number(v) > range![1])))) return undefined
  const n = series.length

  return { kind, title, unit, names: n === 1 ? [''] : series.map((_, i) => String(i + 1)), labels, raw: labels.map((_, i) => series.map(x => x.values[i]!)), ...(range === undefined ? {} : { range }) }
}

// A Gantt chart: a fenced block whose first line is `gantt`, drawn as a bar for each task on a time line (the dates along the top), a
// section's tasks under its name. Days are whole days, dates are `YYYY-MM-DD`.
//
//   ```mermaid
//   gantt
//   title Plan                              dateFormat YYYY-MM-DD (the only one); axisFormat is read and left out
//   section Build
//   Design   :done, d1, 2024-01-01, 10d     name : [done|active|crit,] [id,] start, end or length (Nd, Nw)
//   Code     :crit, c1, after d1, 3w        start: a date or `after id`; no start: after the task before
//   Test     :2024-01-20, 2024-02-05        end: a date (the day it ends on is not in the task)
//   ```
//
// Anything else is not drawn: the block stays code, as written (another dateFormat, `excludes`, `includes`, `tickInterval`, `weekday`,
// `todayMarker`, `click`, `milestone`, `vert`, `until`, `after` more than one task, a length in hours, minutes, seconds or months, a first
// task with no start, a task that ends before it begins, an `after` a task not yet written, a date that is not one, more than 30 tasks or
// 8 sections, a span of more than 3660 days, no task).
type GanttTask = { name: string; start: number; end: number; tag: string; section: number }
type Gantt = { title: string; sections: string[]; tasks: GanttTask[] }
const GANTT_MAX = { tasks: 30, sections: 8, days: 3660 }

const parseGantt = (body: string[]): Gantt | undefined => {
  const src = body.map(line => line.trim()).filter(line => line !== '' && !line.startsWith('%%'))
  if (!/^gantt$/i.test(src[0] ?? '')) return undefined
  const day = (text: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
    if (m === null) return undefined
    const t = Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!)
    const d = new Date(t)

    return d.getUTCFullYear() === +m[1]! && d.getUTCMonth() === +m[2]! - 1 && d.getUTCDate() === +m[3]! ? Math.round(t / 86400000) : undefined
  }
  const length = (text: string) => {
    const m = /^(\d{1,4})([dw])$/.exec(text)

    return m === null ? undefined : +m[1]! * (m[2] === 'w' ? 7 : 1)
  }
  let title = ''
  let formatted = false
  const sections: string[] = []
  const tasks: GanttTask[] = []
  const ids = new Map<string, number>() // an id's task
  for (const line of src.slice(1)) {
    let m: RegExpExecArray | null
    if ((m = /^title\s+(.+)$/i.exec(line)) !== null) title = m[1]!.trim()
    else if ((m = /^dateFormat\s+(.+)$/i.exec(line)) !== null) {
      if (m[1]!.trim() !== 'YYYY-MM-DD') return undefined
      formatted = true
    } else if (/^axisFormat\s+\S/i.test(line)) continue
    else if ((m = /^section\s+(.+)$/i.exec(line)) !== null) sections.push(m[1]!.trim())
    else if ((m = /^([^:]+?)\s*:\s*(.+)$/.exec(line)) !== null) {
      if (!formatted) return undefined
      const tokens = m[2]!.split(',').map(t => t.trim())
      const tags: string[] = []
      while (tokens.length > 1 && /^(?:done|active|crit)$/.test(tokens[0]!)) tags.push(tokens.shift()!)
      const tag = tags.includes('crit') ? 'crit' : tags[0] ?? ''
      let id = ''
      if (tokens.length > 1 && /^[A-Za-z_][\w-]*$/.test(tokens[0]!) && !/^after\b/.test(tokens[0]!)) id = tokens.shift()!
      const previous = tasks.at(-1)
      const startOf = (text: string) => {
        const after = /^after\s+(\S+)$/.exec(text)
        if (after === null) return day(text)
        const at = ids.get(after[1]!)

        return at === undefined ? undefined : tasks[at]!.end
      }
      let start: number | undefined
      let end: number | undefined
      if (tokens.length === 1) {
        const len = length(tokens[0]!)
        start = previous?.end
        end = start === undefined || len === undefined ? undefined : start + len
      } else if (tokens.length === 2) {
        start = startOf(tokens[0]!)
        const finish = day(tokens[1]!)
        const len = length(tokens[1]!)
        end = start === undefined ? undefined : finish ?? (len === undefined ? undefined : start + len)
      } else return undefined
      if (start === undefined || end === undefined || end <= start || (id !== '' && ids.has(id))) return undefined
      if (id !== '') ids.set(id, tasks.length)
      tasks.push({ name: m[1]!.trim(), start, end, tag, section: sections.length - 1 })
    } else return undefined
  }
  if (tasks.length === 0 || tasks.length > GANTT_MAX.tasks || sections.length > GANTT_MAX.sections || !formatted) return undefined
  if (Math.max(...tasks.map(t => t.end)) - Math.min(...tasks.map(t => t.start)) > GANTT_MAX.days) return undefined

  return { title, sections, tasks }
}

// The lines of the card for a Gantt chart (see `Gantt`), or undefined when it is not one this draws or does not fit the card.
const cardGantt = (body: string[]): Card['lines'] | undefined => {
  const gantt = parseGantt(body)
  if (gantt === undefined) return undefined
  const { shapes, put, fit, finish } = canvas()
  const first = Math.min(...gantt.tasks.map(t => t.start))
  const last = Math.max(...gantt.tasks.map(t => t.end))
  const span = last - first
  const names = Math.min(24, Math.max(...gantt.tasks.map(t => cells(t.name) + 2), ...gantt.sections.map(name => cells(name))))
  const left = names + 2
  const width = CARD_COLS - 1 - left
  const scale = width / span
  const date = (d: number) => new Date(d * 86400000).toISOString().slice(2, 10) // YY-MM-DD
  // Dates along the top: every so many days (the first of 1, 2, 5, 7, 10, 14, 30, 60, 90, 180, 365 that leaves their labels apart).
  const step = [1, 2, 5, 7, 10, 14, 30, 60, 90, 180, 365, 730, 1825].find(d => d * scale >= 10) ?? 3660
  const COLORS: Record<string, number> = { done: 7, active: 0, crit: 3 }

  // The rows: the title, the dates, then a section's name (when it has one) over its tasks.
  const lines: ({ name: string } | { task: GanttTask })[] = []
  let section = -2
  for (const task of gantt.tasks) {
    if (task.section !== section) {
      section = task.section
      if (section >= 0) lines.push({ name: gantt.sections[section]! })
    }
    lines.push({ task })
  }
  const axis = gantt.title === '' ? 0 : 1
  const from = axis + 1
  const total = from + lines.length + 1
  if (total > FLOW_MAX.rows) return undefined
  if (gantt.title !== '') put(0, 0, clip(gantt.title, CARD_COLS), ST_BOLD)
  for (let d = first; d <= last; d += step) {
    const x = left + (d - first) * scale
    if (x + 8 <= CARD_COLS) put(axis, Math.round(x), date(d))
    shapes.push(['l', x, from, x, total - 1, 8, 1])
  }
  lines.forEach((entry, i) => {
    const r = from + i
    if ('name' in entry) {
      put(r, 0, clip(entry.name, names), ST_BOLD)

      return
    }
    const { task } = entry
    put(r, 2, clip(task.name, names - 2))
    const color = COLORS[task.tag] ?? [0, 1, 2, 4, 5, 6][Math.max(0, task.section) % 6]!
    shapes.push(['r', left + (task.start - first) * scale, r + 0.2, Math.max(1, (task.end - task.start) * scale), 0.6, color])
  })
  fit(total)

  return finish()
}

// A mind map: a fenced block whose first line is `mindmap`, drawn as a tree from left to right: the root at the left, each node a box,
// each branch (a node of the root) in a colour of its own. The tree is read from the indentation, as mermaid reads it.
//
//   ```mermaid
//   mindmap
//     root((Plan))              the first node is the root; the nodes under it are indented more
//       Ideas                   a text, or id[square], id(rounded), id((circle)); `<br>` is a line break
//         Quick one
//       Work
//   ```
//
// Anything else is not drawn: the block stays code, as written (a second root, `::icon(…)` and `:::class`, the other shapes (`))bang((`,
// `)cloud(`, `{{hexagon}}`), markdown strings, more than 40 nodes or 5 levels, a text of more than three lines, a map wider than the card).
type MindNode = { text: string; shape: BoxKind; kids: MindNode[] }
const MIND_MAX = { nodes: 40, depth: 5, lines: 3 }
const MIND_COLORS = [1, 2, 4, 5, 6, 3] // a branch's colour in the chart palette

const parseMindmap = (body: string[]): MindNode | undefined => {
  const lines = body.filter(line => line.trim() !== '' && !line.trim().startsWith('%%'))
  if (!/^mindmap$/i.test((lines[0] ?? '').trim())) return undefined
  let root: MindNode | undefined
  const stack: { indent: number; node: MindNode }[] = []
  let count = 0
  for (const raw of lines.slice(1)) {
    const t = raw.trim()
    const indent = raw.length - raw.trimStart().length
    if (t.includes('::') || t.includes('`') || /^[\p{L}\p{N}_]*[){]/u.test(t)) return undefined
    const shaped = /^[\p{L}\p{N}_]*(\(\(|\(|\[)(.+?)(\)\)|\)|\])$/u.exec(t)
    let shape: BoxKind = 'round'
    let text = t
    if (shaped !== null) {
      const kind = { '((': ['circle', '))'], '(': ['round', ')'], '[': ['rect', ']'] }[shaped[1]!] as [BoxKind, string]
      if (shaped[3] !== kind[1] || /^[[({/\\]/.test(shaped[2]!)) return undefined
      shape = kind[0]
      text = shaped[2]!
    }
    text = words(text.replace(/^"(.*)"$/s, '$1'))
    if (text === '') return undefined
    const node: MindNode = { text, shape, kids: [] }
    while (stack.length > 0 && stack.at(-1)!.indent >= indent) stack.pop()
    if (stack.length === 0) {
      if (root !== undefined) return undefined
      root = node
    } else stack.at(-1)!.node.kids.push(node)
    stack.push({ indent, node })
    if (stack.length > MIND_MAX.depth + 1 || ++count > MIND_MAX.nodes) return undefined
  }

  return root
}

// The lines of the card for a mind map (see `MindNode`), or undefined when it is not one this draws or does not fit the card.
const cardMindmap = (body: string[]): Card['lines'] | undefined => {
  const root = parseMindmap(body)
  if (root === undefined) return undefined
  type Placed = { node: MindNode; depth: number; branch: number; text: string[]; w: number; h: number; top: number; x: number; kids: Placed[] }

  // A long text is wrapped (to 20, then 14, then 10 cells) when the map is wider than the card.
  for (const room of [20, 14, 10]) {
    let broken = false
    const walk = (node: MindNode, depth: number, branch: number): Placed => {
      const text = wrapLabel(node.text, room)
      if (text.length > MIND_MAX.lines) broken = true
      const w = boxWidth(node.shape, Math.max(1, ...text.map(cells)), text.length)
      const placed: Placed = { node, depth, branch, text, w, h: text.length + 2, top: 0, x: 0, kids: [] }
      placed.kids = node.kids.map((kid, i) => walk(kid, depth + 1, depth === 0 ? i : branch))

      return placed
    }
    const tree = walk(root, 0, 0)
    if (broken) return undefined
    const all: Placed[] = []
    const collect = (p: Placed) => {
      all.push(p)
      p.kids.forEach(collect)
    }
    collect(tree)
    // Columns: one for each level, as wide as its widest box, four cells between.
    const depth = Math.max(...all.map(p => p.depth))
    const colW = Array.from({ length: depth + 1 }, (_, d) => Math.max(...all.filter(p => p.depth === d).map(p => p.w)))
    const colX = colW.reduce<number[]>((xs, w, d) => (d === 0 ? [0] : [...xs, xs[d - 1]! + colW[d - 1]! + 4]), [])
    if (colX[depth]! + colW[depth]! > CARD_COLS) continue
    // Rows: a leaf takes a slot (the tallest box and a blank line), a parent is centred on its children's middles.
    const slot = Math.max(...all.map(p => p.h)) + 1
    let cursor = 0
    const place = (p: Placed) => {
      p.x = colX[p.depth]!
      if (p.kids.length === 0) {
        p.top = cursor
        cursor += slot

        return
      }
      p.kids.forEach(place)
      const [a, b] = [p.kids[0]!, p.kids.at(-1)!]
      p.top = Math.round((a.top + a.h / 2 + b.top + b.h / 2) / 2 - p.h / 2)
    }
    place(tree)
    const low = Math.min(...all.map(p => p.top))
    for (const p of all) p.top -= low
    const rows = Math.max(...all.map(p => p.top + p.h)) + 1
    if (rows > FLOW_MAX.rows) return undefined

    const { shapes, put, fit, finish } = canvas()
    const colorOf = (p: Placed) => (p.depth === 0 ? 0 : MIND_COLORS[p.branch % MIND_COLORS.length]!)
    for (const p of all) {
      const mid = p.top + p.h / 2
      for (const kid of p.kids) {
        const spine = colX[p.depth + 1]! - 2
        const line = [[p.x + p.w - 0.5, mid], [spine, mid], [spine, kid.top + kid.h / 2], [kid.x + 0.5, kid.top + kid.h / 2]].filter((pt, i, pts) => i === 0 || pt[0] !== pts[i - 1]![0] || pt[1] !== pts[i - 1]![1])
        shapes.push(['p', line, colorOf(kid), 1.3])
      }
    }
    for (const p of all) {
      shapes.push(['p', boxShape(p.node.shape, p.x, p.top, p.w, p.h), colorOf(p), 1.3])
      p.text.forEach((text, i) => put(p.top + 1 + i, p.x + Math.floor((p.w - cells(text)) / 2), text))
    }
    fit(rows)

    return finish()
  }

  return undefined
}

// A user journey: a fenced block whose first line is `journey`, drawn as a row for each task: its name, a bar as long as its score (1 to 5,
// in the colour of the score: red, orange, yellow, green, blue), the score and who is in it; a section's name over its tasks.
//
//   ```mermaid
//   journey
//   title My day
//   section Go to work
//   Make tea: 5: Me          name: score: people (the people may be left out; more than one with commas)
//   Do work: 1: Me, Cat
//   ```
//
// Anything else is not drawn: the block stays code, as written (a score that is not 1 to 5, a task with no score, a line that is none of
// these, more than 30 tasks or 8 sections, no task, a text too long for the card).
type JourneyTask = { name: string; score: number; people: string; section: number }
const JOURNEY_MAX = { tasks: 30, sections: 8 }
const JOURNEY_COLORS = [3, 1, 5, 2, 0] // the colour of a score of 1 to 5

const parseJourney = (body: string[]): { title: string; sections: string[]; tasks: JourneyTask[] } | undefined => {
  const src = body.map(line => line.trim()).filter(line => line !== '' && !line.startsWith('%%'))
  if (!/^journey$/i.test(src[0] ?? '')) return undefined
  let title = ''
  const sections: string[] = []
  const tasks: JourneyTask[] = []
  for (const line of src.slice(1)) {
    let m: RegExpExecArray | null
    if ((m = /^title\s+(.+)$/i.exec(line)) !== null) title = m[1]!.trim()
    else if ((m = /^section\s+(.+)$/i.exec(line)) !== null) sections.push(m[1]!.trim())
    else if ((m = /^([^:]+?)\s*:\s*([1-5])\s*(?::\s*(.*))?$/.exec(line)) !== null) tasks.push({ name: m[1]!.trim(), score: +m[2]!, people: (m[3] ?? '').split(',').map(p => p.trim()).filter(p => p !== '').join(', '), section: sections.length - 1 })
    else return undefined
  }
  if (tasks.length === 0 || tasks.length > JOURNEY_MAX.tasks || sections.length > JOURNEY_MAX.sections) return undefined

  return { title, sections, tasks }
}

// The lines of the card for a user journey (see `JourneyTask`), or undefined when it is not one this draws or does not fit the card.
const cardJourney = (body: string[]): Card['lines'] | undefined => {
  const journey = parseJourney(body)
  if (journey === undefined) return undefined
  const { shapes, put, fit, finish } = canvas()
  const names = Math.min(30, Math.max(...journey.tasks.map(t => cells(t.name) + 2), ...journey.sections.map(name => cells(name))))
  const left = names + 2
  const lines: ({ name: string } | { task: JourneyTask })[] = []
  let section = -2
  for (const task of journey.tasks) {
    if (task.section !== section) {
      section = task.section
      if (section >= 0) lines.push({ name: journey.sections[section]! })
    }
    lines.push({ task })
  }
  const from = journey.title === '' ? 0 : 1
  const total = from + lines.length + 1
  if (total > FLOW_MAX.rows || left + 20 + 3 > CARD_COLS) return undefined
  if (journey.title !== '') put(0, 0, clip(journey.title, CARD_COLS), ST_BOLD)
  lines.forEach((entry, i) => {
    const r = from + i
    if ('name' in entry) {
      put(r, 0, clip(entry.name, names), ST_BOLD)

      return
    }
    const { task } = entry
    put(r, 2, clip(task.name, names - 2))
    shapes.push(['r', left, r + 0.2, task.score * 4, 0.6, JOURNEY_COLORS[task.score - 1]!])
    put(r, left + 22, String(task.score))
    if (task.people !== '') put(r, left + 24, clip(task.people, CARD_COLS - left - 24))
  })
  fit(total)

  return finish()
}

// A timeline: a fenced block whose first line is `timeline`, drawn down the card as a line with a dot for each period (its name at the
// left) and the events of the period at the right; a section's name over its periods, in its colour.
//
//   ```mermaid
//   timeline
//   title Social media
//   section Early
//   2002 : LinkedIn
//   2004 : Facebook : Google          events of a period, each after a colon
//        : Gmail                      a line that starts with a colon adds events to the period above
//   ```
//
// Anything else is not drawn: the block stays code, as written (a period with no event, a line that is none of these, more than 20
// periods, 6 events in a period or 6 sections, an event of more than three lines, no period).
type TimelinePeriod = { name: string; events: string[]; section: number }
const TIMELINE_MAX = { periods: 20, events: 6, sections: 6, lines: 3 }

const parseTimeline = (body: string[]): { title: string; sections: string[]; periods: TimelinePeriod[] } | undefined => {
  const src = body.map(line => line.trim()).filter(line => line !== '' && !line.startsWith('%%'))
  if (!/^timeline$/i.test(src[0] ?? '')) return undefined
  let title = ''
  const sections: string[] = []
  const periods: TimelinePeriod[] = []
  const events = (text: string) => text.split(':').map(e => words(e)).filter(e => e !== '')
  for (const line of src.slice(1)) {
    let m: RegExpExecArray | null
    if ((m = /^title\s+(.+)$/i.exec(line)) !== null) title = m[1]!.trim()
    else if ((m = /^section\s+(.+)$/i.exec(line)) !== null) sections.push(m[1]!.trim())
    else if ((m = /^:\s*(.+)$/.exec(line)) !== null) {
      const last = periods.at(-1)
      if (last === undefined) return undefined
      last.events.push(...events(m[1]!))
    } else if ((m = /^([^:]+?)\s*:\s*(.+)$/.exec(line)) !== null) periods.push({ name: m[1]!.trim(), events: events(m[2]!), section: sections.length - 1 })
    else return undefined
  }
  if (periods.length === 0 || periods.length > TIMELINE_MAX.periods || sections.length > TIMELINE_MAX.sections) return undefined
  if (periods.some(p => p.events.length === 0 || p.events.length > TIMELINE_MAX.events)) return undefined

  return { title, sections, periods }
}

// The lines of the card for a timeline (see `TimelinePeriod`), or undefined when it is not one this draws or does not fit the card.
const cardTimeline = (body: string[]): Card['lines'] | undefined => {
  const timeline = parseTimeline(body)
  if (timeline === undefined) return undefined
  const { shapes, put, fit, finish } = canvas()
  const names = Math.min(16, Math.max(...timeline.periods.map(p => cells(p.name))))
  const axis = names + 2
  const at = axis + 3
  const room = CARD_COLS - at - 1
  if (room < 12) return undefined
  const colorOf = (period: TimelinePeriod, i: number) => (period.section >= 0 ? [0, 1, 2, 4, 5, 6][period.section % 6]! : [0, 1, 2, 4, 5, 6][i % 6]!)

  let row = 0
  if (timeline.title !== '') put(row++, 0, clip(timeline.title, CARD_COLS), ST_BOLD)
  let from: number | undefined // where the line of the section's periods starts: it does not run through a section's name
  const line = (to: number) => {
    if (from !== undefined) shapes.push(['l', axis, from + 0.5, axis, to, 9, 1])
    from = undefined
  }
  let section = -2
  for (const [i, period] of timeline.periods.entries()) {
    if (period.section !== section) {
      section = period.section
      if (section >= 0) {
        line(row)
        shapes.push(['r', 0, row + 0.2, 0.7, 0.6, colorOf(period, i)])
        put(row++, 2, clip(timeline.sections[section]!, CARD_COLS - 2), ST_BOLD)
      }
    }
    const lines = period.events.map(event => wrapLabel(event, room))
    if (lines.some(l => l.length > TIMELINE_MAX.lines)) return undefined
    from ??= row
    put(row, 0, clip(period.name, names), ST_BOLD)
    shapes.push(['d', axis, row + 0.5, 5, colorOf(period, i)])
    for (const event of lines) {
      shapes.push(['d', at - 1.5, row + 0.5, 2.5, colorOf(period, i)])
      for (const text of event) put(row++, at, text)
    }
    row++ // a blank line between two periods
    if (row > FLOW_MAX.rows) return undefined
  }
  line(row - 1)
  fit(row)

  return finish()
}

// A quadrant chart: a fenced block whose first line is `quadrantChart`, drawn as a square with a cross in it, the names of its four
// quadrants at their tops, the names of the axes at its sides and a dot with its name for each point.
//
//   ```mermaid
//   quadrantChart
//   title Campaigns
//   x-axis Low reach --> High reach        or just `x-axis Reach` (the left end's name only)
//   y-axis Low engagement --> High engagement
//   quadrant-1 Expand                      quadrant-1 top right, 2 top left, 3 bottom left, 4 bottom right
//   Campaign A: [0.3, 0.6]                 name: [x, y], each from 0 to 1
//   ```
//
// Anything else is not drawn: the block stays code, as written (a point out of 0 to 1 or not written so, a style (`:::class`, `radius:`,
// `color:`), `classDef`, `config`, more than 20 points, a quadrant named twice, no point).
type QuadrantPoint = { name: string; x: number; y: number }
type Quadrant = { title: string; x: [string, string]; y: [string, string]; names: string[]; points: QuadrantPoint[] }
const QUADRANT_MAX = { points: 20 }

const parseQuadrant = (body: string[]): Quadrant | undefined => {
  const src = body.map(line => line.trim()).filter(line => line !== '' && !line.startsWith('%%'))
  if (!/^quadrantChart$/i.test(src[0] ?? '')) return undefined
  const chart: Quadrant = { title: '', x: ['', ''], y: ['', ''], names: ['', '', '', ''], points: [] }
  const seen = new Set<string>()
  for (const line of src.slice(1)) {
    let m: RegExpExecArray | null
    if ((m = /^title\s+(.+)$/i.exec(line)) !== null) chart.title = m[1]!.trim()
    else if ((m = /^(x|y)-axis\s+(.+?)(?:\s*-->\s*(.+))?$/i.exec(line)) !== null) {
      if (seen.has(m[1]!.toLowerCase())) return undefined
      seen.add(m[1]!.toLowerCase())
      chart[m[1]!.toLowerCase() as 'x']= [m[2]!.trim(), (m[3] ?? '').trim()]
    } else if ((m = /^quadrant-([1-4])\s+(.+)$/i.exec(line)) !== null) {
      if (chart.names[+m[1]! - 1] !== '') return undefined
      chart.names[+m[1]! - 1] = m[2]!.trim()
    } else if ((m = /^([^:]+?)\s*:\s*\[\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\s*\]$/.exec(line)) !== null) {
      const [x, y] = [Number(m[2]), Number(m[3])]
      if (x > 1 || y > 1) return undefined
      chart.points.push({ name: m[1]!.trim(), x, y })
    } else return undefined
  }
  if (chart.points.length === 0 || chart.points.length > QUADRANT_MAX.points) return undefined

  return chart
}

// The lines of the card for a quadrant chart (see `Quadrant`), or undefined when it is not one this draws.
const cardQuadrant = (body: string[]): Card['lines'] | undefined => {
  const chart = parseQuadrant(body)
  if (chart === undefined) return undefined
  const { shapes, put, tag, fit, finish } = canvas()
  const margin = Math.min(16, Math.max(cells(chart.y[0]), cells(chart.y[1])))
  const x0 = Math.max(1, margin + (margin > 0 ? 2 : 0))
  const pw = Math.min(46, CARD_COLS - 1 - x0)
  const ph = 22
  if (pw < 24) return undefined
  let top = 0
  if (chart.title !== '') put(top++, 0, clip(chart.title, CARD_COLS), ST_BOLD)
  top++ // a blank line over the square
  const right = (row: number, end: number, text: string) => put(row, Math.max(0, end - cells(text)), text)
  // The square, its cross, and the names of the quadrants at their tops (the first top right, the second top left, the third bottom left,
  // the fourth bottom right).
  shapes.push(['p', [[x0, top], [x0 + pw, top], [x0 + pw, top + ph], [x0, top + ph], [x0, top]], 9, 1.3])
  shapes.push(['l', x0 + pw / 2, top, x0 + pw / 2, top + ph, 8, 1], ['l', x0, top + ph / 2, x0 + pw, top + ph / 2, 8, 1])
  const half = Math.floor(pw / 2) - 2
  const corners = [[x0 + pw / 2 + 1, top + 0.5], [x0 + 1, top + 0.5], [x0 + 1, top + ph / 2 + 0.5], [x0 + pw / 2 + 1, top + ph / 2 + 0.5]]
  chart.names.forEach((name, i) => {
    if (name === '') return
    const text = clip(name, half)
    put(Math.floor(corners[i]![1]!), Math.round(corners[i]![0]! + (half - cells(text)) / 2), text, ST_BOLD)
  })
  // The axes: the names at the ends of the left (high over low) and at the bottom (low at the left, high at the right).
  if (chart.y[0] !== '') right(top + 1, x0 - 1, clip(chart.y[1] === '' ? chart.y[0] : chart.y[1], margin))
  if (chart.y[1] !== '') right(top + ph - 1, x0 - 1, clip(chart.y[0], margin))
  const bottom = top + ph + 1
  if (chart.x[0] !== '') put(bottom, x0, clip(chart.x[0], Math.floor(pw / 2) - 1))
  if (chart.x[1] !== '') right(bottom, x0 + pw, clip(chart.x[1], Math.floor(pw / 2) - 1))
  const names = chart.points.map(point => ({ ...point, text: clip(point.name, 16) }))
  const taken: { row: number; col: number; w: number }[] = []
  for (const point of names) {
    const x = x0 + point.x * pw
    const y = top + (1 - point.y) * ph
    shapes.push(['d', x, y, 4.5, 0])
    const w = cells(point.text)
    const home = Math.min(top + ph - 1, Math.max(top, Math.round(y - 0.5)))
    // The name goes to the right of its dot, else to the left, else a line down or up (and the same sides), where no other name is.
    const places = [home, home + 1, home - 1].flatMap(row => [[row, Math.round(x + 1.3)], [row, Math.round(x - 1.3 - w)]] as const)
    const free = places.find(([row, col]) => row >= top && row < top + ph && col >= x0 + 1 && col + w <= x0 + pw && !taken.some(t => t.row === row && col < t.col + t.w + 1 && t.col < col + w + 1))
    if (free === undefined) continue
    taken.push({ row: free[0], col: free[1], w })
    tag(free[0], free[1], point.text)
  }
  fit(bottom + 1)

  return finish()
}

// A flowchart: a fenced block whose info string is `mermaid` and whose first line is `flowchart` or `graph` (and a direction: TD, TB,
// LR, RL or BT; TB when left out), drawn as boxes and arrows. mermaid itself is not used: this reads the small part of its syntax below.
//
//   ```mermaid
//   flowchart LR
//   A[Start] --> B{Ready?}        A[box]  A(rounded)  A{diamond}  A((circle)); "quoted text" and <br> are read
//   B -->|yes| C(Go) --> D        a chain on a line; -->|label| puts a label on the arrow
//   B -.->|no| A                  arrows: -->  ---  -.->  -.-  ==>  ===   (solid, dotted, thick; with or without a head)
//   ```
//
// Anything else is not drawn: the block stays code, as written (subgraph, style, classDef, click, `&`, `-- text -->`, other shapes
// and arrows, an edge from a node to itself, other diagrams such as sankey-beta, more than 24 nodes or 40 arrows, a label of more
// than four lines, a chart that does not fit the card's width). The layout is plain layers: a node's layer is its longest path from a
// start (an arrow that closes a loop points back), the order in a layer is swept to cut crossings, and an arrow leaves a node's middle,
// runs along a track in the gap between layers and enters the next node's middle. The script draws the lines (CHART_JS), the words are
// characters of the card.
type BoxKind = 'rect' | 'round' | 'diamond' | 'circle'
type FlowShape = BoxKind | 'start' | 'end' | 'class' // start and end: the dot and the ringed dot of a state diagram, with no text; class: a class diagram's box
// What a class or entity diagram puts at the end of a relation (and a small text, `fromNote` and `toNote`, beside the line there): a hollow triangle (inheritance), a hollow or filled diamond, an open arrow.
type Mark = 'tri' | 'diamond' | 'diamondFill' | 'open' | 'one' | 'zeroOne' | 'many' | 'zeroMany' // the last four: an entity diagram's exactly one, zero or one, one or more, zero or more
type FlowEdge = { from: string; to: string; label: string; line: 'solid' | 'dotted' | 'thick'; arrow: boolean; mark?: Mark; tail?: Mark; fromNote?: string; toNote?: string }
// A class has its attributes and then its methods under its name.
// groups: a flowchart's `subgraph`s, each with the ids of the nodes in it.
type Flow = { dir: 'TB' | 'BT' | 'LR' | 'RL'; nodes: { id: string; label: string; shape: FlowShape; members?: [string[], string[]] }[]; edges: FlowEdge[]; groups?: { id: string; title: string; members: string[] }[] }
const FLOW_SHAPES: Record<string, [BoxKind, string]> = { '((': ['circle', '))'], '(': ['round', ')'], '[': ['rect', ']'], '{': ['diamond', '}'] }
const FLOW_ARROWS: Record<string, [FlowEdge['line'], boolean]> = {
  '-->': ['solid', true], '---': ['solid', false], '-.->': ['dotted', true], '-.-': ['dotted', false], '==>': ['thick', true], '===': ['thick', false],
}
const FLOW_WORDS = new Set(['subgraph', 'end', 'style', 'classDef', 'class', 'click', 'linkStyle', 'direction'])
const FLOW_MAX = { nodes: 24, edges: 40, lines: 4, room: 18, rows: 120, groups: 6, title: 30 }
// A text of a diagram: its `<br>` are line breaks.
const words = (text: string) => text.trim().replace(/<br\s*\/?>/gi, '\n').trim()

const parseFlow = (body: string[]): Flow | undefined => {
  const src = body.map(line => line.trim()).filter(line => line !== '' && !line.startsWith('%%'))
  const head = /^(?:flowchart|graph)(?:\s+(TD|TB|LR|RL|BT))?\s*;?$/i.exec(src[0] ?? '')
  if (head === null) return undefined
  const dir = (head[1] ?? 'TB').toUpperCase().replace('TD', 'TB') as Flow['dir']
  const nodes = new Map<string, Flow['nodes'][number]>()
  const edges: FlowEdge[] = []
  const groups: NonNullable<Flow['groups']> = []
  let current: number | undefined // the subgraph being read
  const owner = new Map<string, number>()

  // A node at the start of `s` (and its shape and text when it has them); gives its id and what follows.
  const readNode = (s: string): [string, string] | undefined => {
    const m = /^[\p{L}\p{N}_]+/u.exec(s)
    if (m === null || FLOW_WORDS.has(m[0])) return undefined
    const id = m[0]
    let rest = s.slice(id.length)
    let shape: FlowShape | undefined
    let label = ''
    const open = /^(?:\(\(|\(|\[|\{)/.exec(rest)
    if (open !== null) {
      const [kind, close] = FLOW_SHAPES[open[0]]!
      rest = rest.slice(open[0].length)
      const quoted = rest.startsWith('"')
      const end = quoted ? rest.indexOf('"', 1) : rest.indexOf(close)
      if (end < 0) return undefined
      label = words(rest.slice(quoted ? 1 : 0, end))
      rest = rest.slice(quoted ? end + 1 : end)
      if (!rest.startsWith(close) || label === '') return undefined
      rest = rest.slice(close.length)
      // [[x]] [(x)] ([x]) {{x}} [/x/] and the like are shapes this does not draw.
      if (!quoted && /^[[({/\\]/.test(label)) return undefined
      shape = kind
    }
    const known = nodes.get(id)
    if (known === undefined) nodes.set(id, { id, label: shape === undefined ? id : label, shape: shape ?? 'rect' })
    else if (shape !== undefined) Object.assign(known, { label, shape })
    // A node named in a subgraph is in it (in one only).
    if (current !== undefined) {
      const had = owner.get(id)
      if (had !== undefined && had !== current) return undefined
      if (had === undefined) {
        owner.set(id, current)
        groups[current]!.members.push(id)
      }
    }

    return [id, rest]
  }

  for (const line of src.slice(1)) {
    for (const statement of line.split(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/)) {
      const word = statement.trim()
      const sub = /^subgraph\s+(.+)$/i.exec(word)
      if (sub !== null) {
        // `subgraph id [title]`, or a title that is its own id; not one in another, not a direction.
        if (current !== undefined || groups.length >= FLOW_MAX.groups) return undefined
        const named = /^([\p{L}\p{N}_]+)\s*\[(.+)\]$/u.exec(sub[1]!.trim())
        const title = words(named === null ? sub[1]! : named[2]!.trim().replace(/^"(.*)"$/s, '$1'))
        if (title === '' || title.includes('\n') || cells(title) > FLOW_MAX.title) return undefined
        groups.push({ id: named?.[1] ?? (/^[\p{L}\p{N}_]+$/u.test(title) ? title : ''), title, members: [] })
        current = groups.length - 1
        continue
      }
      if (/^end$/i.test(word)) {
        if (current === undefined) return undefined
        current = undefined
        continue
      }
      let at = readNode(word)
      if (at === undefined) return undefined
      let rest = at[1].trim()
      while (rest !== '') {
        const arrow = /^(?:-->|---|-\.->|-\.-|==>|===)/.exec(rest)
        if (arrow === null) return undefined
        rest = rest.slice(arrow[0].length).trimStart()
        let label = ''
        if (rest.startsWith('|')) {
          const end = rest.indexOf('|', 1)
          if (end < 0) return undefined
          label = words(rest.slice(1, end).trim().replace(/^"(.*)"$/s, '$1'))
          if (label === '') return undefined
          rest = rest.slice(end + 1).trimStart()
        }
        const next = readNode(rest)
        if (next === undefined || next[0] === at[0]) return undefined
        const [lineStyle, hasHead] = FLOW_ARROWS[arrow[0]]!
        const edge = { from: at[0], to: next[0], label, line: lineStyle, arrow: hasHead }
        if (!edges.some(e => JSON.stringify(e) === JSON.stringify(edge))) edges.push(edge)
        at = next
        rest = next[1].trim()
      }
    }
  }
  if (nodes.size === 0 || nodes.size > FLOW_MAX.nodes || edges.length > FLOW_MAX.edges) return undefined
  // A subgraph is closed, has a node, and is not the name of a node (an arrow to a subgraph is not drawn).
  if (current !== undefined || groups.some(g => g.members.length === 0 || (g.id !== '' && nodes.has(g.id)))) return undefined

  return { dir, nodes: [...nodes.values()], edges, ...(groups.length === 0 ? {} : { groups }) }
}

// A label cut into lines of at most `room` cells: at its own line breaks, at spaces, and inside a word that is longer.
const wrapLabel = (label: string, room: number) =>
  label.split('\n').flatMap(paragraph => {
    const out: string[] = []
    let cur = ''
    for (const word of paragraph.split(/\s+/).filter(w => w !== '')) {
      let rest = word
      while (cells(rest) > room) {
        let head = ''
        for (const ch of Array.from(rest)) {
          if (cells(head + ch) > room) break
          head += ch
        }
        if (cur !== '') out.push(cur)
        out.push(head)
        cur = ''
        rest = rest.slice(head.length)
      }
      if (rest === '') continue
      if (cur === '') cur = rest
      else if (cells(`${cur} ${rest}`) <= room) cur += ` ${rest}`
      else {
        out.push(cur)
        cur = rest
      }
    }
    if (cur !== '' || out.length === 0) out.push(cur)

    return out
  })

// A small filled triangle at the end of a line, which stops at its base.
const arrowHead = (shapes: Shape[], line: number[][], color: number) => {
  const tip = line.at(-1)!
  const from = line.at(-2)!
  const dx = Math.sign(tip[0]! - from[0]!)
  const dy = Math.sign(tip[1]! - from[1]!)
  const len = dx !== 0 ? 0.9 : 0.55
  line[line.length - 1] = [tip[0]! - dx * len, tip[1]! - dy * len]
  shapes.push(['f', dx !== 0
    ? [tip, [tip[0]! - dx * len, tip[1]! - 0.28], [tip[0]! - dx * len, tip[1]! + 0.28]]
    : [tip, [tip[0]! - 0.45, tip[1]! - dy * len], [tip[0]! + 0.45, tip[1]! - dy * len]], color])
}

// A mark at the end of a line (the line stops at its base): the shapes are sized in pixels, so that they look alike along a row and down a column.
const mark = (shapes: Shape[], line: number[][], kind: Mark, color: number) => {
  const tip = line.at(-1)!
  const from = line.at(-2)!
  const dx = Math.sign(tip[0]! - from[0]!)
  const dy = Math.sign(tip[1]! - from[1]!)
  // The point `a` pixels back from the tip and `b` aside.
  const at = (a: number, b: number) => (dx !== 0 ? [tip[0]! - (dx * a) / 9.6, tip[1]! + b / 19] : [tip[0]! + b / 9.6, tip[1]! - (dy * a) / 19])
  if (kind === 'open') {
    shapes.push(['p', [at(11, -5.5), tip, at(11, 5.5)], color, 1.3])

    return
  }
  if (kind === 'one' || kind === 'zeroOne' || kind === 'many' || kind === 'zeroMany') {
    const bar = (a: number) => shapes.push(['l', ...at(a, -6), ...at(a, 6), color, 1.3])
    const crow = kind === 'many' || kind === 'zeroMany'
    const far = kind === 'one' ? 10 : kind === 'zeroOne' ? 18 : kind === 'many' ? 18 : 26
    if (crow) shapes.push(['l', ...at(0, -7), ...at(14, 0), color, 1.3], ['l', ...at(0, 7), ...at(14, 0), color, 1.3], ['l', ...at(0, 0), ...at(14, 0), color, 1.3])
    if (kind === 'one') bar(5)
    if (kind === 'one' || kind === 'many' || kind === 'zeroOne') bar(kind === 'zeroOne' ? 5 : kind === 'one' ? 10 : 18)
    if (kind === 'zeroOne' || kind === 'zeroMany') {
      const ring = Array.from({ length: 17 }, (_, i) => at((kind === 'zeroOne' ? 14 : 22) + 4 * Math.cos((i * Math.PI) / 8), 4 * Math.sin((i * Math.PI) / 8)))
      shapes.push(['f', ring, 10], ['p', ring, color, 1.3])
    }
    line[line.length - 1] = at(far, 0)

    return
  }
  const outline = kind === 'tri' ? [tip, at(15, -7), at(15, 7), tip] : [tip, at(10, -6), at(20, 0), at(10, 6), tip]
  line[line.length - 1] = at(kind === 'tri' ? 15 : 20, 0)
  shapes.push(['f', outline, kind === 'diamondFill' ? color : 10], ['p', outline, color, 1.3])
}

// A line along points: solid, thick, or dotted (many short strokes).
const stroke = (shapes: Shape[], line: number[][], style: FlowEdge['line'], color: number) => {
  const width = style === 'thick' ? 2.6 : 1.3
  if (style !== 'dotted') {
    shapes.push(['p', line, color, width])

    return
  }
  line.slice(1).forEach(([x2, y2], i) => {
    const [x1, y1] = line[i]!
    const length = Math.hypot(x2! - x1!, y2! - y1!)
    const unit = y1 === y2 ? 0.6 : 0.3
    for (let s = 0; s < length; s += 2 * unit) {
      const f = (v: number) => v / length
      shapes.push(['l', x1! + (x2! - x1!) * f(s), y1! + (y2! - y1!) * f(s), x1! + (x2! - x1!) * f(Math.min(s + unit, length)), y1! + (y2! - y1!) * f(Math.min(s + unit, length)), color, width])
    }
  })
}

// The outline of a box of `w` by `h` cells at (bx, by): a line through the middle of the cells along its edge.
const boxShape = (shape: BoxKind, bx: number, by: number, w: number, h: number): number[][] => {
  const l = bx + 0.5
  const r = bx + w - 0.5
  const t = by + 0.5
  const b = by + h - 0.5
  const cx = (l + r) / 2
  const cy = (t + b) / 2
  if (shape === 'diamond') return [[cx, t], [r, cy], [cx, b], [l, cy], [cx, t]]
  if (shape === 'circle') return Array.from({ length: 33 }, (_, s) => [cx + ((r - l) / 2) * Math.cos((s * Math.PI) / 16), cy + ((b - t) / 2) * Math.sin((s * Math.PI) / 16)])
  if (shape === 'round') {
    const corner = (px: number, py: number, from: number) =>
      Array.from({ length: 5 }, (_, s) => [px + Math.cos(((from + 22.5 * s) * Math.PI) / 180), py + 0.5 * Math.sin(((from + 22.5 * s) * Math.PI) / 180)])
    const out = [...corner(r - 1, t + 0.5, -90), ...corner(r - 1, b - 0.5, 0), ...corner(l + 1, b - 0.5, 90), ...corner(l + 1, t + 0.5, 180)]

    return [...out, out[0]!]
  }

  return [[l, t], [r, t], [r, b], [l, b], [l, t]]
}

// A state diagram: a fenced block whose first line is `stateDiagram` or `stateDiagram-v2`, drawn as the flowchart is (the same layers,
// boxes and arrows; a state is a rounded box, the start a dot and the end a ringed dot).
//
//   ```mermaid
//   stateDiagram-v2
//   direction LR                    TB (the default), TD, LR, RL or BT
//   [*] --> Idle                    [*] on the left is the start, on the right the end
//   Idle --> Running : start        a label on the arrow
//   Running --> [*]
//   state "Waiting for input" as Wait         a state with a longer name than its id
//   Wait : a text of its own        (one line of text for a state)
//   ```
//
// Anything else is not drawn: the block stays code, as written (a state with states in it, `<<fork>>`, `<<choice>>` and `<<join>>`, `--`
// for states side by side, `note`, `style`, `classDef`, `class`, `click`, `hide`, `scale`, a state's text on two lines, a transition from
// a state to itself, a label of more than four lines, more than 24 states or 40 transitions, a diagram wider than the card).
const STATE_WORDS = new Set([...FLOW_WORDS, 'state', 'note', 'hide', 'scale'])

const parseState = (body: string[]): Flow | undefined => {
  const src = body.map(line => line.trim()).filter(line => line !== '' && !line.startsWith('%%'))
  if (!/^stateDiagram(?:-v2)?$/i.test(src[0] ?? '')) return undefined
  let dir: Flow['dir'] = 'TB'
  const nodes = new Map<string, Flow['nodes'][number]>()
  const edges: FlowEdge[] = []
  const texts = new Set<string>()
  const ID = '([\\p{L}\\p{N}_]+)'
  const node = (id: string, role: 'from' | 'to' | 'is') => {
    const key = id === '[*]' ? (role === 'from' ? '[*]start' : '[*]end') : id
    if (!nodes.has(key)) nodes.set(key, { id: key, label: id === '[*]' ? '' : id, shape: id === '[*]' ? (role === 'from' ? 'start' : 'end') : 'round' })

    return key
  }
  for (const s of src.slice(1)) {
    let m: RegExpExecArray | null
    if ((m = /^direction\s+(TB|TD|LR|RL|BT)$/i.exec(s)) !== null) dir = m[1]!.toUpperCase().replace('TD', 'TB') as Flow['dir']
    else if ((m = new RegExp(`^(\\[\\*\\]|${ID})\\s*-->\\s*(\\[\\*\\]|${ID})(?:\\s*:\\s*(.+))?$`, 'u').exec(s)) !== null) {
      const from = node(m[1]!, 'from')
      const to = node(m[3]!, 'to')
      const label = words(m[5] ?? '')
      if (from === to || (m[5] !== undefined && label === '')) return undefined
      const edge: FlowEdge = { from, to, label, line: 'solid', arrow: true }
      if (!edges.some(e => JSON.stringify(e) === JSON.stringify(edge))) edges.push(edge)
    } else if ((m = new RegExp(`^state\\s+"([^"]+)"\\s+as\\s+${ID}$`, 'u').exec(s)) !== null) {
      const id = node(m[2]!, 'is')
      if (texts.has(id)) return undefined
      texts.add(id)
      nodes.get(id)!.label = words(m[1]!)
    } else if ((m = new RegExp(`^${ID}\\s*:\\s*(.+)$`, 'u').exec(s)) !== null) {
      const id = node(m[1]!, 'is')
      if (texts.has(id)) return undefined
      texts.add(id)
      nodes.get(id)!.label = words(m[2]!)
    } else if ((m = new RegExp(`^${ID}$`, 'u').exec(s)) !== null) node(m[1]!, 'is')
    else return undefined
    if ([...nodes.values()].some(n => STATE_WORDS.has(n.id))) return undefined
  }
  if (edges.length === 0 || nodes.size > FLOW_MAX.nodes || edges.length > FLOW_MAX.edges) return undefined

  return { dir, nodes: [...nodes.values()], edges }
}

// A class diagram: a fenced block whose first line is `classDiagram`, drawn as the flowchart is (the same layers, boxes and arrows): a
// box for each class (its name, then its attributes, then its methods, as written) and a line for each relation.
//
//   ```mermaid
//   classDiagram
//   direction LR                       TB (the default), TD, LR, RL or BT
//   class Animal {                     a class with its members; `class Duck` alone is a box with its name
//     +String name                     a member with a ( is a method, one without an attribute
//     +eat() void
//   }
//   Animal : +int age                  a member written on a line of its own
//   Animal <|-- Duck : extends         relations, with spaces around them, and a label
//   Customer "1" --> "*" Order         a number ("1", "0..1", "*") at an end, a small text beside the line there
//   ```
//
// Relations: `<|--` `--|>` inheritance (a hollow triangle), `*--` `--*` composition (a filled diamond), `o--` `--o` aggregation (a hollow
// diamond), `<--` `-->` association (an open arrow), `--` a link; with `..` instead of `--`, dotted (`<|..` realization, `..>` dependency). The
// class written first is drawn above the one written second, as mermaid does.
//
// Anything else is not drawn: the block stays code, as written (a class written with `~` for a generic, `<<interface>>` and the like,
// `namespace`, `note`, `link`, `click`, `callback`, `style`, `classDef`, `cssClass`, `:::`, a number of more than 8 cells at an end of a relation, other
// relations such as `()--`, a relation with no spaces round it, a class related to itself, a member of more than 40 cells, a class of more
// than 12 members, more than 24 classes or 40 relations, a diagram wider than the card).
const CLASS_ENDS: Record<string, Mark> = { '<|': 'tri', '|>': 'tri', '*': 'diamondFill', o: 'diamond', '<': 'open', '>': 'open' }
const CLASS_MAX = { members: 12, cells: 40, note: 8 }

const parseClasses = (body: string[]): Flow | undefined => {
  const src = body.map(line => line.trim()).filter(line => line !== '' && !line.startsWith('%%'))
  if (!/^classDiagram(?:-v2)?$/i.test(src[0] ?? '')) return undefined
  let dir: Flow['dir'] = 'TB'
  const nodes = new Map<string, Flow['nodes'][number]>()
  const edges: FlowEdge[] = []
  const ID = '([\\p{L}\\p{N}_]+)'
  const klass = (id: string) => {
    if (!nodes.has(id)) nodes.set(id, { id, label: id, shape: 'class', members: [[], []] })

    return nodes.get(id)!
  }
  const member = (id: string, text: string) => {
    const t = text.trim()
    if (t === '' || t.startsWith('<<') || t.includes('~', 1) || t.startsWith('}') || cells(t) > CLASS_MAX.cells) return false
    const [attrs, methods] = klass(id).members!
    ;(t.includes('(') ? methods : attrs).push(t)

    return attrs.length + methods.length <= CLASS_MAX.members
  }
  const relation = new RegExp(`^${ID}(?:\\s+"([^"]+)")?\\s+(<\\||\\*|o|<)?(--|\\.\\.)(\\|>|\\*|o|>)?(?:\\s+"([^"]+)")?\\s+${ID}(?:\\s*:\\s*(.+))?$`, 'u')
  let open: string | undefined
  for (const s of src.slice(1)) {
    let m: RegExpExecArray | null
    if (open !== undefined) {
      if (s === '}') open = undefined
      else if (!member(open, s)) return undefined
    } else if ((m = /^direction\s+(TB|TD|LR|RL|BT)$/i.exec(s)) !== null) dir = m[1]!.toUpperCase().replace('TD', 'TB') as Flow['dir']
    else if ((m = new RegExp(`^class\\s+${ID}(\\s*\\{)?$`, 'u').exec(s)) !== null) {
      klass(m[1]!)
      if (m[2] !== undefined) open = m[1]!
    } else if ((m = relation.exec(s)) !== null) {
      const [, from, fromNote, left, line, right, toNote, to, text] = m
      const label = words(text ?? '')
      if (from === to || (text !== undefined && label === '') || [fromNote, toNote].some(note => note !== undefined && (cells(note) > CLASS_MAX.note || note.trim() === ''))) return undefined
      klass(from!)
      klass(to!)
      const edge: FlowEdge = { from: from!, to: to!, label, line: line === '--' ? 'solid' : 'dotted', arrow: false }
      if (left !== undefined) edge.tail = CLASS_ENDS[left]!
      if (right !== undefined) edge.mark = CLASS_ENDS[right]!
      if (fromNote !== undefined) edge.fromNote = fromNote.trim()
      if (toNote !== undefined) edge.toNote = toNote.trim()
      if (!edges.some(e => JSON.stringify(e) === JSON.stringify(edge))) edges.push(edge)
    } else if ((m = new RegExp(`^${ID}\\s*:\\s*(.+)$`, 'u').exec(s)) !== null) {
      if (!member(m[1]!, m[2]!)) return undefined
    } else return undefined
  }
  if (open !== undefined || nodes.size === 0 || nodes.size > FLOW_MAX.nodes || edges.length > FLOW_MAX.edges) return undefined
  if ([...nodes.values()].some(n => FLOW_WORDS.has(n.id) || n.id === 'namespace' || n.id === 'note' || n.id === 'class' || cells(n.id) > CLASS_MAX.cells)) return undefined

  return { dir, nodes: [...nodes.values()], edges }
}

// An entity diagram: a fenced block whose first line is `erDiagram`, drawn as the class diagram is (the same layers and boxes): a box for
// each entity (its name, then its attributes) and a line for each relation, with a mark at each end for how many.
//
//   ```mermaid
//   erDiagram
//   direction LR                         TB (the default), TD, LR, RL or BT
//   CUSTOMER ||--o{ ORDER : places       a relation, with spaces round it, and its label (a word or "words")
//   CUSTOMER {                           an entity with attributes: a type, a name, PK FK UK, a "comment"
//     string name PK
//     string email UK "the login"
//   }
//   ```
//
// The ends: `||` exactly one, `|o` and `o|` zero or one, `}|` and `|{` one or more, `}o` and `o{` zero or more (the left end's mark is
// read as written: `}o` and `}|` and `|o` and `||`; the right end's: `o{` and `|{` and `o|` and `||`); `--` a line, `..` a dotted one. The
// entity written first is drawn above the one written second.
//
// Anything else is not drawn: the block stays code, as written (an alias `p[Person]`, a name in quotes, the words `one or more` and the
// like in place of marks, a relation with no label or with no spaces round it, a relation of an entity to itself, `style`, `classDef`,
// `class`, a key other than PK, FK, UK, a comment not in quotes, an attribute of more than 40 cells, an entity of more than 12 attributes,
// more than 24 entities or 40 relations, a diagram wider than the card).
const ER_LEFT: Record<string, Mark> = { '||': 'one', '|o': 'zeroOne', '}o': 'zeroMany', '}|': 'many' }
const ER_RIGHT: Record<string, Mark> = { '||': 'one', 'o|': 'zeroOne', 'o{': 'zeroMany', '|{': 'many' }

const parseEr = (body: string[]): Flow | undefined => {
  const src = body.map(line => line.trim()).filter(line => line !== '' && !line.startsWith('%%'))
  if (!/^erDiagram$/i.test(src[0] ?? '')) return undefined
  let dir: Flow['dir'] = 'TB'
  const nodes = new Map<string, Flow['nodes'][number]>()
  const edges: FlowEdge[] = []
  const ID = '([\\p{L}\\p{N}_-]+)'
  const entity = (id: string) => {
    if (!nodes.has(id)) nodes.set(id, { id, label: id, shape: 'class', members: [[], []] })

    return nodes.get(id)!
  }
  const attribute = /^(\S+)\s+(\S+)((?:\s+(?:PK|FK|UK)(?:\s*,\s*(?:PK|FK|UK))*)?)(?:\s+"([^"]*)")?$/
  const rows = new Map<string, string[][]>()
  const relation = new RegExp(`^${ID}\\s+(\\|\\||\\|o|\\}o|\\}\\|)(--|\\.\\.)(\\|\\||o\\||o\\{|\\|\\{)\\s+${ID}\\s*:\\s*(.+)$`, 'u')
  let open: string | undefined
  for (const s of src.slice(1)) {
    let m: RegExpExecArray | null
    if (open !== undefined) {
      if (s === '}') {
        open = undefined
        continue
      }
      const a = attribute.exec(s)
      const list = rows.get(open)!
      if (a === null || list.length >= CLASS_MAX.members) return undefined
      list.push([a[1]!, a[2]!, a[3]!.trim().replace(/\s+/g, ''), a[4] === undefined ? '' : `"${a[4]}"`])
    } else if ((m = /^direction\s+(TB|TD|LR|RL|BT)$/i.exec(s)) !== null) dir = m[1]!.toUpperCase().replace('TD', 'TB') as Flow['dir']
    else if ((m = relation.exec(s)) !== null) {
      const [, from, left, line, right, to, text] = m
      const label = words(text!.trim().replace(/^"(.*)"$/s, '$1'))
      if (from === to || label === '') return undefined
      entity(from!)
      entity(to!)
      const edge: FlowEdge = { from: from!, to: to!, label, line: line === '--' ? 'solid' : 'dotted', arrow: false, tail: ER_LEFT[left!]!, mark: ER_RIGHT[right!]! }
      if (!edges.some(e => JSON.stringify(e) === JSON.stringify(edge))) edges.push(edge)
    } else if ((m = new RegExp(`^${ID}\\s*\\{$`, 'u').exec(s)) !== null) {
      entity(m[1]!)
      if (rows.has(m[1]!)) return undefined
      rows.set(m[1]!, [])
      open = m[1]!
    } else if ((m = new RegExp(`^${ID}$`, 'u').exec(s)) !== null) entity(m[1]!)
    else return undefined
  }
  if (open !== undefined || nodes.size === 0 || nodes.size > FLOW_MAX.nodes || edges.length > FLOW_MAX.edges) return undefined
  // An attribute is a line of its columns, each as wide as the widest in its entity.
  for (const [id, list] of rows) {
    const widths = [0, 1, 2].map(c => Math.max(0, ...list.map(r => cells(r[c]!))))
    nodes.get(id)!.members![0] = list.map(r => [0, 1, 2].map(c => r[c]! + ' '.repeat(widths[c]! - cells(r[c]!))).join(' ').trimEnd() + (r[3] === '' ? '' : ' ' + r[3]))
  }
  if ([...nodes.values()].some(n => n.members![0].some(row => cells(row) > CLASS_MAX.cells) || cells(n.id) > CLASS_MAX.cells)) return undefined

  return { dir, nodes: [...nodes.values()], edges }
}

// The width of a box for text of `tw` cells over `lines` lines: a diamond and a circle are wider than their text so that the text sits
// inside the slanted or curved lines.
const boxWidth = (shape: BoxKind, tw: number, lines: number) => {
  const half = (lines + 1) / 2
  const d = lines / 2 - 0.1

  return shape === 'diamond' ? Math.ceil((tw + 1) / (1 - d / half)) + 1 : shape === 'circle' ? Math.ceil((tw + 1.5) / Math.sqrt(1 - (d / half) ** 2)) + 1 : tw + 4
}

// An item of the layout: a node (the first ones, as the block lists them) or the point where a long arrow passes a layer. Its box is
// `w` by `h` cells, `b` its place across the layers.
type FlowItem = { text: string[]; shape: FlowShape; w: number; h: number; layer: number; b: number; cut?: number[] } // cut: the lines of a class box, under its text line k

// The lines of the card for a flowchart (see `Flow`), or undefined when it is not one this draws or does not fit the card.
const cardFlow = (body: string[]): Card['lines'] | undefined => {
  const flow = parseFlow(body)

  return flow === undefined ? undefined : drawFlow(flow)
}

// The layout and the drawing of a `Flow`, which a state diagram is turned into as well; undefined when it does not fit the card.
const drawFlow = (flow: Flow): Card['lines'] | undefined => {
  const horiz = flow.dir === 'LR' || flow.dir === 'RL'
  const n = flow.nodes.length
  const index = new Map(flow.nodes.map((node, i) => [node.id, i]))
  // Subgraphs: a frame round their nodes, with room for it. Not with the direction BT (its title would be at the wrong end).
  const groups = flow.groups ?? []
  if (groups.length > 0 && flow.dir === 'BT') return undefined
  const grouped = groups.length > 0
  const groupOf = (i: number) => (i < n ? groups.findIndex(g => g.members.includes(flow.nodes[i]!.id)) : -1)

  // The boxes. A diamond and a circle are wider than their text so that the text sits inside the slanted or curved lines.
  const items: FlowItem[] = []
  for (const node of flow.nodes) {
    if (node.shape === 'start' || node.shape === 'end') {
      items.push({ text: [], shape: node.shape, w: node.shape === 'start' ? 2 : 6, h: node.shape === 'start' ? 1 : 3, layer: 0, b: 0 })
      continue
    }
    if (node.shape === 'class') {
      const [attrs, methods] = node.members!
      const text = [node.label, ...attrs, ...methods]
      const w = Math.max(...text.map(cells)) + 4
      const cut = [...(text.length > 1 ? [1] : []), ...(attrs.length > 0 && methods.length > 0 ? [1 + attrs.length] : [])]
      items.push({ text, shape: 'class', w: horiz ? w : w + (w % 2), h: text.length + 2, layer: 0, b: 0, cut })
      continue
    }
    const text = wrapLabel(node.label, horiz ? FLOW_MAX.room - 6 : FLOW_MAX.room)
    if (text.length > FLOW_MAX.lines) return undefined
    const w = boxWidth(node.shape, Math.max(1, ...text.map(cells)), text.length)
    const h = text.length + 2
    // A column chart's boxes and lines sit on whole cells, so that two lines meet without a step: every width is even.
    items.push({ text, shape: node.shape, w: horiz ? w : w + (w % 2), h, layer: 0, b: 0 })
  }

  // Layers: an arrow that closes a loop (found by a walk from the first node on) is turned round for the layout; a node's layer is the
  // longest way to it.
  const raw = flow.edges.map(e => ({ ...e, u: index.get(e.from)!, v: index.get(e.to)! }))
  const seen: number[] = Array(n).fill(0)
  const back = new Set<number>()
  const walk = (u: number) => {
    seen[u] = 1
    raw.forEach((e, k) => {
      if (e.u !== u) return
      if (seen[e.v] === 1) back.add(k)
      else if (seen[e.v] === 0) walk(e.v)
    })
    seen[u] = 2
  }
  for (let i = 0; i < n; i++) if (seen[i] === 0) walk(i)
  const le = raw.map((e, k) => (back.has(k) ? { ...e, u: e.v, v: e.u, rev: true } : { ...e, rev: false }))
  const rank: number[] = Array(n).fill(-1)
  const depth = (v: number): number => (rank[v]! >= 0 ? rank[v]! : (rank[v] = Math.max(0, ...le.filter(e => e.v === v).map(e => depth(e.u) + 1))))
  for (let i = 0; i < n; i++) items[i]!.layer = depth(i)
  // An arrow over several layers has a point in each layer it passes, so that nothing else is placed on its line.
  const chains = le.map(e => {
    const chain = [e.u]
    for (let r = rank[e.u]! + 1; r < rank[e.v]!; r++) chain.push(items.push({ text: [], shape: 'rect', w: horiz ? 1 : 2, h: 1, layer: r, b: 0 }) - 1)
    chain.push(e.v)

    return chain
  })
  const units = chains.flatMap((chain, k) => chain.slice(1).map((q, j) => ({ p: chain[j]!, q, k })))
  const last = Math.max(...items.map(it => it.layer))
  const layers = Array.from({ length: last + 1 }, (_, r) => items.flatMap((it, i) => (it.layer === r ? [i] : [])))
  const above = (i: number) => units.filter(x => x.q === i).map(x => x.p)
  const below = (i: number) => units.filter(x => x.p === i).map(x => x.q)

  // The order in a layer: each item moves toward the middle of its neighbours in the layer before (then after), a few times over.
  const pos = new Map<number, number>()
  const sweep = (r: number, neighbours: (i: number) => number[]) => {
    layers.forEach(l => l.forEach((i, k) => pos.set(i, k)))
    layers[r] = layers[r]!
      .map(i => {
        const ns = neighbours(i)

        return [i, ns.length === 0 ? pos.get(i)! : ns.reduce((sum, x) => sum + pos.get(x)!, 0) / ns.length] as const
      })
      .sort((x, y) => x[1] - y[1])
      .map(x => x[0])
  }
  for (let round = 0; round < 4; round++) {
    for (let r = 1; r <= last; r++) sweep(r, above)
    for (let r = last - 1; r >= 0; r--) sweep(r, below)
  }
  // The nodes of a subgraph side by side in a layer, where its first one is.
  if (grouped) {
    layers.forEach((l, r) => {
      const done = new Set<number>()
      layers[r] = l.flatMap(i => {
        const g = groupOf(i)
        if (g < 0) return [i]
        if (done.has(g)) return []
        done.add(g)

        return l.filter(j => groupOf(j) === g)
      })
    })
  }

  // Places across the layers: packed, each layer centred, then each item pulled toward the middle of its neighbours without touching.
  const across = (i: number) => (horiz ? items[i]!.h : items[i]!.w)
  const along = (i: number) => (horiz ? items[i]!.w : items[i]!.h)
  const apart = grouped ? (horiz ? 4 : 5) : horiz ? 1 : 3 // a subgraph's frame takes 2 beside its nodes
  const mid = (i: number) => (horiz ? items[i]!.b + Math.floor(items[i]!.h / 2) + 0.5 : items[i]!.b + items[i]!.w / 2)
  const extent = (l: number[]) => l.reduce((sum, i) => sum + across(i) + apart, -apart)
  const widest = Math.max(...layers.map(extent))
  for (const l of layers) {
    let at = Math.floor((widest - extent(l)) / 2)
    for (const i of l) {
      items[i]!.b = at
      at += across(i) + apart
    }
  }
  const settle = (r: number, neighbours: (i: number) => number[]) => {
    const l = layers[r]!
    const want = l.map(i => {
      const ns = neighbours(i)

      return ns.length === 0 ? items[i]!.b : ns.reduce((sum, x) => sum + mid(x), 0) / ns.length - across(i) / 2
    })
    l.forEach((i, k) => {
      const before = k === 0 ? -Infinity : items[l[k - 1]!]!.b + across(l[k - 1]!) + apart
      items[i]!.b = Math.round(Math.max(want[k]!, before))
    })
    for (let k = l.length - 2; k >= 0; k--) items[l[k]!]!.b = Math.min(items[l[k]!]!.b, items[l[k + 1]!]!.b - apart - across(l[k]!))
  }
  for (let round = 0; round < 3; round++) {
    for (let r = 1; r <= last; r++) settle(r, above)
    for (let r = last - 1; r >= 0; r--) settle(r, below)
  }
  const low = Math.min(...items.map(it => it.b))
  for (const it of items) it.b -= low - (grouped ? 2 : 0)
  const spread = Math.max(...items.map((it, i) => it.b + across(i)))
  // A frame: 2 rows (its line and its title) above what is in it and 1 below, 2 cells beside it; in a gap between layers, the line of the
  // frame that ends, the tracks of the arrows, the labels, then the lines of the frame that begins.
  // Only where a frame ends (after the layer it ends at) or begins (before the one it begins at).
  const firstLayer = groups.map(g => Math.min(...g.members.map(id => items[index.get(id)!]!.layer)))
  const lastLayer = groups.map(g => Math.max(...g.members.map(id => items[index.get(id)!]!.layer)))
  const gapStart = (r: number) => (lastLayer.includes(r) ? (horiz ? 2 : 1) : 0)
  const gapEnd = (r: number) => (firstLayer.includes(r + 1) ? 2 : 0)

  // Along the layers: a band for each layer and, between two, a gap with a track for each item whose arrows turn there (those of one
  // item share it) and, when an arrow has a label, room for it: a row in a column chart, as wide as the label in a row chart.
  const band = layers.map(l => Math.max(1, ...l.filter(i => i < n).map(along)))
  const pad = le.some(e => e.mark !== undefined || e.tail !== undefined) ? 3 : 0 // a class diagram's marks take room at both ends of a gap
  const noteOf = (k: number, atStart: boolean) => ((atStart === !le[k]!.rev ? le[k]!.fromNote : le[k]!.toNote) ?? '') // the small text at the layout's start or end of an arrow
  const labelOf = (x: { q: number; k: number }) => (x.q === chains[x.k]!.at(-1) ? clip(le[x.k]!.label.replace(/\n/g, ' '), 24) : '')
  const start: number[] = []
  const tops: number[] = []
  const size: number[] = []
  const tracks: Map<number, number>[] = []
  let a = firstLayer.includes(0) ? 2 : 0
  layers.forEach((l, r) => {
    start[r] = a
    a += band[r]!
    tops[r] = a
    if (r === last) return
    const us = units.filter(x => items[x.p]!.layer === r)
    const turns = new Map<number, number>()
    for (const p of l) if (us.some(x => x.p === p && mid(x.p) !== mid(x.q))) turns.set(p, turns.size)
    tracks[r] = turns
    // Labels on one row (arrows into one place) go side by side, a space between.
    const byRow = new Map<number, number[]>()
    for (const x of us) if (labelOf(x) !== '') byRow.set(mid(x.q), [...(byRow.get(mid(x.q)) ?? []), cells(labelOf(x))])
    const labels = [...byRow.values()]
    const room = Math.max(0, ...labels.map(ws => ws.reduce((sum, w) => sum + w + 1, -1)))
    // The small texts at the ends of arrows leaving and entering this gap: side by side in a column chart's gap, in a row above the line in a row chart's.
    const noteWidth = Math.max(0, ...us.map(x => (x.p === chains[x.k]![0] ? cells(noteOf(x.k, true)) : 0) + (x.q === chains[x.k]!.at(-1) ? cells(noteOf(x.k, false)) : 0)))
    size[r] = horiz
      ? Math.max(labels.length > 0 ? turns.size + room + 3 + 2 * pad : Math.max(4, turns.size + 3) + 2 * pad, noteWidth > 0 ? noteWidth + 3 : 0)
      : Math.max(2, turns.size + 1) + (labels.length > 0 ? 1 : 0) + (noteWidth > 0 ? 1 : 0) + (pad > 0 ? 1 : 0)
    size[r] = size[r]! + gapStart(r) + gapEnd(r)
    a += size[r]!
  })
  let W = horiz ? a : spread
  let H = horiz ? spread : a

  // Everything in cells, then turned for RL and BT.
  const top = 1
  const xy = (p: number, q: number) => (horiz ? [p, q] : [q, p]) as [number, number]
  const fx = (x: number) => (flow.dir === 'RL' ? W - x : x)
  const fy = (y: number) => (flow.dir === 'BT' ? H - y : y) + top
  const put2 = ([x, y]: [number, number]) => [fx(x), fy(y)]
  const where = (i: number) => start[items[i]!.layer]! + Math.floor((band[items[i]!.layer]! - along(i)) / 2)
  // The frames of subgraphs, in cells (along the layers, across them): what is in them, and their pads, and at least as wide as the title.
  // A frame that would take in a node that is not in it, or another frame, is not drawn: the block stays code.
  const frames = groups.map((g, gi) => {
    const ids = g.members.map(id => index.get(id)!)
    const A0 = Math.min(...ids.map(where)) - 2
    const C0 = Math.min(...ids.map(i => items[i]!.b)) - 2
    let A1 = Math.max(...ids.map(i => where(i) + along(i))) + (horiz ? 2 : 1)
    let C1 = Math.max(...ids.map(i => items[i]!.b + across(i))) + (horiz ? 1 : 2)
    if (horiz) A1 = Math.max(A1, A0 + cells(g.title) + 2)
    else C1 = Math.max(C1, C0 + cells(g.title) + 2)

    return { gi, A0, A1, C0, C1, title: g.title }
  })
  const meets = (a0: number, a1: number, c0: number, c1: number, f: { A0: number; A1: number; C0: number; C1: number }) => a0 < f.A1 && f.A0 < a1 && c0 < f.C1 && f.C0 < c1
  for (const f of frames) {
    for (let i = 0; i < n; i++) if (groupOf(i) !== f.gi && meets(where(i), where(i) + along(i), items[i]!.b, items[i]!.b + across(i), f)) return undefined
    if (frames.some(o => o.gi < f.gi && meets(o.A0, o.A1, o.C0, o.C1, f))) return undefined
    W = Math.max(W, horiz ? f.A1 : f.C1)
    H = Math.max(H, horiz ? f.C1 : f.A1)
  }
  if (W > CARD_COLS || H > FLOW_MAX.rows) return undefined
  const { shapes, put, fit, tag, finish } = canvas()

  const EDGE = 9
  const NODE = 0
  const FRAME = 7
  const labelled: { row: number; col: number; width: number }[] = []
  const tags: { row: number; col: number; text: string }[] = [] // written after every line, so that no line strikes a label out
  for (const f of frames) {
    const [p, q] = [put2(xy(f.A0, f.C0)), put2(xy(f.A1, f.C1))]
    const [l, r, t, b] = [Math.min(p[0]!, q[0]!), Math.max(p[0]!, q[0]!), Math.min(p[1]!, q[1]!), Math.max(p[1]!, q[1]!)]
    shapes.push(['p', [[l + 0.5, t + 0.5], [r - 0.5, t + 0.5], [r - 0.5, b - 0.5], [l + 0.5, b - 0.5], [l + 0.5, t + 0.5]], FRAME, 1.3])
    tags.push({ row: Math.round(t) + 1, col: Math.round(l) + 1, text: f.title })
  }
  chains.forEach((chain, k) => {
    const e = le[k]!
    const first = chain[0]!
    const lastItem = chain.at(-1)!
    const pts: [number, number][] = [[where(first) + along(first) - 0.5, mid(first)]]
    chain.slice(1).forEach((q, j) => {
      const p = chain[j]!
      if (mid(p) === mid(q)) return
      const g = items[p]!.layer
      const t = tops[g]! + gapStart(g) + tracks[g]!.get(p)! + 0.5
      pts.push([t, mid(p)], [t, mid(q)])
    })
    pts.push([where(lastItem) + 0.5, mid(lastItem)])
    let line = pts.map(([p, q]) => put2(xy(p, q))).filter((pt, i, all) => i === 0 || pt[0] !== all[i - 1]![0] || pt[1] !== all[i - 1]![1])
    if (e.rev) line = line.reverse()
    if (e.arrow) arrowHead(shapes, line, EDGE)
    if (e.mark !== undefined) mark(shapes, line, e.mark, EDGE)
    if (e.tail !== undefined) {
      line.reverse()
      mark(shapes, line, e.tail, EDGE)
      line.reverse()
    }
    stroke(shapes, line, e.line, EDGE)

    // The small texts at the ends: beside the line, in the first and the last row of the gap (a column chart), above it (a row chart).
    for (const atStart of [true, false]) {
      const note = noteOf(k, atStart)
      if (note === '') continue
      const g = items[atStart ? chain[0]! : chain.at(-2)!]!.layer
      const across = mid(atStart ? chain[0]! : lastItem)
      const w = cells(note)
      const [cx, cy] = put2(xy(horiz ? (atStart ? tops[g]! : tops[g]! + size[g]!) : tops[g]! + (atStart ? 0.5 : size[g]! - 0.5), across))
      const left = atStart !== (flow.dir === 'RL') // the text runs right of the point
      tags.push(horiz ? { row: Math.round(cy! - 0.5) - 1, col: Math.max(0, Math.round(cx!) - (left ? 0 : w)), text: note } : { row: Math.round(cy! - 0.5), col: Math.min(CARD_COLS - w, Math.round(cx!) + 1), text: note })
    }

    // The label sits on the last stretch of the line, on a patch of the card's colour (and moves aside for one already there).
    const text = labelOf(units.find(x => x.k === k && x.q === lastItem)!)
    if (text === '') return
    const g = items[chain.at(-2)!]!.layer
    const w = cells(text)
    const [cx, cy] = put2(xy(horiz ? tops[g]! + gapStart(g) + tracks[g]!.size + 1 + pad + w / 2 : tops[g]! + size[g]! - gapEnd(g) - 1.5, mid(lastItem)))
    const row = Math.round(cy! - 0.5)
    let col = Math.max(0, Math.min(CARD_COLS - w, Math.round(cx! - w / 2)))
    while (labelled.some(l => l.row === row && col < l.col + l.width + 1 && l.col < col + w + 1) && col + w < CARD_COLS) col++
    labelled.push({ row, col, width: w })
    tags.push({ row, col, text })
  })
  for (const { row, col, text } of tags) tag(row, col, text)

  // The boxes, and the words in them.
  items.slice(0, n).forEach((it, i) => {
    const [x0, y0] = xy(where(i), items[i]!.b)
    const bx = flow.dir === 'RL' ? W - x0 - it.w : x0
    const by = fy(flow.dir === 'BT' ? y0 + it.h : y0) // fy turns a point, a box turns by its far edge
    if (it.shape === 'start') shapes.push(['d', bx + it.w / 2, by + it.h / 2, 8, EDGE])
    else if (it.shape === 'end') {
      const [mx, my] = [bx + it.w / 2, by + it.h / 2]
      shapes.push(['p', Array.from({ length: 33 }, (_, q) => [mx + 1.98 * Math.cos((q * Math.PI) / 16), my + Math.sin((q * Math.PI) / 16)]), EDGE, 1.3], ['d', mx, my, 10, EDGE])
    } else {
      shapes.push(['p', boxShape(it.shape === 'class' ? 'rect' : it.shape, bx, by, it.w, it.h), NODE, 1.3])
      for (const k of it.cut ?? []) shapes.push(['l', bx + 0.5, by + 1 + k, bx + it.w - 0.5, by + 1 + k, NODE, 1.3])
    }
    it.text.forEach((text, s) => put(Math.round(by + 1 + s), bx + (it.shape === 'class' && s > 0 ? 2 : Math.floor((it.w - cells(text)) / 2)), text))
  })
  fit(H + top)

  return finish()
}

// A sequence diagram: a fenced block whose info string is `mermaid` and whose first line is `sequenceDiagram`, drawn as a box for each
// participant with a dotted life line down from it, an arrow for each message and a box for each note, in the order written.
//
//   ```mermaid
//   sequenceDiagram
//   autonumber                          numbers the messages ("1. text")
//   participant A as Alice              participant A  actor A  (an actor is a rounded box); others are made when first used
//   A->>B: Hello                        ->> -->> (solid, dotted, a filled head)  -> --> (no head)  -x --x (a cross)  -) --) (an open head)
//   B-->>A: Hi<br>there                 A->>A: to itself: a loop on the right
//   Note over A,B: text                 Note over A: text   Note left of A: text   Note right of A: text
//   activate A                          activate and deactivate are read and left out
//   ```
//
// Anything else is not drawn: the block stays code, as written (loop, alt, opt, par, critical, break, rect, box, title, create, destroy,
// links, `+`/`-` after an arrow, notes over more than two, an arrow or a note with no text, more than 8 participants or 40 messages and
// notes, a text of more than three lines, a diagram wider than the card). A long text is wrapped when the diagram is too wide.
type SeqHead = 'filled' | 'none' | 'cross' | 'open'
type SeqEvent =
  | { kind: 'msg'; from: string; to: string; text: string; dotted: boolean; head: SeqHead }
  | { kind: 'note'; at: 'over' | 'left' | 'right'; ids: string[]; text: string }
  | { kind: 'open'; type: 'loop' | 'alt' | 'opt' | 'par'; text: string } // a block's top, the `else` or `and` that cuts it, its `end`
  | { kind: 'else'; text: string }
  | { kind: 'end' }
type Seq = { people: { id: string; label: string; actor: boolean }[]; events: SeqEvent[]; depth: number }
const SEQ_ARROWS: Record<string, [boolean, SeqHead]> = {
  '-->>': [true, 'filled'], '->>': [false, 'filled'], '-->': [true, 'none'], '->': [false, 'none'],
  '--x': [true, 'cross'], '-x': [false, 'cross'], '--)': [true, 'open'], '-)': [false, 'open'],
}
const SEQ_MAX = { people: 8, events: 40, lines: 3, blocks: 12, depth: 2, title: 50 }

const parseSeq = (body: string[]): Seq | undefined => {
  const src = body.map(line => line.trim()).filter(line => line !== '' && !line.startsWith('%%'))
  if (!/^sequenceDiagram\s*;?$/i.test(src[0] ?? '')) return undefined
  const people = new Map<string, Seq['people'][number]>()
  const events: SeqEvent[] = []
  let numbered = false
  let count = 0
  const open: ('alt' | 'par' | 'loop' | 'opt')[] = []
  let depth = 0
  const person = (id: string) => {
    if (!people.has(id)) people.set(id, { id, label: id, actor: false })

    return id
  }
  const ID = '([\\p{L}\\p{N}_]+)'
  const arrows = Object.keys(SEQ_ARROWS).sort((a, b) => b.length - a.length).map(a => a.replace(/\)/g, '\\)')).join('|')
  const message = new RegExp(`^${ID}\\s*(${arrows})\\s*${ID}\\s*:\\s*(.+)$`, 'u')
  for (const line of src.slice(1)) {
    for (const part of line.split(';')) {
      const s = part.trim()
      if (s === '') continue
      let m: RegExpExecArray | null
      if (/^autonumber$/i.test(s)) numbered = true
      else if ((m = new RegExp(`^(participant|actor)\\s+${ID}(?:\\s+as\\s+(.+))?$`, 'iu').exec(s)) !== null) {
        const label = words(m[3] ?? '')
        people.set(m[2]!, { id: m[2]!, label: label === '' ? m[2]! : label, actor: m[1]!.toLowerCase() === 'actor' })
      } else if (new RegExp(`^(?:de)?activate\\s+${ID}$`, 'iu').test(s)) continue
      else if ((m = message.exec(s)) !== null) {
        const [dotted, head] = SEQ_ARROWS[m[2]!]!
        const text = words(m[4]!)
        events.push({ kind: 'msg', from: person(m[1]!), to: person(m[3]!), text: numbered ? `${++count}. ${text}` : text, dotted, head })
      } else if ((m = new RegExp(`^note\\s+(over\\s+${ID}(?:\\s*,\\s*${ID})?|(left|right)\\s+of\\s+${ID})\\s*:\\s*(.+)$`, 'iu').exec(s)) !== null) {
        const side = m[4]?.toLowerCase() as 'left' | 'right' | undefined
        const ids = (side === undefined ? [m[2]!, m[3]] : [m[5]]).filter((id): id is string => id !== undefined)
        events.push({ kind: 'note', at: side ?? 'over', ids: ids.map(person), text: words(m[6]!) })
      } else if ((m = /^(loop|alt|opt|par)(?:\s+(.+))?$/i.exec(s)) !== null) {
        open.push(m[1]!.toLowerCase() as 'alt')
        depth = Math.max(depth, open.length)
        events.push({ kind: 'open', type: m[1]!.toLowerCase() as 'alt', text: words(m[2] ?? '') })
      } else if ((m = /^(else|and)(?:\s+(.+))?$/i.exec(s)) !== null) {
        if (open.at(-1) !== (m[1]!.toLowerCase() === 'else' ? 'alt' : 'par')) return undefined
        events.push({ kind: 'else', text: words(m[2] ?? '') })
      } else if (/^end$/i.test(s)) {
        if (open.pop() === undefined) return undefined
        events.push({ kind: 'end' })
      } else return undefined
    }
  }
  const drawn = events.filter(e => e.kind === 'msg' || e.kind === 'note').length
  const headers = events.filter(e => e.kind === 'open' || e.kind === 'else')
  if (open.length > 0 || depth > SEQ_MAX.depth || headers.length > SEQ_MAX.blocks || headers.some(e => 'text' in e && cells(e.text) > SEQ_MAX.title)) return undefined
  if (drawn === 0 || drawn > SEQ_MAX.events || people.size > SEQ_MAX.people) return undefined
  if (events.some(e => e.kind === 'note' && e.ids.length === 2 && e.ids[0] === e.ids[1])) return undefined

  return { people: [...people.values()], events, depth }
}

// The lines of the card for a sequence diagram (see `Seq`), or undefined when it is not one this draws or does not fit the card.
const cardSeq = (body: string[]): Card['lines'] | undefined => {
  const seq = parseSeq(body)
  if (seq === undefined) return undefined
  const m = seq.people.length
  const index = new Map(seq.people.map((p, i) => [p.id, i] as const))
  const boxes = seq.people.map(p => {
    const text = wrapLabel(p.label, 16)
    const w = Math.max(1, ...text.map(cells)) + 4

    return { text, w: w + (w % 2) }
  })
  if (boxes.some(b => b.text.length > SEQ_MAX.lines)) return undefined
  const head = Math.max(...boxes.map(b => b.text.length)) + 2
  const even = (n: number) => n + (n % 2)

  // A long text is wrapped (to 36, then 24, then 14 cells) when the diagram is wider than the card.
  for (const room of [36, 24, 14]) {
    const texts = seq.events.map(e => wrapLabel(e.kind === 'msg' || e.kind === 'note' ? e.text : '', room))
    if (texts.some(t => t.length > SEQ_MAX.lines)) return undefined
    const tw = texts.map(t => Math.max(...t.map(cells)))

    // Where the life lines go: the gaps between them, as wide as the boxes, texts and notes between and beside need.
    const gap = Array.from({ length: m - 1 }, (_, i) => Math.ceil((boxes[i]!.w + boxes[i + 1]!.w) / 2) + 2)
    const spans: [number, number, number][] = []
    const toRight = boxes.map(b => b.w / 2) // what is wanted to the right of a life line, to the card's edge
    let toLeft = boxes[0]!.w / 2
    const wide = (i: number, need: number) => {
      if (i < m - 1) gap[i] = Math.max(gap[i]!, need)
      else toRight[i] = Math.max(toRight[i]!, need)
    }
    if (seq.depth > 0) {
      toLeft = Math.max(toLeft, 2 * seq.depth + 1) // room for the frames of blocks round the outermost life lines
      toRight.forEach((_, i) => (toRight[i] = Math.max(toRight[i]!, 2 * seq.depth + 1)))
    }
    seq.events.forEach((e, k) => {
      if (e.kind !== 'msg' && e.kind !== 'note') return
      const ids = e.kind === 'msg' ? [e.from, e.to] : e.ids
      const [i, j] = ids.map(id => index.get(id)!).sort((a, b) => a - b) as [number, number]
      const nw = even(tw[k]! + 4)
      if (e.kind === 'msg') {
        if (i !== j) spans.push([i, j, tw[k]! + 3])
        else wide(i, tw[k]! + 7)
      } else if (e.at === 'over' && i !== j) {
        spans.push([i, j, nw - 4])
        if (i === 0) toLeft = Math.max(toLeft, 2)
        toRight[j] = Math.max(toRight[j]!, 2)
      } else if (e.at === 'over') {
        if (i === 0) toLeft = Math.max(toLeft, nw / 2)
        else gap[i - 1] = Math.max(gap[i - 1]!, nw / 2 + 2)
        wide(i, nw / 2 + 2)
      } else if (e.at === 'right') wide(i, nw + 4)
      else if (i === 0) toLeft = Math.max(toLeft, nw + 2)
      else gap[i - 1] = Math.max(gap[i - 1]!, nw + 4)
    })
    spans.sort((a, b) => a[1] - a[0] - (b[1] - b[0]))
    for (const [i, j, need] of spans) {
      const have = gap.slice(i, j).reduce((sum, g) => sum + g, 0)
      if (have < need) gap[j - 1] = gap[j - 1]! + need - have
    }
    const xs = [toLeft]
    gap.forEach(g => xs.push(xs.at(-1)! + g))
    let W = Math.max(...xs.map((x, i) => x + toRight[i]!))

    // Down the page: a blank line, then each message (its text, then its arrow) or note; a block's top (its line, its title, a blank line), the
    // line of an `else` (and its title and a blank line) and the bottom of a block are lines of their own.
    let row = 1 + head
    const at = seq.events.map((e, k) => {
      const first = ++row
      if (e.kind === 'end') return first
      if (e.kind === 'open') row += 2
      else if (e.kind === 'else') row += e.text === '' ? 0 : 2
      else row += e.kind === 'note' ? texts[k]!.length + 2 : e.from === e.to ? Math.max(texts[k]!.length, 2) : texts[k]!.length + 1

      return first
    })
    const end = row + 1
    if (end > FLOW_MAX.rows) return undefined

    // Where a note's box is: over its life lines (or one), right of or left of one.
    const noteBox = (e: Extract<SeqEvent, { kind: 'note' }>, k: number) => {
      const [i, j] = e.ids.map(id => index.get(id)!).sort((a, b) => a - b) as [number, number]
      const width = e.at === 'over' ? Math.max(xs[j]! - xs[i]! + 4, even(tw[k]! + 4)) : even(tw[k]! + 4)

      return [e.at === 'over' ? Math.round((xs[i]! + xs[j]!) / 2 - width / 2) : e.at === 'right' ? xs[i]! + 2 : xs[i]! - 2 - width, width] as const
    }
    // The frames of blocks: as wide as what is in them (and their title) and two cells more, a block in a block a frame in a frame.
    type Frame = { top: number; bottom: number; l: number; r: number; head: string; cuts: { row: number; text: string }[] }
    const frames: Frame[] = []
    const stack: (Frame & { first: number })[] = []
    seq.events.forEach((e, k) => {
      const into = (l: number, r: number) => {
        const top = stack.at(-1)
        if (top === undefined) return
        top.l = Math.min(top.l, l)
        top.r = Math.max(top.r, r)
      }
      if (e.kind === 'open') stack.push({ first: k, top: at[k]! + 0.5, bottom: 0, l: Infinity, r: -Infinity, head: e.type + (e.text === '' ? '' : ` [${e.text}]`), cuts: [] })
      else if (e.kind === 'else') stack.at(-1)!.cuts.push({ row: at[k]!, text: e.text === '' ? '' : `[${e.text}]` })
      else if (e.kind === 'end') {
        const f = stack.pop()!
        if (f.l === Infinity) [f.l, f.r] = [xs[0]!, xs[0]!]
        f.l = Math.max(0.5, f.l - 2)
        f.r = Math.max(f.r + 2, f.l + Math.max(cells(f.head), ...f.cuts.map(c => cells(c.text))) + 2)
        f.bottom = at[k]! + 0.5
        frames.push(f)
        into(f.l, f.r)
      } else if (e.kind === 'note') {
        const [x, width] = noteBox(e, k)
        into(x, x + width)
      } else {
        const a = xs[index.get(e.from)!]!
        const b = xs[index.get(e.to)!]!
        if (a === b) into(a, a + 5 + tw[k]!)
        else into(Math.min(a, b), Math.max(a, b))
      }
    })
    W = Math.max(W, ...frames.map(f => Math.ceil(f.r) + 1))
    if (W > CARD_COLS) continue

    const { shapes, put, fit, tag, finish } = canvas()
    const EDGE = 9
    const LIFE = 8
    boxes.forEach((box, i) => {
      shapes.push(['p', boxShape(seq.people[i]!.actor ? 'round' : 'rect', xs[i]! - box.w / 2, 1, box.w, head), 0, 1.3])
      box.text.forEach((text, s) => put(2 + Math.floor((head - 2 - box.text.length) / 2) + s, xs[i]! - box.w / 2 + Math.floor((box.w - cells(text)) / 2), text))
      stroke(shapes, [[xs[i]!, head + 0.5], [xs[i]!, end - 0.5]], 'dotted', LIFE)
    })
    const FRAME = 7
    for (const f of frames) {
      shapes.push(['p', [[f.l, f.top], [f.r, f.top], [f.r, f.bottom], [f.l, f.bottom], [f.l, f.top]], FRAME, 1.3])
      for (const c of f.cuts) stroke(shapes, [[f.l, c.row + 0.5], [f.r, c.row + 0.5]], 'dotted', FRAME)
    }
    for (const f of frames) {
      tag(Math.round(f.top + 0.5), Math.round(f.l) + 1, f.head)
      for (const c of f.cuts) if (c.text !== '') tag(c.row + 1, Math.round(f.l) + 1, c.text)
    }
    seq.events.forEach((e, k) => {
      if (e.kind !== 'msg' && e.kind !== 'note') return
      const r = at[k]!
      const lines = texts[k]!
      if (e.kind === 'note') {
        const [x, width] = noteBox(e, k)
        shapes.push(['r', x, r, width, lines.length + 2, 10], ['p', boxShape('rect', x, r, width, lines.length + 2), EDGE, 1.3])
        lines.forEach((text, s) => put(r + 1 + s, x + Math.floor((width - cells(text)) / 2), text))

        return
      }
      const a = xs[index.get(e.from)!]!
      const b = xs[index.get(e.to)!]!
      const self = a === b
      const y = self ? r + 0.5 : r + lines.length + 0.5
      const line = self ? [[a, y], [a + 3.5, y], [a + 3.5, y + 1], [a, y + 1]] : [[a, y], [b, y]]
      const tip = line.at(-1)!
      const dx = Math.sign(tip[0]! - line.at(-2)![0]!)
      if (e.head === 'filled') arrowHead(shapes, line, EDGE)
      else if (e.head === 'cross') {
        const cx = tip[0]! - dx * 0.7
        line[line.length - 1] = [cx, tip[1]!]
        shapes.push(['l', cx - 0.4, tip[1]! - 0.3, cx + 0.4, tip[1]! + 0.3, EDGE, 1.3], ['l', cx - 0.4, tip[1]! + 0.3, cx + 0.4, tip[1]! - 0.3, EDGE, 1.3])
      } else if (e.head === 'open') shapes.push(['p', [[tip[0]! - dx * 0.9, tip[1]! - 0.32], tip, [tip[0]! - dx * 0.9, tip[1]! + 0.32]], EDGE, 1.3])
      stroke(shapes, line, e.dotted ? 'dotted' : 'solid', EDGE)
      lines.forEach((text, s) => {
        if (self) put(r + s, a + 5, text)
        else tag(r + s, Math.round((a + b) / 2 - cells(text) / 2), text)
      })
    })
    fit(end)

    return finish()
  }

  return undefined
}

// A mermaid block: the diagram its first line names (see `Flow`, `Seq`), or undefined when it is not one this draws.
const cardMermaid = (body: string[]): Card['lines'] | undefined => {
  const kind = /^[\w-]+/.exec(body.map(line => line.trim()).find(line => line !== '' && !line.startsWith('%%')) ?? '')?.[0].toLowerCase()

  if (kind === 'sequencediagram') return cardSeq(body)
  if (kind === 'flowchart' || kind === 'graph') return cardFlow(body)
  if (kind === 'gantt') return cardGantt(body)
  if (kind === 'mindmap') return cardMindmap(body)
  if (kind === 'journey') return cardJourney(body)
  if (kind === 'timeline') return cardTimeline(body)
  if (kind === 'quadrantchart') return cardQuadrant(body)
  if (kind === 'pie' || kind === 'xychart-beta' || kind === 'xychart') {
    const chart = kind === 'pie' ? parsePie(body) : parseXY(body)

    return chart === undefined ? undefined : drawChart(chart)
  }
  const flow = kind === 'statediagram' || kind === 'statediagram-v2' ? parseState(body) : kind === 'classdiagram' || kind === 'classdiagram-v2' ? parseClasses(body) : kind === 'erdiagram' ? parseEr(body) : undefined
  if (flow !== undefined) return drawFlow(flow)

  return undefined
}

// The card's lines. `rendered` reads the markdown (see `cardBlock` and `inlineChars`); not rendered, every character is drawn as
// written. A fenced block is code in both: its lines are drawn as written on the code band, the fence lines left out.
const cardSpec = (text: string, side: 'left' | 'right', rendered = false): Card => {
  const rows: Card['lines'] = []
  let fenced = false
  const src = text.replace(/\r/g, '').replace(/\t/g, '    ').split('\n')
  for (let i = 0; i < src.length; i++) {
    const raw = src[i]!
    const drawing = rendered && !fenced ? /^\s*(?:```|~~~)\s*(chart|mermaid)\s*$/i.exec(raw) : null
    if (drawing !== null) {
      let end = i + 1
      while (end < src.length && !/^\s*(?:```|~~~)/.test(src[end]!)) end++
      const body = src.slice(i + 1, end)
      const chart = drawing[1]!.toLowerCase() === 'chart' ? cardChart(body) : cardMermaid(body)
      if (chart !== undefined) {
        rows.push(...chart)
        i = end
        continue
      }
    }
    if (/^\s*(?:```|~~~)/.test(raw)) {
      fenced = !fenced
      continue
    }
    if (rendered && !fenced && /^\s*\|/.test(raw)) {
      let end = i
      while (end < src.length && /^\s*\|/.test(src[end]!)) end++
      const table = cardTable(src.slice(i, end))
      if (table !== undefined) {
        rows.push(...table)
        i = end - 1
        continue
      }
    }
    const block = fenced || !rendered ? undefined : cardBlock(raw)
    const chars = block?.chars ?? Array.from(raw).map(ch => [ch, 0] as [string, number])
    for (const part of wrapCells(chars, fenced, block?.first ?? 0, block?.hang ?? 0)) {
      const cs = part
        .filter(([ch]) => ch !== ' ')
        .map(([ch, col, st0]) => {
          const st = rendered && isDrawn(ch) ? st0 | ST_BOX : st0

          return (st === 0 ? [ch, col, cells(ch)] : [ch, col, cells(ch), st]) as CardChar
        })
      rows.push({ cs, code: fenced, ...(block?.quote === true ? { quote: true as const } : {}) })
    }
  }
  while (rows.length > 0 && rows[rows.length - 1]!.cs.length === 0 && !rows[rows.length - 1]!.code && rows[rows.length - 1]!.grid === undefined && rows[rows.length - 1]!.pad === undefined) rows.pop()
  const truncated = rows.length > CARD_MAX_ROWS

  return { cols: CARD_COLS, side, lines: rows.slice(0, CARD_MAX_ROWS), truncated }
}

// The drawing script's part for ST_BOX characters: `box(code, column, row, colour, back)` draws one and says whether it did.
// Lines are rectangles on whole pixels, from the cell's edge to its centre, so neighbours join without a seam: light is one point
// wide, heavy two, double two strips a point wide with a two point gap. Each arm of a character stops where the others need it to
// (a corner is filled, a double line leaves its gap open where another one joins). Rounded corners and diagonals are strokes, a
// block element is a part of the cell (a shade is the colour mixed into the background), and a triangle is centred in its cell.
const BOX_JS = `
  const ARMS = ${JSON.stringify(BOX_ARMS)}
  const ext = w => (w === 3 ? 2 : w === 2 ? 1 : w === 1 ? 0.5 : 0)
  const mix = (a, b, f) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * f + parseInt(b.slice(i, i + 2), 16) * (1 - f)).toString(16).padStart(2, '0')).join('')
  const path = (hex, width, pts, arc) => {
    const c = rgb(hex)
    $.CGContextSetRGBStrokeColor(cg, c[0], c[1], c[2], 1)
    $.CGContextSetLineWidth(cg, width * S)
    $.CGContextBeginPath(cg)
    $.CGContextMoveToPoint(cg, pts[0][0] * S, (H - pts[0][1]) * S)
    if (arc) $.CGContextAddArcToPoint(cg, pts[1][0] * S, (H - pts[1][1]) * S, pts[2][0] * S, (H - pts[2][1]) * S, 4 * S)
    else for (const q of pts.slice(1, -1)) $.CGContextAddLineToPoint(cg, q[0] * S, (H - q[1]) * S)
    $.CGContextAddLineToPoint(cg, pts[pts.length - 1][0] * S, (H - pts[pts.length - 1][1]) * S)
    $.CGContextStrokePath(cg)
  }
  const triangle = (hex, pts) => {
    const c = rgb(hex)
    $.CGContextSetRGBFillColor(cg, c[0], c[1], c[2], 1)
    $.CGContextBeginPath(cg)
    pts.forEach((q, i) => {
      if (i === 0) $.CGContextMoveToPoint(cg, q[0] * S, (H - q[1]) * S)
      else $.CGContextAddLineToPoint(cg, q[0] * S, (H - q[1]) * S)
    })
    $.CGContextFillPath(cg)
  }
  const box = (code, col, r, color, back) => {
    const X = x0 + col * CW, Y = y0 + r * LH - 2
    const L = Math.floor(X * S) / S, R = Math.ceil((X + CW) * S) / S, T = Y, B = Y + LH
    const cx = Math.round((X + CW / 2) * S) / S, cy = Y + LH / 2
    if (code >= 0x2580 && code < 0x25a0) {
      const part = (fx, fy, fw, fh, hex) => fill(hex || color, L + (R - L) * fx, T + LH * fy, (R - L) * fw, LH * fh)
      if (code === 0x2580) part(0, 0, 1, 0.5)
      else if (code < 0x2588) part(0, 1 - (code - 0x2580) / 8, 1, (code - 0x2580) / 8)
      else if (code === 0x2588) part(0, 0, 1, 1)
      else if (code < 0x2590) part(0, 0, (0x2590 - code) / 8, 1)
      else if (code === 0x2590) part(0.5, 0, 0.5, 1)
      else if (code < 0x2594) part(0, 0, 1, 1, mix(color, back, (code - 0x2590) / 4))
      else if (code === 0x2594) part(0, 0, 1, 1 / 8)
      else if (code === 0x2595) part(7 / 8, 0, 1 / 8, 1)
      else {
        const q = [0x4, 0x8, 0x1, 0xd, 0x9, 0x7, 0xb, 0x2, 0x6, 0xe][code - 0x2596]
        if (q & 1) part(0, 0, 0.5, 0.5)
        if (q & 2) part(0.5, 0, 0.5, 0.5)
        if (q & 4) part(0, 0.5, 0.5, 0.5)
        if (q & 8) part(0.5, 0.5, 0.5, 0.5)
      }
      return true
    }
    if (code >= 0x25b2) {
      const hw = (R - L) / 2 - 0.5
      if (code === 0x25b6 || code === 0x25ba) triangle(color, [[cx - hw, cy - 4.5], [cx - hw, cy + 4.5], [cx + hw, cy]])
      else if (code === 0x25c0 || code === 0x25c4) triangle(color, [[cx + hw, cy - 4.5], [cx + hw, cy + 4.5], [cx - hw, cy]])
      else if (code === 0x25b2) triangle(color, [[cx, cy - 4.5], [cx - hw, cy + 4.5], [cx + hw, cy + 4.5]])
      else triangle(color, [[cx, cy + 4.5], [cx - hw, cy - 4.5], [cx + hw, cy - 4.5]])
      return true
    }
    if (code >= 0x2571) {
      if (code !== 0x2572) path(color, 1, [[L, B], [R, T]])
      if (code !== 0x2571) path(color, 1, [[L, T], [R, B]])
      return true
    }
    const a = ARMS.substr((code - 0x2500) * 4, 4).split('').map(Number)
    if (code >= 0x256d && code <= 0x2570) {
      path(color, 1, [[cx, a[3] ? B : T], [cx, cy], [a[1] ? R : L, cy]], true)
      return true
    }
    const C = [cx, cy], E = [[L, R], [T, B]], arms = [[a[0], a[1]], [a[2], a[3]]]
    const rc = (ax, a1, a2, p1, p2) => (ax === 0 ? fill(color, a1, p1, a2 - a1, p2 - p1) : fill(color, p1, a1, p2 - p1, a2 - a1))
    for (let ax = 0; ax < 2; ax++) {
      for (let k = 0; k < 2; k++) {
        const w = arms[ax][k]
        if (!w) continue
        const sgn = k === 0 ? -1 : 1, per = arms[1 - ax], opp = arms[ax][1 - k]
        const edge = E[ax][k], c = C[ax], pc = C[1 - ax]
        const pmax = Math.max(per[0], per[1]), pdbl = per[0] === 3 || per[1] === 3
        if (w === 3) {
          for (let s = 0; s < 2; s++) {
            const own = per[s], oth = per[1 - s]
            const inner = own === 3 ? c + sgn : oth === 3 ? c - sgn * 2 : c - sgn * ext(pmax)
            const p = pc + (s === 0 ? -2 : 1)
            rc(ax, Math.min(edge, inner), Math.max(edge, inner), p, p + 1)
          }
        } else {
          const inner = pdbl ? (opp ? c : c + sgn) : c - sgn * ext(pmax)
          rc(ax, Math.min(edge, inner), Math.max(edge, inner), pc - w / 2, pc + w / 2)
        }
      }
    }
    return true
  }
`

// The drawing script's part for a chart (see `cardChart`): `chart(shapes, row)` draws the shapes of the chart whose first line is
// `row`. Shapes are in cells from the chart's top left; a polyline has round joins, a pie slice is a polygon with a thin line of the
// card's colour around it.
const CHART_JS = `
  const PAL = ['#4E9BF0', '#F0A04E', '#5CC48A', '#E0607E', '#B48AF0', '#E5C07B', '#4EC9D4', '#9AA5B1', '#3a3f48', '#7d8590', spec.bg]
  const chart = (shapes, r) => {
    const px = x => x0 + x * CW, py = y => y0 + r * LH - 2 + y * LH
    const snap = v => Math.round(v * S) / S
    const pt = q => [px(q[0]), py(q[1])]
    $.CGContextSetLineJoin(cg, 1)
    $.CGContextSetLineCap(cg, 1)
    for (const sh of shapes) {
      const k = sh[0]
      if (k === 'r') fill(PAL[sh[5]], px(sh[1]), py(sh[2]), sh[3] * CW, sh[4] * LH)
      else if (k === 'l') {
        let x1 = px(sh[1]), y1 = py(sh[2]), x2 = px(sh[3]), y2 = py(sh[4])
        if (x1 === x2) { x1 = snap(x1); x2 = x1 } else if (y1 === y2) { y1 = snap(y1); y2 = y1 }
        path(PAL[sh[5]], sh[6], [[x1, y1], [x2, y2]])
      } else if (k === 'p') path(PAL[sh[2]], sh[3], sh[1].map(pt))
      else if (k === 'f') triangle(PAL[sh[2]], sh[1].map(pt))
      else if (k === 'd') {
        const c = pt([sh[1], sh[2]])
        triangle(PAL[sh[4]], Array.from({ length: 16 }, (_, i) => [c[0] + sh[3] * Math.cos(i * Math.PI / 8), c[1] + sh[3] * Math.sin(i * Math.PI / 8)]))
      } else if (k === 's') {
        const c = pt([sh[1], sh[2]]), n = Math.max(2, Math.ceil((sh[5] - sh[4]) / 3))
        const pts = [c]
        for (let i = 0; i <= n; i++) {
          const a = (sh[4] + (sh[5] - sh[4]) * i / n) * Math.PI / 180
          pts.push([c[0] + sh[3] * Math.cos(a), c[1] + sh[3] * Math.sin(a)])
        }
        triangle(PAL[sh[6]], pts)
        if (sh[5] - sh[4] < 359.9) path(PAL[10], 1.5, pts.concat([pts[0]]))
      }
    }
    $.CGContextSetLineJoin(cg, 0)
    $.CGContextSetLineCap(cg, 0)
  }
`

// The drawing script. Pixel size is twice the point size; the whole picture stays under 8000 pixels high.
const CARD_JS = [
  "ObjC.import('Cocoa'); ObjC.import('CoreGraphics')",
  'function run(argv) {',
  '  const spec = JSON.parse($.NSString.stringWithContentsOfFileEncodingError(argv[0], $.NSUTF8StringEncoding, null).js)',
  '  const S = 2, CW = 9.6, LH = 19, PADX = 20, PADY = 14, BAR = 7, INNER = 12',
  '  const cols = spec.cols, rows = spec.lines.length, right = spec.side === "right"',
  '  const FW = BAR + (cols + 2) * CW + 2 * INNER, FH = rows * LH + 16',
  '  const W = Math.ceil(FW + 2 * PADX), H = Math.ceil(FH + 2 * PADY)',
  '  const rep = $.NSBitmapImageRep.alloc.initWithBitmapDataPlanesPixelsWidePixelsHighBitsPerSampleSamplesPerPixelHasAlphaIsPlanarColorSpaceNameBytesPerRowBitsPerPixel(',
  "    null, W * S, H * S, 8, 4, true, false, 'NSDeviceRGBColorSpace', 0, 0)",
  '  const ctx = $.NSGraphicsContext.graphicsContextWithBitmapImageRep(rep)',
  '  $.NSGraphicsContext.setCurrentContext(ctx)',
  '  const cg = ctx.CGContext',
  '  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)',
  '  const fill = (hex, x, y, w, h) => {',
  '    const c = rgb(hex)',
  '    $.CGContextSetRGBFillColor(cg, c[0], c[1], c[2], 1)',
  '    $.CGContextFillRect(cg, { origin: { x: x * S, y: (H - y - h) * S }, size: { width: w * S, height: h * S } })',
  '  }',
  '  fill(spec.bg, 0, 0, W, H)',
  '  const c0 = rgb(spec.fg)',
  '  const attrs = $.NSMutableDictionary.dictionary',
  "  attrs.setObjectForKey($.NSFont.fontWithNameSize('Menlo', 13 * S), $.NSFontAttributeName)",
  '  attrs.setObjectForKey($.NSColor.colorWithDeviceRedGreenBlueAlpha(c0[0], c0[1], c0[2], 1), $.NSForegroundColorAttributeName)',
  '  const WIDE_SIZE = 16, WIDE_DROP = 3.5',
  '  const wideAttrs = $.NSMutableDictionary.dictionary',
  "  wideAttrs.setObjectForKey($.NSFont.fontWithNameSize('Apple SD Gothic Neo', WIDE_SIZE * S), $.NSFontAttributeName)",
  '  wideAttrs.setObjectForKey($.NSColor.colorWithDeviceRedGreenBlueAlpha(c0[0], c0[1], c0[2], 1), $.NSForegroundColorAttributeName)',
  '  const x = PADX, lineW = FW - BAR',
  '  const lx = right ? x : x + BAR, bx = right ? x + FW - BAR : x',
  '  fill(spec.color, bx, PADY, BAR, FH)',
  '  fill(spec.color, lx, PADY, lineW, 1); fill(spec.color, lx, PADY + FH - 1, lineW, 1)',
  '  fill(spec.color, right ? lx : lx + lineW - 1, PADY, 1, FH)',
  '  // A character is drawn by its style (the ST_ flags of cardSpec): bold and italic are fonts (an italic wide character is left',
  '  // upright), a heading and a link a colour, a link also underlined, inline code a band behind it. Plain is `attrs`, as ever.',
  '  const HEAD = "#E5C07B", LINK = "#6CB6FF"',
  '  const fonts = {}',
  '  const attrsOf = (st, wide) => {',
  '    if (st === 0) return wide ? wideAttrs : attrs',
  '    const key = st + (wide ? "w" : "n")',
  '    if (fonts[key]) return fonts[key]',
  '    const bold = (st & 1) !== 0, italic = (st & 2) !== 0 && !wide',
  '    const name = wide ? (bold ? "AppleSDGothicNeo-SemiBold" : "Apple SD Gothic Neo") : "Menlo" + (bold && italic ? "-BoldItalic" : bold ? "-Bold" : italic ? "-Italic" : "")',
  '    const font = $.NSFont.fontWithNameSize(name, (wide ? WIDE_SIZE : 13) * S)',
  '    const c = rgb((st & 16) !== 0 ? HEAD : (st & 8) !== 0 ? LINK : spec.fg)',
  '    const a = $.NSMutableDictionary.dictionary',
  '    a.setObjectForKey(font.isNil() ? (wide ? wideAttrs : attrs).objectForKey($.NSFontAttributeName) : font, $.NSFontAttributeName)',
  '    a.setObjectForKey($.NSColor.colorWithDeviceRedGreenBlueAlpha(c[0], c[1], c[2], 1), $.NSForegroundColorAttributeName)',
  '    fonts[key] = a',
  '    return a',
  '  }',
  '  const x0 = lx + INNER, y0 = PADY + 8, GRID = "#5c6370"',
  BOX_JS,
  CHART_JS,
  '  spec.lines.forEach((ln, r) => {',
  '    if (ln.chart) chart(ln.chart, r)',
  '    // A table line: its vertical lines through the line (a rule line: from its middle up or down, as the rule starts or ends) and,',
  '    // on a rule, the horizontal one across the middle.',
  '    if (ln.grid) {',
  '      const top = y0 + r * LH - 2, mid = top + LH / 2, bs = ln.grid.bars, rl = ln.grid.rule',
  '      for (const b of bs) fill(GRID, x0 + b * CW + CW / 2 - 0.5, rl === "top" ? mid : top, 1, rl === "top" ? LH / 2 : rl === "bot" ? LH / 2 : LH)',
  '      if (rl) fill(GRID, x0 + bs[0] * CW + CW / 2 - 0.5, mid - 0.5, (bs[bs.length - 1] - bs[0]) * CW + 1, 1)',
  '    }',
  '    if (ln.code) fill(spec.codeBg, lx + 6, y0 + r * LH - 2, lineW - 12, LH)',
  '    if (ln.quote) fill(spec.color, x0 + 2, y0 + r * LH - 2, 3, LH)',
  '    for (const cc of ln.cs) if (((cc[3] || 0) & 4) !== 0) fill(spec.codeBg, x0 + cc[1] * CW, y0 + r * LH - 1, cc[2] * CW, LH - 2)',
  '    for (const cc of ln.cs) {',
  '      const st = cc[3] || 0, wide = cc[2] === 2',
  '      if ((st & 32) !== 0 && box(cc[0].codePointAt(0), cc[1], r, (st & 16) !== 0 ? HEAD : (st & 8) !== 0 ? LINK : spec.fg, ln.code ? spec.codeBg : spec.bg)) continue',
  '      const a = attrsOf(st, wide), g = $(cc[0])',
  '      // A wide character is drawn larger and centred in its two cells; at the Latin size its glyph is narrower than the',
  '      // slot and Hangul reads as spaced out.',
  '      const gx = wide ? (2 * CW - g.sizeWithAttributes(a).width / S) / 2 : 0, gy = wide ? WIDE_DROP : 0',
  '      g.drawAtPointWithAttributes({ x: (x0 + cc[1] * CW + gx) * S, y: (H - (y0 + r * LH) - 14 - gy) * S }, a)',
  '      if ((st & 8) !== 0) fill(LINK, x0 + cc[1] * CW, y0 + r * LH + 15, cc[2] * CW, 1)',
  '    }',
  '  })',
  '  rep.representationUsingTypeProperties($.NSPNGFileType, $()).writeToFileAtomically(argv[1], true)',
  '  return W + "x" + H',
  '}',
].join('\n')

// Draw a message and put the picture on the clipboard, as `copyImage` does. Everything stays on this machine; the
// message is in the temp folder only while the picture is drawn, and the folder is removed whatever happens.
const copyCard = async ($: Call, text: string, side: 'left' | 'right') => {
  const say = (message: string) => {
    $.ui.toast(message)

    return message
  }
  const system = await $.session.machine().then(m => m.sysname, () => '')
  if (system !== 'Darwin') return say('could not copy card: drawing a card needs macOS')
  if (text.trim() === '') return say('could not copy card: nothing to draw')

  const tmp = await $.process.run(['mktemp', '-d']).then(r => r.stdout.trim(), () => '')
  if (tmp === '') return say('could not copy card: no temp folder')
  const files = ['card.js', 'spec.json', 'card.png'].map(name => `${tmp}/${name}`)
  try {
    const spec = cardSpec(text, side, (await read($, cardMode)) === 'rendered')
    await $.fs.write(files[0]!, CARD_JS)
    await $.fs.write(files[1]!, JSON.stringify({ ...spec, bg: '#1e1e1e', fg: '#d4d4d4', codeBg: CODE_BG, color: side === 'left' ? CLAUDE_COLOR : USER_COLOR }))
    const ran = await $.process.run(['osascript', '-l', 'JavaScript', files[0]!, files[1]!, files[2]!])
    if (ran.exitCode !== 0) return say(`could not copy card: ${ran.stderr.trim().slice(0, 80)}`)
    const { base64 } = await $.fs.read(files[2]!, { as: 'bytes' })
    const size = pngSize(base64)
    if (size === null) return say('could not copy card: no picture was drawn')

    return await copyImage($, { png: base64, ...size }, undefined, spec.truncated ? ` (cut at ${CARD_MAX_ROWS} lines)` : '')
  } catch {
    return say('could not copy card')
  } finally {
    for (const file of files) await $.fs.remove(file).catch(() => undefined)
    await $.fs.remove(tmp).catch(() => undefined)
  }
}

const copyImage = async ($: Call, pic: Pic, surface?: RenderSurface, note = '') => {
  void surface
  const say = (message: string) => {
    $.ui.toast(message)

    return message
  }
  const system = await $.session.machine().then(m => m.sysname, () => '')
  if (system !== 'Darwin') return say('could not copy image: copying an image needs macOS')

  const tmp = (await $.process.run(['mktemp', '-d']).then(r => r.stdout.trim(), () => ''))
  if (tmp === '') return say('could not copy image: no temp folder')
  const file = `${tmp}/copy.png`
  try {
    await $.fs.write(file, { base64: (pic.full ?? pic).png })
    const ran = await $.process.run(['osascript', '-e', `set the clipboard to (read (POSIX file "${file}") as «class PNGf»)`])

    return say(ran.exitCode === 0 ? `copied image${note}: paste it in the prompt with Ctrl+V` : `could not copy image: ${ran.stderr.trim().slice(0, 80)}`)
  } catch {
    return say('could not copy image')
  } finally {
    await $.fs.remove(file).catch(() => undefined)
    await $.fs.remove(tmp).catch(() => undefined)
  }
}

// The newest assistant row that has text (optionally: that has code), from the transcript.
const lastReply = async ($: Call, hasCode = false) => {
  const rows = await $.session.messages({ last: 60 }).catch(() => null)
  if (rows === null || !Array.isArray(rows)) return undefined

  for (const row of [...rows].reverse()) {
    if (row.role === 'assistant' && row.text !== '' && (!hasCode || codeBlocks(row.text).length > 0)) return row.text
  }

  return undefined
}

// `/ecm fold|unfold`: every picture, no click needed.
const setFold = async ($: Call, isFold: boolean) => {
  await update($, folded, (): Record<string, boolean> => (isFold ? { '*': true } : {}))

  return `pictures ${isFold ? 'folded' : 'unfolded'}`
}

// `labels` also lives in $.store, read at session start.
const setLabels = async ($: Call, isOn: boolean) => {
  await update($, labels, () => isOn)
  await $.store.set('labels', isOn)
}

// Terminal cells a text takes: two for wide characters (Hangul, CJK, full-width,
// most emoji), none for combining marks, one for the rest.
// ponytail: a hand-written table, not the full East Asian Width data; an unlisted
// wide character is counted as one cell and the bubble is a little narrow for it.
// Symbols that are drawn as a two-cell emoji (✅ ⭐ ⚡ ...), outside the blocks above.
const EMOJI_TWO: readonly (readonly [number, number])[] = [
  [0x231a, 0x231b], [0x23e9, 0x23ec], [0x23f0, 0x23f0], [0x23f3, 0x23f3], [0x25fd, 0x25fe], [0x2614, 0x2615],
  [0x2648, 0x2653], [0x267f, 0x267f], [0x2693, 0x2693], [0x26a1, 0x26a1], [0x26aa, 0x26ab], [0x26bd, 0x26be],
  [0x26c4, 0x26c5], [0x26ce, 0x26ce], [0x26d4, 0x26d4], [0x26ea, 0x26ea], [0x26f2, 0x26f3], [0x26f5, 0x26f5],
  [0x26fa, 0x26fa], [0x26fd, 0x26fd], [0x2705, 0x2705], [0x270a, 0x270b], [0x2728, 0x2728], [0x274c, 0x274c],
  [0x274e, 0x274e], [0x2753, 0x2755], [0x2757, 0x2757], [0x2795, 0x2797], [0x27b0, 0x27b0], [0x27bf, 0x27bf],
  [0x2b1b, 0x2b1c], [0x2b50, 0x2b50], [0x2b55, 0x2b55], [0x1f1e6, 0x1f1ff],
]

const cells = (text: string) => {
  let n = 0
  for (const ch of text) {
    const c = ch.codePointAt(0)!
    if ((c >= 0x300 && c <= 0x36f) || c === 0x200b || c === 0x200d || (c >= 0xfe00 && c <= 0xfe0f)) continue
    const isWide =
      (c >= 0x1100 && c <= 0x115f) || (c >= 0x2e80 && c <= 0xa4cf) || (c >= 0xac00 && c <= 0xd7a3) ||
      (c >= 0xf900 && c <= 0xfaff) || (c >= 0xfe30 && c <= 0xfe6f) || (c >= 0xff00 && c <= 0xff60) ||
      (c >= 0xffe0 && c <= 0xffe6) || (c >= 0x1f300 && c <= 0x1f64f) || (c >= 0x1f900 && c <= 0x1f9ff) ||
      (c >= 0x1f650 && c <= 0x1f6ff) || (c >= 0x1fa70 && c <= 0x1faff) || (c >= 0x20000 && c <= 0x3fffd) ||
      EMOJI_TWO.some(([lo, hi]) => c >= lo && c <= hi)
    n += isWide ? 2 : 1
  }

  return n
}

// A bubble's width for a text: its longest line, the row's own mark (`⏺ `) and the chrome (the bar
// and a blank on one side, a blank and a line on the other: four), but never past `cap`, which is
// the whole width the terminal gives, less one cell of margin: a long text fills the screen. The
// engine's reply row asks for the whole width, so unlike the person's row it does not shrink to
// its text, and the width is set by a spacer beside the bubble. `extra` is for what a row keeps
// free beyond that (the row for what you typed keeps a cell at its end: without it, the last word wraps).
const bubbleWidth = (text: string, cap: number, extra = 0) =>
  Math.min(cap, textWidth(text) + 2 + 4 + extra)

// The widest the engine draws a text: a plain line is its own width; a fenced block's line, with tabs at
// most 8 cells; a table, the sum of its columns' widest cells, each with a blank either side, and a
// border between and around them. Markup only ever shortens a line (`**` and links are not drawn), so
// counting it is on the safe side. Two cells of slack go on a table or a block, which the engine draws
// itself and which wraps when it is a cell short.
const textWidth = (text: string) => {
  let widest = 0
  let fenced = false
  let table: number[] = []
  const endTable = () => {
    if (table.length > 0) widest = Math.max(widest, table.reduce((sum, w) => sum + w + 2, 0) + table.length + 1 + 2)
    table = []
  }
  for (const line of text.split('\n')) {
    const isFence = /^\s*(?:```|~~~)/.test(line)
    if (isFence) {
      endTable()
      fenced = !fenced
      widest = Math.max(widest, 2)
    } else if (fenced) {
      widest = Math.max(widest, cells(line.replace(/\t/g, ' '.repeat(8))) + 2)
    } else if (/^\s*\|/.test(line)) {
      // A row of cells; the line of dashes under the header is not drawn as a row.
      const row = line.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim())
      if (!row.every(cell => /^:?-+:?$/.test(cell))) row.forEach((cell, i) => (table[i] = Math.max(table[i] ?? 0, cells(cell))))
    } else {
      endTable()
      widest = Math.max(widest, cells(line))
    }
  }
  endTable()

  return widest
}


// The widest table of a markdown text, as the engine draws it when it has room: the columns' widest cells, each with a blank
// either side, and a border between and around them (0 for no table; a fenced block's lines are not tables).
const tableWidth = (text: string) => {
  let widest = 0
  let fenced = false
  let table: number[] = []
  const end = () => {
    if (table.length > 0) widest = Math.max(widest, table.reduce((sum, w) => sum + w + 2, 0) + table.length + 1)
    table = []
  }
  for (const line of text.split('\n')) {
    if (/^\s*(?:```|~~~)/.test(line)) {
      end()
      fenced = !fenced
    } else if (!fenced && /^\s*\|/.test(line)) {
      const row = line.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim())
      if (!row.every(cell => /^:?-+:?$/.test(cell))) row.forEach((cell, i) => (table[i] = Math.max(table[i] ?? 0, cells(cell))))
    } else {
      end()
    }
  }
  end()

  return widest
}

// A table is drawn by the engine as a box of lines, to its own width, or when that is more than the row has, to the row's
// width plus one: a cell too many, which the terminal wraps, so every line of the table breaks in two and the borders land on
// the wrong rows. A bubble takes six cells from the row (the bar, a blank either side and its far line, and the engine's own
// two-cell margin), so a table wider than the terminal less eight (the six and two cells of slack) is not drawn in a
// bubble: the engine draws the reply as it does without one, with the whole width.
const tableFits = (text: string, columns: number | undefined) => tableWidth(text) + 8 <= (columns ?? 100)

// Is there text a person reads? A block with none (blank, or whitespace) is not a message and gets
// no bubble, bar, label or icon; the engine's row stays as it is.
const hasText = (text: string) => text.trim() !== ''

// Is this user row something the person typed to Claude? A prompt, with words in it, that is not a
// slash command (`/plugin install`, `/ecm`: a command to the app, drawn by the engine as its own
// row with its output beneath), and not a notification, another session's message or a trigger.
const isTyped = (origin: string, text: string) => origin === 'composer' && hasText(text) && !text.trimStart().startsWith('/')

// A column one cell wide for the bold bar, in normal flow (no `absolute` piece, which the terminal
// misplaces when a row is only partly on screen: it draws the piece against the visible part, so a
// scrolled bubble got edges at the top of the screen and bars running past its end). The column
// stretches to the height of the row beside it; its middle is a clipped run of the bar character
// (the `height` of 1 and `flexGrow` make it as tall as the room left, and `overflow` cuts the
// rest), so no height is ever guessed. `caps` adds the end cells, for a bubble. `marginTop` starts
// it lower, to skip the blank row the engine draws above a message.
const barColumn = (
  { Box, Text }: Elements,
  color: string,
  side: 'left' | 'right',
  caps: boolean,
  marginTop = 0,
) => {
  const bar = BARS[side]

  return (
    <Box flexDirection="column" width={1} flexShrink={0} {...(marginTop > 0 ? { marginTop } : {})}>
      {caps ? <Text color={color}>{bar.top}</Text> : null}
      <Box height={1} flexGrow={1} overflow="hidden">
        <Text color={color} inverse={bar.inverse}>{`${bar.body}\n`.repeat(400)}</Text>
      </Box>
      {caps ? <Text color={color}>{bar.bottom}</Text> : null}
    </Box>
  )
}

// The thin lines of a bubble, by style. `top` and `bottom` are what the lines are drawn with, `left` and `right` the sides,
// and `tl tr bl br` the corners on the side with no bar (on the bar's side the lines run across the bar's column). Every
// character is one cell wide in JetBrains Mono and Menlo, so no width the bubbles count changes with the style. The
// box-drawing ones are drawn by the terminal itself.
//   solid ┌──┐ │ └──┘    dashed ╭─ ─╮ │ ╰─ ─╯    cloud ⎛∩∩⎞ ( ) ⎝∪∪⎠    cloud2 ╭~~╮ ( ) ╰~~╯
// `dash`: the unit of a dashed line (a dash and a gap) and the sides then run a line on and a line off.
type BubbleLines = { top: string; bottom: string; left: string; right: string; tl: string; tr: string; bl: string; br: string; dash?: string }
const BUBBLE_STYLES: Record<string, BubbleLines> = {
  solid: { top: '─', bottom: '─', left: '│', right: '│', tl: '┌', tr: '┐', bl: '└', br: '┘' },
  dashed: { top: '─', bottom: '─', left: '│', right: '│', tl: '╭', tr: '╮', bl: '╰', br: '╯', dash: '─ ' },
  cloud: { top: '∩', bottom: '∪', left: '(', right: ')', tl: '⎛', tr: '⎞', bl: '⎝', br: '⎠' },
  cloud2: { top: '~', bottom: '~', left: '(', right: ')', tl: '╭', tr: '╮', bl: '╰', br: '╯' },
}
const BUBBLE_STYLE_NAMES = Object.keys(BUBBLE_STYLES)

// A dashed line of `n` cells from `unit` (a dash and a gap): it starts with a dash and ends with one, so it meets a corner at each
// end with a dash whatever `n` is; when `n` is even one gap in the middle is a cell wider.
const dashLine = (unit: string, n: number) => {
  let line = unit.repeat(Math.ceil(n / unit.length) + 1).slice(0, n)
  if (line.endsWith(' ')) {
    const kept = line.trimEnd()
    const middle = Math.floor(kept.length / 2)
    line = kept.slice(0, middle) + ' '.repeat(n - kept.length) + kept.slice(middle)
  }

  return line
}

// A bubble's plain rectangle, built in normal flow around the engine's row: a top line, the row
// between a bar and a thin line, a bottom line. The bar is on `side`; the other side has the thin
// line, and the bar side has no thin line at all. Three rows in a column, no `absolute` piece and
// no border, so the terminal cuts it correctly when it is partly scrolled off, and no ancestor of
// the engine's row has `overflow` or a number for a `width` (the engine refuses those). The thin
// lines are clipped runs (`width: 0` and `flexGrow` make them as long as the row is wide, and
// `overflow` cuts the rest of the 500), so no width is guessed either.
//    ▄──────┐        ┌──────▄
//    ▊ text │        │ text ▎        (▎ is drawn inverse: the bar is its right 6/8)
//    ▀──────┘        └──────▀
//
// `edgeIcons` puts the copy icons on the bottom line, at the end by the bar (the left for Claude, the right for you): a
// slot between the line's pieces that shows only while the pointer is over the bubble (or always, with `always`).
// `hoverKey` makes the whole frame, thin lines included, the hover scope, so the pointer can go from the text to an icon
// on the line and the icons stay.
type EdgeIcons = { node: unknown; mode: CopyMode }
const bubbleFrame = (
  ui: Elements,
  color: string,
  side: 'left' | 'right',
  content: unknown,
  lines: BubbleLines = BUBBLE_STYLES.solid!,
  width = 500,
  edgeIcons?: EdgeIcons,
  hoverKey?: string,
) => {
  const { Box, Text } = ui
  const bar = BARS[side]
  const run = (up: boolean) => (
    <Box width={0} flexGrow={1} height={1} overflow="hidden">
      <Text color={color}>{(up ? lines.top : lines.bottom).repeat(500)}</Text>
    </Box>
  )
  // The icons' slot is a Box the terminal reveals under the pointer (`display: none` until then, so it takes no room and
  // the line runs on unbroken): the icons with a blank on each side. Shown, it takes its width from the line, which is a clipped
  // run that gives way, so the bubble's width and every other cell stay where they are. No absolute piece.
  const slot = (icons: EdgeIcons, extraRight = 0) => (
    <Box
      flexShrink={0}
      paddingLeft={1}
      paddingRight={1 + extraRight}
      display={icons.mode === 'always' ? 'flex' : 'none'}
      {...(icons.mode === 'hover' ? { hover: { display: 'flex' } } : {})}
    >
      {icons.node as never}
    </Box>
  )
  const corner = (up: boolean) => (side === 'left' ? (up ? lines.tr : lines.br) : up ? lines.tl : lines.bl)
  const edge = (up: boolean) => {
    // A bar with caps (`full`, `line`) keeps them; the 75% bar has none, so the line itself runs across its column.
    const capChar = bar.top === '─' ? (up ? lines.top : lines.bottom) : up ? bar.top : bar.bottom
    const cap = <Text color={color}>{capChar}</Text>
    const turn = <Text color={color}>{corner(up)}</Text>
    // A dashed line is drawn whole (the cells over the bar's column included), cut to the frame's width less the corner.
    if (lines.dash !== undefined) {
      const whole = dashLine(lines.dash, width - 1)
      if (up || edgeIcons === undefined) {
        const dashes = (
          <Box width={0} flexGrow={1} height={1} overflow="hidden">
            <Text color={color}>{whole}</Text>
          </Box>
        )

        return <Box>{side === 'left' ? dashes : turn}{side === 'left' ? turn : dashes}</Box>
      }
      // With the icons' slot the bottom line is three pieces: the cell over the bar's column, the slot, and the run to the
      // corner. Slot hidden, they make the same whole line. Shown, the run is cut at its end. Yours is cut next to the slot
      // (a blank there, so any cut will do). Claude's is cut next to the corner, and the pattern is a dash on every other
      // cell counted from that corner: with the slot seven cells wide the cut leaves a gap against the corner, so the slot is
      // one cell wider on its right (eight) and the line ends with a dash against the corner, as when it is whole.
      const slotted = slot(edgeIcons, side === 'left' ? 1 : 0)
      const piece = (text: string) => (
        <Box width={0} flexGrow={1} height={1} overflow="hidden">
          <Text color={color}>{text}</Text>
        </Box>
      )

      return side === 'left' ? (
        <Box>
          <Text color={color}>{whole.slice(0, 1)}</Text>
          {slotted}
          {piece(whole.slice(1))}
          {turn}
        </Box>
      ) : (
        <Box>
          {turn}
          {piece(whole.slice(0, -1))}
          {slotted}
          <Text color={color}>{whole.slice(-1)}</Text>
        </Box>
      )
    }

    // The bottom line, with the icons' slot at the bar's end: right after Claude's bar cap, right before yours.
    const icons = !up && edgeIcons !== undefined ? slot(edgeIcons) : null

    return (
      <Box>
        {side === 'left' ? cap : turn}
        {side === 'left' ? icons : null}
        {run(up)}
        {side === 'left' ? null : icons}
        {side === 'left' ? turn : cap}
      </Box>
    )
  }
  const far = (
    <Box flexDirection="column" width={1} flexShrink={0}>
      <Box height={1} flexGrow={1} overflow="hidden">
        <Text color={color}>{`${side === 'left' ? lines.right : lines.left}\n${lines.dash === undefined ? '' : ' \n'}`.repeat(400)}</Text>
      </Box>
    </Box>
  )

  return (
    <Box flexDirection="column" flexShrink={1} {...(hoverKey !== undefined ? { key: hoverKey } : {})}>
      {edge(true)}
      <Box>
        {side === 'left' ? barColumn(ui, color, 'left', false) : far}
        <Box flexGrow={1} flexShrink={1} paddingX={1}>
          <Box marginTop={-1}>{content as never}</Box>
        </Box>
        {side === 'left' ? far : barColumn(ui, color, 'right', false)}
      </Box>
      {edge(false)}
    </Box>
  )
}

// What a bubble's bottom line gets: the icons and when they show, or nothing with icons off.
const edgeIconsOf = async ($: Call, ui: Elements, id: string, text: string, side: 'left' | 'right'): Promise<EdgeIcons | undefined> => {
  const mode = await copyMode($)

  return mode === 'off' ? undefined : { node: await messageIcons($, ui, id, text, side), mode }
}

// A message's two icons, the copy icon and the card icon, side by side.
const messageIcons = async ($: Call, ui: Elements, id: string, text: string, side: 'left' | 'right') => {
  const { Box } = ui
  const glyph = await copyGlyphOf($)
  const isPicture = await picturesDrawn($)

  return (
    <Box gap={isPicture ? 1 : 0}>
      {iconButton(ui, `copy:${id}`, COPY_ICON_PNG, COPY_ICON_HOT_PNG, glyph, isPicture, surface => copyText($, text, side === 'left' ? 'the reply' : 'your message', surface))}
      {iconButton(ui, `card:${id}`, CARD_ICON_PNG, CARD_ICON_HOT_PNG, CARD_GLYPH, isPicture, () => copyCard($, text, side))}
    </Box>
  )
}

// Does a message get a bubble (and so its icons on the bubble's bottom line)? Yours: what you typed; Claude's: any reply
// with text that is not a summary. Both only with bubbles on and a window wide enough.
const yoursBubbled = ($: Call, e: { props: { origin: { kind: string }; text: string }; viewport?: { columns?: number } }) =>
  isTyped(e.props.origin.kind, e.props.text) && isBubbled($, e.viewport?.columns)

const copyMode = async ($: Call): Promise<CopyMode> => (await read($, copyIcons)) as CopyMode

// One character the icon can be: a single code point, not a control or a blank, and one or two
// cells wide. (A combining mark, a joiner or a zero-width space is no cell at all.)
const isGlyph = (text: string) => {
  const chars = Array.from(text)
  if (chars.length !== 1) return false
  const c = chars[0]!.codePointAt(0)!
  if (c < 0x20 || (c >= 0x7f && c <= 0x9f) || /\s/.test(chars[0]!)) return false
  const width = cells(chars[0]!)

  return width === 1 || width === 2
}

// The icon's label: the glyph with room around it. The terminal inverts exactly the cells the
// label takes when the pointer is on it. A one-cell glyph may be drawn much wider than its cell
// by a fallback font (a user saw ⧉ run into its neighbour even with three blanks between), so
// it gets one space before and three after, a block of five, and what spills to the right lands
// on an inverted space. It sits one cell in from the block's left edge, so it only ever spills
// rightwards. A two-cell glyph already fills its block: one space each side.
// (Padding has to be real spaces: a variation selector, U+FE0E or U+FE0F, leaves the width at
// one cell, and a hair or thin space, U+200A or U+2009, is counted as a whole cell.)
// A glyph as the text of a button where no picture is drawn, and one blank after it: the gap to the next icon, and room for a
// one-cell glyph a fallback font draws wider than its cell to spill into (the pointer's inverted block then covers all of it).
const labelFor = (glyph: string) => `${glyph} `

// The last thing you typed: a user row with text of its own (a tool's result is a user row with none), not a slash command.
const lastUserText = async ($: Call) => {
  const rows = await $.session.messages({ last: 60 }).catch(() => null)
  if (rows === null || !Array.isArray(rows)) return undefined

  for (const row of [...rows].reverse()) {
    if (row.role === 'user' && row.text.trim() !== '' && !row.text.trimStart().startsWith('/')) return row.text
  }

  return undefined
}

const copyGlyphOf = async ($: Call) => {
  const glyph = (await read($, copyGlyph)) as string

  return isGlyph(glyph) ? glyph : DEFAULT_COPY_GLYPH
}

const iconLabel = async ($: Call) => {
  const glyph = (await read($, copyGlyph)) as string

  return labelFor(isGlyph(glyph) ? glyph : DEFAULT_COPY_GLYPH)
}

const setCopyGlyph = async ($: Call, glyph: string) => {
  await update($, copyGlyph, () => glyph)
  await $.store.set('copyGlyph', glyph)
}

const setCopyMode = async ($: Call, mode: CopyMode) => {
  await update($, copyIcons, () => mode)
  await $.store.set('copy', mode)
}

const setQuote = async ($: Call, isOn: boolean) => {
  await update($, quote, () => isOn)
  await $.store.set('quote', isOn)
}

// Bubbles are on and the terminal is wide enough to draw one: when not, the quote line and the
// labels have to stand in, or a narrow terminal would show neither.
const isBubbled = async ($: Call, columns: number | undefined, text?: string) =>
  (await read($, bubbles)) && (columns ?? 100) >= MIN_BUBBLE_COLUMNS && (text === undefined || tableFits(text, columns))

const bubbleLines = async ($: Call) => BUBBLE_STYLES[(await read($, bubbleStyle)) as string] ?? BUBBLE_STYLES.solid!

const setBubbleStyle = async ($: Call, name: string) => {
  await update($, bubbleStyle, () => name)
  await $.store.set('bubbleStyle', name)
}

const setBubbles = async ($: Call, isOn: boolean) => {
  await update($, bubbles, () => isOn)
  await $.store.set('bubbles', isOn)
}

// `/ecm img <path>` pins a picture above the prompt, `/ecm img off` hides it, `/ecm img --open <path>`
// opens the file in the default app. `arg` is what follows `img`.
const imgCommand = async ($: Call, raw: string) => {
  const say = (text: string) => ({ text, isTextDisplayOnly: true as const })
  const arg = raw.trim().replace(/^(['"])(.*)\1$/, '$2')

  if (arg === '') {
    const box = await read($, shown)

    return say(`usage: /ecm img <path> | --open <path> | off${box === null ? '' : ` (showing ${(box.path ?? '').split('/').pop()})`}`)
  }
  if (arg === 'off') {
    await update($, shown, () => null)

    return say('img: hidden')
  }
  if (arg === '--open' || arg.startsWith('--open ')) {
    const target = await expand($, arg.slice(6).trim().replace(/^(['"])(.*)\1$/, '$2'))
    // `open` runs whatever the path is: only an absolute path to a picture.
    if (!target.startsWith('/') || !OPENABLE.test(target)) {
      return say('usage: /ecm img --open <absolute path to a png/jpg/gif/webp/heic>')
    }
    const stat = await $.fs.stat(target).catch(() => null)
    if (stat === null || stat.kind !== 'file') return say(`img: no such file: ${target}`)
    const ran = await $.process.run(['open', target]).catch(() => null)

    return say(ran !== null && ran.exitCode === 0 ? `img: opened ${target}` : `img: open failed: ${target}`)
  }

  const path = await expand($, arg)
  const pic = await toPng($, { path }).catch(() => null)
  if (pic === null) return say(`img: not a picture I can show: ${path}`)

  lastPicture = pic
  const box: Shown = { ...pic, path }
  await update($, shown, () => box)

  return say(`img: ${altFor(path, pic)}`)
}

// Pictures you attached to a prompt (pasted, or a path dropped in the prompt box), by the text of the
// message that carries them (`[Image #1] what is this?`). The engine hands over the bytes only inside the
// `prompt.submit` that lists them, so they are read there and kept, as ready-to-draw PNGs. A message that
// is submitted again with the same text replaces them.
// ponytail: lost on a reload or a resume, when the row shows its `[Image #1]` text alone, as before.
const attached = new Map<string, Pic[]>()
const MAX_ATTACHED = 6

// The whole of an attached item, base64: the engine answers 4 MiB at a time.
const readAttached = async ($: Call, id: string) => {
  let base64 = ''
  let offset: number | undefined
  for (let i = 0; i < 16; i++) {
    const part = await $.prompt.media(offset === undefined ? { id } : { id, offset })
    if (part.unreadable !== undefined || part.deny !== undefined || part.type !== 'image') return undefined
    base64 += part.base64
    if (part.next === undefined) return base64
    offset = part.next
  }

  return undefined
}

// A short key for a message's text, so a picture's fold state is the same whatever id its row has.
const textKey = (text: string) => {
  let h = 0
  for (const ch of text) h = (h * 31 + ch.codePointAt(0)!) >>> 0

  return `${h.toString(36)}${text.length.toString(36)}`
}

// ecm is for the terminal: it draws nothing, writes nothing and says nothing on Claude Desktop, in an editor or in a headless run.
// Every render hook names `surface: 'terminal'` in its matcher, so a render asked for by another surface is never heard. A start
// that is not on the terminal registers no command and starts no state, and a hook that is not asked for a surface (a tool call, a
// submit) looks at where the session draws (`$.session.surfaces()` lists them all: a terminal session may have an app attached too).
const inTerminal = ($: Call) => $.session.surfaces().then(surfaces => surfaces.includes('terminal'), () => false)

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    if (e.surface !== 'terminal') return next(e)
    await $.command.register({
      name: 'ecm',
      description: 'ecm mods: pictures (img, fold, unfold), labels, bubbles, quote, copy',
      argumentHint: 'img <path>|--open <path>|off | fold | unfold | labels on|off | bubbles on|off|style <name> | quote on|off | copy icons hover|always|off|glyph <c>|last|code [n]|image|card [user|rendered|raw]',
    })
    // A failed read leaves labels off; it never stops the rest of session.start.
    if ((await $.store.get('labels').catch(() => undefined)) === true) await update($, labels, () => true)
    // A saved on or off is followed (the atom starts on); only a missing key leaves the default.
    const savedBubbles = await $.store.get('bubbles').catch(() => undefined)
    if (typeof savedBubbles === 'boolean') await update($, bubbles, () => savedBubbles)
    const savedStyle = await $.store.get('bubbleStyle').catch(() => undefined)
    if (typeof savedStyle === 'string' && BUBBLE_STYLE_NAMES.includes(savedStyle)) await update($, bubbleStyle, () => savedStyle)
    const savedQuote = await $.store.get('quote').catch(() => undefined)
    if (typeof savedQuote === 'boolean') await update($, quote, () => savedQuote)
    const savedCard = await $.store.get('cardMode').catch(() => undefined)
    if (typeof savedCard === 'string' && CARD_MODES.includes(savedCard)) await update($, cardMode, () => savedCard)
    const savedGlyph = await $.store.get('copyGlyph').catch(() => undefined)
    if (typeof savedGlyph === 'string' && isGlyph(savedGlyph)) await update($, copyGlyph, () => savedGlyph)
    const savedCopy = await $.store.get('copy').catch(() => undefined)
    if (typeof savedCopy === 'string' && COPY_MODES.includes(savedCopy)) await update($, copyIcons, () => savedCopy)
    await herdrHint($)

    return next(e)
  })

  on('tool.call', { tool: 'Read' }, async ($, e, next) => {
    if (!(await inTerminal($))) return next(e)
    if (e.tool_use_id !== undefined) readPaths.set(e.tool_use_id, e.file_path)

    return next(e)
  }).catch(($, e, next) => next(e)) // only a note-taker: never get in a Read's way

  on('command.run', { command: 'ecm' }, async ($, e) => {
    const say = (text: string) => ({ text, isTextDisplayOnly: true as const })
    const [word, rest, third] = e.args.trim().split(/\s+/)

    if (word === 'fold' || word === 'unfold') return say(await setFold($, word === 'fold'))
    if (word === 'img') return imgCommand($, e.args.trim().slice(3).trim())
    // /ecm zoom [close]: the picture pinned by /ecm img, else the last one drawn, large in the zoom pane.
    if (word === 'zoom') {
      if (rest === 'close') {
        await $.ui.close({ id: ZOOM_ID }).catch(() => undefined)

        return say('zoom closed')
      }
      const box = await read($, shown)
      const pic = box ?? lastPicture
      if (pic === null) return say('no picture seen yet')
      const done = await zoomIn($, pic, box?.path)

      return say(done === 'zoom' ? 'zoom: Esc or x closes it' : done)
    }
    if (word === 'labels' && (rest === 'on' || rest === 'off')) {
      await setLabels($, rest === 'on')

      return say(`labels ${rest}`)
    }
    if (word === 'copy') {
      // /ecm copy icons hover|always|off (on = hover): when the copy icons show.
      if (rest === 'icons' || rest === 'on' || rest === 'off') {
        const wanted = rest === 'icons' ? third : rest === 'on' ? 'hover' : 'off'
        if (wanted === undefined || !COPY_MODES.includes(wanted)) {
          return say(`copy icons are ${await copyMode($)}: /ecm copy icons hover|always|off`)
        }
        await setCopyMode($, wanted as CopyMode)

        return say(`copy icons ${wanted}`)
      }
      // /ecm copy glyph [character | reset]: which character the icon is.
      if (rest === 'glyph') {
        const current = (await read($, copyGlyph)) as string
        if (third === undefined) return say(`copy glyph is ${current}: /ecm copy glyph <one character> | reset`)
        const wanted = third === 'reset' ? DEFAULT_COPY_GLYPH : third
        if (!isGlyph(wanted)) return say('copy glyph needs exactly one visible character, one or two cells wide: /ecm copy glyph ⧉')
        await setCopyGlyph($, wanted)

        return say(`copy glyph ${wanted}`)
      }
      if (rest === 'last') {
        const text = await lastReply($)

        return say(text === undefined ? 'no reply to copy yet' : await copyText($, text, `the last reply (${text.length} characters)`))
      }
      if (rest === 'code') {
        const text = await lastReply($, true)
        const blocks = text === undefined ? [] : codeBlocks(text)
        if (blocks.length === 0) return say('no code block in a recent reply')
        // No number: the last block, which is usually the finished one.
        const n = third === undefined ? blocks.length : Number(third)
        const block = blocks[n - 1]
        if (!Number.isInteger(n) || block === undefined) return say(`there are ${blocks.length} code blocks in the last reply: /ecm copy code 1..${blocks.length}`)

        return say(await copyText($, block, `code ${n} of ${blocks.length}`))
      }
      // /ecm copy card [user]: Claude's last reply (or your last message) drawn as a picture; `card rendered|raw` is how it is drawn.
      if (rest === 'card' && (third === 'rendered' || third === 'raw')) {
        await update($, cardMode, () => third)
        await $.store.set('cardMode', third)

        return say(`card ${third}`)
      }
      if (rest === 'card') {
        const mine = third === 'user'
        const text = mine ? await lastUserText($) : await lastReply($)

        return say(text === undefined ? (mine ? 'no message of yours to draw yet' : 'no reply to draw yet') : await copyCard($, text, mine ? 'right' : 'left'))
      }
      if (rest === 'image') {
        return say(lastPicture === null ? 'no picture seen yet' : await copyImage($, lastPicture))
      }

      return say(`copy icons are ${await copyMode($)}: /ecm copy icons hover|always|off · last · code [n] · image · card [user|rendered|raw]`)
    }
    if (word === 'quote' && (rest === 'on' || rest === 'off')) {
      await setQuote($, rest === 'on')

      return say(`quote line ${rest}`)
    }
    if (word === 'quote') return say(`quote line is ${(await read($, quote)) ? 'on' : 'off'} (/ecm quote on|off)`)
    if (word === 'bubbles' && (rest === 'on' || rest === 'off')) {
      await setBubbles($, rest === 'on')

      return say(`bubbles ${rest}`)
    }
    if (word === 'bubbles' && rest === 'style') {
      const current = (await read($, bubbleStyle)) as string
      if (third === undefined) return say(`bubble style is ${current}: /ecm bubbles style ${BUBBLE_STYLE_NAMES.join('|')}`)
      if (!BUBBLE_STYLE_NAMES.includes(third)) {
        const message = `no bubble style "${third}": ${BUBBLE_STYLE_NAMES.join(' | ')}`
        $.ui.toast(message)

        return say(message)
      }
      await setBubbleStyle($, third)

      return say(`bubble style ${third}`)
    }
    if (word === 'bubbles') {
      return say(`bubbles are ${(await read($, bubbles)) ? 'on' : 'off'}, style ${(await read($, bubbleStyle)) as string} (/ecm bubbles on|off · /ecm bubbles style ${BUBBLE_STYLE_NAMES.join('|')})`)
    }
    if (word === 'labels') return say(`labels are ${(await read($, labels)) ? 'on' : 'off'} (/ecm labels on|off)`)

    return say('usage: /ecm img <path>|--open <path>|off | zoom [close] | fold | unfold | labels on|off | bubbles on|off|style <name> | quote on|off | copy icons hover|always|off|glyph <c>|last|code [n]|image|card [user|rendered|raw]')
  })

  // The zoom pane: the picture as large as the pane lets it be, its name and whole size, and what to do with it.
  on('ui.render', { component: 'Pane', requestId: ZOOM_ID, surface: 'terminal' }, async ($, e, next) => {
    const pic = await read($, zoomed)
    if (pic === null) return next(e)

    const { Box, Text, Button, Image } = $.ui.resolve(e)
    const whole = pic.full ?? pic
    const fit = fillCells(pic, e.props.bodyColumns, Math.max(1, e.props.scroll.bodyRows - 2))
    const name = pic.path === undefined ? 'image' : pic.path.split('/').pop()

    return (
      <Box flexDirection="column">
        <Text bold>{`${name} ${whole.width}x${whole.height}`}</Text>
        <Image source={{ png: pic.png }} columns={fit.columns} rows={fit.rows} alt={altFor(pic.path, pic)} />
        <Box gap={2}>
          <Button key="zoom-open" label="Open original [o]" hotkey="o" onPress={() => openOriginal($, pic, pic.path).then(message => $.ui.toast(message))} />
          <Button key="zoom-copy" label="Copy [c]" hotkey="c" onPress={press => copyImage($, pic, press.surface)} />
          <Button key="zoom-close" label="Close [x]" hotkey="x" onPress={() => $.ui.close({ id: ZOOM_ID })} />
        </Box>
      </Box>
    )
  })

  on('ui.render', { component: 'AbovePrompt', surface: 'terminal' }, async ($, e, next) => {
    const box = await read($, shown)
    if (box === null || e.props.hasSurvey) return next(e)

    const ui = $.ui.resolve(e)
    const { Box, Button } = ui
    const rec = await read($, folded)
    // The fold line and the hide button take one row between them.
    const rows = pictureRows($, ui, rec, [{ key: 'band', pic: box, path: box.path, hotkey: 'f', copyHotkey: 'c', zoomHotkey: 'z' }], e.props.bodyColumns, Math.min(MAX_ROWS, e.props.maxRows - 1), (await copyMode($)) === 'off' ? 'off' : 'always', await iconLabel($))

    return (
      <Box flexDirection="column">
        {rows}
        <Button key="hide" label="Hide picture [h]" hotkey="h" onPress={() => update($, shown, () => null)} />
      </Box>
    )
  })

  // Automatic (a): a picture the model Read, under its result row.
  on('ui.render', { component: 'ToolResult', surface: 'terminal' }, async ($, e, next) => {
    const b64 = e.props.tool === 'Read' && !e.props.isErrored ? readImage(e.props.output) : undefined
    const pic = b64 === undefined ? null : await once(`r:${e.props.tool_use_id}`, () => toPng($, { base64: b64 }))
    if (pic === null) return next(e)

    const rec = await read($, folded)
    const item = { key: `r:${e.props.tool_use_id}`, pic, path: readPaths.get(e.props.tool_use_id) }
    const { Box } = $.ui.resolve(e)

    return (
      <Box flexDirection="column">
        {await next(e)}
        {pictureRows($, $.ui.resolve(e), rec, [item], (e.viewport?.columns ?? 80) - 4, MAX_ROWS, await copyMode($), await iconLabel($))}
      </Box>
    )
  })

  // Automatic (a), folded: Read runs are one count line, so the group draws them.
  on('ui.render', { component: 'ToolGroup', surface: 'terminal' }, async ($, e, next) => {
    const items: Item[] = []
    for (const call of e.props.calls) {
      const b64 = call.tool === 'Read' && !call.isErrored ? readImage(call.output) : undefined
      if (b64 === undefined || items.length >= MAX_PER_ROW) continue
      const pic = await once(`r:${call.tool_use_id}`, () => toPng($, { base64: b64 }))
      const path = (call.input as { file_path?: string } | undefined)?.file_path
      // The same key the Read's own ToolResult row would use.
      if (pic !== null) items.push({ key: `r:${call.tool_use_id}`, pic, path })
    }
    if (items.length === 0) return next(e)

    const rec = await read($, folded)
    const { Box } = $.ui.resolve(e)

    return (
      <Box flexDirection="column">
        {await next(e)}
        {pictureRows($, $.ui.resolve(e), rec, items, (e.viewport?.columns ?? 80) - 4, MAX_ROWS, await copyMode($), await iconLabel($))}
      </Box>
    )
  })

  // Automatic (b): picture paths in the model's text, under that block.
  on('ui.render', { component: 'AssistantMessage', surface: 'terminal' }, async ($, e, next) => {
    const paths = [...new Set(e.props.text.match(PATH) ?? [])].slice(0, MAX_PER_ROW)
    const items: Item[] = []
    for (const raw of paths) {
      const path = await expand($, raw)
      const stat = await $.fs.stat(path).catch(() => null)
      if (stat === null || stat.kind !== 'file') continue
      const pic = await once(`p:${path}:${stat.mtimeMs}:${stat.size}`, () => toPng($, { path }))
      // Per message and path: the same path in another reply folds on its own.
      if (pic !== null) items.push({ key: `m:${e.requestId}:${path}`, pic, path })
    }
    if (items.length === 0) return next(e)

    const rec = await read($, folded)
    const { Box } = $.ui.resolve(e)

    return (
      <Box flexDirection="column">
        {await next(e)}
        {pictureRows($, $.ui.resolve(e), rec, items, (e.viewport?.columns ?? 80) - 4, MAX_ROWS, await copyMode($), await iconLabel($))}
      </Box>
    )
  })

  // What you attached to your prompt (an image pasted or dropped in): kept at the submit, shown under your message.
  on('prompt.submit', async ($, e, next) => {
    if (!(await inTerminal($))) return next(e)
    const pics: Pic[] = []
    for (const item of e.attachments ?? []) {
      if (item.type !== 'image' || item.id === undefined || pics.length >= MAX_ATTACHED) continue
      const base64 = await readAttached($, item.id).catch(() => undefined)
      const pic = base64 === undefined ? null : await toPng($, { base64 }).catch(() => null)
      if (pic !== null) pics.push(pic)
    }
    if (pics.length > 0) attached.set(e.text, pics)

    return next(e)
  }).catch(($, e, next) => next(e)) // a submit never waits on a picture that would not read

  on('ui.render', { component: 'UserMessage', surface: 'terminal' }, async ($, e, next) => {
    const pics = e.props.origin.kind === 'composer' ? attached.get(e.props.text) : undefined
    if (pics === undefined) return next(e)

    const ui = $.ui.resolve(e)
    const { Box } = ui
    const columns = e.viewport?.columns ?? 80
    const rec = await read($, folded)
    const items = pics.map((pic, i) => ({ key: `up:${textKey(e.props.text)}:${i}`, pic, path: undefined }))
    // Under the message, on the side it sits: right when a bubble is drawn.
    const isBubble = await isBubbled($, e.viewport?.columns)

    return (
      <Box flexDirection="column">
        {await next(e)}
        <Box justifyContent={isBubble ? 'flex-end' : 'flex-start'} paddingRight={isBubble ? 1 : 0}>
          <Box flexDirection="column">
            {pictureRows($, ui, rec, items, columns - 6, MAX_ROWS, await copyMode($), await iconLabel($))}
          </Box>
        </Box>
      </Box>
    )
  })

  // Copy icons: a lone ◫ under a message and under a code block, beside a picture. The raw text
  // (markdown as written, no wrapping, no border) goes on the clipboard. The icon
  // is a Box that is `display: none` until the pointer is over its keyed parent
  // (the terminal applies this itself, no hook runs), placed `absolute` so showing
  // it moves no row. Registered before the labels and bubbles hooks so they sit
  // outside them.
  // The icon goes on a row of its own *below* what it copies, so it never covers a
  // border or text. That row is reserved (a one-row Box) whether or not the pointer is
  // over it, so nothing moves when the icon appears; the icon alone is hidden until then.
  // It is an ordinary child of that row, not an `absolute` piece, which the terminal
  // misplaces when the row is partly scrolled off. `align` is the side it sits on, two
  // cells in.
  // This row is for a message with no bubble (bubbles off, or a window too narrow) and for a code block. A bubble puts the
  // message's icons on its own bottom line instead (`messageIcons`, `bubbleFrame`), so it reserves no row for them.
  const iconRow = (
    { Box }: Elements,
    mode: CopyMode,
    button: unknown,
  ) => (
    <Box height={1}>
      <Box
        display={mode === 'always' ? 'flex' : 'none'}
        {...(mode === 'hover' ? { hover: { display: 'flex' } } : {})}
      >
        {button as never}
      </Box>
    </Box>
  )

  on('ui.render', { component: 'UserMessage', surface: 'terminal' }, async ($, e, next) => {
    const mode = await copyMode($)
    if (e.props.origin.kind !== 'composer' || mode === 'off' || !hasText(e.props.text) || (await yoursBubbled($, e))) return next(e)

    const ui = $.ui.resolve(e)
    const { Box } = ui

    return (
      <Box key={`hv:${e.requestId}`} flexDirection="column">
        {await next(e)}
        {iconRow(ui, mode, await messageIcons($, ui, e.requestId, e.props.text, 'right'))}
      </Box>
    )
  })

  on('ui.render', { component: 'AssistantMessage', surface: 'terminal' }, async ($, e, next) => {
    const mode = await copyMode($)
    if (e.props.isSummary === true || mode === 'off' || !hasText(e.props.text) || (await isBubbled($, e.viewport?.columns, e.props.text))) return next(e)

    const ui = $.ui.resolve(e)
    const { Box } = ui

    return (
      <Box key={`hv:${e.requestId}`} flexDirection="column">
        {await next(e)}
        {iconRow(ui, mode, await messageIcons($, ui, e.requestId, e.props.text, 'left'))}
      </Box>
    )
  })

  // A top-level fenced block of a reply is its own component, so it gets its own
  // icon (one inside a list or a quote is not asked here; /ecm copy code reaches it).
  // The icon is in the band, at its top right, on a row of the band's own above the code: a flow row, no `absolute` piece
  // (which the terminal misplaces when a block is partly scrolled off). The row is always there (blank, in the band's
  // colour, until the pointer is over the block), so nothing moves when the icon shows, and a code line as wide as the band
  // cannot be covered. The Box that holds both is the hover scope.
  on('ui.render', { component: 'CodeBlock', surface: 'terminal' }, async ($, e, next) => {
    if (!e.props.isClosed) return next(e)

    const mode = await copyMode($)
    const ui = $.ui.resolve(e)
    const { Box } = ui
    const source = e.props.source
    // A background behind the code, as wide as the block's row whatever the lines hold (a Box in a
    // column stretches), so a block reads as code at a glance, with or without a bubble around it.
    // The engine draws some of a block's lines one cell wider than the Box they are in, and that cell took the background on those
    // rows only, so the band was ragged at its right end (and in a dashed bubble stuck out past the side line, which has a
    // blank on every other row). The Box is one cell wider than the row it is in, so the cell is the band's on every row.
    if (mode === 'off') return <Box backgroundColor={CODE_BG} marginRight={-1}>{await next(e)}</Box>
    const glyph = await copyGlyphOf($)
    const isPicture = await picturesDrawn($)

    return (
      <Box key={`hv:${e.requestId}`} flexDirection="column" backgroundColor={CODE_BG} marginRight={-1}>
        <Box height={1} justifyContent="flex-end" paddingRight={1}>
          <Box
            display={mode === 'always' ? 'flex' : 'none'}
            {...(mode === 'hover' ? { hover: { display: 'flex' } } : {})}
          >
            {iconButton(ui, `copycode:${e.requestId}`, COPY_ICON_PNG, COPY_ICON_HOT_PNG, glyph, isPicture, surface => copyText($, source, 'the code', surface))}
          </Box>
        </Box>
        {await next(e)}
      </Box>
    )
  })

  // Quote line: a bold line down the left of Claude's reply, as a markdown quote (>) has. The
  // engine's row (`next`) goes in unchanged, one blank cell to the right of the line. The line is
  // a column in normal flow beside the row, so it is as tall as the whole reply whatever it holds
  // (lists, code blocks, wrapped lines) and follows it when it is partly scrolled off; it starts
  // one row down to skip the blank row the engine puts above every message. Registered after the
  // copy hooks (so their icon row sits below the line, aligned with the text) and before the
  // labels hook (so the line is leftmost and the label follows it). With a bubble drawn there is no
  // line here: Claude's bubble has the same bar as its left edge instead. A block with no text
  // (blank, or a summary) is not a reply to mark.
  on('ui.render', { component: 'AssistantMessage', surface: 'terminal' }, async ($, e, next) => {
    if (e.props.isSummary === true || !hasText(e.props.text) || !(await read($, quote)) || (await isBubbled($, e.viewport?.columns, e.props.text))) return next(e)

    const ui = $.ui.resolve(e)
    const { Box } = ui

    return (
      <Box>
        {barColumn(ui, CLAUDE_COLOR, 'left', false, 1)}
        <Box paddingLeft={1} flexGrow={1} flexShrink={1}>{await next(e)}</Box>
      </Box>
    )
  })

  // The engine's rows start with a blank line, so the label gets the same margin.
  // Labels: tell the person's own prompts from Claude's text. Only the label is
  // added; the engine's row (`next`) is drawn as it was, text and all.
  // ponytail: fixed colours and words; a userConfig option if anyone asks.
  on('ui.render', { component: 'UserMessage', surface: 'terminal' }, async ($, e, next) => {
    // Only what the person typed: not a notification, another session or a trigger.
    if (!isTyped(e.props.origin.kind, e.props.text) || !(await read($, labels)) || (await isBubbled($, e.viewport?.columns))) return next(e)

    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box>
        <Box marginTop={1}>
          <Text color={USER_COLOR} bold>{LABEL_YOU}</Text>
        </Box>
        <Box flexGrow={1} flexShrink={1}>{await next(e)}</Box>
      </Box>
    )
  })

  on('ui.render', { component: 'AssistantMessage', surface: 'terminal' }, async ($, e, next) => {
    if (e.props.isSummary === true || !hasText(e.props.text) || !(await read($, labels)) || (await isBubbled($, e.viewport?.columns, e.props.text))) return next(e)

    const { Box, Text } = $.ui.resolve(e)
    // The first block of a reply carries the word; the rest are indented alike.
    const label = e.props.isFirstOfReply ? LABEL_CLAUDE : ' '.repeat(LABEL_CLAUDE.length)

    return (
      <Box>
        <Box marginTop={1}>
          <Text color={CLAUDE_COLOR} bold>{label}</Text>
        </Box>
        <Box flexGrow={1} flexShrink={1}>{await next(e)}</Box>
      </Box>
    )
  })

  // Bubbles: the person's own text on the right, Claude's on the left, each a plain rectangle with
  // a bold bar for one edge and no thin line on that side: Claude's bar is on the left, orange,
  // yours on the right, grey (the same bar). The rectangle is `bubbleFrame`, built in normal flow
  // around the engine's row; the engine's blank row above a message is cancelled by a negative
  // margin there, so the text sits on the first row inside.
  // Widths: both engine rows ask for the whole width, so a bubble's width is set by a spacer
  // beside it (an engine node may not sit under a Box with a `width`): from its text, up to the
  // whole width the terminal gives, less a cell of margin. A short text gives a small bubble, a
  // long one fills the screen.
  on('ui.render', { component: 'UserMessage', surface: 'terminal' }, async ($, e, next) => {
    if (!isTyped(e.props.origin.kind, e.props.text) || !(await read($, bubbles))) return next(e)
    // Too narrow for a bubble to be anything but a column of wrapped words.
    if ((e.viewport?.columns ?? 100) < MIN_BUBBLE_COLUMNS) return next(e)

    const ui = $.ui.resolve(e)
    const { Box } = ui
    // The engine's row for what you typed fills the width as well, so the spacer on the bubble's
    // left takes what its text does not need; a cell on the right is kept free.
    const columns = e.viewport?.columns ?? 100
    const spacer = Math.max(columns - 1 - bubbleWidth(e.props.text, columns - 1, 1), 0)

    return (
      <Box justifyContent="flex-end" paddingRight={1}>
        <Box width={spacer} flexShrink={0} />
        {bubbleFrame(ui, USER_COLOR, 'right', await next(e), await bubbleLines($), columns - 1 - spacer, await edgeIconsOf($, ui, e.requestId, e.props.text, 'right'), `hvb:${e.requestId}`) as never}
      </Box>
    )
  })

  on('ui.render', { component: 'AssistantMessage', surface: 'terminal' }, async ($, e, next) => {
    if (e.props.isSummary === true || !hasText(e.props.text) || !(await read($, bubbles))) return next(e)

    const ui = $.ui.resolve(e)
    const { Box } = ui
    const columns = e.viewport?.columns ?? 100
    if (columns < MIN_BUBBLE_COLUMNS || !tableFits(e.props.text, columns)) return next(e)
    // An engine node may not sit under a Box that has a `width`, so the width is
    // set by a spacer beside the bubble: the bubble takes what the spacer leaves.
    const spacer = Math.max(columns - bubbleWidth(e.props.text, columns - 1), 1)

    return (
      <Box justifyContent="flex-start">
        {bubbleFrame(ui, CLAUDE_COLOR, 'left', await next(e), await bubbleLines($), columns - spacer, await edgeIconsOf($, ui, e.requestId, e.props.text, 'left'), `hvb:${e.requestId}`) as never}
        <Box width={spacer} flexShrink={0} />
      </Box>
    )
  })
}
