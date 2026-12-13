import type { EngineInterface } from 'claude-code'
import { expect, test } from 'claude-code/testing'

// A real 800x400 PNG (solid colour): the engine refuses an Image whose bytes are not one.
const PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAyAAAAGQCAIAAADZR5NjAAAF60lEQVR42u3WMQ0AAAgEsZeCVKQiBQ0kjE2q4KZL9QAA8CgSAAAYLAAAgwUAYLAAADBYAAAGCwDAYAEAYLAAAAwWAIDBAgDAYAEAGCwAAIMFAGCwAAAwWAAABgsAwGABAGCwAAAMFgCAwQIAwGABABgsAACDBQCAwQIAMFgAAAYLAMBgAQBgsAAADBYAgMECAMBgAQAYLAAAgwUAgMECADBYAAAGCwAAgwUAYLAAAAwWAIDBAgDAYAEAGCwAAIMFAIDBAgAwWAAABgsAAIMFAGCwAAAMFgAABgsAwGABABgsAACDBQCAwQIAMFgAAAYLAACDBQBgsAAADBYAAAYLAMBgAQAYLAAAgwUAgMECADBYAAAGCwAAgwUAYLAAAAwWAAAGCwDAYAEAGCwAAAwWAIDBAgAwWAAABgsAAIMFAGCwAAAMFgAABgsAwGABABgsAAAMFgCAwQIAMFgAABgsAACDBQBgsAAADBYAAAYLAMBgAQAYLAAADBYAgMECADBYAAAYLAAAgwUAYLAAADBYAAAGCwDAYAEAGCwAAAwWAIDBAgAwWAAAGCwAAIMFAGCwAAAwWAAABgsAwGABABgsAAAMFgCAwQIAMFgAABgsAACDBQBgsAAAMFgAAAYLAMBgAQBgsAAADBYAgMECADBYAAAYLAAAgwUAYLAAADBYAAAGCwDAYAEAYLAAAAwWAIDBAgDAYAEAGCwAAIMFAGCwAAAwWAAABgsAwGABAGCwAAAMFgCAwQIAwGABABgsAACDBQCAwQIAMFgAAAYLAMBgAQBgsAAADBYAgMECAMBgAQAYLAAAgwUAgMECADBYAAAGCwDAYKkAAGCwAAAMFgCAwQIAwGABABgsAACDBQCAwQIAMFgAAAYLAACDBQBgsAAADBYAgMECAMBgAQAYLAAAgwUAgMECADBYAAAGCwAAgwUAYLAAAAwWAAAGCwDAYAEAGCwAAIMFAIDBAgAwWAAABgsAAIMFAGCwAAAMFgAABgsAwGABABgsAAAMFgCAwQIAMFgAAAYLAACDBQBgsAAADBYAAAYLAMBgAQAYLAAADBYAgMECADBYAAAGSwUAAIMFAGCwAAAMFgAABgsAwGABABgsAAAMFgCAwQIAMFgAABgsAACDBQBgsAAADBYAAAYLAMBgAQAYLAAADBYAgMECADBYAAAYLAAAgwUAYLAAADBYAAAGCwDAYAEAGCwAAAwWAIDBAgAwWAAAGCwAAIMFAGCwAAAwWAAABgsAwGABAGCwAAAMFgCAwQIAMFgAABgsAACDBQBgsAAAMFgAAAYLAMBgAQBgsAAADBYAgMECADBYEgAAGCwAAIMFAGCwAAAwWAAABgsAwGABAGCwAAAMFgCAwQIAwGABABgsAACDBQBgsAAAMFgAAAYLAMBgAQBgsAAADBYAgMECAMBgAQAYLAAAgwUAgMECADBYAAAGCwDAYAEAYLAAAAwWAIDBAgDAYAEAGCwAAIMFAIDBAgAwWAAABgsAAIMFAGCwAAAMFgCAwQIAwGABABgsAACDBQCAwQIAMFgAAAYLAACDBQBgsAAADBYAAAYLAMBgAQAYLAAAgwUAgMECADBYAAAGCwAAgwUAYLAAAAwWAAAGCwDAYAEAGCwAAIMFAIDBAgAwWAAABgsAAIMFAGCwAAAMFgAABgsAwGABABgsAAAMFgCAwQIAMFgAAAYLAACDBQBgsAAADBYAAAYLAMBgAQAYLAAADBYAgMECADBYAAAYLAAAgwUAYLAAAAwWAAAGCwDAYAEAGCwAAAwWAIDBAgAwWAAAGCwAAIMFAGCwAAAwWAAABgsAwGABABgsAAAMFgCAwQIAMFgAABgsAACDBQBgsAAAMFgAAAYLAMBgAQAYLAAADBYAgMECADBYAAAYLAAAgwUAYLAAADBYAAAGCwDAYAEAYLAAAAwWAIDBAgAwWAAAGCwAAIMFAGCwAAAwWAAABgsAwGABAGCwAAAMFgCAwQIAwGABABgsAACDBQBgsAAAMFgAAAYLAMBgAQBwsZrVbd6mrJpWAAAAAElFTkSuQmCC'

const BAND = {
  plugin: 'ecm',
  surface: 'terminal',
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

// Nothing sits beneath the mod: this hook stands for the engine's own row.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type On = (event: any, hook: ($: EngineInterface, e: any) => unknown) => unknown

const engineRow = (on: On) =>
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })

const read = (on: On, base64 = PNG) => {
  on('fs.read', () => ({ value: { base64 } }))
  on('fs.stat', () => ({ value: { kind: 'file', size: 1000, mtimeMs: 1, isLink: false } }))
}

test('/img pins the picture, fitted to the band', async ($, on) => {
  on('command.register', () => ({ value: { command: 'img' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  read(on)

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ran = await $.command.run({
    command: 'img',
    args: '/x/a.png',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 100 },
  })
  expect(ran.text).toMatch(/800x400/)

  const ui = await $.ui.mount(BAND)
  const image = await ui.find({ type: 'Image' })
  // 800x400 px = 100x25 cells; the band has 11 rows (12 less the button): 44x11.
  expect(image?.props.rows).toBe(11)
  expect(image?.props.columns).toBe(44)
  await ui.unmount()
})

test('a Read image result gets the picture under its row, the row kept', async ($, on) => {
  engineRow(on)
  const ui = await $.ui.mount({
    plugin: 'ecm',
    surface: 'terminal',
    component: 'ToolResult',
    viewport: { columns: 100, rows: 40 },
    props: {
      tool_use_id: 'toolu_1',
      tool: 'Read',
      isErrored: false,
      output: { type: 'image', file: { base64: PNG, type: 'image/png', originalSize: 1572 } },
    },
  })

  expect((await ui.find({ type: 'Image' }))?.props.rows).toBe(20)
  expect((await ui.find({ type: 'Text' }))?.text).toBe('engine')
  await ui.unmount()
})

test('a Read of text, or an errored Read, stays the engine row alone', async ($, on) => {
  engineRow(on)
  for (const [output, isErrored] of [
    [{ type: 'text', file: { content: 'x' } }, false],
    [{ type: 'image', file: { base64: PNG } }, true],
  ] as const) {
    const ui = await $.ui.mount({
      plugin: 'ecm',
      surface: 'terminal',
      component: 'ToolResult',
      props: { tool_use_id: 'toolu_2', tool: 'Read', isErrored, output },
    })
    expect(await ui.find({ type: 'Image' })).toBeUndefined()
    await ui.unmount()
  }
})

test('a picture path in the reply gets the picture under it', async ($, on) => {
  engineRow(on)
  read(on)
  const mount = (text: string) =>
    $.ui.mount({
      plugin: 'ecm',
      surface: 'terminal',
      component: 'AssistantMessage',
      viewport: { columns: 100, rows: 40 },
      props: { text, isFirstOfReply: true },
    })

  const ui = await mount('Saved to `/tmp/chart.png` and see https://x.test/a.png')
  expect(await ui.find({ type: 'Image' })).toBeDefined()
  await ui.unmount()

  const none = await mount('no picture here, only a url https://x.test/a.png')
  expect(await none.find({ type: 'Image' })).toBeUndefined()
  await none.unmount()
})

test('a file that is gone leaves the reply alone', async ($, on) => {
  engineRow(on)
  on('fs.stat', () => {
    throw new Error('ENOENT')
  })
  const ui = await $.ui.mount({
    plugin: 'ecm',
    surface: 'terminal',
    component: 'AssistantMessage',
    props: { text: '/nowhere/x.png', isFirstOfReply: true },
  })

  expect(await ui.find({ type: 'Image' })).toBeUndefined()
  expect((await ui.find({ type: 'Text' }))?.text).toBe('engine')
  await ui.unmount()
})

test('where the picture cannot be drawn, the alt says how to open it', async ($, on) => {
  engineRow(on)
  read(on)
  const ui = await $.ui.mount({
    plugin: 'ecm',
    surface: 'terminal',
    component: 'AssistantMessage',
    viewport: { columns: 100, rows: 40 },
    props: { text: 'see /tmp/my chart.png and /tmp/chart.png', isFirstOfReply: true },
  })

  // The path with a space is not one path in the text; the other one is.
  expect((await ui.find({ type: 'Image' }))?.props.alt).toBe(
    '[img: chart.png 800x400 · /img --open /tmp/chart.png]',
  )
  await ui.unmount()
})

test('/img --open opens a picture by absolute path and nothing else', async ($, on) => {
  const opened: (readonly string[])[] = []
  on('process.run', (_, e) => {
    opened.push(e.argv)

    return { value: { exitCode: 0, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('fs.stat', () => ({ value: { kind: 'file', size: 1, mtimeMs: 1, isLink: false } }))
  const run = (args: string) =>
    $.command.run({
      command: 'img',
      args,
      origin: { kind: 'composer' },
      presentation: { isFullscreen: false, columns: 100 },
    })

  expect((await run('--open "/tmp/a b.png"')).text).toMatch(/opened/)
  expect(opened).toEqual([['open', '/tmp/a b.png']])

  // A script, a relative path and an option-looking path never reach `open`.
  for (const bad of ['--open /tmp/run.command', '--open pic.png', '--open -a.png', '--open']) {
    expect((await run(bad)).text).toMatch(/usage/)
  }
  expect(opened).toHaveLength(1)
})

test('inside Herdr without the override, a toast says how to turn pictures on', async ($, on) => {
  const toasts: string[] = []
  on('command.register', () => ({ value: { command: 'img' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', () => ({ value: undefined }))
  on('ui.toast', (_, e) => {
    toasts.push(e.text)

    return { value: undefined }
  })
  // What the environment holds: HERDR_ENV, then the override.
  const env: Record<string, string | undefined> = {}
  on('env.get', (_, e) => ({ value: env[e.name] }))
  const start = () => $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  await start() // not in Herdr
  env.HERDR_ENV = '1'
  env.CLAUDE_CODE_FORCE_TERMINAL_IMAGES = '1' // in Herdr, override already set
  await start()
  expect(toasts).toEqual([])

  env.CLAUDE_CODE_FORCE_TERMINAL_IMAGES = undefined // in Herdr, no override
  await start()
  expect(toasts).toHaveLength(1)
  expect(toasts[0]).toMatch(/CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1/)
})

const RESULT = {
  plugin: 'ecm',
  surface: 'terminal',
  component: 'ToolResult',
  viewport: { columns: 100, rows: 40 },
  props: {
    tool_use_id: 'toolu_f',
    tool: 'Read',
    isErrored: false,
    output: { type: 'image', file: { base64: PNG, type: 'image/png', originalSize: 1572 } },
  },
} as const

test('a press folds a Read picture to one line and unfolds it', async ($, on) => {
  engineRow(on)
  const ui = await $.ui.mount(RESULT)

  // Open by default: the fold line, then the picture.
  expect((await ui.find({ type: 'Button' }))?.props.label).toBe('▾ image 800x400 — fold')
  expect(await ui.find({ type: 'Image' })).toBeDefined()

  await ui.press({ key: 'fold:r:toolu_f' })
  expect((await ui.find({ type: 'Button' }))?.props.label).toBe('▸ image 800x400 — expand')
  expect(await ui.find({ type: 'Image' })).toBeUndefined()
  expect((await ui.find({ type: 'Text' }))?.text).toBe('engine') // the row stays

  await ui.press({ key: 'fold:r:toolu_f' })
  expect(await ui.find({ type: 'Image' })).toBeDefined()
  await ui.unmount()
})

test('/img fold and /img unfold reach every picture, and the band folds too', async ($, on) => {
  engineRow(on)
  on('command.register', () => ({ value: { command: 'img' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  read(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const run = (args: string) =>
    $.command.run({
      command: 'img',
      args,
      origin: { kind: 'composer' },
      presentation: { isFullscreen: false, columns: 100 },
    })

  await run('/x/a.png')
  const band = await $.ui.mount(BAND)
  await band.press({ key: 'fold:band' })
  expect(await band.find({ type: 'Image' })).toBeUndefined()
  expect(await band.find({ type: 'Button', key: 'hide' })).toBeDefined() // Hide stays
  await band.press({ key: 'fold:band' })
  expect(await band.find({ type: 'Image' })).toBeDefined()
  await band.unmount()

  await run('fold')
  const folded = await $.ui.mount(RESULT)
  expect(await folded.find({ type: 'Image' })).toBeUndefined()
  // One picture opened by hand stays open while the rest are folded.
  await folded.press({ key: 'fold:r:toolu_f' })
  expect(await folded.find({ type: 'Image' })).toBeDefined()
  await folded.unmount()

  await run('unfold')
  const open = await $.ui.mount(RESULT)
  expect(await open.find({ type: 'Image' })).toBeDefined()
  await open.unmount()
})

test('a fold kept by earlier code is read, one of another shape is not', async ($, on) => {
  engineRow(on)
  let kept: unknown = { shape: 'folded-1', value: { 'r:toolu_f': true } }
  on('state.get', () => ({ value: { value: kept, version: 1 } }))

  const same = await $.ui.mount(RESULT)
  expect(await same.find({ type: 'Image' })).toBeUndefined()
  await same.unmount()

  kept = { shape: 'folded-0', value: { 'r:toolu_f': true } }
  const other = await $.ui.mount(RESULT)
  expect(await other.find({ type: 'Image' })).toBeDefined()
  await other.unmount()
})

const USER = {
  plugin: 'ecm',
  surface: 'terminal',
  component: 'UserMessage',
  props: { text: 'hello', origin: { kind: 'composer' }, isExpanded: true },
} as const

const REPLY = {
  plugin: 'ecm',
  surface: 'terminal',
  component: 'AssistantMessage',
  props: { text: 'hi', isFirstOfReply: true },
} as const

// Mount a row, read the texts it draws in order, unmount.
const rowTexts = async ($: { ui: { mount: (m: never) => Promise<unknown> } }, row: unknown) => {
  const ui = (await $.ui.mount(row as never)) as {
    findAll: (q: { type: string }) => Promise<{ text?: string }[]>
    unmount: () => Promise<void>
  }
  // The quote line and a bubble's frame and bar (box-drawing and block characters only) are decoration,
  // not one of the row's texts; a text of blanks (a label's indent) is still one.
  const isDecoration = (text?: string) => /^[ \n]*[─│┃┌┐└┘┎┒┖┚█▄▀][ ─│┃┌┐└┘┎┒┖┚█▄▀\n]*$/.test(text ?? '')
  const found = (await ui.findAll({ type: 'Text' })).map(t => t.text).filter(text => !isDecoration(text))
  await ui.unmount()

  return found
}

test('labels are off until asked, then tell your text from Claude\'s', async ($, on) => {
  engineRow(on)
  // Bubbles saved off: these are the labels' tests, and a bubble drawn would stand in for them.
  const store: Record<string, unknown> = { bubbles: false }
  on('command.register', () => ({ value: { command: 'ecm' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', (_, e) => ({ value: store[e.key] }))
  on('store.set', (_, e) => {
    store[e.key] = e.value

    return { value: undefined }
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const run = (args: string) =>
    $.command.run({
      command: 'ecm',
      args,
      origin: { kind: 'composer' },
      presentation: { isFullscreen: false, columns: 100 },
    })

  // Off by default: the engine's row alone.
  expect(await rowTexts($, USER)).toEqual(['engine'])

  expect((await run('labels on')).text).toBe('labels on')
  expect(store.labels).toBe(true) // kept across sessions

  expect(await rowTexts($, USER)).toEqual(['you    ', 'engine']) // label added, row kept
  expect(await rowTexts($, REPLY)).toEqual(['claude ', 'engine'])

  // The next block of a reply is indented alike; a summary is left alone.
  expect(await rowTexts($, { ...REPLY, props: { text: 'more', isFirstOfReply: false } })).toEqual(['       ', 'engine'])
  expect(await rowTexts($, { ...REPLY, props: { text: 's', isFirstOfReply: true, isSummary: true } })).toEqual(['engine'])

  // Only what the person typed: a notification or another session is not labelled.
  for (const origin of [{ kind: 'task-notification' }, { kind: 'peer' }, { kind: 'scheduled-trigger' }] as const) {
    expect(await rowTexts($, { ...USER, props: { ...USER.props, origin } })).toEqual(['engine'])
  }

  expect((await run('labels')).text).toMatch(/labels are on/)
  expect((await run('labels off')).text).toBe('labels off')
  expect(store.labels).toBe(false)
  expect(await rowTexts($, USER)).toEqual(['engine'])
  expect((await run('nonsense')).text).toMatch(/usage/)
})

test('labels saved by an earlier session are on at the start', async ($, on) => {
  engineRow(on)
  on('command.register', () => ({ value: { command: 'ecm' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', (_, e) => ({ value: e.key === 'labels' ? true : e.key === 'bubbles' ? false : undefined }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  expect(await rowTexts($, USER)).toEqual(['you    ', 'engine'])
})

test('/ecm fold and unfold act like /img fold and unfold; the band has hotkeys', async ($, on) => {
  engineRow(on)
  on('command.register', () => ({ value: { command: 'ecm' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', () => ({ value: undefined }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const run = (command: string, args: string) =>
    $.command.run({
      command,
      args,
      origin: { kind: 'composer' },
      presentation: { isFullscreen: false, columns: 100 },
    })

  expect((await run('ecm', 'fold')).text).toBe('pictures folded')
  let ui = await $.ui.mount(RESULT)
  expect(await ui.find({ type: 'Image' })).toBeUndefined()
  await ui.unmount()

  expect((await run('ecm', 'unfold')).text).toBe('pictures unfolded')
  ui = await $.ui.mount(RESULT)
  expect(await ui.find({ type: 'Image' })).toBeDefined()
  await ui.unmount()
})

test('the band\'s fold and hide buttons take a hotkey; the rows in the transcript cannot', async ($, on) => {
  engineRow(on)
  on('command.register', () => ({ value: { command: 'img' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', () => ({ value: undefined }))
  read(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.command.run({
    command: 'img',
    args: '/x/a.png',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 100 },
  })

  const band = await $.ui.mount(BAND)
  expect((await band.find({ type: 'Button', key: 'fold:band' }))?.props.hotkey).toBe('f')
  expect((await band.find({ type: 'Button', key: 'fold:band' }))?.props.label).toBe('▾ a.png 800x400 — fold [f]')
  expect((await band.find({ type: 'Button', key: 'hide' }))?.props.hotkey).toBe('h')
  await band.unmount()

  // A transcript row is not a site that holds the focus: no hotkey there.
  const row = await $.ui.mount(RESULT)
  expect((await row.find({ type: 'Button' }))?.props.hotkey).toBeUndefined()
  await row.unmount()
})

// What a row draws as a bubble: the colour of its rectangle's lines, the bold bar that stands for the edge
// it has no line on (the character and its colour), which corner it has on the far side, the padding
// that leaves the bar and the line room, which side the bubble sits on, and the spacer that sets its width.
const bubbleOf = async ($: { ui: { mount: (m: never) => Promise<unknown> } }, row: unknown) => {
  const ui = (await $.ui.mount(row as never)) as {
    findAll: (q: { type: string }) => Promise<{ props: Record<string, unknown>; text?: string }[]>
    unmount: () => Promise<void>
  }
  const boxes = (await ui.findAll({ type: 'Box' })).map(b => b.props)
  const texts = await ui.findAll({ type: 'Text' })
  await ui.unmount()
  const frame = boxes.find(b => b.paddingY === 1)
  const bar = texts.find(t => t.text?.startsWith('█'))
  // The bar's two ends: half blocks that stop at the middle of the top and bottom rows, where the thin
  // lines run, and that the lines leave level with their flat edge (no gap, no overshoot).
  const barCorners = texts.map(t => t.text).filter(text => text !== undefined && '▄▀'.includes(text)).sort()
  const absolute = boxes.filter(b => b.position === 'absolute')

  return {
    color: texts.find(t => t.text?.startsWith('─'))?.props.color,
    bar: bar === undefined ? undefined : { char: bar.text?.[0], color: bar.props.color },
    barCorners,
    // Two pieces fill rows 1 to h-2 (the bar and the far side's line); none runs the full height, which
    // would stick out half a row past the lines. The bar's ends are its two half blocks (above), one cell each,
    // at the top and bottom row, so for a one-line message (three rows) the bar is ▄, █, ▀.
    fullHeight: absolute.filter(b => b.top === 0 && b.bottom === 0).length,
    inner: absolute.filter(b => b.top === 1 && b.bottom === 1 && b.width === 1).length,
    // The plain corners are on the side that has a line (the bar's side has none).
    corners: texts.some(t => t.text === '┐') ? 'right' : texts.some(t => t.text === '┌') ? 'left' : undefined,
    padLeft: frame?.paddingLeft ?? frame?.paddingX,
    padRight: frame?.paddingRight ?? frame?.paddingX,
    side: boxes.find(b => b.justifyContent !== undefined)?.justifyContent,
    spacer: boxes.find(b => b.flexShrink === 0)?.width,
  }
}

test('bubbles: on by default; yours on the right, Claude\'s on the left', async ($, on) => {
  engineRow(on)
  let stored: unknown
  on('command.register', () => ({ value: { command: 'ecm' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', () => ({ value: stored }))
  on('store.set', (_, e) => {
    stored = e.value

    return { value: undefined }
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const run = (args: string) =>
    $.command.run({
      command: 'ecm',
      args,
      origin: { kind: 'composer' },
      presentation: { isFullscreen: false, columns: 100 },
    })
  const user = (columns = 100) => ({ ...USER, viewport: { columns, rows: 40 } })
  const reply = (text: string, columns = 100) => ({ ...REPLY, viewport: { columns, rows: 40 }, props: { text, isFirstOfReply: true } })

  // On by default (nothing saved), so a new install looks like a chat.
  expect((await bubbleOf($, user())).color).toBe('#8A8A8A')
  expect((await run('bubbles')).text).toBe('bubbles are on (/ecm bubbles on|off)')

  // Turning them off sticks (kept across sessions), and on again.
  expect((await run('bubbles off')).text).toBe('bubbles off')
  expect(stored).toBe(false)
  expect((await bubbleOf($, user())).color).toBeUndefined()
  expect((await run('bubbles')).text).toBe('bubbles are off (/ecm bubbles on|off)')
  expect((await run('bubbles on')).text).toBe('bubbles on')
  expect(stored).toBe(true)

  // Yours: a thin grey rectangle with NO thin line on its right: the bold grey bar █ (a full cell thick,
  // the same bar as Claude's) stands there, capped by half blocks that meet the thin top and bottom lines. Thin lines and
  // corners (┌ └) on the other three sides. Pushed right,
  // a 30% spacer on its left, two cells of padding each side.
  expect(await bubbleOf($, user())).toEqual({
    color: '#8A8A8A', bar: { char: '█', color: '#8A8A8A' }, barCorners: ['▀', '▄'], fullHeight: 0, inner: 2, corners: 'left',
    padLeft: 2, padRight: 2, side: 'flex-end', spacer: '30%',
  })

  // Claude's: orange, NO thin line on its left: the bold orange bar █ stands there, with half-block caps. Lines and corners (┐ ┘) on
  // the other three sides. Pushed left; the spacer on its right sets the width. 'hi' is 2 cells + the mark (2)
  // + padding (4) = 8, so 100 - 8 = 92 are left over.
  expect(await bubbleOf($, reply('hi'))).toEqual({
    color: '#D97757', bar: { char: '█', color: '#D97757' }, barCorners: ['▀', '▄'], fullHeight: 0, inner: 2, corners: 'right',
    padLeft: 2, padRight: 2, side: 'flex-start', spacer: 92,
  })
  // Hangul is two cells a character: 4 + 6 = 10, so 90.
  expect((await bubbleOf($, reply('안녕'))).spacer).toBe(90)
  // The longest line counts, and a long text stops at 80% of the width: 20 left over.
  expect((await bubbleOf($, reply('short\n' + 'x'.repeat(30)))).spacer).toBe(100 - 36)
  expect((await bubbleOf($, reply('x'.repeat(500)))).spacer).toBe(20)

  // Too narrow, a summary, or a notification / other session / trigger: no bubble.
  expect((await bubbleOf($, user(30))).color).toBeUndefined()
  expect((await bubbleOf($, reply('hi', 30))).color).toBeUndefined()
  expect((await bubbleOf($, { ...reply('hi'), props: { text: 's', isFirstOfReply: true, isSummary: true } })).color).toBeUndefined()
  for (const origin of [{ kind: 'task-notification' }, { kind: 'peer' }, { kind: 'scheduled-trigger' }] as const) {
    expect((await bubbleOf($, { ...user(), props: { ...USER.props, origin } })).color).toBeUndefined()
  }

  // The engine's own row stays inside, its mark and all: your prompt's `❯` is the engine's, left as it is.
  expect(await rowTexts($, user())).toEqual(['engine'])

  // With bubbles on, the you/claude labels step aside: a bubble already says who spoke.
  await run('labels on')
  expect(await rowTexts($, user())).toEqual(['engine'])
  expect(await rowTexts($, reply('hi'))).toEqual(['engine'])

  expect((await run('bubbles off')).text).toBe('bubbles off')
  expect(stored).toBe(false)
  expect((await bubbleOf($, user())).color).toBeUndefined()
  expect(await rowTexts($, user())).toEqual(['you    ', 'engine']) // labels are back
})

test('bubbles saved by an earlier session are on at the start', async ($, on) => {
  engineRow(on)
  on('command.register', () => ({ value: { command: 'ecm' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', (_, e) => ({ value: e.key === 'bubbles' ? true : undefined }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  expect((await bubbleOf($, { ...USER, viewport: { columns: 100, rows: 40 } })).color).toBe('#8A8A8A')
})

test('one design language: Claude is orange and yours is grey, in the labels, the quote line and the bubbles', async ($, on) => {
  engineRow(on)
  copyWorld(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const colorsOf = async (row: unknown) => {
    const ui = (await $.ui.mount(row as never)) as unknown as {
      findAll: (q: { type: string }) => Promise<{ props: Record<string, unknown>; text?: string }[]>
      unmount: () => Promise<void>
    }
    const found = (await ui.findAll({ type: 'Text' })).map(t => [t.text, t.props.color] as const)
    await ui.unmount()

    return found
  }
  const user = { ...USER, requestId: 'u1', viewport: { columns: 100, rows: 40 } }

  // The labels (when on) and the quote line (bubbles off): the same orange for Claude, the same grey for you.
  await runEcm($, 'labels on')
  const claude = await colorsOf(replyRow('hi'))
  expect(claude.find(([text]) => text === 'claude ')?.[1]).toBe('#D97757')
  expect(claude.find(([text]) => text?.startsWith('█'))?.[1]).toBe('#D97757') // the quote line
  expect((await colorsOf(user)).find(([text]) => text === 'you    ')?.[1]).toBe('#8A8A8A')

  // Bubbles on: Claude's bubble is orange with the bar █; yours is grey with the same bar, the same grey.
  await runEcm($, 'labels off')
  await runEcm($, 'bubbles on')
  const mine = await bubbleOf($, user)
  const hers = await bubbleOf($, { ...replyRow('hi'), viewport: { columns: 100, rows: 40 } })
  expect([hers.color, hers.bar]).toEqual(['#D97757', { char: '█', color: '#D97757' }])
  expect([mine.color, mine.bar]).toEqual(['#8A8A8A', { char: '█', color: '#8A8A8A' }])
})

// ---- copy -----------------------------------------------------------------

type Mounted = {
  findAll: (q: { type: string }) => Promise<{ props: Record<string, unknown> }[]>
  press: (q: { key: string }) => Promise<void>
  unmount: () => Promise<void>
}

const replyRow = (text: string, extra: Record<string, unknown> = {}) => ({
  plugin: 'ecm',
  surface: 'terminal',
  component: 'AssistantMessage',
  requestId: 'm1',
  viewport: { columns: 100, rows: 40 },
  props: { text, isFirstOfReply: true, ...extra },
})

const codeRow = (source: string, isClosed = true) => ({
  plugin: 'ecm',
  surface: 'terminal',
  component: 'CodeBlock',
  requestId: 'cb1',
  viewport: { columns: 100, rows: 40 },
  props: { language: 'ts', source, isClosed },
})

// The setup every copy test shares: a clipboard spy, a toast spy, a store, the commands.
// A new world starts with bubbles saved off: most of these tests are about the plain rows. A test of the
// bubbles' default passes `{}` (nothing saved).
const copyWorld = (on: On, store: Record<string, unknown> = { bubbles: false }) => {
  const w = {
    copied: [] as string[],
    toasts: [] as string[],
    result: { isCopied: true } as unknown,
    store,
    rows: [] as { role: string; text: string; toolUses: never[] }[],
  }
  on('ui.copy', (_, e) => {
    w.copied.push(e.text)
    if (w.result === 'throw') throw new Error('boom')

    return { value: w.result as { isCopied: true } }
  })
  on('ui.toast', (_, e) => {
    w.toasts.push(e.text)

    return { value: undefined }
  })
  on('store.get', (_, e) => ({ value: w.store[e.key] }))
  on('store.set', (_, e) => {
    w.store[e.key] = e.value

    return { value: undefined }
  })
  on('command.register', () => ({ value: { command: 'ecm' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.messages', () => ({ value: w.rows as never }))

  return w
}

const runEcm = ($: { command: { run: (a: never) => Promise<{ text?: string }> } }, args: string, command = 'ecm') =>
  $.command.run({ command, args, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 100 } } as never)

// The icon of a row: the Box that holds its Button, and how it shows.
const iconOf = async (ui: Mounted, key: string) => {
  const boxes = (await ui.findAll({ type: 'Box' })).map(b => b.props)
  const button = (await ui.findAll({ type: 'Button' })).find(b => b.props.key === key)

  return {
    hasButton: button !== undefined,
    label: button?.props.label,
    // The icon's own Box is the one that is absolute (messages, code) or has a display.
    display: boxes.find(b => b.display !== undefined)?.display,
    hover: boxes.find(b => b.display !== undefined)?.hover,
    place: boxes.find(b => b.position === 'absolute' && b.display !== undefined),
    // The reserved one-row Box the icon sits in: there while icons are on, even before the pointer comes.
    hasRow: boxes.some(b => b.height === 1),
  }
}

test('copy code by number: CommonMark fences, bodies only', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const lastCopied = async (text: string, args = 'copy code') => {
    w.rows = [{ role: 'assistant', text, toolUses: [] }]
    const before = w.copied.length
    const said = (await runEcm($, args)).text

    return { said, copied: w.copied.length > before ? w.copied.at(-1) : undefined }
  }

  // Two blocks, a language on one: numbered; no number is the last; the language is not in the body.
  const two = 'a\n```ts\nconst a = 1\n```\nb\n```\nplain\n```'
  expect(await lastCopied(two, 'copy code 1')).toEqual({ said: 'copied code 1 of 2', copied: 'const a = 1' })
  expect(await lastCopied(two, 'copy code 2')).toEqual({ said: 'copied code 2 of 2', copied: 'plain' })
  expect((await lastCopied(two)).copied).toBe('plain')
  expect((await lastCopied(two, 'copy code 3')).said).toMatch(/there are 2 code blocks/)
  // None: inline code, indented code and prose are not blocks.
  expect((await lastCopied('use `x` here, or ```y``` inline\n\n    indented\n\ntext')).said).toBe('no code block in a recent reply')
  // A shorter fence line inside a longer fence is code, not the end; so is ~~~ inside ```.
  expect((await lastCopied('````md\n```\ninner\n```\n````')).copied).toBe('```\ninner\n```')
  expect((await lastCopied('```\n~~~\nstill code\n~~~\n```')).copied).toBe('~~~\nstill code\n~~~')
  // Left open: to the end. An empty block is skipped.
  expect((await lastCopied('```py\nprint(1)')).copied).toBe('print(1)')
  expect((await lastCopied('```\n```\ntext')).said).toBe('no code block in a recent reply')
  // An indented fence loses its indent; the body's own deeper indent stays.
  expect((await lastCopied('- item\n  ```\n  a\n    b\n  ```')).copied).toBe('a\n  b')
})

test('copy icons: on hover by default, always or off; yours and Claude\'s, not others\'', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const mount = async (row: unknown) => (await $.ui.mount(row as never)) as unknown as Mounted
  const userRow = { ...USER, requestId: 'u1', viewport: { columns: 100, rows: 40 } }

  // Default `hover`: a display:none Box that the terminal reveals on the pointer; absolute, so no row moves.
  let ui = await mount(replyRow('hi'))
  let icon = await iconOf(ui, 'copy:m1')
  expect(icon.hasButton).toBe(true)
  // ⧉ is a one-cell glyph that a fallback font draws wide: one space before and three after, so the block
  // the terminal inverts under the pointer is five cells and what spills to the right lands on it.
  expect(icon.label).toBe(' ⧉   ')
  expect(icon.display).toBe('none')
  expect(icon.place?.position).toBe('absolute')
  // Below the message, on a row of its own: the bottom of the box, two cells in from the left. Nothing covered.
  expect(icon.place?.bottom).toBe(0)
  expect(icon.place?.left).toBe(2)
  expect(icon.place?.top).toBeUndefined()
  expect(icon.hasRow).toBe(true) // the row is reserved, so showing the icon moves nothing
  await ui.unmount()

  // Press: the raw text, then the result in a toast.
  ui = await mount(replyRow('**hi** there'))
  await ui.press({ key: 'copy:m1' })
  expect(w.copied).toEqual(['**hi** there'])
  expect(w.toasts.at(-1)).toBe('copied the reply')
  // A refusal says why; a throw is a plain failure; neither stops the next press.
  w.result = { isCopied: false, reason: 'no-clipboard' }
  await ui.press({ key: 'copy:m1' })
  expect(w.toasts.at(-1)).toBe('could not copy the reply: no-clipboard')
  w.result = 'throw'
  await ui.press({ key: 'copy:m1' })
  expect(w.toasts.at(-1)).toBe('could not copy the reply')
  w.result = { isCopied: true }
  await ui.unmount()

  // Yours: only what you typed. A peer's message, and a summary, get none.
  ui = await mount(userRow)
  expect((await iconOf(ui, 'copy:u1')).display).toBe('none')
  await ui.press({ key: 'copy:u1' })
  expect(w.copied.at(-1)).toBe('hello')
  await ui.unmount()
  ui = await mount({ ...userRow, props: { ...USER.props, origin: { kind: 'peer' } } })
  expect((await iconOf(ui, 'copy:u1')).hasButton).toBe(false)
  await ui.unmount()
  ui = await mount(replyRow('s', { isSummary: true }))
  expect((await iconOf(ui, 'copy:m1')).hasButton).toBe(false)
  await ui.unmount()

  // `always`: shown all the time, dimmed, with no hover to wait for.
  expect((await runEcm($, 'copy icons always')).text).toBe('copy icons always')
  expect(w.store.copy).toBe('always') // kept across sessions
  ui = await mount(replyRow('hi'))
  icon = await iconOf(ui, 'copy:m1')
  expect(icon.display).toBe('flex')
  await ui.unmount()

  // `off`: no icon at all; `on` is hover again; a bad word shows the state.
  expect((await runEcm($, 'copy off')).text).toBe('copy icons off')
  ui = await mount(replyRow('hi'))
  const off = await iconOf(ui, 'copy:m1')
  expect(off.hasButton).toBe(false)
  expect(off.hasRow).toBe(false) // icons off: no row reserved either
  await ui.unmount()
  expect((await runEcm($, 'copy on')).text).toBe('copy icons hover')
  expect(w.store.copy).toBe('hover')
  expect((await runEcm($, 'copy icons sideways')).text).toMatch(/copy icons are hover: \/ecm copy icons hover\|always\|off/)
})

test('with a bubble the icon sits under its corner; saved settings are restored', async ($, on) => {
  engineRow(on)
  // An earlier session saved 'always' and bubbles on.
  copyWorld(on, { copy: 'always', bubbles: true })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const mount = async (row: unknown) => (await $.ui.mount(row as never)) as unknown as Mounted

  // The icon is under the bubble, not on it: a bubble starts at the left edge, so Claude's icon is two
  // cells in from the left; yours ends at the right edge, so two in from the right. A restored 'always'
  // shows at once.
  let ui = await mount(replyRow('x'.repeat(40)))
  const reply = await iconOf(ui, 'copy:m1')
  expect(reply.display).toBe('flex')
  expect(reply.place?.bottom).toBe(0)
  expect(reply.place?.left).toBe(2)
  await ui.unmount()
  ui = await mount({ ...USER, requestId: 'u1', viewport: { columns: 100, rows: 40 } })
  const mine = await iconOf(ui, 'copy:u1')
  expect(mine.place?.bottom).toBe(0)
  expect(mine.place?.right).toBe(2)
  expect(mine.place?.left).toBeUndefined()
  await ui.unmount()

  // Too narrow for a bubble: yours is a plain row again, so its icon is under its start.
  ui = await mount({ ...USER, requestId: 'u1', viewport: { columns: 30, rows: 40 } })
  expect((await iconOf(ui, 'copy:u1')).place?.left).toBe(2)
  await ui.unmount()
})

test('a code block has its own copy icon', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const mount = async (row: unknown) => (await $.ui.mount(row as never)) as unknown as Mounted

  let ui = await mount(codeRow('const a = 1\nconst b = 2'))
  const icon = await iconOf(ui, 'copycode:cb1')
  expect(icon.label).toBe(' ⧉   ')
  expect(icon.display).toBe('none')
  // Under the block, on its own reserved row: it never covers the code or a bubble's border.
  expect(icon.place?.bottom).toBe(0)
  expect(icon.hasRow).toBe(true)
  await ui.press({ key: 'copycode:cb1' })
  expect(w.copied).toEqual(['const a = 1\nconst b = 2']) // the body alone
  expect(w.toasts.at(-1)).toBe('copied the code')
  await ui.unmount()

  // A block still being written, or icons off: the engine's block alone.
  ui = await mount(codeRow('const a', false))
  expect((await iconOf(ui, 'copycode:cb1')).hasButton).toBe(false)
  await ui.unmount()
  await runEcm($, 'copy off')
  ui = await mount(codeRow('const a = 1'))
  expect((await iconOf(ui, 'copycode:cb1')).hasButton).toBe(false)
  await ui.unmount()
})

test('/ecm copy last and image', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on)
  w.rows = [
    { role: 'user', text: 'q', toolUses: [] },
    { role: 'assistant', text: 'plain last answer', toolUses: [] },
    { role: 'assistant', text: '', toolUses: [] },
  ]
  on('session.machine', () => ({ value: { sysname: 'Darwin', release: '25', machine: 'arm64' } as never }))
  const ran: (readonly string[])[] = []
  const written: string[] = []
  const removed: string[] = []
  on('process.run', (_, e) => {
    ran.push(e.argv)

    return { value: { exitCode: 0, stdout: e.argv[0] === 'mktemp' ? '/tmp/ecm-x\n' : '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('fs.write', (_, e) => {
    written.push(e.path)

    return { value: undefined }
  })
  on('fs.remove', (_, e) => {
    removed.push(e.path)

    return { value: undefined }
  })
  read(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  // The last reply with text (the empty one after it is skipped).
  expect((await runEcm($, 'copy last')).text).toMatch(/^copied the last reply \(17 characters\)/)
  expect(w.copied.at(-1)).toBe('plain last answer')

  // Image: none seen yet, then the one /img shows, as PNG bytes to a temp file and osascript.
  expect((await runEcm($, 'copy image')).text).toBe('no picture seen yet')
  await runEcm($, '/x/a.png', 'img')
  expect((await runEcm($, 'copy image')).text).toBe('copied image')
  expect(ran.find(argv => argv[0] === 'osascript')?.slice(1)).toEqual([
    '-e',
    'set the clipboard to (read (POSIX file "/tmp/ecm-x/copy.png") as «class PNGf»)',
  ])
  expect(written).toEqual(['/tmp/ecm-x/copy.png'])
  expect(removed).toEqual(['/tmp/ecm-x/copy.png', '/tmp/ecm-x']) // cleaned up
  expect(w.toasts.at(-1)).toBe('copied image')
  expect((await runEcm($, 'nonsense')).text).toMatch(/usage/)
})

test('a picture\'s copy icon: beside the fold line on hover; macOS only; cleans up when osascript fails', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on)
  let system = 'Linux'
  let osaExit = 0
  on('session.machine', () => ({ value: { sysname: system, release: '1', machine: 'x86_64' } as never }))
  const ran: string[] = []
  on('process.run', (_, e) => {
    ran.push(e.argv[0]!)

    return {
      value: {
        exitCode: e.argv[0] === 'osascript' ? osaExit : 0,
        stdout: e.argv[0] === 'mktemp' ? '/tmp/ecm-y\n' : '',
        stderr: osaExit === 0 ? '' : 'execution error: nope',
        isStdoutTruncated: false,
        isStderrTruncated: false,
      },
    }
  })
  const removed: string[] = []
  on('fs.write', () => ({ value: undefined }))
  on('fs.remove', (_, e) => {
    removed.push(e.path)

    return { value: undefined }
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const ui = (await $.ui.mount(RESULT as never)) as unknown as Mounted
  const icon = await iconOf(ui, 'copy-image:r:toolu_f')
  expect(icon.hasButton).toBe(true)
  expect(icon.label).toBe(' ⧉   ')
  expect(icon.display).toBe('none') // hover is the default
  await ui.press({ key: 'copy-image:r:toolu_f' })
  expect(w.toasts.at(-1)).toBe('could not copy image: copying an image needs macOS')
  expect(ran).toEqual([]) // nothing was run off macOS

  system = 'Darwin'
  osaExit = 1
  await ui.press({ key: 'copy-image:r:toolu_f' })
  expect(w.toasts.at(-1)).toBe('could not copy image: execution error: nope')
  expect(removed).toEqual(['/tmp/ecm-y/copy.png', '/tmp/ecm-y']) // still cleaned up
  await ui.unmount()

  // The band keeps the button visible: its `c` hotkey needs it on screen.
  await runEcm($, 'copy off')
  const off = (await $.ui.mount(RESULT as never)) as unknown as Mounted
  expect((await iconOf(off, 'copy-image:r:toolu_f')).hasButton).toBe(false)
  await off.unmount()
})

test('the icon glyph: ⧉ by default, one or two cells, kept across sessions, bad input refused', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const mount = async (row: unknown) => (await $.ui.mount(row as never)) as unknown as Mounted
  const label = async () => {
    const ui = await mount(replyRow('hi'))
    const found = (await iconOf(ui, 'copy:m1')).label
    await ui.unmount()

    return found
  }

  // The default, with the padding a one-cell glyph gets (1 before, 3 after).
  expect(await label()).toBe(' ⧉   ')
  expect((await runEcm($, 'copy glyph')).text).toBe('copy glyph is ⧉: /ecm copy glyph <one character> | reset')

  // A two-cell glyph (East Asian Wide, ⿻) fills its block already: one space each side.
  expect((await runEcm($, 'copy glyph ⿻')).text).toBe('copy glyph ⿻')
  expect(w.store.copyGlyph).toBe('⿻') // kept across sessions
  expect(await label()).toBe(' ⿻ ')
  // Another one-cell glyph gets the one-cell padding; an emoji counts as two.
  await runEcm($, 'copy glyph ◫')
  expect(await label()).toBe(' ◫   ')
  await runEcm($, 'copy glyph 📋')
  expect(await label()).toBe(' 📋 ')

  // Refused, and the glyph stays as it was: two characters, none, a combining mark's sequence, a joiner
  // sequence, a control, a zero-width space, an ideographic space.
  const bad = ['ab', 'é', '👨‍👩', '\u0007', '​', '⧉⧉']
  for (const glyph of bad) {
    const said = (await runEcm($, `copy glyph ${glyph}`)).text
    expect([JSON.stringify(glyph), said]).toEqual([JSON.stringify(glyph), expect.stringMatching(/needs exactly one visible character/)])
  }
  expect(w.store.copyGlyph).toBe('📋')
  expect(await label()).toBe(' 📋 ')

  // reset brings ⧉ back.
  expect((await runEcm($, 'copy glyph reset')).text).toBe('copy glyph ⧉')
  expect(w.store.copyGlyph).toBe('⧉')
  expect(await label()).toBe(' ⧉   ')
})

test('a saved glyph is restored at the start; a bad saved one is ignored', async ($, on) => {
  engineRow(on)
  const world = copyWorld(on, { copyGlyph: '⿻' })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const label = async () => {
    const ui = (await $.ui.mount(replyRow('hi') as never)) as unknown as Mounted
    const found = (await iconOf(ui, 'copy:m1')).label
    await ui.unmount()

    return found
  }
  expect(await label()).toBe(' ⿻ ')

  // A saved value that is not one character (edited by hand, or from another version) is not used.
  world.store.copyGlyph = 'zz'
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  expect(await label()).toBe(' ⿻ ') // the atom keeps what it had; only a valid value replaces it
})

// ---- quote line --------------------------------------------------------------

// The line of a mounted reply: its Text (a column of █) and the Box that places it.
const quoteOf = async ($: { ui: { mount: (m: never) => Promise<unknown> } }, row: unknown) => {
  const ui = (await $.ui.mount(row as never)) as {
    findAll: (q: { type: string }) => Promise<{ props: Record<string, unknown>; text?: string }[]>
    unmount: () => Promise<void>
  }
  const texts = await ui.findAll({ type: 'Text' })
  const boxes = (await ui.findAll({ type: 'Box' })).map(b => b.props)
  await ui.unmount()
  // The quote line is the bar of a row that is not a bubble (a bubble's frame has vertical padding).
  const bar = texts.find(t => t.text?.startsWith('█'))
  const isBubble = boxes.some(b => b.paddingY === 1)

  return {
    hasLine: bar !== undefined && !isBubble,
    color: bar?.props.color,
    rows: bar?.text?.split('\n').filter(Boolean).length,
    place: boxes.find(b => b.position === 'absolute' && b.width === 1),
    indent: boxes.find(b => b.paddingLeft !== undefined)?.paddingLeft,
  }
}

test('the quote line: on by default, a bold orange column down the left of Claude\'s reply', async ($, on) => {
  engineRow(on)
  copyWorld(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const line = await quoteOf($, replyRow('a long\nreply\nwith lines'))
  expect(line.hasLine).toBe(true)
  expect(line.color).toBe('#D97757') // Claude's signature orange, the colour of Claude's bubble too
  expect(line.indent).toBe(2) // the text sits two cells right of the line: one for it, one blank
  // One piece, stretched by top and bottom to the reply's whole height; it starts one row down
  // to skip the blank row the engine draws above a message. Nothing about its height is guessed.
  expect(line.place).toMatchObject({ position: 'absolute', left: 0, top: 1, bottom: 0, width: 1, overflow: 'hidden' })
  expect(line.rows).toBe(400) // more rows than any reply, cut to the reply's height by overflow

  // A summary, and what you typed, are not quoted.
  expect((await quoteOf($, replyRow('s', { isSummary: true }))).hasLine).toBe(false)
  expect((await quoteOf($, { ...USER, requestId: 'u1', viewport: { columns: 100, rows: 40 } })).hasLine).toBe(false)
})

test('/ecm quote on|off, kept across sessions', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  expect((await runEcm($, 'quote')).text).toBe('quote line is on (/ecm quote on|off)')
  expect((await runEcm($, 'quote off')).text).toBe('quote line off')
  expect(w.store.quote).toBe(false) // kept
  expect((await quoteOf($, replyRow('hi'))).hasLine).toBe(false)
  expect((await runEcm($, 'quote')).text).toBe('quote line is off (/ecm quote on|off)')

  expect((await runEcm($, 'quote on')).text).toBe('quote line on')
  expect(w.store.quote).toBe(true)
  expect((await quoteOf($, replyRow('hi'))).hasLine).toBe(true)
  expect((await runEcm($, 'nonsense')).text).toMatch(/quote on\|off/)
})

test('the quote line: a saved off is restored; bubbles take its place; labels sit beside it', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on, { quote: false })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  // An earlier session turned it off: it stays off.
  expect((await quoteOf($, replyRow('hi'))).hasLine).toBe(false)
  await runEcm($, 'quote on')

  // Bubbles on: no line down the reply; Claude's bubble has the same bar as its left edge instead.
  await runEcm($, 'bubbles on')
  expect((await quoteOf($, replyRow('hi'))).hasLine).toBe(false)
  expect((await bubbleOf($, replyRow('hi'))).bar).toEqual({ char: '█', color: '#D97757' }) // the bubble's left edge instead
  await runEcm($, 'bubbles off')
  expect((await quoteOf($, replyRow('hi'))).hasLine).toBe(true)

  // Labels on too: both are drawn, the engine's row stays.
  await runEcm($, 'labels on')
  expect((await quoteOf($, replyRow('hi'))).hasLine).toBe(true)
  expect(await rowTexts($, replyRow('hi'))).toEqual(['claude ', 'engine'])
  expect(w.store.labels).toBe(true)
})

// ---- bubbles are on by default ---------------------------------------------------

test('bubbles: nothing saved is on; a saved off or on is followed and kept', async ($, on) => {
  engineRow(on)
  const store: Record<string, unknown> = {} // a new install: nothing saved
  on('command.register', () => ({ value: { command: 'ecm' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', (_, e) => ({ value: store[e.key] }))
  on('store.set', (_, e) => {
    store[e.key] = e.value

    return { value: undefined }
  })
  const start = () => $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const wide = { ...USER, viewport: { columns: 100, rows: 40 } }

  // A new install: bubbles, with no key written (nothing is saved just by starting).
  await start()
  expect((await bubbleOf($, wide)).color).toBe('#8A8A8A')
  expect((await runEcm($, 'bubbles')).text).toBe('bubbles are on (/ecm bubbles on|off)')
  expect('bubbles' in store).toBe(false)

  // The person turns them off: that is saved, and the next start follows it (the default does not win).
  await runEcm($, 'bubbles off')
  expect(store.bubbles).toBe(false)
  await start()
  expect((await bubbleOf($, wide)).color).toBeUndefined()
  expect((await runEcm($, 'bubbles')).text).toBe('bubbles are off (/ecm bubbles on|off)')

  // Saved on: on. A value that is not on or off (hand-edited) leaves the default.
  store.bubbles = true
  await start()
  expect((await bubbleOf($, wide)).color).toBe('#8A8A8A')
  store.bubbles = 'maybe'
  await start()
  expect((await bubbleOf($, wide)).color).toBe('#8A8A8A')
})

test('with bubbles on (the default) a terminal too narrow for a bubble gets the quote line and the labels instead', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on, {}) // nothing saved: bubbles on
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  // Wide: a bubble, so no quote line down the reply.
  expect((await quoteOf($, replyRow('hi'))).hasLine).toBe(false)
  expect((await bubbleOf($, replyRow('hi'))).color).toBe('#D97757')
  // Under 40 columns no bubble is drawn, so the quote line stands in (else Claude's text would be unmarked).
  const narrow = { ...replyRow('hi'), viewport: { columns: 30, rows: 40 } }
  expect((await bubbleOf($, narrow)).color).toBeUndefined()
  expect((await quoteOf($, narrow)).hasLine).toBe(true)

  // Labels yield only to a bubble that is drawn: on a narrow terminal they are drawn when asked for.
  await runEcm($, 'labels on')
  expect(w.store.labels).toBe(true)
  expect(await rowTexts($, replyRow('hi'))).toEqual(['engine']) // wide: the bubble says who spoke
  expect(await rowTexts($, narrow)).toEqual(['claude ', 'engine'])
  expect(await rowTexts($, { ...USER, viewport: { columns: 30, rows: 40 } })).toEqual(['you    ', 'engine'])
})
