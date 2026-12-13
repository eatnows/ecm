import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Shown } from '../types'

const shown = atom({ plugin: 'img', key: 'shown' } as const, null, {
  shape: 'shown-2',
})

// Image bytes are capped at 2 MiB decoded (ImageProps); the box is cells.
const MAX_BYTES = 2 * 1024 * 1024
const MAX_COLS = 80
const MAX_ROWS = 20
// ponytail: a cell is assumed twice as tall as wide; tune if pictures look squashed.
const CELL_ASPECT = 2

// Biggest size first; the first PNG that fits in MAX_BYTES wins.
const SIZES = [1600, 1000, 600]

const fitCells = (
  { width, height }: { width: number; height: number },
  maxCols: number,
  maxRows: number,
) => {
  let columns = maxCols
  let rows = Math.round((columns * height) / width / CELL_ASPECT)
  if (rows > maxRows) {
    rows = maxRows
    columns = Math.round((rows * CELL_ASPECT * width) / height)
  }

  return { columns: Math.max(1, columns), rows: Math.max(1, rows) }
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

  on('command.run', { command: 'img' }, async ($, e) => {
    const say = (text: string) => ({ text, isTextDisplayOnly: true as const })
    let path = e.args.trim().replace(/^(['"])(.*)\1$/, '$2')

    if (path === '') return say('usage: /img <path> | /img off')
    if (path === 'off') {
      await update($, shown, () => null)

      return say('img: hidden')
    }

    if (path.startsWith('~/')) {
      const home = await $.process.run(['sh', '-c', 'printf %s "$HOME"'])
      path = home.stdout + path.slice(1)
    }

    const info = await $.process.run([
      'sips', '-g', 'pixelWidth', '-g', 'pixelHeight', '-g', 'format', path,
    ])
    const num = (key: string) =>
      Number(new RegExp(`${key}: (\\d+)`).exec(info.stdout)?.[1])
    const width = num('pixelWidth')
    const height = num('pixelHeight')
    if (info.exitCode !== 0 || !(width > 0 && height > 0)) {
      return say(`img: not a picture sips can read: ${path}`)
    }

    // Straight PNG that fits goes as is; anything else is converted by sips.
    let file = path
    let tmp = ''
    const isPng = /format: png/.test(info.stdout)
    if (!isPng || (await $.fs.stat(path)).size > MAX_BYTES) {
      tmp = (await $.process.run(['mktemp', '-d'])).stdout.trim()
      file = `${tmp}/out.png`
      for (const max of SIZES) {
        await $.process.run([
          'sips', '-s', 'format', 'png', '-Z', String(Math.min(max, Math.max(width, height))),
          path, '--out', file,
        ])
        if ((await $.fs.stat(file)).size <= MAX_BYTES) break
      }
      if ((await $.fs.stat(file)).size > MAX_BYTES) {
        await $.fs.remove(file)
        await $.fs.remove(tmp)

        return say('img: still over 2 MiB after shrinking to 600px')
      }
    }

    const { base64 } = (await $.fs.read(file, { as: 'bytes' })) as { base64: string }
    if (tmp !== '') {
      await $.fs.remove(file)
      await $.fs.remove(tmp)
    }

    const box: Shown = {
      png: base64,
      width,
      height,
      alt: `[img: ${path.split('/').pop()} ${width}x${height}]`,
    }
    await update($, shown, () => box)

    return say(`img: ${box.alt}`)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const box = await read($, shown)
    if (box === null || e.props.hasSurvey) return next(e)

    const { Box, Button, Image } = $.ui.resolve(e)
    // Fit the picture in the band (one row left for the button), keeping its aspect.
    const fit = fitCells(box, Math.min(MAX_COLS, e.props.bodyColumns), Math.min(MAX_ROWS, e.props.maxRows - 1))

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
}
