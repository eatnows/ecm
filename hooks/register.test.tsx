import { expect, test } from 'claude-code/testing'

// A real 1x1 PNG: the engine refuses an Image whose bytes are not one.
const PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

const BAND = {
  plugin: 'img',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 12,
    bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 11 },
    view: {},
  },
} as const

test('/img shows the picture, fitted to the band, and the band draws it', async ($, on) => {
  on('command.register', () => ({ value: { command: 'img' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  // sips reports a 800x400 PNG
  on('process.run', () => ({
    value: { exitCode: 0, stdout: 'pixelWidth: 800\npixelHeight: 400\nformat: png\n', stderr: '', isStdoutTruncated: false, isStderrTruncated: false },
  }))
  on('fs.stat', () => ({ value: { kind: 'file', size: 1000, mtimeMs: 0, isLink: false } }))
  on('fs.read', () => ({ value: { base64: PNG } }))

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ran = await $.command.run({
    command: 'img',
    args: '/x/a.png',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 100 },
  })
  expect(ran.text).toMatch(/800x400/)

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const image = await ui.find({ type: 'Image' })
  // 800x400 at a 2:1 cell: 100 columns wide would be 25 rows, so the 11-row
  // band (maxRows 12 less the button) decides: 11 rows, 44 columns.
  expect(image?.props.rows).toBe(11)
  expect(image?.props.columns).toBe(44)
  await ui.unmount()
})

test('no picture, no band row', async ($, on) => {
  // Nothing sits beneath the plugin: this hook stands for the engine's own band.
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await ui.find({ type: 'Image' })).toBeUndefined()
  await ui.unmount()
})
