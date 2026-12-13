import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Shown } from '../types'

const shown = atom({ plugin: 'img', key: 'shown' } as const, null, {
  shape: 'shown-2',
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
// An absolute or ~ path to a picture; not the tail of a URL.
const PATH = /(?<![\w:/.])(?:~|\/)[^\s'"`()<>[\]]*\.(?:png|jpe?g|gif|webp)(?![\w/])/gi

type Pic = { png: string; width: number; height: number }
type Call = EngineInterface

// Per-load memo: a row is redrawn often, a sips run is not cheap.
// ponytail: lost on reload and never trimmed; a bounded LRU if sessions get huge.
const memo = new Map<string, Promise<Pic | null>>()
let home = ''

const once = (key: string, make: () => Promise<Pic | null>) => {
  if (!memo.has(key)) memo.set(key, make().catch(() => null))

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

// A PNG of at most 2 MiB from a file (`path`) or from bytes (`base64`): as is
// when it already is one, else through sips (macOS), shrinking until it fits.
const toPng = async ($: Call, { path, base64 }: { path?: string; base64?: string }): Promise<Pic | null> => {
  let b64 = base64
  if (b64 === undefined && path !== undefined) {
    // Over 4 MiB `$.fs.read` rejects; sips below takes the path itself.
    b64 = await $.fs.read(path, { as: 'bytes' }).then(r => r.base64, () => undefined)
  }
  const size = b64 === undefined ? null : pngSize(b64)
  if (b64 !== undefined && size !== null && fits(b64)) return { png: b64, ...size }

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
    for (const max of origin > MAX_BYTES ? SIZES : [0, ...SIZES]) {
      if (max >= longest) continue
      const resize = max === 0 ? [] : ['-Z', String(max)]
      const ran = await $.process.run(['sips', '-s', 'format', 'png', ...resize, input, '--out', outFile])
      if (ran.exitCode !== 0) return null
      const { size } = await $.fs.stat(outFile)
      const { base64: png } = await $.fs.read(outFile, { as: 'bytes', offset: 0, length: Math.min(size, MAX_BYTES) })
      const out = pngSize(png)
      if (out === null) return null
      if (size <= MAX_BYTES) return { png, ...out }
      longest = Math.max(out.width, out.height)
    }

    return null
  } finally {
    for (const file of [inFile, outFile]) await $.fs.remove(file).catch(() => undefined)
    await $.fs.remove(tmp).catch(() => undefined)
  }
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

// What Read's `output` holds for a picture (BuiltinToolResults.Read, image).
const readImage = (output: unknown): string | undefined => {
  const o = output as { type?: string; file?: { base64?: unknown } } | undefined

  return o?.type === 'image' && typeof o.file?.base64 === 'string' ? o.file.base64 : undefined
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'img',
      description: 'Show a picture (png, jpg, heic, ...) above the prompt',
      argumentHint: '<path> | off',
    })

    return next(e)
  })

  // Manual: /img <path> pins a picture above the prompt, /img off hides it.
  on('command.run', { command: 'img' }, async ($, e) => {
    const say = (text: string) => ({ text, isTextDisplayOnly: true as const })
    const arg = e.args.trim().replace(/^(['"])(.*)\1$/, '$2')

    if (arg === '') return say('usage: /img <path> | /img off')
    if (arg === 'off') {
      await update($, shown, () => null)

      return say('img: hidden')
    }

    const path = await expand($, arg)
    const pic = await toPng($, { path }).catch(() => null)
    if (pic === null) return say(`img: not a picture I can show: ${path}`)

    const box: Shown = { ...pic, alt: `[img: ${path.split('/').pop()} ${pic.width}x${pic.height}]` }
    await update($, shown, () => box)

    return say(`img: ${box.alt}`)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const box = await read($, shown)
    if (box === null || e.props.hasSurvey) return next(e)

    const { Box, Button, Image } = $.ui.resolve(e)
    // Leave one row for the button.
    const fit = fitCells(box, e.props.bodyColumns, Math.min(MAX_ROWS, e.props.maxRows - 1))

    return (
      <Box flexDirection="column">
        <Image
          key="picture"
          source={{ png: box.png }}
          columns={fit.columns}
          rows={fit.rows}
          alt={box.alt}
        />
        <Button key="hide" label="Hide picture" onPress={() => update($, shown, () => null)} />
      </Box>
    )
  })

  // Automatic (a): a picture the model Read, under its result row.
  on('ui.render', { component: 'ToolResult' }, async ($, e, next) => {
    const b64 = e.props.tool === 'Read' && !e.props.isErrored ? readImage(e.props.output) : undefined
    const pic = b64 === undefined ? null : await once(`r:${e.props.tool_use_id}`, () => toPng($, { base64: b64 }))
    if (pic === null) return next(e)

    const { Box, Image } = $.ui.resolve(e)
    const fit = fitCells(pic, (e.viewport?.columns ?? 80) - 4, MAX_ROWS)

    return (
      <Box flexDirection="column">
        {await next(e)}
        <Image source={{ png: pic.png }} columns={fit.columns} rows={fit.rows} alt="[image]" />
      </Box>
    )
  })

  // Automatic (a), folded: Read runs are one count line, so the group draws them.
  on('ui.render', { component: 'ToolGroup' }, async ($, e, next) => {
    const pics: Pic[] = []
    for (const call of e.props.calls) {
      const b64 = call.tool === 'Read' && !call.isErrored ? readImage(call.output) : undefined
      if (b64 === undefined || pics.length >= MAX_PER_ROW) continue
      const pic = await once(`r:${call.tool_use_id}`, () => toPng($, { base64: b64 }))
      if (pic !== null) pics.push(pic)
    }
    if (pics.length === 0) return next(e)

    const { Box, Image } = $.ui.resolve(e)
    const columns = (e.viewport?.columns ?? 80) - 4

    return (
      <Box flexDirection="column">
        {await next(e)}
        {pics.map(pic => {
          const fit = fitCells(pic, columns, MAX_ROWS)

          return <Image source={{ png: pic.png }} columns={fit.columns} rows={fit.rows} alt="[image]" />
        })}
      </Box>
    )
  })

  // Automatic (b): picture paths in the model's text, under that block.
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    const paths = [...new Set(e.props.text.match(PATH) ?? [])].slice(0, MAX_PER_ROW)
    const pics: Pic[] = []
    for (const raw of paths) {
      const path = await expand($, raw)
      const stat = await $.fs.stat(path).catch(() => null)
      if (stat === null || stat.kind !== 'file') continue
      const pic = await once(`p:${path}:${stat.mtimeMs}:${stat.size}`, () => toPng($, { path }))
      if (pic !== null) pics.push(pic)
    }
    if (pics.length === 0) return next(e)

    const { Box, Image } = $.ui.resolve(e)
    const columns = (e.viewport?.columns ?? 80) - 4

    return (
      <Box flexDirection="column">
        {await next(e)}
        {pics.map(pic => {
          const fit = fitCells(pic, columns, MAX_ROWS)

          return <Image source={{ png: pic.png }} columns={fit.columns} rows={fit.rows} alt="[image]" />
        })}
      </Box>
    )
  })
}
