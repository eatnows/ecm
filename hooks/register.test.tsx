import type { EngineInterface } from 'claude-code'
import { expect, test } from 'claude-code/testing'

// A real 800x400 PNG (solid colour): the engine refuses an Image whose bytes are not one.
const PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAyAAAAGQCAIAAADZR5NjAAAF60lEQVR42u3WMQ0AAAgEsZeCVKQiBQ0kjE2q4KZL9QAA8CgSAAAYLAAAgwUAYLAAADBYAAAGCwDAYAEAYLAAAAwWAIDBAgDAYAEAGCwAAIMFAGCwAAAwWAAABgsAwGABAGCwAAAMFgCAwQIAwGABABgsAACDBQCAwQIAMFgAAAYLAMBgAQBgsAAADBYAgMECAMBgAQAYLAAAgwUAgMECADBYAAAGCwAAgwUAYLAAAAwWAIDBAgDAYAEAGCwAAIMFAIDBAgAwWAAABgsAAIMFAGCwAAAMFgAABgsAwGABABgsAACDBQCAwQIAMFgAAAYLAACDBQBgsAAADBYAAAYLAMBgAQAYLAAAgwUAgMECADBYAAAGCwAAgwUAYLAAAAwWAAAGCwDAYAEAGCwAAAwWAIDBAgAwWAAABgsAAIMFAGCwAAAMFgAABgsAwGABABgsAAAMFgCAwQIAMFgAABgsAACDBQBgsAAADBYAAAYLAMBgAQAYLAAADBYAgMECADBYAAAYLAAAgwUAYLAAADBYAAAGCwDAYAEAGCwAAAwWAIDBAgAwWAAAGCwAAIMFAGCwAAAwWAAABgsAwGABABgsAAAMFgCAwQIAMFgAABgsAACDBQBgsAAAMFgAAAYLAMBgAQBgsAAADBYAgMECADBYAAAYLAAAgwUAYLAAADBYAAAGCwDAYAEAYLAAAAwWAIDBAgDAYAEAGCwAAIMFAGCwAAAwWAAABgsAwGABAGCwAAAMFgCAwQIAwGABABgsAACDBQCAwQIAMFgAAAYLAMBgAQBgsAAADBYAgMECAMBgAQAYLAAAgwUAgMECADBYAAAGCwDAYKkAAGCwAAAMFgCAwQIAwGABABgsAACDBQCAwQIAMFgAAAYLAACDBQBgsAAADBYAgMECAMBgAQAYLAAAgwUAgMECADBYAAAGCwAAgwUAYLAAAAwWAAAGCwDAYAEAGCwAAIMFAIDBAgAwWAAABgsAAIMFAGCwAAAMFgAABgsAwGABABgsAAAMFgCAwQIAMFgAAAYLAACDBQBgsAAADBYAAAYLAMBgAQAYLAAADBYAgMECADBYAAAGSwUAAIMFAGCwAAAMFgAABgsAwGABABgsAAAMFgCAwQIAMFgAABgsAACDBQBgsAAADBYAAAYLAMBgAQAYLAAADBYAgMECADBYAAAYLAAAgwUAYLAAADBYAAAGCwDAYAEAGCwAAAwWAIDBAgAwWAAAGCwAAIMFAGCwAAAwWAAABgsAwGABAGCwAAAMFgCAwQIAMFgAABgsAACDBQBgsAAAMFgAAAYLAMBgAQBgsAAADBYAgMECADBYEgAAGCwAAIMFAGCwAAAwWAAABgsAwGABAGCwAAAMFgCAwQIAwGABABgsAACDBQBgsAAAMFgAAAYLAMBgAQBgsAAADBYAgMECAMBgAQAYLAAAgwUAgMECADBYAAAGCwDAYAEAYLAAAAwWAIDBAgDAYAEAGCwAAIMFAIDBAgAwWAAABgsAAIMFAGCwAAAMFgCAwQIAwGABABgsAACDBQCAwQIAMFgAAAYLAACDBQBgsAAADBYAAAYLAMBgAQAYLAAAgwUAgMECADBYAAAGCwAAgwUAYLAAAAwWAAAGCwDAYAEAGCwAAIMFAIDBAgAwWAAABgsAAIMFAGCwAAAMFgAABgsAwGABABgsAAAMFgCAwQIAMFgAAAYLAACDBQBgsAAADBYAAAYLAMBgAQAYLAAADBYAgMECADBYAAAYLAAAgwUAYLAAAAwWAAAGCwDAYAEAGCwAAAwWAIDBAgAwWAAAGCwAAIMFAGCwAAAwWAAABgsAwGABABgsAAAMFgCAwQIAMFgAABgsAACDBQBgsAAAMFgAAAYLAMBgAQAYLAAADBYAgMECADBYAAAYLAAAgwUAYLAAADBYAAAGCwDAYAEAYLAAAAwWAIDBAgAwWAAAGCwAAIMFAGCwAAAwWAAABgsAwGABAGCwAAAMFgCAwQIAwGABABgsAACDBQBgsAAAMFgAAAYLAMBgAQBwsZrVbd6mrJpWAAAAAElFTkSuQmCC'

// The picture a row draws, not the small card icon (an Image too, with the glyph as its alt) on a message.
const pictureOf = async (ui: { findAll: (q: { type: string }) => Promise<{ props: Record<string, unknown> }[]> }) =>
  (await ui.findAll({ type: 'Image' })).find(i => i.props.alt !== '◫' && i.props.alt !== '⿻')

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

test('/ecm img pins the picture, fitted to the band', async ($, on) => {
  on('command.register', () => ({ value: { command: 'ecm' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  read(on)

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ran = await $.command.run({
    command: 'ecm',
    args: 'img /x/a.png',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 100 },
  })
  expect(ran.text).toMatch(/800x400/)

  const ui = await $.ui.mount(BAND)
  const image = await pictureOf(ui)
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

  expect((await pictureOf(ui))?.props.rows).toBe(20)
  expect((await ui.findAll({ type: 'Text' })).some(t => t.text === 'engine')).toBe(true)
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
    expect(await pictureOf(ui)).toBeUndefined()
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
  expect(await pictureOf(ui)).toBeDefined()
  await ui.unmount()

  const none = await mount('no picture here, only a url https://x.test/a.png')
  expect(await pictureOf(none)).toBeUndefined()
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

  expect(await pictureOf(ui)).toBeUndefined()
  expect((await ui.findAll({ type: 'Text' })).some(t => t.text === 'engine')).toBe(true)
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
  expect((await pictureOf(ui))?.props.alt).toBe(
    '[img: chart.png 800x400 · /ecm img --open /tmp/chart.png]',
  )
  await ui.unmount()
})

test('/ecm img --open opens a picture by absolute path and nothing else', async ($, on) => {
  const opened: (readonly string[])[] = []
  on('process.run', (_, e) => {
    opened.push(e.argv)

    return { value: { exitCode: 0, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('fs.stat', () => ({ value: { kind: 'file', size: 1, mtimeMs: 1, isLink: false } }))
  const run = (args: string) =>
    $.command.run({
      command: 'ecm',
      args: `img ${args}`,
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
  on('command.register', () => ({ value: { command: 'ecm' } }))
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
  expect(await pictureOf(ui)).toBeDefined()

  await ui.press({ key: 'fold:r:toolu_f' })
  expect((await ui.find({ type: 'Button' }))?.props.label).toBe('▸ image 800x400 — expand')
  expect(await pictureOf(ui)).toBeUndefined()
  expect((await ui.findAll({ type: 'Text' })).some(t => t.text === 'engine')).toBe(true) // the row stays

  await ui.press({ key: 'fold:r:toolu_f' })
  expect(await pictureOf(ui)).toBeDefined()
  await ui.unmount()
})

test('/ecm fold and /ecm unfold reach every picture, and the band folds too', async ($, on) => {
  engineRow(on)
  on('command.register', () => ({ value: { command: 'ecm' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  read(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const run = (args: string) =>
    $.command.run({
      command: 'ecm',
      args,
      origin: { kind: 'composer' },
      presentation: { isFullscreen: false, columns: 100 },
    })

  await run('img /x/a.png')
  const band = await $.ui.mount(BAND)
  await band.press({ key: 'fold:band' })
  expect(await pictureOf(band)).toBeUndefined()
  expect(await band.find({ type: 'Button', key: 'hide' })).toBeDefined() // Hide stays
  await band.press({ key: 'fold:band' })
  expect(await pictureOf(band)).toBeDefined()
  await band.unmount()

  await run('fold')
  const folded = await $.ui.mount(RESULT)
  expect(await pictureOf(folded)).toBeUndefined()
  // One picture opened by hand stays open while the rest are folded.
  await folded.press({ key: 'fold:r:toolu_f' })
  expect(await pictureOf(folded)).toBeDefined()
  await folded.unmount()

  await run('unfold')
  const open = await $.ui.mount(RESULT)
  expect(await pictureOf(open)).toBeDefined()
  await open.unmount()
})

test('a fold kept by earlier code is read, one of another shape is not', async ($, on) => {
  engineRow(on)
  let kept: unknown = { shape: 'folded-1', value: { 'r:toolu_f': true } }
  on('state.get', () => ({ value: { value: kept, version: 1 } }))

  const same = await $.ui.mount(RESULT)
  expect(await pictureOf(same)).toBeUndefined()
  await same.unmount()

  kept = { shape: 'folded-0', value: { 'r:toolu_f': true } }
  const other = await $.ui.mount(RESULT)
  expect(await pictureOf(other)).toBeDefined()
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
  // The quote line and a bubble's frame and bar (block and line characters only) are decoration,
  // not one of the row's texts; a text of blanks (a label's indent) is still one.
  const isDecoration = (text?: string) => /^[ \n]*[▊▎█┃▄▀┎┖┒┚─│┌┐└┘][ \n▊▎█┃▄▀┎┖┒┚─│┌┐└┘]*$/.test(text ?? '')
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
  // No label on a block with no text, nor on a slash command.
  expect(await rowTexts($, { ...REPLY, props: { text: '  ', isFirstOfReply: true } })).toEqual(['engine'])
  expect(await rowTexts($, { ...USER, props: { ...USER.props, text: '' } })).toEqual(['engine'])
  expect(await rowTexts($, { ...USER, props: { ...USER.props, text: '/ecm labels on' } })).toEqual(['engine'])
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

test('/ecm fold and unfold fold and unfold every picture; the band has hotkeys', async ($, on) => {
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
  expect(await pictureOf(ui)).toBeUndefined()
  await ui.unmount()

  expect((await run('ecm', 'unfold')).text).toBe('pictures unfolded')
  ui = await $.ui.mount(RESULT)
  expect(await pictureOf(ui)).toBeDefined()
  await ui.unmount()
})

test('the band\'s fold and hide buttons take a hotkey; the rows in the transcript cannot', async ($, on) => {
  engineRow(on)
  on('command.register', () => ({ value: { command: 'ecm' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', () => ({ value: undefined }))
  read(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.command.run({
    command: 'ecm',
    args: 'img /x/a.png',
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

// What a row draws as a bubble: the colour of its thin lines, the bold bar (the character, its colour, whether
// it is inverted: the right-hand bar is a left block with its colours swapped), the bar's end cells (none for the
// 75% bar: the thin lines run across its column, so it is as thick at its ends as in its body), the
// corners that close the far side, the padding, which side the bubble sits on, and the spacer that sets its
// width. `absolute` counts absolute pieces and `engineUnder` the props of the Boxes above the engine's row:
// there are no absolute pieces (the terminal misplaces them in a row that is partly scrolled off) and no Box
// above the row has `overflow` or a numeric `width` (the engine refuses a row under one).
const bubbleOf = async ($: { ui: { mount: (m: never) => Promise<unknown> } }, row: unknown) => {
  const ui = (await $.ui.mount(row as never)) as {
    findAll: (q: { type: string }) => Promise<{ props: Record<string, unknown>; text?: string }[]>
    unmount: () => Promise<void>
  }
  const boxes = (await ui.findAll({ type: 'Box' })).map(b => b.props)
  const texts = await ui.findAll({ type: 'Text' })
  await ui.unmount()
  const line = texts.find(t => t.text?.startsWith('─'))
  const bar = texts.find(t => t.text?.startsWith('▊') || t.text?.startsWith('▎'))
  const content = boxes.find(b => b.paddingX === 1 && b.flexGrow === 1)

  return {
    color: line?.props.color,
    bar: bar === undefined ? undefined : { char: bar.text?.[0], color: bar.props.color, inverse: bar.props.inverse },
    caps: texts.map(t => t.text).filter(text => text === '▄' || text === '▀').sort(),
    corners: texts.map(t => t.text).filter(text => text === '┐' || text === '┘' || text === '┌' || text === '└').sort(),
    absolute: boxes.filter(b => b.position === 'absolute').length,
    padding: content?.paddingX,
    side: boxes.find(b => b.justifyContent !== undefined)?.justifyContent,
    spacer: boxes.find(b => b.flexShrink === 0 && b.flexDirection === undefined && b.display === undefined)?.width,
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
  expect((await run('bubbles')).text).toBe('bubbles are on, style solid (/ecm bubbles on|off · /ecm bubbles style solid|dashed|cloud|cloud2)')

  // Turning them off sticks (kept across sessions), and on again.
  expect((await run('bubbles off')).text).toBe('bubbles off')
  expect(stored).toBe(false)
  expect((await bubbleOf($, user())).color).toBeUndefined()
  expect((await run('bubbles')).text).toBe('bubbles are off, style solid (/ecm bubbles on|off · /ecm bubbles style solid|dashed|cloud|cloud2)')
  expect((await run('bubbles on')).text).toBe('bubbles on')
  expect(stored).toBe(true)

  // Yours: a thin grey rectangle with NO thin line on its right: the bold grey bar stands there. Its body is
  // 75% of a cell: the right 6/8 of it, which no character is, so it is the left 2/8 block `▎` with its colours
  // swapped (`inverse`). It has no end caps: the thin top and bottom lines run across its column, so it is as thick at its ends as in its body. The far corners
  // are ┌ and └. No border and no `absolute` piece: three rows in normal flow. Pushed right; one blank cell of
  // padding each side of the text. A spacer on its left sets the width: 'hello' is 5 cells + the mark (2) + the
  // chrome (4) + a cell the engine's row keeps free at its end = 12, and a cell on the right stays free, so
  // 100 - 1 - 12 = 87.
  expect(await bubbleOf($, user())).toEqual({
    color: '#8A8A8A', bar: { char: '▎', color: '#8A8A8A', inverse: true }, caps: [], corners: ['┌', '└'],
    absolute: 0, padding: 1, side: 'flex-end', spacer: 87,
  })

  // Claude's: orange, NO thin line on its left: the bold orange bar (the left 6/8 block `▊`) stands there, with
  // the thin lines across its column. Pushed left; the spacer on its right sets the width. 'hi' is 2 cells + the mark (2)
  // + the chrome (4) = 8, so 100 - 8 = 92 are left over.
  expect(await bubbleOf($, reply('hi'))).toEqual({
    color: '#D97757', bar: { char: '▊', color: '#D97757', inverse: false }, caps: [], corners: ['┐', '┘'],
    absolute: 0, padding: 1, side: 'flex-start', spacer: 92,
  })
  // Hangul is two cells a character: 4 + 6 = 10, so 90.
  expect((await bubbleOf($, reply('안녕'))).spacer).toBe(90)
  // The longest line counts, and a long text fills the width the terminal gives, less a cell of margin:
  // 99 of 100, so the spacer is the one cell left.
  expect((await bubbleOf($, reply('short\n' + 'x'.repeat(30)))).spacer).toBe(100 - 36)
  expect((await bubbleOf($, reply('x'.repeat(500)))).spacer).toBe(1)
  expect((await bubbleOf($, reply('x'.repeat(500), 60))).spacer).toBe(1)

  // Too narrow, a summary, or a notification / other session / trigger: no bubble. Neither is a block with no
  // text, nor a slash command (`/plugin install`, `/ecm`), which the engine draws as its own row: no frame, bar
  // or icon on those.
  expect((await bubbleOf($, user(30))).color).toBeUndefined()
  expect((await bubbleOf($, reply('hi', 30))).color).toBeUndefined()
  expect((await bubbleOf($, { ...reply('hi'), props: { text: 's', isFirstOfReply: true, isSummary: true } })).color).toBeUndefined()
  for (const text of ['', '   ', '\n\n']) {
    expect((await bubbleOf($, reply(text))).color).toBeUndefined()
    expect((await bubbleOf($, { ...user(), props: { ...USER.props, text } })).color).toBeUndefined()
  }
  for (const text of ['/ecm', '/ecm bubbles off', '  /plugin install x']) {
    expect((await bubbleOf($, { ...user(), props: { ...USER.props, text } })).color).toBeUndefined()
  }
  expect((await bubbleOf($, { ...user(), props: { ...USER.props, text: 'a / b' } })).color).toBe('#8A8A8A')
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
  expect(claude.find(([text]) => text?.startsWith('▊'))?.[1]).toBe('#D97757') // the quote line
  expect((await colorsOf(user)).find(([text]) => text === 'you    ')?.[1]).toBe('#8A8A8A')

  // Bubbles on: Claude's bubble is orange with the bar █; yours is grey with the same bar, the same grey.
  await runEcm($, 'labels off')
  await runEcm($, 'bubbles on')
  const mine = await bubbleOf($, user)
  const hers = await bubbleOf($, { ...replyRow('hi'), viewport: { columns: 100, rows: 40 } })
  expect([hers.color, hers.bar]).toEqual(['#D97757', { char: '▊', color: '#D97757', inverse: false }])
  expect([mine.color, mine.bar]).toEqual(['#8A8A8A', { char: '▎', color: '#8A8A8A', inverse: true }])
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
  // The icon's own Box is the one with a display; the row it sits in is one cell tall and is the same
  // whether or not the icon shows.
  const icon = boxes.find(b => b.display !== undefined)
  const row = boxes.find(b => b.height === 1 && b.width === undefined && b.flexGrow === undefined)

  return {
    hasButton: button !== undefined,
    label: button?.props.label,
    display: icon?.display,
    marginLeft: icon?.marginLeft,
    marginRight: icon?.marginRight,
    hasRow: row !== undefined,
    // No absolute piece anywhere: the terminal misplaces one in a row that is partly scrolled off.
    absolute: boxes.filter(b => b.position === 'absolute').length,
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

  // Default `hover`: a display:none Box that the terminal reveals on the pointer, in a row that is reserved, so no row moves.
  let ui = await mount(replyRow('hi'))
  let icon = await iconOf(ui, 'copy:m1')
  expect(icon.hasButton).toBe(true)
  // Where no picture is drawn the icon is a glyph: one cell and one blank after it, for a glyph a fallback font draws
  // wider than its cell to spill into (the block the terminal inverts under the pointer then covers it).
  expect(icon.label).toBe('⿻ ')
  expect(icon.display).toBe('none')
  // Below the message, on a row of its own, against the left wall (a picture is pulled back over its focus column).
  // Nothing covered. It is an ordinary child of that row, not an absolute piece, which the terminal misplaces when the
  // row is partly scrolled off.
  expect(icon.marginLeft).toBeUndefined()
  expect(icon.absolute).toBe(0)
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

// With a bubble the icons are on its bottom line, at the end by the bar: Claude's on the left, right after the bar's cap;
// yours on the right, right before the bar's cap. The slot is a piece of the line (a flow Box between its pieces), so no row
// is reserved for it; the whole frame is the hover scope, so the pointer can reach an icon on the line without losing it.
const edgeOf = async (ui: Mounted) => {
  const boxes = (await ui.findAll({ type: 'Box' })).map(b => b.props)
  const slot = boxes.findIndex(b => b.paddingLeft === 1 && b.display !== undefined)
  const runs = boxes.map((b, i) => (b.width === 0 ? i : -1)).filter(i => i >= 0) // the top line's run, then the bottom line's

  return {
    boxes,
    slot: boxes[slot],
    hasSlot: slot >= 0,
    // Where the slot sits in the bottom line: before its run (the bar is on the left) or after it (on the right).
    side: slot < 0 ? undefined : slot < runs[1]! ? 'left' : 'right',
    scope: boxes.find(b => typeof b.key === 'string' && b.key.startsWith('hvb:'))?.key,
    rows: boxes.filter(b => b.height === 1 && b.width === undefined && b.flexGrow === undefined).length,
    absolute: boxes.filter(b => b.position === 'absolute').length,
  }
}

test('with a bubble the icons sit on its bottom line, at the bar: Claude left, yours right; saved settings are restored', async ($, on) => {
  engineRow(on)
  // An earlier session saved 'always' and bubbles on.
  copyWorld(on, { copy: 'always', bubbles: true })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const mount = async (row: unknown) => (await $.ui.mount(row as never)) as unknown as Mounted

  // A restored 'always' shows at once.
  let ui = await mount(replyRow('x'.repeat(40)))
  let edge = await edgeOf(ui)
  expect((await iconOf(ui, 'copy:m1')).hasButton).toBe(true)
  expect((await iconOf(ui, 'card:m1')).hasButton).toBe(true)
  expect(edge.slot?.display).toBe('flex')
  expect(edge.side).toBe('left')
  expect(edge.scope).toBe('hvb:m1') // the whole frame is the hover scope, the lines as well as the text
  expect(edge.rows).toBe(0) // no row of its own is reserved: the bubble is two rows shorter than a plain row's icon row
  expect(edge.absolute).toBe(0) // a flow piece, not placed by offset
  await ui.unmount()
  ui = await mount({ ...USER, requestId: 'u1', viewport: { columns: 100, rows: 40 } })
  edge = await edgeOf(ui)
  expect((await iconOf(ui, 'copy:u1')).hasButton).toBe(true)
  expect(edge.slot?.display).toBe('flex')
  expect(edge.side).toBe('right')
  expect(edge.scope).toBe('hvb:u1')
  expect(edge.rows).toBe(0)
  await ui.unmount()

  // Too narrow for a bubble: yours is a plain row again, so its icons are on the reserved row under it, at its start.
  ui = await mount({ ...USER, requestId: 'u1', viewport: { columns: 30, rows: 40 } })
  edge = await edgeOf(ui)
  expect(edge.hasSlot).toBe(false)
  expect(edge.rows).toBe(1)
  expect((await iconOf(ui, 'copy:u1')).hasButton).toBe(true)
  await ui.unmount()
})

test('the bottom line\'s icons: hidden until the pointer, never absolute, off with icons off, for every style', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on, { bubbles: true })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const mount = async (row: unknown) => (await $.ui.mount(row as never)) as unknown as Mounted
  const mine = { ...USER, requestId: 'u1', viewport: { columns: 100, rows: 40 } }

  // Hover (the default): the slot is `display: none` and a hover reveals it, so it takes no room and the line runs
  // on unbroken until the pointer is over the bubble.
  for (const style of ['solid', 'dashed', 'cloud', 'cloud2']) {
    await runEcm($, `bubbles style ${style}`)
    for (const row of [replyRow('hi'), mine]) {
      const ui = await mount(row)
      const edge = await edgeOf(ui)
      expect(edge.slot).toMatchObject({ display: 'none', flexShrink: 0, paddingLeft: 1 })
      expect(edge.absolute).toBe(0)
      // The line is still its two clipped runs, the bottom one as long as the row is wide, so a shown slot makes it shorter.
      const runs = edge.boxes.filter(b => b.width === 0)
      expect(runs.length).toBe(2)
      for (const run of runs) expect(run).toMatchObject({ flexGrow: 1, height: 1, overflow: 'hidden' })
      await ui.unmount()
    }
  }

  // A dashed bottom line with the slot is three pieces (the cell over the bar's column, the slot, the run to the corner) that
  // make the same whole line as the top one when the slot is hidden: a dash at each end, the pattern unbroken.
  await runEcm($, 'bubbles style dashed')
  for (const [row, isClaude] of [[replyRow('hi'), true], [mine, false]] as const) {
    const ui = (await $.ui.mount(row as never)) as unknown as Mounted
    const texts = ((await ui.findAll({ type: 'Text' })) as unknown as { text?: string }[]).map(t => t.text ?? '').filter(t => /^[─ ]+$/.test(t))
    await ui.unmount()
    const [top, ...bottom] = texts as [string, ...string[]]
    expect(bottom.length).toBe(2) // the single cell and the run
    expect(isClaude ? bottom.join('') : bottom.join('')).toBe(top) // Claude: cell + run; yours: run + cell, joined in tree order
    expect(top[0]).toBe('─')
    expect(top.at(-1)).toBe('─')
  }

  // Icons off: no slot, no icon, no scope of their own; the bubble is as it was.
  await runEcm($, 'copy icons off')
  for (const row of [replyRow('hi'), mine]) {
    const ui = await mount(row)
    expect((await edgeOf(ui)).hasSlot).toBe(false)
    expect((await iconOf(ui, 'copy:m1')).hasButton || (await iconOf(ui, 'copy:u1')).hasButton).toBe(false)
    await ui.unmount()
  }

  // A press reaches the icon on the line: the same Button as on a row of its own.
  await runEcm($, 'copy icons hover')
  const ui = await mount(replyRow('**hi**'))
  await ui.press({ key: 'copy:m1' })
  expect(w.toasts.at(-1)).toBe('copied the reply')
  await ui.unmount()
})

test('a code block has its own copy icon', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const mount = async (row: unknown) => (await $.ui.mount(row as never)) as unknown as Mounted

  let ui = await mount(codeRow('const a = 1\nconst b = 2'))
  const icon = await iconOf(ui, 'copycode:cb1')
  expect(icon.label).toBe('⿻ ')
  expect(icon.display).toBe('none')
  // In the band, at its top right, on a row of the band's own above the code (one cell tall, always there, so nothing moves
  // when the icon shows and a code line as wide as the band is not covered): the Box with the background holds that row
  // first, then the engine's block.
  expect(icon.hasRow).toBe(true)
  const inBand = (await ui.findAll({ type: 'Box' })).map(b => b.props)
  const band = inBand.findIndex(b => b.backgroundColor === '#303030')
  expect(inBand[band + 1]).toMatchObject({ height: 1, justifyContent: 'flex-end', paddingRight: 1 })
  expect(inBand.filter(b => b.height === 1 && b.justifyContent === 'flex-end').length).toBe(1)
  await ui.press({ key: 'copycode:cb1' })
  expect(w.copied).toEqual(['const a = 1\nconst b = 2']) // the body alone
  expect(w.toasts.at(-1)).toBe('copied the code')
  await ui.unmount()

  // The code sits on a background (a neutral grey) that the block's row stretches across, one rectangle whatever
  // the lines hold; the icon's row is the band's own top row.
  const backgrounds = async (row: unknown) => {
    const shown = (await mount(row)) as unknown as Mounted
    const found = (await shown.findAll({ type: 'Box' })).map(b => b.props).filter(b => b.backgroundColor !== undefined)
    await shown.unmount()

    return found.map(b => b.backgroundColor)
  }
  expect(await backgrounds(codeRow('const a = 1\nconst much_longer_line = 2'))).toEqual(['#303030'])
  // The Box is one cell wider than the row it is in (a negative right margin): the engine draws some lines of a block one cell
  // wider than the Box, which put the background on that cell on those rows only and left the band ragged at its right end (in a
  // dashed bubble, sticking out past the side line, which is blank on every other row).
  const shownBand = (await mount(codeRow('const a = 1'))) as unknown as Mounted
  expect((await shownBand.findAll({ type: 'Box' })).map(b => b.props).find(b => b.backgroundColor !== undefined)?.marginRight).toBe(-1)
  await shownBand.unmount()

  // `always`: the code block's icon is shown with no hover (the same pair Box as the bubble's).
  await runEcm($, 'copy icons always')
  ui = await mount(codeRow('const a = 1'))
  expect((await iconOf(ui, 'copycode:cb1')).display).toBe('flex')
  await ui.unmount()
  await runEcm($, 'copy icons hover')

  // A block still being written: the engine's block alone. Icons off: the background stays, the icon goes.
  ui = await mount(codeRow('const a', false))
  expect((await iconOf(ui, 'copycode:cb1')).hasButton).toBe(false)
  await ui.unmount()
  expect(await backgrounds(codeRow('const a', false))).toEqual([])
  await runEcm($, 'copy off')
  ui = await mount(codeRow('const a = 1'))
  expect((await iconOf(ui, 'copycode:cb1')).hasButton).toBe(false)
  await ui.unmount()
  expect(await backgrounds(codeRow('const a = 1'))).toEqual(['#303030'])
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

  // Image: none seen yet, then the one /ecm img shows, as PNG bytes to a temp file and osascript.
  expect((await runEcm($, 'copy image')).text).toBe('no picture seen yet')
  await runEcm($, 'img /x/a.png')
  expect((await runEcm($, 'copy image')).text).toBe('copied image: paste it in the prompt with Ctrl+V')
  expect(ran.find(argv => argv[0] === 'osascript')?.slice(1)).toEqual([
    '-e',
    'set the clipboard to (read (POSIX file "/tmp/ecm-x/copy.png") as «class PNGf»)',
  ])
  expect(written).toEqual(['/tmp/ecm-x/copy.png'])
  expect(removed).toEqual(['/tmp/ecm-x/copy.png', '/tmp/ecm-x']) // cleaned up
  expect(w.toasts.at(-1)).toBe('copied image: paste it in the prompt with Ctrl+V')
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
  expect(icon.label).toBe('⿻ ')
  expect(icon.display).toBe('none') // hover is the default
  // The terminal does not count the pointer over a fold Button (or its row) as over the picture, so an icon beside the
  // fold line could not be reached: it hid as the pointer moved toward it. It is on a row of its own below the
  // picture, inside the hover scope, as a message's icon is; the fold line has no icon beside it.
  const boxes = (await ui.findAll({ type: 'Box' })).map(b => b.props)
  expect(boxes.filter(b => b.gap === 1 && b.display === 'none')).toEqual([])
  expect(boxes.some(b => b.height === 1)).toBe(true)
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

test('the icon glyph: ⿻ by default, one or two cells, kept across sessions, bad input refused', async ($, on) => {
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

  // The default, with the one blank a one-cell glyph gets after it.
  expect(await label()).toBe('⿻ ')
  expect((await runEcm($, 'copy glyph')).text).toBe('copy glyph is ⿻: /ecm copy glyph <one character> | reset')

  // A two-cell glyph (East Asian Wide, ⿻) fills its cells already; the blank after it is the gap to the next icon.
  expect((await runEcm($, 'copy glyph ⿻')).text).toBe('copy glyph ⿻')
  expect(w.store.copyGlyph).toBe('⿻') // kept across sessions
  expect(await label()).toBe('⿻ ')
  // Another one-cell glyph gets the one-cell padding; an emoji counts as two.
  await runEcm($, 'copy glyph ◫')
  expect(await label()).toBe('◫ ')
  await runEcm($, 'copy glyph 📋')
  expect(await label()).toBe('📋 ')

  // Refused, and the glyph stays as it was: two characters, none, a combining mark's sequence, a joiner
  // sequence, a control, a zero-width space, an ideographic space.
  const bad = ['ab', 'é', '👨‍👩', '\u0007', '​', '⿻⿻']
  for (const glyph of bad) {
    const said = (await runEcm($, `copy glyph ${glyph}`)).text
    expect([JSON.stringify(glyph), said]).toEqual([JSON.stringify(glyph), expect.stringMatching(/needs exactly one visible character/)])
  }
  expect(w.store.copyGlyph).toBe('📋')
  expect(await label()).toBe('📋 ')

  // reset brings ⿻ back.
  expect((await runEcm($, 'copy glyph reset')).text).toBe('copy glyph ⿻')
  expect(w.store.copyGlyph).toBe('⿻')
  expect(await label()).toBe('⿻ ')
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
  expect(await label()).toBe('⿻ ')

  // A saved value that is not one character (edited by hand, or from another version) is not used.
  world.store.copyGlyph = 'zz'
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  expect(await label()).toBe('⿻ ') // the atom keeps what it had; only a valid value replaces it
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
  // The quote line is the bar of a row that is not a bubble (a bubble has thin lines too).
  const bar = texts.find(t => t.text?.startsWith('▊'))
  const isBubble = texts.some(t => t.text?.startsWith('─'))
  const column = boxes.find(b => b.flexDirection === 'column' && b.width === 1)

  return {
    hasLine: bar !== undefined && !isBubble,
    color: bar?.props.color,
    rows: bar?.text?.split('\n').filter(Boolean).length,
    // A column in normal flow, started one row down (to skip the engine's blank row), not an absolute piece.
    startsAt: column?.marginTop,
    absolute: boxes.filter(b => b.position === 'absolute').length,
    gap: boxes.find(b => b.paddingLeft === 1 && b.flexGrow === 1)?.paddingLeft,
  }
}

test('the quote line: on by default, a bold orange column down the left of Claude\'s reply', async ($, on) => {
  engineRow(on)
  copyWorld(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const line = await quoteOf($, replyRow('a long\nreply\nwith lines'))
  expect(line.hasLine).toBe(true)
  expect(line.color).toBe('#D97757') // Claude's signature orange, the colour of Claude's bubble too
  expect(line.gap).toBe(1) // the text sits two cells right of the line's start: the line, then one blank
  // A column in normal flow beside the reply, so it is as tall as the whole reply, and follows it when it
  // is partly scrolled off; it starts one row down to skip the blank row the engine draws above a message.
  // Nothing about its height is guessed, and no piece is absolute.
  expect(line.startsAt).toBe(1)
  expect(line.absolute).toBe(0)
  expect(line.rows).toBe(400) // more rows than any reply, cut to the reply's height by overflow

  // A summary, and what you typed, are not quoted.
  expect((await quoteOf($, replyRow('s', { isSummary: true }))).hasLine).toBe(false)
  expect((await quoteOf($, replyRow('  \n'))).hasLine).toBe(false) // a block with no text is not a reply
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
  expect((await bubbleOf($, replyRow('hi'))).bar).toEqual({ char: '▊', color: '#D97757', inverse: false }) // the bubble's left edge instead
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
  expect((await runEcm($, 'bubbles')).text).toBe('bubbles are on, style solid (/ecm bubbles on|off · /ecm bubbles style solid|dashed|cloud|cloud2)')
  expect('bubbles' in store).toBe(false)

  // The person turns them off: that is saved, and the next start follows it (the default does not win).
  await runEcm($, 'bubbles off')
  expect(store.bubbles).toBe(false)
  await start()
  expect((await bubbleOf($, wide)).color).toBeUndefined()
  expect((await runEcm($, 'bubbles')).text).toBe('bubbles are off, style solid (/ecm bubbles on|off · /ecm bubbles style solid|dashed|cloud|cloud2)')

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

// A bubble that is only partly on screen (a long answer scrolled past the top or bottom of the transcript)
// must stay whole where it shows. The terminal misplaces an `absolute` piece when its parent is partly off
// screen (the old frame drew its top edge at the top of the screen and ran its bars past the bottom edge, over
// the next rows), so every part here is an ordinary flow child that takes the row's size from its neighbours.
test('a bubble follows its row: three flow rows, bars and lines sized by their neighbours', async ($, on) => {
  engineRow(on)
  copyWorld(on, { bubbles: true })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  for (const row of [replyRow('a\nb\nc\nd'), { ...USER, viewport: { columns: 100, rows: 40 } }]) {
    const ui = (await $.ui.mount(row as never)) as unknown as Mounted
    const boxes = (await ui.findAll({ type: 'Box' })).map(b => b.props)
    const texts = (await ui.findAll({ type: 'Text' })) as unknown as { text?: string }[]
    await ui.unmount()

    expect(boxes.filter(b => b.position === 'absolute')).toEqual([]) // nothing placed by row number or offset
    // The thin top and bottom lines: width 0 and flexGrow, so they are as long as the row is wide, and
    // clipped (500 are drawn; `overflow` cuts what is not room for).
    const lines = boxes.filter(b => b.width === 0)
    expect(lines.length).toBe(2)
    for (const line of lines) expect(line).toMatchObject({ flexGrow: 1, height: 1, overflow: 'hidden' })
    // The bar and the thin far side: a 1-high Box that grows (flexGrow), clipped to the height the row gives.
    const columns = boxes.filter(b => b.width === 1 && b.flexShrink === 0)
    expect(columns.length).toBe(2)
    expect(boxes.filter(b => b.height === 1 && b.flexGrow === 1 && b.overflow === 'hidden' && b.width !== 0).length).toBe(2)
    // 400 rows of each, far more than a reply has; none is a count that came from the text.
    expect(texts.filter(t => t.text?.includes('\n')).map(t => t.text?.split('\n').filter(Boolean).length)).toEqual([400, 400])
    // The two thin top and bottom lines are drawn in full.
    expect(texts.filter(t => t.text?.startsWith('─') && (t.text?.length ?? 0) > 1).map(t => t.text?.length)).toEqual([500, 500])
  }
})

// A PNG's bytes with the size its header gives changed: the picture is not drawn here, only its size is read.
const sizedPng = (width: number, height: number) => {
  const bytes = Uint8Array.from(atob(PNG), c => c.charCodeAt(0))
  new DataView(bytes.buffer).setUint32(16, width)
  new DataView(bytes.buffer).setUint32(20, height)

  return btoa(String.fromCharCode(...bytes))
}

test('a picture of many pixels and few bytes is drawn smaller; the size shown and the picture copied are the whole', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on)
  on('session.machine', () => ({ value: { sysname: 'Darwin', release: '25', machine: 'arm64' } as never }))
  const sources: Record<string, string> = { '/x/big.png': sizedPng(4000, 3000), '/x/edge.png': sizedPng(1800, 900), '/x/small.png': PNG, '/x/tall.png': sizedPng(900, 3600) }
  const SMALL = sizedPng(1800, 1350)
  let shrunk = SMALL
  let sipsFails = false
  const sips: string[][] = []
  const copied: string[] = []
  on('process.run', (_, e) => {
    if (e.argv[0] === 'sips') sips.push(e.argv.slice(1, -3))

    return { value: { exitCode: e.argv[0] === 'sips' && sipsFails ? 1 : 0, stdout: e.argv[0] === 'mktemp' ? '/tmp/ecm-i\n' : '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } as never }
  })
  let outSizes: number[] = []
  on('fs.read', (_, e) => {
    if (e.path === '/x/huge.png') throw new Error('over 4 MiB')

    return { value: { base64: e.path.endsWith('out.png') ? shrunk : sources[e.path] ?? PNG } }
  })
  on('fs.stat', (_, e) => ({ value: { kind: 'file', size: e.path === '/x/huge.png' ? 5 * 1024 * 1024 : e.path.endsWith('out.png') ? outSizes.shift() ?? 1000 : 1000, mtimeMs: 1, isLink: false } }))
  on('fs.write', (_, e) => {
    if (e.path.endsWith('copy.png')) copied.push((e as unknown as { base64: string }).base64)

    return { value: undefined }
  })
  on('fs.remove', () => ({ value: undefined }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const drawn = async () => ((await pictureOf(await $.ui.mount(BAND)))?.props.source as { png: string } | undefined)?.png

  // 4000x3000 in a few bytes: sips shrinks it to the longest side of 1800; the picture drawn is the shrunk one, its label and alt give the
  // whole size, and copying the image copies the whole.
  const shown = await runEcm($, 'img /x/big.png')
  expect(shown.text).toMatch(/4000x3000/)
  expect(sips).toEqual([['-s', 'format', 'png', '-Z', '1800']])
  expect(await drawn()).toBe(SMALL)
  await runEcm($, 'copy image')
  expect(copied).toEqual([sources['/x/big.png']])

  // At the limit, or under it, as it is, and no sips at all; so for a tall one over it (the longest side counts).
  sips.length = 0
  await runEcm($, 'img /x/edge.png')
  expect(await drawn()).toBe(sources['/x/edge.png'])
  await runEcm($, 'img /x/small.png')
  expect(await drawn()).toBe(PNG)
  expect(sips).toEqual([])
  shrunk = sizedPng(450, 1800)
  expect((await runEcm($, 'img /x/tall.png')).text).toMatch(/900x3600/)
  expect(sips.length).toBe(1)
  expect(await drawn()).toBe(shrunk)

  // A file over the bytes that fit starts at 1600 and goes down while the result is over them (as it did); the result is the shrunk one.
  sips.length = 0
  shrunk = sizedPng(1600, 800)
  outSizes = [3 * 1024 * 1024, 100]
  await runEcm($, 'img /x/huge.png')
  expect(sips).toEqual([['-s', 'format', 'png', '-Z', '1600'], ['-s', 'format', 'png', '-Z', '1000']])
  expect(await drawn()).toBe(shrunk)

  // Where sips cannot be run, such a picture is drawn as it was (not left out).
  sipsFails = true
  await runEcm($, 'img /x/big.png')
  expect(await drawn()).toBe(sources['/x/big.png'])
  expect(w.toasts.some(t => /not a picture/.test(t))).toBe(false)
})

test('a picture\'s zoom opens a pane with the picture large, its whole size and three buttons; where the pane is not drawn, the Preview app', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on)
  on('session.machine', () => ({ value: { sysname: 'Darwin', release: '25', machine: 'arm64' } as never }))
  const ran: (readonly string[])[] = []
  let openExit = 0
  on('process.run', (_, e) => {
    ran.push(e.argv)

    return { value: { exitCode: e.argv[0] === 'open' ? openExit : 0, stdout: e.argv[0] === 'mktemp' ? '/tmp/ecm-z\n' : '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } as never }
  })
  const written: string[] = []
  on('fs.write', (_, e) => {
    written.push(e.path)

    return { value: undefined }
  })
  on('fs.remove', () => ({ value: undefined }))
  const opened: Record<string, unknown>[] = []
  const closed: string[] = []
  let placed = true
  on('ui.open', (_, e) => {
    opened.push(e as unknown as Record<string, unknown>)

    return { value: placed ? { isPlaced: true } : { isPlaced: false, reason: 'narrow' } }
  })
  on('ui.close', (_, e) => {
    closed.push(e.id)

    return { value: undefined }
  })
  read(on, sizedPng(2000, 1000))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const PANE = { plugin: 'ecm', surface: 'terminal', component: 'Pane', requestId: 'ecm-zoom', props: { title: 'x', isFocused: true, bodyColumns: 200, placement: 'full', scroll: { offset: 0, bodyRows: 52 } } }

  // Nothing yet to zoom; the pane draws nothing of its own then (the engine's answer stands).
  expect((await runEcm($, 'zoom')).text).toBe('no picture seen yet')
  const idle = (await $.ui.mount(PANE as never)) as unknown as Mounted
  expect((await idle.findAll({ type: 'Button' })).length).toBe(0)
  await idle.unmount()

  // A picture the model Read has a `zoom` beside its copy icon (hidden until the pointer is on the picture). A press opens the pane,
  // asked for the whole window, with the keyboard and Escape to close it.
  const ui = (await $.ui.mount(RESULT as never)) as unknown as Mounted
  expect((await ui.findAll({ type: 'Button' })).some(b => b.props.label === 'zoom')).toBe(true)
  await ui.press({ key: 'zoom:r:toolu_f' })
  expect(opened.length).toBe(1)
  expect(opened[0]).toMatchObject({ id: 'ecm-zoom', title: 'image', focus: true, closeOnEscape: true, placement: 'full' })
  expect(closed).toEqual([])
  await ui.unmount()

  // The pane: the name and the whole size, the picture drawn as large as the pane lets it be (the longest side is shrunk for the
  // screen, 1800 px at most, and made to fill the box: 200 columns by 50 rows), Open original, Copy and Close.
  const pane = (await $.ui.mount(PANE as never)) as unknown as Mounted
  expect((await pane.findAll({ type: 'Text' })).some(t => (t as unknown as { text: string }).text === 'image 800x400')).toBe(true)
  const image = (await pane.findAll({ type: 'Image' }))[0]!
  expect(image.props.columns).toBe(200)
  expect(image.props.rows).toBe(50)
  expect(((image.props.source as { png: string }).png.length)).toBeGreaterThan(100)
  expect((await pane.findAll({ type: 'Button' })).map(b => b.props.label)).toEqual(['Open original [o]', 'Copy [c]', 'Close [x]'])
  await pane.press({ key: 'zoom-close' })
  expect(closed).toEqual(['ecm-zoom'])
  // Open original: a picture with no file is written to a temp folder and opened in the app; one from a file opens that file.
  await pane.press({ key: 'zoom-open' })
  expect(written).toContain('/tmp/ecm-z/image.png')
  expect(ran.some(argv => argv[0] === 'open' && argv[1] === '/tmp/ecm-z/image.png')).toBe(true)
  await pane.press({ key: 'zoom-copy' })
  expect(w.toasts.at(-1)).toBe('copied image: paste it in the prompt with Ctrl+V')
  await pane.unmount()
  await runEcm($, 'img /x/a.png')
  expect((await runEcm($, 'zoom')).text).toBe('zoom: Esc or x closes it')
  expect(opened.at(-1)).toMatchObject({ id: 'ecm-zoom', title: 'a.png' })
  const filePane = (await $.ui.mount(PANE as never)) as unknown as Mounted
  await filePane.press({ key: 'zoom-open' })
  expect(ran.some(argv => argv[0] === 'open' && argv[1] === '/x/a.png')).toBe(true)
  await filePane.unmount()
  expect((await runEcm($, 'zoom close')).text).toBe('zoom closed')
  expect(closed.at(-1)).toBe('ecm-zoom')

  // Another picture replaces the first in the same pane (the same id is opened again).
  const count = opened.length
  await runEcm($, 'img /x/b.png')
  await runEcm($, 'zoom')
  expect(opened.length).toBe(count + 1)
  expect(opened.at(-1)).toMatchObject({ id: 'ecm-zoom', title: 'b.png' })

  // Where the pane is not drawn (it waits undrawn), it is closed again and the picture opens in the Preview app, whose window ⌘W closes.
  placed = false
  ran.length = 0
  closed.length = 0
  const again = (await $.ui.mount(RESULT as never)) as unknown as Mounted
  await again.press({ key: 'zoom:r:toolu_f' })
  expect(closed).toEqual(['ecm-zoom'])
  expect(ran.some(argv => argv[0] === 'open')).toBe(true)
  expect(w.toasts.at(-1)).toMatch(/^zoom: opened /)
  // And where `open` is not there (off macOS), it says so.
  openExit = 1
  await again.press({ key: 'zoom:r:toolu_f' })
  expect(w.toasts.at(-1)).toMatch(/could not open the picture/)
  await again.unmount()
})

test('/ecm img with no argument says how to use it and what is pinned; there is no /img command', async ($, on) => {
  const registered: string[] = []
  on('command.register', (_, e) => {
    registered.push(e.name)

    return { value: { command: e.name } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', () => ({ value: undefined }))
  read(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  expect(registered).toEqual(['ecm']) // the pictures live under /ecm img now
  expect((await runEcm($, 'img')).text).toBe('usage: /ecm img <path> | --open <path> | off')
  await runEcm($, 'img /x/a.png')
  expect((await runEcm($, 'img')).text).toBe('usage: /ecm img <path> | --open <path> | off (showing a.png)')
  expect((await runEcm($, 'img off')).text).toBe('img: hidden')
  expect((await runEcm($, 'img /x/a.png')).text).toBe('img: [img: a.png 800x400 · /ecm img --open /x/a.png]')
})

// A bubble's width is counted from what the engine draws, not from the raw text: a table is wider than its
// source line (a blank each side of every cell and a border between), a code line's tab runs to a tab stop, an
// emoji and a full-width letter are two cells.
test('bubble widths: tables, fenced code, tabs, emoji and full-width letters', async ($, on) => {
  engineRow(on)
  copyWorld(on, { bubbles: true })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const spacerOf = async (text: string, columns = 100) =>
    (await bubbleOf($, { ...REPLY, viewport: { columns, rows: 40 }, props: { text, isFirstOfReply: true } })).spacer

  const table = '| 항목 | Item | 설명 | Status |\n|---|---|---|---|\n| 말풍선 | bubble | 한글과 English가 섞인 셀 | ✅ done |\n| 복사 아이콘 | copy icon | hover | in progress |'
  // Columns 11, 9, 24, 11: 13 + 11 + 26 + 13, five borders, two cells of slack = 70; + mark and chrome (6) = 76.
  expect(await spacerOf(table)).toBe(100 - 76)
  // A table wider than the screen is not put in a bubble (see the test after this one).
  expect(await spacerOf('| ' + 'x'.repeat(200) + ' |\n|---|\n| y |')).toBeUndefined()

  // A code line counts with its tab at most eight cells; the fence lines are not drawn.
  expect(await spacerOf('```js\nab\tc\n```')).toBe(100 - (2 + 8 + 1 + 2 + 6)) // "ab", a tab as eight cells, "c", the block's indent: 13 cells + 6
  expect(await spacerOf('```js\n' + 'x'.repeat(300) + '\n```')).toBe(1)

  // Emoji and full-width letters are two cells each: 4 + 6 = 10 cells of text, + 6.
  expect(await spacerOf('😀🚀')).toBe(100 - (4 + 6))
  expect(await spacerOf('ＡＢ')).toBe(100 - (4 + 6))
  expect(await spacerOf('✅⭐')).toBe(100 - (4 + 6))
})

// A card reads the markdown (`rendered`, the default) or draws the text as written (`raw`): bold, italic, inline code, headings,
// lists, quotes and link text become flags on the characters (the drawing script turns them into fonts and colours); a lone table
// row (no line of dashes under it), an unclosed mark and a fenced line stay as written (a whole table is the test below); and a text with no marks has the same spec either way.
test('/ecm copy card rendered|raw: markdown flags on the characters, the option kept, plain text the same either way', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on)
  const markdown = [
    '# Title *x*',
    'a **bold** and *it* and `co` and [link](http://u) 한글',
    '- item **b**',
    '  - nested',
    '2. two',
    '> quoted',
    '| t | **u** |',
    'snake_case_name and 2 * 3 * 4 and **open',
    '```',
    '**not bold**',
    '```',
  ].join('\n')
  w.rows = [{ role: 'assistant', text: markdown, toolUses: [] }]
  on('session.machine', () => ({ value: { sysname: 'Darwin', release: '25', machine: 'arm64' } as never }))
  const files = new Map<string, string>()
  on('process.run', (_, e) => ({ value: { exitCode: 0, stdout: e.argv[0] === 'mktemp' ? '/tmp/ecm-c\n' : '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } as never }))
  on('fs.write', (_, e) => {
    files.set(e.path, e.text)

    return { value: undefined }
  })
  on('fs.remove', () => ({ value: undefined }))
  read(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  type Line = { cs: ([string, number, number] | [string, number, number, number])[]; code: boolean; quote?: true }
  const specOf = async () => {
    await runEcm($, 'copy card')

    return JSON.parse(files.get('/tmp/ecm-c/spec.json')!).lines as Line[]
  }
  const word = (l: Line, flags?: number) => l.cs.filter(c => (c[3] ?? 0) === (flags ?? 0)).map(c => c[0]).join('')
  const flagged = (l: Line, flag: number) => l.cs.filter(c => ((c[3] ?? 0) & flag) !== 0).map(c => c[0]).join('')

  // Rendered is the default.
  const lines = await specOf()
  expect(lines[0]!.cs.map(c => c[0]).join('')).toBe('Titlex') // `#` gone (blanks are not kept); heading: bold + heading flag, italic inside too
  expect(lines[0]!.cs.every(c => ((c[3] ?? 0) & 17) === 17)).toBe(true)
  expect(flagged(lines[1]!, 1)).toBe('bold')
  expect(flagged(lines[1]!, 2)).toBe('it')
  expect(flagged(lines[1]!, 4)).toBe('co')
  expect(flagged(lines[1]!, 8)).toBe('link') // the url is not drawn
  expect(word(lines[1]!)).toBe('aandandand한글')
  // A bullet and a hanging indent; a nested one is a smaller bullet, two cells in; a number stays.
  expect(lines[2]!.cs.map(c => `${c[0]}${c[1]}`).slice(0, 3).join(' ')).toBe('•0 i2 t3')
  expect(lines[3]!.cs[0]).toEqual(['◦', 2, 1])
  expect(lines[4]!.cs.slice(0, 2).map(c => c[0]).join('')).toBe('2.')
  // A quote: the mark is gone, the text moves two cells in and the line says it is a quote.
  expect(lines[5]!.quote).toBe(true)
  expect(lines[5]!.cs[0]).toEqual(['q', 2, 1])
  // A lone table row, snake_case, a lone `*` and an unclosed ** stay as written; a fenced line is code, as written.
  expect(lines[6]!.cs.map(c => c[0]).join('')).toBe('|t|**u**|')
  expect(lines[6]!.cs.every(c => c[3] === undefined)).toBe(true)
  expect(lines[7]!.cs.map(c => c[0]).join('')).toBe('snake_case_nameand2*3*4and**open')
  expect(lines[7]!.cs.every(c => c[3] === undefined)).toBe(true)
  expect(lines[8]).toMatchObject({ code: true })
  expect(lines[8]!.cs.map(c => c[0]).join('')).toBe('**notbold**')

  // `raw`: nothing is read; kept in the store, and a saved one is followed at the start.
  expect((await runEcm($, 'copy card raw')).text).toBe('card raw')
  expect(w.store.cardMode).toBe('raw')
  const raw = await specOf()
  expect(raw[0]!.cs.map(c => c[0]).join('')).toBe('#Title*x*')
  expect(raw.every(l => l.quote === undefined && l.cs.every(c => c[3] === undefined))).toBe(true)
  expect((await runEcm($, 'copy card rendered')).text).toBe('card rendered')
  expect(w.store.cardMode).toBe('rendered')

  // A text with no marks, and a code block, are the same either way.
  w.rows = [{ role: 'assistant', text: 'Plain words, 한글 too. snake_case and 2 * 3.\n\n```js\nconst x = `a` // **c**\n```\nend', toolUses: [] }]
  const same = JSON.stringify(await specOf())
  await runEcm($, 'copy card raw')
  expect(JSON.stringify(await specOf())).toBe(same)
})

// A table the engine draws wider than the room a bubble leaves it breaks (every line wraps, the borders land on the wrong rows).
// Such a reply gets no bubble: the engine draws it whole, and the quote line stands in for the bar.
test('a reply with a table too wide for a bubble is drawn without one; a table that fits, and a fenced one, keep it', async ($, on) => {
  engineRow(on)
  copyWorld(on, { bubbles: true })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const replyOf = (text: string, columns: number) => ({ ...REPLY, viewport: { columns, rows: 40 }, props: { text, isFirstOfReply: true } })
  const table = (cell: number) => `| ${'가'.repeat(cell)} | b |\n|---|---|\n| x | y |`
  // Columns of 2 * cell and 1 cells, a blank either side of each, three borders: 2 * cell + 7 wide. A bubble needs eight more:
  // at 100 columns it fits up to 42 syllables.
  expect((await bubbleOf($, replyOf(table(42), 100))).color).toBe('#D97757')
  expect((await bubbleOf($, replyOf(table(43), 100))).color).toBeUndefined()
  expect((await quoteOf($, replyOf(table(43), 100))).hasLine).toBe(true) // the quote line takes the bar's place
  expect((await quoteOf($, replyOf(table(42), 100))).hasLine).toBe(false)
  // A table inside a fenced block is code, not a table.
  expect((await bubbleOf($, replyOf('```\n' + table(60) + '\n```', 200))).color).toBe('#D97757')
})

// Pictures you attached to a prompt are read at `prompt.submit` (the engine hands the bytes over only there) and
// drawn under your message. The harness cannot raise a submit with attachments, so the picture itself is checked
// in a real session; what is checked here is that a plain submit changes nothing and a row with no attachment
// stays the engine's row alone.
test('a prompt with no attachment draws no picture under your message', async ($, on) => {
  engineRow(on)
  copyWorld(on, { bubbles: true })
  on('prompt.submit', () => ({ text: 'hello' }) as never)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.prompt.submit({ text: 'hello' } as never).catch(() => undefined)

  const ui = (await $.ui.mount({ ...USER, viewport: { columns: 100, rows: 40 } } as never)) as unknown as Mounted
  expect((await ui.findAll({ type: 'Image' })).filter(i => i.props.alt !== '◫' && i.props.alt !== '⿻')).toEqual([])
  expect((await ui.findAll({ type: 'Button' })).filter(b => String(b.props.key).startsWith('fold:'))).toEqual([])
  await ui.unmount()
})

// A message as a picture: laid out here in cells (wrapped at 80, fences dropped, code lines marked), drawn by an osascript
// script from a spec written to a temp folder, and put on the clipboard like any picture; the folder is removed after.
test('/ecm copy card draws a reply or your message, on macOS, and cleans up', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on)
  w.rows = [
    { role: 'user', text: 'my question 한글', toolUses: [] },
    { role: 'user', text: '', toolUses: [] }, // a tool's result: no text of its own
    { role: 'assistant', text: `see:\n\n\`\`\`py\nx = 1\n\`\`\`\n\n${'word '.repeat(30)}`, toolUses: [] },
    { role: 'user', text: '/ecm copy card', toolUses: [] }, // a slash command is not what you said
  ]
  let system = 'Darwin'
  on('session.machine', () => ({ value: { sysname: system, release: '25', machine: 'arm64' } as never }))
  const ran: (readonly string[])[] = []
  const files = new Map<string, string>()
  const removed: string[] = []
  let osaExit = 0
  on('process.run', (_, e) => {
    ran.push(e.argv)

    return { value: { exitCode: e.argv.includes('-l') ? osaExit : 0, stdout: e.argv[0] === 'mktemp' ? '/tmp/ecm-c\n' : '', stderr: osaExit === 0 ? '' : 'boom', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('fs.write', (_, e) => {
    files.set(e.path, e.text)

    return { value: undefined }
  })
  on('fs.remove', (_, e) => {
    removed.push(e.path)

    return { value: undefined }
  })
  read(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  // Claude's reply: a left (orange) card.
  expect((await runEcm($, 'copy card')).text).toBe('copied image: paste it in the prompt with Ctrl+V')
  const osa = ran.find(argv => argv[0] === 'osascript' && argv.includes('-l'))!
  expect(osa.slice(0, 3)).toEqual(['osascript', '-l', 'JavaScript'])
  expect(osa.slice(3)).toEqual(['/tmp/ecm-c/card.js', '/tmp/ecm-c/spec.json', '/tmp/ecm-c/card.png'])
  expect(files.get('/tmp/ecm-c/card.js')).toContain('drawAtPointWithAttributes')
  const spec = JSON.parse(files.get('/tmp/ecm-c/spec.json')!)
  expect(spec).toMatchObject({ cols: 80, side: 'left', color: '#D97757', bg: '#1e1e1e', codeBg: '#303030', truncated: false })
  const text = spec.lines.map((l: { cs: [string, number][] }) => l.cs.map(([c]) => c).join(''))
  // Fence lines are gone, the code line is marked, the long line is cut at a space under 80 cells, nothing is lost.
  expect(spec.lines.map((l: { code: boolean }) => l.code)).toEqual([false, false, true, false, false, false])
  expect(text.slice(0, 3)).toEqual(['see:', '', 'x=1'])
  expect(text[4]!.length).toBeLessThanOrEqual(80)
  expect(text.slice(4).join('')).toBe('word'.repeat(30))
  // Gone afterwards: the clipboard copy's own file and folder, then every file of the card, then its folder (the mock
  // hands both the same folder name).
  expect(removed).toEqual(['/tmp/ecm-c/copy.png', '/tmp/ecm-c', '/tmp/ecm-c/card.js', '/tmp/ecm-c/spec.json', '/tmp/ecm-c/card.png', '/tmp/ecm-c'])

  // Yours: the last thing you typed (not a tool result, not a slash command): a right (grey) card; Hangul is two cells.
  files.clear()
  removed.length = 0
  await runEcm($, 'copy card user')
  const mine = JSON.parse(files.get('/tmp/ecm-c/spec.json')!)
  expect(mine).toMatchObject({ side: 'right', color: '#8A8A8A' })
  expect(mine.lines[0].cs.map(([c, x]: [string, number]) => `${c}${x}`).join(' ')).toBe('m0 y1 q3 u4 e5 s6 t7 i8 o9 n10 한12 글14')
  // Each character carries its width in cells too (the script draws a two-cell one larger and centred in its slot).
  expect(mine.lines[0].cs.map(([c, , w]: [string, number, number]) => `${c}${w}`).join(' ')).toBe('m1 y1 q1 u1 e1 s1 t1 i1 o1 n1 한2 글2')
  expect(files.get('/tmp/ecm-c/card.js')).toContain('Apple SD Gothic Neo')

  // A long message is cut at 200 lines, and the toast says so.
  w.rows = [{ role: 'assistant', text: Array.from({ length: 260 }, (_, i) => `line ${i}`).join('\n'), toolUses: [] }]
  expect((await runEcm($, 'copy card')).text).toBe('copied image (cut at 200 lines): paste it in the prompt with Ctrl+V')
  expect(JSON.parse(files.get('/tmp/ecm-c/spec.json')!).lines).toHaveLength(200)

  // Nothing to draw; a failed drawing cleans up too and says why; not macOS.
  w.rows = []
  expect((await runEcm($, 'copy card')).text).toBe('no reply to draw yet')
  expect((await runEcm($, 'copy card user')).text).toBe('no message of yours to draw yet')
  w.rows = [{ role: 'assistant', text: 'hi', toolUses: [] }]
  osaExit = 1
  removed.length = 0
  expect((await runEcm($, 'copy card')).text).toBe('could not copy card: boom')
  expect(removed).toEqual(['/tmp/ecm-c/card.js', '/tmp/ecm-c/spec.json', '/tmp/ecm-c/card.png', '/tmp/ecm-c'])
  system = 'Linux'
  expect((await runEcm($, 'copy card')).text).toBe('could not copy card: drawing a card needs macOS')
})

test('a message has a second icon beside the copy icon: a small picture where pictures are drawn, else the glyph', async ($, on) => {
  engineRow(on)
  copyWorld(on)
  const env: Record<string, string | undefined> = { CLAUDE_CODE_FORCE_TERMINAL_IMAGES: '1' }
  on('env.get', (_, e) => ({ value: env[e.name] }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const cardOf = async (row: unknown, key: string) => {
    const ui = (await $.ui.mount(row as never)) as unknown as Mounted
    const card = await iconOf(ui, key)
    const icon = (await ui.findAll({ type: 'Image' })).find(i => i.props.alt === '◫')
    await ui.unmount()

    return { hasButton: card.hasButton, label: card.label, icon: icon?.props }
  }
  const rows = [[replyRow('hi'), 'card:m1'], [{ ...USER, requestId: 'u1', viewport: { columns: 100, rows: 40 } }, 'card:u1']] as const

  // Where pictures are drawn (the override, or a terminal that names itself so and is not Herdr): a small picture inside the
  // Button, two cells by one row, so a press anywhere on it copies, as on the copy icon beside it.
  for (const [row, key] of rows) {
    expect(await cardOf(row, key)).toMatchObject({ hasButton: true, icon: { columns: 2, rows: 1, alt: '◫' } })
  }
  delete env.CLAUDE_CODE_FORCE_TERMINAL_IMAGES
  env.TERM_PROGRAM = 'ghostty'
  expect((await cardOf(rows[0][0], 'card:m1')).icon).toBeDefined()

  // Where they are not (Herdr without the override, or a terminal that does not draw them) a picture would paint nothing,
  // not even its alt: the glyph is a text button, padded like the copy icon.
  env.HERDR_ENV = '1'
  for (const [row, key] of rows) {
    expect(await cardOf(row, key)).toEqual({ hasButton: true, label: '◫ ', icon: undefined })
  }
  delete env.HERDR_ENV
  env.TERM_PROGRAM = 'Apple_Terminal'
  expect(await cardOf(rows[0][0], 'card:m1')).toEqual({ hasButton: true, label: '◫ ', icon: undefined })
})

// The thin lines of a bubble come in four styles. The bar's side has no line (the top and bottom lines run across the bar's
// column), the other side has the style's side character and corners; every character is one cell wide, so the width a
// bubble is given (its spacer) does not depend on the style.
test('/ecm bubbles style: solid, dashed, cloud and cloud2 draw their lines; kept; a wrong name is refused', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on, { bubbles: true, copy: 'off' })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const linesOf = async (row: unknown) => {
    const ui = (await $.ui.mount(row as never)) as unknown as Mounted
    const texts = ((await ui.findAll({ type: 'Text' })) as unknown as { text?: string }[]).map(t => t.text ?? '')
    const boxes = (await ui.findAll({ type: 'Box' })).map(b => b.props)
    await ui.unmount()
    // The two thin lines (top, bottom): one text each, as long as the line is wide or clipped from 500; the far side's text has newlines.
    const edges = texts.filter(t => t.length > 1 && !t.includes('\n') && !/[a-z]/i.test(t) && !t.includes('❯'))
    const far = texts.find(t => t.includes('\n') && !t.startsWith('▊') && !t.startsWith('▎'))!.split('\n')
    const turns = texts.filter(t => t.length === 1 && !'▄▀▊▎'.includes(t))
    const spacer = boxes.find(b => b.flexShrink === 0 && b.flexDirection === undefined)?.width

    return { edges, far, turns, spacer }
  }
  const reply = replyRow('hi')
  const mine = { ...USER, viewport: { columns: 100, rows: 40 } }

  // [line character of the top and bottom, far side of Claude's (right), far side of yours (left), Claude's corners, yours]
  const expected: Record<string, [string, string, string, string, string[], string[]]> = {
    solid: ['─', '─', '│', '│', ['┐', '┘'], ['┌', '└']],
    dashed: ['─', '─', '│', '│', ['╮', '╯'], ['╭', '╰']],
    cloud: ['∩', '∪', ')', '(', ['⎞', '⎠'], ['⎛', '⎝']],
    cloud2: ['~', '~', ')', '(', ['╮', '╯'], ['╭', '╰']],
  }
  let spacer: unknown
  let mineSpacer: unknown
  for (const [name, [top, bottom, right, left, claudeTurns, yourTurns]] of Object.entries(expected)) {
    expect((await runEcm($, `bubbles style ${name}`)).text).toBe(`bubble style ${name}`)
    expect(w.store.bubbleStyle).toBe(name) // kept across sessions
    const c = await linesOf(reply)
    const u = await linesOf(mine)
    expect([c.edges.map(t => t[0]), c.far[0], c.turns.filter(t => !'─∩∪~'.includes(t))]).toEqual([[top, bottom], right, claudeTurns])
    expect([u.edges.map(t => t[0]), u.far[0], u.turns.filter(t => !'─∩∪~'.includes(t))]).toEqual([[top, bottom], left, yourTurns])
    if (name === 'dashed') {
      // Dashes with a one-cell gap, a dash at each end (against a corner or the bar's column) and the sides on every other row; the
      // lines are as long as the frame is wide less the corner: 8 less 1 for Claude's 'hi' (spacer 92), 12 less 1 for 'hello'.
      expect(c.edges).toEqual(['─ ─ ─ ─', '─ ─ ─ ─'])
      expect(u.edges).toEqual(['─ ─ ─ ─ ─ ─', '─ ─ ─ ─ ─ ─'])
      expect(c.far.slice(0, 4)).toEqual(['│', ' ', '│', ' '])
    } else {
      expect(c.edges.map(t => t.length)).toEqual([500, 500]) // a repeated character, clipped to the width
    }
    // Every character is one cell: the same spacer, so the same width, whatever the style.
    spacer ??= c.spacer
    mineSpacer ??= u.spacer
    expect([c.spacer, u.spacer]).toEqual([spacer, mineSpacer])
  }

  // No name shows the style and the list; a wrong one is refused with a toast and the style stays.
  expect((await runEcm($, 'bubbles style')).text).toBe('bubble style is cloud2: /ecm bubbles style solid|dashed|cloud|cloud2')
  expect((await runEcm($, 'bubbles style wavy')).text).toBe('no bubble style "wavy": solid | dashed | cloud | cloud2')
  expect(w.toasts.at(-1)).toBe('no bubble style "wavy": solid | dashed | cloud | cloud2')
  expect(w.store.bubbleStyle).toBe('cloud2')
  expect((await runEcm($, 'bubbles')).text).toMatch(/^bubbles are on, style cloud2 /)
})

// An odd or even width: a dashed line starts and ends with a dash (a gap in the middle is a cell wider when it must be).
test('a dashed line starts and ends with a dash whatever its width', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on, { bubbles: true, bubbleStyle: 'dashed' })
  void w
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const edgeOf = async (text: string, columns: number) => {
    const ui = (await $.ui.mount({ ...REPLY, viewport: { columns, rows: 40 }, props: { text, isFirstOfReply: true } } as never)) as unknown as Mounted
    const texts = ((await ui.findAll({ type: 'Text' })) as unknown as { text?: string }[]).map(t => t.text ?? '')
    await ui.unmount()

    return texts.find(t => t.length > 1 && /^─[ ─]*─$/.test(t))!
  }
  for (const n of [1, 2, 3, 4, 5, 6, 7, 20, 21]) {
    const line = await edgeOf('x'.repeat(n), 100)
    expect([line[0], line[line.length - 1]]).toEqual(['─', '─'])
    expect(line).not.toMatch(/ {3,}|──/) // gaps are one cell (two at most in the middle), dashes one cell
  }
})

test('the bubble style is solid by default, restored from the store at the start, and a bad saved value is ignored', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on, { bubbles: true, bubbleStyle: 'dashed' })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  expect((await runEcm($, 'bubbles style')).text).toMatch(/^bubble style is dashed/)

  w.store.bubbleStyle = 'wavy'
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  expect((await runEcm($, 'bubbles style')).text).toMatch(/^bubble style is dashed/) // the earlier value stays: a bad one is not taken
})

// The two icons are a pair: where pictures are drawn both are small pictures of the same size, each in a Box two cells wide
// that cuts what is outside it (the terminal's pointer bar sits in a picture button's own left column, which is pulled out of
// that Box and so never shows), a one-cell gap between them, and a white copy of each laid over it while the pointer is on
// it. The row sits against the wall: Claude's on the left, yours on the right, a code block's on the left of the block.
test('the copy and card icons are a pair of equal pictures, against the wall, the bar column cut off, white on hover', async ($, on) => {
  engineRow(on)
  copyWorld(on, { bubbles: true })
  on('env.get', (_, e) => ({ value: e.name === 'CLAUDE_CODE_FORCE_TERMINAL_IMAGES' ? '1' : undefined }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const look = async (row: unknown) => {
    const ui = (await $.ui.mount(row as never)) as unknown as Mounted
    const images = (await ui.findAll({ type: 'Image' })).map(i => i.props)
    const boxes = (await ui.findAll({ type: 'Box' })).map(b => b.props)
    const buttons = (await ui.findAll({ type: 'Button' })).map(b => String(b.props.key))
    await ui.unmount()
    const revealRow = boxes.find(b => b.display !== undefined && b.position === undefined)

    return {
      images: images.map(i => `${i.columns}x${i.rows} ${i.alt}`),
      clips: boxes.filter(b => b.width === 2 && b.overflow === 'hidden').length, // one per icon
      pulled: boxes.filter(b => b.marginLeft === -1).length, // the Button of each picture, grey and white
      lit: boxes.filter(b => b.position === 'absolute' && b.display === 'none').length,
      gap: boxes.find(b => b.gap !== undefined)?.gap,
      rowMargins: [revealRow?.marginLeft, revealRow?.marginRight],
      buttons: buttons.filter(k => !k.startsWith('hv')),
    }
  }
  const two = ['2x1 ⿻', '2x1 ⿻', '2x1 ◫', '2x1 ◫'] // grey and white of each
  const claude = await look(replyRow('hi'))
  expect(claude).toMatchObject({ images: two, clips: 2, pulled: 4, lit: 2, gap: 1, rowMargins: [undefined, undefined] })
  expect(claude.buttons).toEqual(['copy:m1', 'copy:m1:lit', 'card:m1', 'card:m1:lit'])
  expect(await look({ ...USER, requestId: 'u1', viewport: { columns: 100, rows: 40 } })).toMatchObject({ images: two, clips: 2, rowMargins: [undefined, undefined] })
  expect(await look(codeRow('const a = 1'))).toMatchObject({ images: ['2x1 ⿻', '2x1 ⿻'], clips: 1, pulled: 2, lit: 1, rowMargins: [undefined, undefined] })
})

// The engine's own row is drawn inside the bubble untouched: the bold, italic, underline and colour it gives a reply's markdown
// (and your own message's) are the same with bubbles off and in every style, and the mod adds no formatting of its own to
// the text.
test('markdown formatting of the engine\'s row is the same with bubbles off and in every style', async ($, on) => {
  on('ui.render', ($$, e) => {
    const { Box, Text } = $$.ui.resolve(e)

    return (
      <Box>
        <Text bold>strong</Text>
        <Text italic>emphasis</Text>
        <Text color="#b1b9f9">code</Text>
        <Text underline color="blue">link</Text>
        <Text dimColor>dim</Text>
      </Box>
    )
  })
  const w = copyWorld(on, { bubbles: true })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const formats = async (row: unknown) => {
    const ui = (await $.ui.mount(row as never)) as unknown as Mounted
    const texts = (await ui.findAll({ type: 'Text' })) as unknown as { text?: string; props: Record<string, unknown> }[]
    await ui.unmount()

    return texts
      .filter(t => ['strong', 'emphasis', 'code', 'link', 'dim'].includes(t.text ?? ''))
      .map(t => [t.text, t.props.bold, t.props.italic, t.props.underline, t.props.color, t.props.dimColor])
  }
  const expected = [
    ['strong', true, undefined, undefined, undefined, undefined],
    ['emphasis', undefined, true, undefined, undefined, undefined],
    ['code', undefined, undefined, undefined, '#b1b9f9', undefined],
    ['link', undefined, undefined, true, 'blue', undefined],
    ['dim', undefined, undefined, undefined, undefined, true],
  ]
  for (const row of [replyRow('hi'), { ...USER, viewport: { columns: 100, rows: 40 } }]) {
    expect(await formats(row)).toEqual(expected) // bubbles on, solid
    for (const style of ['dashed', 'cloud', 'cloud2']) {
      await runEcm($, `bubbles style ${style}`)
      expect(await formats(row)).toEqual(expected)
    }
    await runEcm($, 'bubbles style solid')
    await runEcm($, 'bubbles off')
    expect(await formats(row)).toEqual(expected) // bubbles off
    await runEcm($, 'bubbles on')
  }
  expect(w.store.bubbles).toBe(true)
})

// A table is drawn as a grid in `rendered` (rules, vertical lines at the columns, the header bold, the alignment of the dash line,
// a column cut and its cells wrapped when the table is wider than the card) and as written in `raw`, in a fence and without a
// line of dashes; its cells read the inline marks.
test('/ecm copy card rendered: a markdown table is a grid, as written when raw, fenced or not a table', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on)
  on('session.machine', () => ({ value: { sysname: 'Darwin', release: '25', machine: 'arm64' } as never }))
  const files = new Map<string, string>()
  on('process.run', (_, e) => ({ value: { exitCode: 0, stdout: e.argv[0] === 'mktemp' ? '/tmp/ecm-c\n' : '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } as never }))
  on('fs.write', (_, e) => {
    files.set(e.path, e.text)

    return { value: undefined }
  })
  on('fs.remove', () => ({ value: undefined }))
  read(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  type Line = { cs: [string, number, number, number?][]; code: boolean; grid?: { bars: number[]; rule?: string } }
  const linesOf = async (text: string) => {
    w.rows = [{ role: 'assistant', text, toolUses: [] }]
    await runEcm($, 'copy card')

    return JSON.parse(files.get('/tmp/ecm-c/spec.json')!).lines as Line[]
  }
  const text = (l: Line) => l.cs.map(c => c[0]).join('')

  // Rules above, under the header and below; two vertical lines more than columns; each cell two cells in from its line.
  const t = await linesOf('| Name | 값 |\n|:--|--:|\n| **bold** | 12 |\n| a | 3,400 |')
  expect(t.map(l => l.grid?.rule ?? 'row')).toEqual(['top', 'row', 'mid', 'row', 'mid', 'row', 'bot'])
  expect(t[0]!.grid!.bars).toEqual([0, 7, 15]) // widths 4 (Name, bold) and 5 (3,400), three cells of chrome each
  expect(text(t[1]!)).toBe('Name값')
  expect(t[1]!.cs.every(c => ((c[3] ?? 0) & 1) === 1)).toBe(true) // header bold
  expect(t[1]!.cs[0]).toEqual(['N', 2, 1, 1])
  expect(t[3]!.cs.filter(c => ((c[3] ?? 0) & 1) === 1).map(c => c[0]).join('')).toBe('bold') // inline mark read, the ** gone
  // Right aligned: `12` ends where the widest cell (3,400) ends; a wide character takes two cells.
  expect(t[3]!.cs.filter(c => c[0] === '1' || c[0] === '2').map(c => c[1])).toEqual([12, 13])
  expect(t[1]!.cs.find(c => c[0] === '값')![1]).toBe(12) // right aligned: the header cell is 2 wide in a 5 wide column, from the line at 7 plus two of chrome plus three free
  expect(t[1]!.cs.find(c => c[0] === '값')![2]).toBe(2)
  // Centred.
  const c = await linesOf('| x |\n|:-:|\n| abcd |\n| z |')
  expect(c[5]!.cs[0]).toEqual(['z', 3, 1]) // a column 4 wide, one cell: (4 - 1) / 2 = 1 cell in, after the line and two cells of chrome
  // Too wide: the widest column is cut and its text wraps in the column; the grid stays inside the card.
  const wide = await linesOf(`| a | ${'word '.repeat(30)} |\n|---|---|\n| b | c |`)
  expect(wide[0]!.grid!.bars[2]).toBe(79) // the last line is in the card's last column (80 columns, 0 to 79)
  expect(wide.length).toBeGreaterThan(5)
  expect(Math.max(...wide.flatMap(l => l.cs.map(x => x[1] + x[2])))).toBeLessThanOrEqual(79)
  // Not a grid: raw, a fence, no line of dashes, a column count that differs, or too many columns for four cells each.
  const table = '| a | b |\n|---|---|\n| c | d |'
  expect((await linesOf('```\n' + table + '\n```')).every(l => l.grid === undefined && l.code)).toBe(true)
  expect((await linesOf('| a | b |\n| c | d |')).every(l => l.grid === undefined)).toBe(true)
  expect((await linesOf('| a | b |\n|---|\n| c |')).every(l => l.grid === undefined)).toBe(true)
  expect((await linesOf(`|${' a |'.repeat(21)}\n|${'---|'.repeat(21)}\n|${' b |'.repeat(21)}`)).every(l => l.grid === undefined)).toBe(true)
  await runEcm($, 'copy card raw')
  expect((await linesOf(table)).map(text)).toEqual(['|a|b|', '|---|---|', '|c|d|'])
})

// Box drawing characters, block elements and the solid triangles are drawn by the script as lines and shapes (so they join at the
// cell's edges whatever the font): in a `rendered` card they carry the ST_BOX flag (32) and the script has the arms table; raw and
// every other character stay as they were.
test('/ecm copy card rendered: box drawing, block and triangle characters are flagged for the script to draw; raw and text are not', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on)
  on('session.machine', () => ({ value: { sysname: 'Darwin', release: '25', machine: 'arm64' } as never }))
  const files = new Map<string, string>()
  on('process.run', (_, e) => ({ value: { exitCode: 0, stdout: e.argv[0] === 'mktemp' ? '/tmp/ecm-c\n' : '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } as never }))
  on('fs.write', (_, e) => {
    files.set(e.path, e.text)

    return { value: undefined }
  })
  on('fs.remove', () => ({ value: undefined }))
  read(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  type Line = { cs: [string, number, number, number?][]; code: boolean }
  const linesOf = async (text: string) => {
    w.rows = [{ role: 'assistant', text, toolUses: [] }]
    await runEcm($, 'copy card')

    return JSON.parse(files.get('/tmp/ecm-c/spec.json')!).lines as Line[]
  }
  const diagram = '```\n┌─┐ 한글\n│a│▶▼ █▀ ╭╮\n├─┤ ●○→ x=1\n```'
  const rows = await linesOf(diagram)
  // Drawn: the lines, blocks and triangles (also inside a fence); not: letters, Hangul, ●○, →.
  expect(rows[0]!.cs.map(c => `${c[0]}${c[3] ?? ''}`).join(' ')).toBe('┌32 ─32 ┐32 한 글')
  expect(rows[0]!.cs.find(c => c[0] === '한')).toEqual(['한', 4, 2])
  expect(rows[1]!.cs.filter(c => c[3] === 32).map(c => c[0]).join('')).toBe('││▶▼█▀╭╮')
  expect(rows[2]!.cs.filter(c => c[3] !== undefined).map(c => c[0]).join('')).toBe('├─┤')
  expect(rows.every(l => l.code)).toBe(true)
  // The script draws them from a table of arms: ├ has right, up and down, ╔ double right and down, ╭ light right and down.
  const arms = /const ARMS = "([0-9]{512})"/.exec(files.get('/tmp/ecm-c/card.js')!)![1]!
  const armsOf = (ch: string) => arms.substr((ch.codePointAt(0)! - 0x2500) * 4, 4)
  expect([armsOf('├'), armsOf('╔'), armsOf('╭'), armsOf('─'), armsOf('┃'), armsOf('╧')]).toEqual(['0111', '0303', '0101', '1100', '0022', '3310'])
  // Raw: nothing is flagged; a text without such characters has the same spec either way.
  await runEcm($, 'copy card raw')
  expect((await linesOf(diagram)).every(l => l.cs.every(c => c[3] === undefined))).toBe(true)
  await runEcm($, 'copy card rendered')
  expect((await linesOf('const x = 1 // - | + > < ●○→\n한글 text')).every(l => l.cs.every(c => c[3] === undefined))).toBe(true)
})

// A ```chart block is drawn by the script as a bar, horizontal bar, line or pie chart (its shapes ride on the first line of the
// chart, every word and number is a character of the card); a block that is not a valid chart is drawn as code, as written, and
// raw draws it as code too.
test('/ecm copy card rendered: a chart block is drawn as a chart; an invalid one, or raw, as code', async ($, on) => {
  engineRow(on)
  const w = copyWorld(on)
  on('session.machine', () => ({ value: { sysname: 'Darwin', release: '25', machine: 'arm64' } as never }))
  const files = new Map<string, string>()
  on('process.run', (_, e) => ({ value: { exitCode: 0, stdout: e.argv[0] === 'mktemp' ? '/tmp/ecm-c\n' : '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } as never }))
  on('fs.write', (_, e) => {
    files.set(e.path, e.text)

    return { value: undefined }
  })
  on('fs.remove', () => ({ value: undefined }))
  read(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  type Shape = (string | number | number[][])[]
  type Line = { cs: [string, number, number, number?][]; code: boolean; chart?: Shape[]; pad?: true }
  const linesOf = async (text: string) => {
    w.rows = [{ role: 'assistant', text, toolUses: [] }]
    await runEcm($, 'copy card')

    return JSON.parse(files.get('/tmp/ecm-c/spec.json')!).lines as Line[]
  }
  const block = (...body: string[]) => '```chart\n' + body.join('\n') + '\n```'
  const text = (lines: Line[]) => lines.map(l => l.cs.map(c => c[0]).join('')).join('|')
  const isChart = (lines: Line[]) => lines.some(l => l.chart !== undefined) && lines.every(l => !l.code)

  // A bar chart: the shapes on the first line, the rest padded; the title with the unit, the labels, the values and an axis from 0.
  const bar = await linesOf(block('type: bar', 'title: 월별 매출', 'unit: 만원', '1월: 120', '2월: 90', '3월: 150'))
  expect(isChart(bar)).toBe(true)
  expect(bar[0]!.chart!.filter(s => s[0] === 'r' && s[5] === 0).length).toBe(3) // one bar a value, the first series' colour
  expect(bar.slice(1).every(l => l.chart === undefined && l.pad === true)).toBe(true)
  expect(bar[0]!.pad).toBeUndefined()
  expect(text(bar)).toContain('월별매출(만원)')
  expect(bar.some(l => l.cs.map(c => c[0]).join('') === '1월2월3월')).toBe(true) // the labels along the bottom
  expect(bar.filter(l => l.cs.map(c => c[0]).join('') === '150').length).toBe(2) // the value over its bar and on the axis
  expect(bar.some(l => l.cs.map(c => c[0]).join('') === '0')).toBe(true) // the axis starts at 0
  expect(bar[bar.length - 1]).toMatchObject({ cs: [], pad: true }) // a blank line after
  // The other kinds: a horizontal bar (a bar a row), a line with two series (legend, a polyline each) and a pie (a slice each, percent).
  const hbar = await linesOf(block('type: hbar', 'Go: 42', 'Rust: 8'))
  expect(hbar[0]!.chart!.filter(s => s[0] === 'r' && s[5] === 0).length).toBe(2)
  expect(text(hbar)).toContain('42')
  const line = await linesOf(block('type: line', 'series: 2023, 2024', 'Q1: 1, 2', 'Q2: 3, 4'))
  expect(line[0]!.chart!.filter(s => s[0] === 'p').length).toBe(2)
  expect(line[0]!.chart!.filter(s => s[0] === 'd').length).toBe(4)
  expect(text(line)).toContain('2023')
  const pie = await linesOf(block('type: pie', 'a: 1', 'b: 3'))
  expect(pie[0]!.chart!.filter(s => s[0] === 's').map(s => [s[4], s[5]])).toEqual([[-90, 0], [0, 270]])
  expect(text(pie)).toContain('(25.0%)')
  expect(text(pie)).toContain('(75.0%)')
  // Negative values go below the zero line; the type may be in any case, as may the keys.
  expect(isChart(await linesOf(block('TYPE: Bar', 'a: -5', 'b: 10')))).toBe(true)

  // Not a chart: drawn as code, as written (the fence lines left out), like any block.
  const bad = [
    block('type: bar', 'a: 1', 'b: abc'), // a value that is not a number
    block('type: scatter', 'a: 1'), // an unknown type
    block('a: 1', 'b: 2'), // no type
    block('type: bar'), // no rows
    block('type: bar', 'just words'), // a line that is neither
    block('type: pie', 'a: -1', 'b: 2'), // a negative slice
    block('type: pie', 'series: x, y', 'a: 1, 2'), // a pie has one series
    block('type: bar', 'a: 1', 'b: 2, 3'), // rows of different lengths
    block('type: bar', 'series: x, y', 'a: 1'), // names that do not match the values
    block('type: line', 'series: a, b, c, d, e', 'q: 1, 2, 3, 4, 5'), // too many series
    block('type: bar', ...Array.from({ length: 13 }, (_, i) => `r${i}: ${i}`)), // too many rows
    block('type: pie', 'a: 0', 'b: 0'), // nothing to share
  ]
  for (const one of bad) {
    const lines = await linesOf(one)
    expect(lines.some(l => l.chart !== undefined)).toBe(false)
    expect(lines.every(l => l.code)).toBe(true)
  }
  expect((await linesOf(bad[0]!)).map(l => l.cs.map(c => c[0]).join(''))).toEqual(['type:bar', 'a:1', 'b:abc'])
  // Raw draws it as code; a card with no chart block is the same as ever; the script knows how to draw a chart.
  await runEcm($, 'copy card raw')
  expect((await linesOf(block('type: bar', 'a: 1'))).every(l => l.chart === undefined && l.code)).toBe(true)
  await runEcm($, 'copy card rendered')
  expect(files.get('/tmp/ecm-c/card.js')).toContain('const chart = (shapes, r)')
  expect((await linesOf('```js\nconst chart = 1\n```\n```chartx\ntype: bar\n```')).every(l => l.chart === undefined && l.code)).toBe(true)
})

// A ```mermaid block that is a flowchart is drawn by the script as boxes and arrows: the shapes ride on the first line of the block
// ('p' a closed outline or a line, 'f' an arrowhead, 'l' a dash), the words are characters of the card. Anything else is drawn as
// code, as written, as is any block in raw mode.
// The card's picture as lines (see `CardChar`), for a rendered `/ecm copy card` of some text; and what to ask of them.
type CardShape = (string | number | number[][])[]
type CardLine = { cs: [string, number, number, number?][]; code: boolean; chart?: CardShape[]; pad?: true }
const cardLines = async ($: Parameters<typeof runEcm>[0] & { session: { start: (a: never) => Promise<unknown> } }, on: On) => {
  engineRow(on)
  const w = copyWorld(on)
  on('session.machine', () => ({ value: { sysname: 'Darwin', release: '25', machine: 'arm64' } as never }))
  const files = new Map<string, string>()
  on('process.run', (_, e) => ({ value: { exitCode: 0, stdout: e.argv[0] === 'mktemp' ? '/tmp/ecm-c\n' : '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } as never }))
  on('fs.write', (_, e) => {
    files.set(e.path, e.text)

    return { value: undefined }
  })
  on('fs.remove', () => ({ value: undefined }))
  read(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true } as never)
  const linesOf = async (text: string) => {
    w.rows = [{ role: 'assistant', text, toolUses: [] }]
    await runEcm($, 'copy card')

    return JSON.parse(files.get('/tmp/ecm-c/spec.json')!).lines as CardLine[]
  }
  const block = (...body: string[]) => '```mermaid\n' + body.join('\n') + '\n```'
  const text = (lines: CardLine[]) => lines.map(l => l.cs.map(c => c[0]).join('')).join('|')
  const shapesOf = (lines: CardLine[]) => lines.find(l => l.chart !== undefined)?.chart ?? []
  const isDrawn = (lines: CardLine[]) => lines.some(l => l.chart !== undefined) && lines.every(l => !l.code)
  const isCode = (lines: CardLine[]) => lines.every(l => l.chart === undefined && l.code)

  return { files, linesOf, block, text, shapesOf, isDrawn, isCode }
}

test('/ecm copy card rendered: a mermaid flowchart is drawn as boxes and arrows; anything else, or raw, as code', async ($, on) => {
  type Line = CardLine
  const { files, linesOf, block, text, shapesOf, isDrawn, isCode } = await cardLines($, on)
  // The boxes (outlines in the first colour, in the order of the nodes) as [left, top, right, bottom] in cells; the arrows' lines and heads.
  const boxes = (lines: Line[]) =>
    shapesOf(lines).filter(s => s[0] === 'p' && s[2] === 0).map(s => {
      const xs = (s[1] as number[][]).map(p => p[0]!)
      const ys = (s[1] as number[][]).map(p => p[1]!)

      return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const
    })
  const arrows = (lines: Line[]) => shapesOf(lines).filter(s => s[0] === 'p' && s[2] === 9)
  const heads = (lines: Line[]) => shapesOf(lines).filter(s => s[0] === 'f')

  // Shapes and words: a box a node, an arrow a line and a head; the words are characters of the card, Hangul two cells wide; the
  // shapes ride on the first line and the rest is padded, a blank line after; every character is inside the card's width.
  const td = await linesOf(block('flowchart TD', 'A[주문 접수] -->|결제 완료| B{재고?}', 'B -->|있음| C(포장)', 'B ==> D((배송))', 'C --- D'))
  expect(isDrawn(td)).toBe(true)
  expect(boxes(td).length).toBe(4)
  expect(arrows(td).length).toBe(4)
  expect(heads(td).length).toBe(3) // `---` has no head
  expect(arrows(td).filter(s => s[3] === 2.6).length).toBe(1) // `==>` is thick
  expect(td.slice(1).every(l => l.chart === undefined && l.pad === true)).toBe(true)
  expect(td[0]!.pad).toBeUndefined()
  expect(td[td.length - 1]).toMatchObject({ cs: [], pad: true })
  expect(text(td)).toContain('주문접수')
  expect(text(td)).toContain('결제완료')
  expect(text(td)).toContain('재고?')
  expect(td.flatMap(l => l.cs).filter(c => c[0] === '주').every(c => c[2] === 2)).toBe(true)
  expect(td.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)
  // A box is as wide as its words need: a text of 4 cells in a plain box is 8 cells wide, its lines 7 cells apart.
  const small = boxes(await linesOf(block('flowchart TD', 'A[한글]')))
  expect(small.length).toBe(1)
  expect(small[0]![2] - small[0]![0]).toBe(7)
  expect(small[0]![3] - small[0]![1]).toBe(2)
  // Dotted arrows are dashes ('l'), the rest one polyline; the arrow keys and the layer of a node.
  const dotted = shapesOf(await linesOf(block('graph LR', 'A -.-> B', 'B -.- C')))
  expect(dotted.filter(s => s[0] === 'l').length).toBeGreaterThan(4)
  expect(dotted.filter(s => s[0] === 'f').length).toBe(1)

  // Direction: TD down, LR right, BT up, RL left; `graph` and `flowchart` and the case of the words are the same; none is TB.
  const left = (...body: string[]) => linesOf(block(...body)).then(boxes)
  const down = await left('flowchart TD', 'A --> B --> C')
  expect(down[0]![1]).toBeLessThan(down[1]![1])
  expect(down[1]![1]).toBeLessThan(down[2]![1])
  expect(await left('graph tb', 'A --> B --> C')).toEqual(down)
  expect(await left('graph', 'A --> B --> C')).toEqual(down)
  const right = await left('flowchart LR', 'A --> B --> C')
  expect(right[0]![0]).toBeLessThan(right[1]![0])
  expect(right[1]![0]).toBeLessThan(right[2]![0])
  const up = await left('flowchart BT', 'A --> B --> C')
  expect(up[0]![1]).toBeGreaterThan(up[1]![1])
  expect(up[1]![1]).toBeGreaterThan(up[2]![1])
  const rl = await left('flowchart RL', 'A --> B --> C')
  expect(rl[0]![0]).toBeGreaterThan(rl[1]![0])
  expect(rl[1]![0]).toBeGreaterThan(rl[2]![0])
  // A fork puts the two on one layer side by side; two statements on a line, a comment and a node defined twice (the last shape wins).
  const fork = await left('flowchart TD', 'A --> B; A --> C', '%% a comment', 'B[Bee]')
  expect(fork.length).toBe(3)
  expect(fork[1]![1]).toBe(fork[2]![1])
  expect(fork[1]![2]).toBeLessThan(fork[2]![0])
  // A loop (an arrow back) and an arrow over layers are drawn, with their heads; two arrows between a pair share a line.
  const loop = await linesOf(block('flowchart TD', 'A --> B --> C', 'C --> A', 'A --> C'))
  expect(isDrawn(loop)).toBe(true)
  expect(boxes(loop).length).toBe(3)
  expect(heads(loop).length).toBe(4)
  expect(isDrawn(await linesOf(block('flowchart LR', 'A --> B', 'B --> A')))).toBe(true)
  // A long label is wrapped in its box, a box with several lines is taller.
  const wrapped = await linesOf(block('flowchart TD', 'A["a long label that goes on and on<br>and has a break"]'))
  expect(isDrawn(wrapped)).toBe(true)
  expect(boxes(wrapped)[0]![3] - boxes(wrapped)[0]![1]).toBeGreaterThanOrEqual(3)
  // Tilde fences and the case of the info string work as for a chart; a node may be named in Hangul.
  expect(isDrawn(await linesOf('~~~Mermaid\nflowchart TD\n가 --> 나\n~~~'))).toBe(true)
  // A card of text, a chart and a flowchart draws all three.
  const mixed = await linesOf('# 제목\n\n' + block('flowchart TD', 'A --> B') + '\n\n```chart\ntype: bar\na: 1\n```\n\nend')
  expect(mixed.filter(l => l.chart !== undefined).length).toBe(2)
  expect(text(mixed)).toContain('제목')
  expect(text(mixed)).toContain('end')

  // Not a flowchart this draws: the block is code, as written (the fence lines left out), like any block.
  const bad = [
    block('sankey-beta', 'a,b,1'), // another diagram
    block('flowchart TD', 'subgraph one', 'A --> B'), // a subgraph never closed
    block('flowchart TD', 'A --> B', 'style A fill:#f00'), // a style
    block('flowchart TD', 'A --> B', 'classDef x fill:#f00'),
    block('flowchart TD', 'A --> B', 'click A call'),
    block('flowchart TD', 'direction LR', 'A --> B'),
    block('flowchart XY', 'A --> B'), // not a direction
    block('flowchart TD', 'A -- text --> B'), // text in the arrow
    block('flowchart TD', 'A --> B & C'), // several at once
    block('flowchart TD', 'A <--> B'), // an arrow that is not one of the six
    block('flowchart TD', 'A --o B'),
    block('flowchart TD', 'A ----> B'),
    block('flowchart TD', 'A([stadium]) --> B'), // a shape that is not one of the four
    block('flowchart TD', 'A[(db)] --> B'),
    block('flowchart TD', 'A[[sub]] --> B'),
    block('flowchart TD', 'A{{hex}} --> B'),
    block('flowchart TD', 'A>flag] --> B'),
    block('flowchart TD', 'A:::cls --> B'),
    block('flowchart TD', 'A --> A'), // a node to itself
    block('flowchart TD', 'A -->'), // an arrow to nothing
    block('flowchart TD', 'A[unclosed --> B'),
    block('flowchart TD', 'A -->|| B'), // an empty label
    block('flowchart TD', 'A[] --> B'),
    block('flowchart TD'), // nothing in it
    block('flowchart TD', 'A[1<br>2<br>3<br>4<br>5] --> B'), // more than four lines
    block('flowchart TD', ...Array.from({ length: 25 }, (_, i) => `N${i} --> N${i + 1}`)), // more than 24 nodes
    block('flowchart LR', Array.from({ length: 9 }, (_, i) => `N${i}[노드 이름 ${i}번]`).join(' --> ')), // wider than the card
    block('flowchart TD', ...Array.from({ length: 12 }, (_, i) => `R --> L${i}[아주 긴 이름의 노드 ${i}번째 상자]`)), // wider than the card, down
  ]
  for (const one of bad) expect(isCode(await linesOf(one))).toBe(true)
  expect((await linesOf(bad[1]!)).map(l => l.cs.map(c => c[0]).join(''))).toEqual(['flowchartTD', 'subgraphone', 'A-->B'])
  // Raw draws it as code; not a mermaid block is as ever; the script knows how to draw lines, heads and dashes.
  await runEcm($, 'copy card raw')
  expect(isCode(await linesOf(block('flowchart TD', 'A --> B')))).toBe(true)
  await runEcm($, 'copy card rendered')
  expect(files.get('/tmp/ecm-c/card.js')).toContain("k === 'f'")
  expect(isCode(await linesOf('```js\nflowchart TD\nA --> B\n```\n```mermaidx\nflowchart TD\nA --> B\n```'))).toBe(true)
})

test('/ecm copy card rendered: a flowchart subgraph is drawn as a frame round its nodes with its title; what cannot be is code', async ($, on) => {
  const { linesOf, block, text, shapesOf, isDrawn, isCode } = await cardLines($, on)
  const frames = (lines: CardLine[]) => shapesOf(lines).filter(s => s[0] === 'p' && s[2] === 7).map(s => s[1] as number[][])
  const boxes = (lines: CardLine[]) => shapesOf(lines).filter(s => s[0] === 'p' && s[2] === 0).map(s => s[1] as number[][])
  type Edge = { l: number; r: number; t: number; b: number }
  const edge = (ps: number[][]): Edge => ({ l: Math.min(...ps.map(q => q[0]!)), r: Math.max(...ps.map(q => q[0]!)), t: Math.min(...ps.map(q => q[1]!)), b: Math.max(...ps.map(q => q[1]!)) })
  const inside = (f: Edge, b: Edge) => f.l < b.l && b.r < f.r && f.t < b.t && b.b < f.b
  const apart = (f: Edge, b: Edge) => b.r < f.l || f.r < b.l || b.b < f.t || f.b < b.t

  // A frame (its own colour) round the nodes of each subgraph, its title in the frame's top left; other nodes outside it; the arrows
  // between and into them as ever.
  const lines = await linesOf(block('flowchart TD', 'X[사용자] --> A', 'subgraph front [프론트엔드]', 'A[웹] --> B[API]', 'end', 'subgraph 백엔드', 'C[서버] --> D[DB]', 'end', 'B -->|요청| C', 'D --> E[결과]'))
  expect(isDrawn(lines)).toBe(true)
  expect(frames(lines).length).toBe(2)
  expect(frames(lines).every(f => f.length === 5)).toBe(true)
  expect(boxes(lines).length).toBe(6)
  const bs = boxes(lines).map(edge) // X A B C D E, in the order the nodes were met
  const fs = frames(lines).map(edge)
  expect(bs.map(b => fs.map(f => inside(f, b)))).toEqual([[false, false], [true, false], [true, false], [false, true], [false, true], [false, false]])
  expect(apart(fs[0]!, fs[1]!)).toBe(true)
  expect(text(lines)).toContain('프론트엔드')
  expect(text(lines)).toContain('백엔드')
  expect(text(lines)).toContain('요청')
  expect(lines.flatMap(l => l.cs).filter(c => c[0] === '프').every(c => c[2] === 2)).toBe(true)
  const titleRow = lines.findIndex(l => l.cs.map(c => c[0]).join('').includes('프론트엔드'))
  expect(titleRow).toBeGreaterThan(fs[0]!.t - 0.5) // the title is in the frame, under its top line
  expect(titleRow).toBeLessThan(bs[1]!.t)
  expect(shapesOf(lines).filter(s => s[0] === 'f').length).toBe(5) // an arrowhead each
  expect(lines.slice(1).every(l => l.chart === undefined && l.pad === true)).toBe(true)
  expect(lines.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)
  // Left to right (and right to left); a title that is its own id; the same in `graph`; a subgraph alone.
  for (const dir of ['LR', 'RL']) {
    const row = await linesOf(block(`flowchart ${dir}`, 'start --> a1', 'subgraph one [Group One]', 'a1 --> a2', 'end', 'a2 --> fin'))
    expect(isDrawn(row)).toBe(true)
    const f = edge(frames(row)[0]!)
    const [s0, a1, a2, fin] = boxes(row).map(edge) as [Edge, Edge, Edge, Edge]
    expect([inside(f, a1), inside(f, a2), apart(f, s0), apart(f, fin)]).toEqual([true, true, true, true])
    expect(text(row)).toContain('GroupOne')
  }
  expect(isDrawn(await linesOf(block('graph LR', 'subgraph one', 'A', 'end', 'B --> A')))).toBe(true)
  const alone = await linesOf(block('flowchart TD', 'subgraph s', 'A --> B', 'end'))
  expect(isDrawn(alone)).toBe(true)
  expect(frames(alone).length).toBe(1)

  // What is not drawn stays code, as written: a subgraph in a subgraph, never closed, an `end` alone, a node in two, an arrow to a
  // subgraph, nothing in it, a direction in it, BT, more than 6, a long title, a node on a layer between the nodes of a subgraph (it
  // would be framed with them), and the rest as ever.
  const bad = [
    block('flowchart TD', 'subgraph a', 'subgraph b', 'X --> Y', 'end', 'end'),
    block('flowchart TD', 'subgraph a', 'X --> Y'),
    block('flowchart TD', 'X --> Y', 'end'),
    block('flowchart TD', 'subgraph a', 'X --> Y', 'end', 'subgraph b', 'Y --> Z', 'end'),
    block('flowchart TD', 'subgraph a', 'X --> Y', 'end', 'Z --> a'),
    block('flowchart TD', 'subgraph a', 'end', 'X --> Y'),
    block('flowchart TD', 'subgraph a', 'direction LR', 'X --> Y', 'end'),
    block('flowchart BT', 'subgraph a', 'X --> Y', 'end'),
    block('flowchart TD', ...Array.from({ length: 7 }, (_, i) => `subgraph g${i}\nN${i}\nend`)),
    block('flowchart TD', 'subgraph ' + 't'.repeat(31), 'X --> Y', 'end'),
    block('flowchart TD', 'subgraph "a<br>b"', 'X --> Y', 'end'),
    block('flowchart TD', 'subgraph a', 'X', 'Z', 'end', 'X --> M --> Z'), // M sits between its members
    block('flowchart TD', 'subgraph a', 'X --> Y', 'end', 'style X fill:#f00'),
  ]
  for (const one of bad) expect([one, isCode(await linesOf(one))]).toEqual([one, true])
  expect((await linesOf(bad[2]!)).map(l => l.cs.map(c => c[0]).join(''))).toEqual(['flowchartTD', 'X-->Y', 'end'])
  // The others are as ever; raw is code.
  expect(isDrawn(await linesOf(block('flowchart TD', 'A --> B')))).toBe(true)
  expect(isDrawn(await linesOf(block('stateDiagram-v2', 'A --> B')))).toBe(true)
  await runEcm($, 'copy card raw')
  expect(isCode(await linesOf(block('flowchart TD', 'subgraph s', 'A --> B', 'end')))).toBe(true)
})

test('/ecm copy card rendered: a mermaid sequence diagram is drawn as boxes, life lines and arrows; anything else as code', async ($, on) => {
  const { linesOf, block, text, shapesOf, isDrawn, isCode } = await cardLines($, on)
  const points = (lines: CardLine[], color: number) => shapesOf(lines).filter(s => s[0] === 'p' && s[2] === color).map(s => s[1] as number[][])
  const boxOf = (ps: number[][]) => [Math.min(...ps.map(q => q[0]!)), Math.min(...ps.map(q => q[1]!)), Math.max(...ps.map(q => q[0]!)), Math.max(...ps.map(q => q[1]!))] as const
  const rowOf = (lines: CardLine[], word: string) => lines.findIndex(l => l.cs.map(c => c[0]).join('').includes(word))
  const colOf = (lines: CardLine[], word: string) => lines[rowOf(lines, word)]!.cs.find(c => c[0] === word[0])![1]

  // Boxes for the participants (an actor rounded), a dotted life line from each, an arrow for each message and a head for most.
  const lines = await linesOf(block('sequenceDiagram', 'actor U as 사용자', 'participant W as Web App', 'U->>W: 로그인', 'W-->>U: 토큰', 'U->W: 열기', 'U-xW: 취소', 'W--)U: 알림'))
  expect(isDrawn(lines)).toBe(true)
  const people = points(lines, 0)
  expect(people.length).toBe(2)
  expect(people[0]!.length).toBeGreaterThan(5) // rounded
  expect(people[1]!.length).toBe(5)
  expect(points(lines, 9).length).toBe(3 + 1) // 4 solid or open lines: ->>, ->, -x, and the open head of --) (the dotted ones are dashes)
  expect(shapesOf(lines).filter(s => s[0] === 'f').length).toBe(2) // ->> and -->>
  const life = shapesOf(lines).filter(s => s[0] === 'l' && s[5] === 8 && s[1] === s[3])
  expect(new Set(life.map(s => s[1])).size).toBe(2) // two life lines
  expect(life.length).toBeGreaterThan(20) // dotted
  for (const box of people.map(boxOf)) expect(new Set(life.map(s => s[1] as number)).has((box[0] + box[2]) / 2)).toBe(true) // each at its box's middle
  expect(shapesOf(lines).filter(s => s[0] === 'l' && s[5] === 9 && s[1] !== s[3] && s[2] !== s[4]).length).toBe(2) // the cross of -x
  expect(text(lines)).toContain('사용자')
  expect(text(lines)).toContain('WebApp')
  expect(lines.flatMap(l => l.cs).filter(c => c[0] === '사').every(c => c[2] === 2)).toBe(true)
  expect(lines.slice(1).every(l => l.chart === undefined && l.pad === true)).toBe(true)
  expect(lines.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)
  // The order written is the order down the page; the text of an arrow sits above it, between its two life lines.
  const order = ['로그인', '토큰', '열기', '취소', '알림'].map(word => rowOf(lines, word))
  expect([...order].sort((a, b) => a - b)).toEqual(order)
  expect(new Set(order).size).toBe(5)
  const [x0, x1] = [...new Set(life.map(s => s[1] as number))].sort((a, b) => a - b)
  expect(colOf(lines, '로그인')).toBeGreaterThan(x0!)
  expect(colOf(lines, '로그인') + 6).toBeLessThan(x1!)

  // Participants are made when first used, in that order; a declared one keeps its place and its alias.
  const made = await linesOf(block('sequenceDiagram', 'B->>A: one', 'participant C', 'A->>C: two'))
  expect(points(made, 0).length).toBe(3)
  expect(colOf(made, 'B')).toBeLessThan(colOf(made, 'A'))
  expect(colOf(made, 'A')).toBeLessThan(colOf(made, 'C'))
  // autonumber numbers the messages; `;` and `<br>` break lines; a comment, activate and deactivate are left out; the words are case-free.
  const numbered = await linesOf(block('SequenceDiagram;', '%% a comment', 'autonumber', 'A->>B: x; B-->>A: y<br>z', 'activate B', 'deactivate B', 'A->>B: w'))
  expect(isDrawn(numbered)).toBe(true)
  expect(text(numbered)).toContain('1.x')
  expect(text(numbered)).toContain('2.y')
  expect(text(numbered)).toContain('3.w')
  expect(rowOf(numbered, 'z')).toBe(rowOf(numbered, '2.y') + 1)
  // A message to itself is a loop beside the life line, its text to the right; the head points back at the line.
  const self = await linesOf(block('sequenceDiagram', 'A->>B: go', 'B->>B: 검증'))
  expect(isDrawn(self)).toBe(true)
  expect(shapesOf(self).filter(s => s[0] === 'f').length).toBe(2)
  expect(colOf(self, '검증')).toBeGreaterThan(Math.max(...shapesOf(self).filter(s => s[0] === 'l' && s[5] === 8).map(s => s[1] as number)))

  // Notes: a box (with a patch under it, so that no life line strikes the words) over a life line, over two, left of, right of.
  const notes = await linesOf(block('sequenceDiagram', 'A->>B: hi', 'Note over A,B: 둘 다', 'Note over A: 하나', 'Note right of B: 오른쪽', 'Note left of A: 왼쪽'))
  expect(isDrawn(notes)).toBe(true)
  const noteBoxes = points(notes, 9).filter(ps => ps.length === 5).map(boxOf)
  expect(noteBoxes.length).toBe(4)
  expect(shapesOf(notes).filter(s => s[0] === 'r' && s[5] === 10).length).toBeGreaterThanOrEqual(4)
  const [a, b] = [...new Set(shapesOf(notes).filter(s => s[0] === 'l' && s[5] === 8 && s[1] === s[3]).map(s => s[1] as number))].sort((p, q) => p - q)
  expect(noteBoxes[0]![0]).toBeLessThan(a!) // over A,B reaches past both
  expect(noteBoxes[0]![2]).toBeGreaterThan(b!)
  expect(noteBoxes[3]![2]).toBeLessThan(a!) // left of A, wholly to its left
  expect(noteBoxes[2]![0]).toBeGreaterThan(b!) // right of B, wholly to its right
  expect(Math.min(...noteBoxes.map(box => box[0]))).toBeGreaterThanOrEqual(0)
  expect(notes.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)

  // A long text is wrapped when the diagram would be wider than the card; too long a text, or too many, is code.
  const long = (n: number) => '아주 긴 설명이 붙은 메시지의 글 '.repeat(n)
  const wrapped = await linesOf(block('sequenceDiagram', 'participant A', 'participant B', 'participant C', 'participant D', `A->>D: ${long(2)}`, `D->>A: ${long(1)}`))
  expect(isDrawn(wrapped)).toBe(true)
  expect(wrapped.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)
  expect(text(wrapped)).toContain('글아주|긴설명') // the first text is cut into two lines

  // Blocks: a frame (outline in its own colour) round what is in the block, its title (`loop [text]`) in its top left, the parts of an
  // alt or a par cut by a dotted line and their own titles, a block in a block a frame in the frame; the messages inside are as ever.
  const framed = await linesOf(block('sequenceDiagram', 'participant A', 'participant B', 'participant C', 'A->>B: 먼저', 'alt 성공', 'B->>C: 조회', 'loop 매 분', 'C->>C: 자기', 'Note over B,C: 노트', 'end', 'else 실패', 'B-->>A: 오류', 'end', 'opt', 'A->>B: 끝', 'end'))
  expect(isDrawn(framed)).toBe(true)
  const frames = shapesOf(framed).filter(s => s[0] === 'p' && s[2] === 7).map(s => s[1] as number[][])
  expect(frames.length).toBe(3) // alt, the loop in it, the opt
  expect(frames.every(f => f.length === 5)).toBe(true)
  const edge = (f: number[][]) => ({ l: f[0]![0]!, r: f[1]![0]!, t: f[0]![1]!, b: f[2]![1]! })
  const [inner, outer, last] = [frames[0], frames[1], frames[2]].map(f => edge(f!)) as [ReturnType<typeof edge>, ReturnType<typeof edge>, ReturnType<typeof edge>]
  expect(outer.l).toBeLessThan(inner.l) // the loop was closed first, so it is the first frame; the alt holds it
  expect(outer.r).toBeGreaterThan(inner.r)
  expect(outer.t).toBeLessThan(inner.t)
  expect(outer.b).toBeGreaterThan(inner.b)
  expect(last.t).toBeGreaterThan(outer.b) // the opt is after the alt
  expect(shapesOf(framed).filter(s => s[0] === 'l' && s[5] === 7 && s[2] === s[4]).length).toBeGreaterThan(5) // the dotted line of the else
  expect(text(framed)).toContain('alt[성공]')
  expect(text(framed)).toContain('loop[매분]')
  expect(text(framed)).toContain('[실패]')
  expect(text(framed)).toContain('opt')
  expect(text(framed)).not.toContain('opt[')
  const rowOf2 = (word: string) => framed.findIndex(l => l.cs.map(c => c[0]).join('').includes(word))
  expect([rowOf2('먼저'), rowOf2('alt['), rowOf2('조회'), rowOf2('loop['), rowOf2('자기'), rowOf2('노트'), rowOf2('[실패]'), rowOf2('오류'), rowOf2('opt'), rowOf2('끝')].every((r, i, all) => i === 0 || r > all[i - 1]!)).toBe(true)
  expect(framed.slice(1).every(l => l.chart === undefined && l.pad === true)).toBe(true)
  expect(framed.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)
  // The frame is as wide as its title needs, and wide enough for what is in it (a note, the text of a message to itself).
  const wide = await linesOf(block('sequenceDiagram', 'A->>B: x', 'par ' + 'w'.repeat(40), 'A->>B: y', 'and ' + 'v'.repeat(30), 'B->>B: z', 'end'))
  expect(isDrawn(wide)).toBe(true)
  const wideFrame = edge(shapesOf(wide).find(s => s[0] === 'p' && s[2] === 7)![1] as number[][])
  expect(wideFrame.r - wideFrame.l).toBeGreaterThanOrEqual(4 + 2 + 40)
  expect(wide.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)
  // A frame a diagram is too narrow for makes it wrap, else code; nothing in a frame at the left edge is cut off.
  expect(Math.min(...frames.map(f => f[0]![0]!))).toBeGreaterThanOrEqual(0)
  // par and and; an alt with more parts; a block with no title; the case of the words.
  const parts = await linesOf(block('sequenceDiagram', 'PAR a', 'A->>B: x', 'AND b', 'A->>B: y', 'End', 'alt a', 'A->>B: x', 'else', 'A->>B: y', 'else c', 'A->>B: z', 'end'))
  expect(isDrawn(parts)).toBe(true)
  expect(shapesOf(parts).filter(s => s[0] === 'p' && s[2] === 7).length).toBe(2)
  // What is not drawn stays code, as written: blocks other than those (critical break rect box), a block not closed or nested three deep, a title, create and destroy, links, `+`
  // and `-` after an arrow, notes over three, a bare arrow, a wrong arrow, a text of four lines, 9 participants, 41 messages, wider than
  // the card, and nothing in it.
  const bad = [
    block('sequenceDiagram', 'A->>B: x', 'critical every day', 'B->>A: y', 'end'),
    block('sequenceDiagram', 'A->>B: x', 'break stop', 'B->>A: y', 'end'),
    block('sequenceDiagram', 'A->>B: x', 'loop every day', 'B->>A: y'), // never closed
    block('sequenceDiagram', 'A->>B: x', 'end'),
    block('sequenceDiagram', 'loop a', 'A->>B: x', 'else b', 'B->>A: y', 'end'), // else in a loop
    block('sequenceDiagram', 'alt a', 'A->>B: x', 'and b', 'B->>A: y', 'end'), // and in an alt
    block('sequenceDiagram', 'loop a', 'loop b', 'loop c', 'A->>B: x', 'end', 'end', 'end'), // three deep
    block('sequenceDiagram', 'loop ' + 'x'.repeat(51), 'A->>B: x', 'end'),
    block('sequenceDiagram', 'loop a', 'end'), // nothing in it
    block('sequenceDiagram', ...Array.from({ length: 7 }, () => ['alt a', 'A->>B: x', 'else b', 'A->>B: y', 'end']).flat()), // more than 12 titles
    block('sequenceDiagram', 'critical c', 'A->>B: x', 'end'),
    block('sequenceDiagram', 'rect rgb(0,0,0)', 'A->>B: x', 'end'),
    block('sequenceDiagram', 'box Group', 'participant A', 'end', 'A->>B: x'),
    block('sequenceDiagram', 'title Login', 'A->>B: x'),
    block('sequenceDiagram', 'create participant C', 'A->>C: x'),
    block('sequenceDiagram', 'A->>B: x', 'destroy B'),
    block('sequenceDiagram', 'link A: Docs @ https://example.com', 'A->>B: x'),
    block('sequenceDiagram', 'A->>+B: x', 'B-->>-A: y'),
    block('sequenceDiagram', 'Note over A,B,C: x', 'A->>B: y'),
    block('sequenceDiagram', 'Note over A,A: x', 'A->>B: y'),
    block('sequenceDiagram', 'A->>B:'),
    block('sequenceDiagram', 'A->>B'),
    block('sequenceDiagram', 'A=>B: x'),
    block('sequenceDiagram', 'A <<->> B: x'),
    block('sequenceDiagram', 'participant A as'),
    block('sequenceDiagram', 'A->>B: 1<br>2<br>3<br>4'),
    block('sequenceDiagram', ...Array.from({ length: 9 }, (_, i) => `P${i}->>P${i + 1}: x`)),
    block('sequenceDiagram', ...Array.from({ length: 41 }, () => 'A->>B: x')),
    block('sequenceDiagram', ...'ABCDE'.split('').map(id => `participant ${id} as ${'w'.repeat(16)}`), 'A->>E: x'), // wider than the card even wrapped
    block('sequenceDiagram'),
    block('sequenceDiagram', 'participant A'),
  ]
  for (const one of bad) expect([one, isCode(await linesOf(one))]).toEqual([one, true])
  expect((await linesOf(bad[0]!)).map(l => l.cs.map(c => c[0]).join(''))).toEqual(['sequenceDiagram', 'A->>B:x', 'criticaleveryday', 'B->>A:y', 'end'])
  // Another kind of mermaid block is code, as before (until this draws it), and flowcharts are as ever.
  expect(isCode(await linesOf(block('sankey-beta', 'a,b,1')))).toBe(true)
  expect(isDrawn(await linesOf(block('flowchart TD', 'A --> B')))).toBe(true)
  await runEcm($, 'copy card raw')
  expect(isCode(await linesOf(block('sequenceDiagram', 'A->>B: x')))).toBe(true)
})

test('/ecm copy card rendered: a mermaid state diagram is drawn as rounded boxes, a start dot and an end ring; anything else as code', async ($, on) => {
  const { linesOf, block, text, shapesOf, isDrawn, isCode } = await cardLines($, on)
  const boxes = (lines: CardLine[]) => shapesOf(lines).filter(s => s[0] === 'p' && s[2] === 0).map(s => s[1] as number[][])
  const span = (ps: number[][], axis: 0 | 1) => [Math.min(...ps.map(q => q[axis]!)), Math.max(...ps.map(q => q[axis]!))] as const

  // A rounded box for each state, a dot for the start and a ringed dot for the end ([*] on the left and on the right of an arrow), an
  // arrow with a head for each transition, its label over it; the words are the card's characters, Hangul two cells wide.
  const lines = await linesOf(block('stateDiagram-v2', '[*] --> 대기', '대기 --> 실행 : 시작', '실행 --> 대기 : 멈춤', '실행 --> [*]'))
  expect(isDrawn(lines)).toBe(true)
  expect(boxes(lines).length).toBe(2)
  expect(boxes(lines).every(ps => ps.length > 5)).toBe(true) // rounded
  expect(shapesOf(lines).filter(s => s[0] === 'd').length).toBe(2) // the start, and the dot in the end ring
  expect(shapesOf(lines).filter(s => s[0] === 'p' && s[2] === 9 && (s[1] as number[][]).length === 33).length).toBe(1) // the ring
  expect(shapesOf(lines).filter(s => s[0] === 'f').length).toBe(4)
  expect(text(lines)).toContain('대기')
  expect(text(lines)).toContain('시작')
  expect(text(lines)).toContain('멈춤')
  expect(lines.flatMap(l => l.cs).filter(c => c[0] === '대').every(c => c[2] === 2)).toBe(true)
  expect(lines.slice(1).every(l => l.chart === undefined && l.pad === true)).toBe(true)
  expect(lines.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)
  // Down by default, the start above the first state and the end under the last.
  const [dot] = shapesOf(lines).filter(s => s[0] === 'd')
  expect(dot![2]).toBeLessThan(span(boxes(lines)[0]!, 1)[0])
  const ring = shapesOf(lines).find(s => s[0] === 'p' && (s[1] as number[][]).length === 33)![1] as number[][]
  expect(span(ring, 1)[0]).toBeGreaterThan(span(boxes(lines)[1]!, 1)[1])
  // `direction LR` (and RL, BT) turn it; `stateDiagram` and the case of the words are the same.
  const lr = await linesOf(block('StateDiagram', 'direction LR', '[*] --> A', 'A --> B', 'B --> [*]'))
  expect(isDrawn(lr)).toBe(true)
  expect(span(boxes(lr)[0]!, 0)[1]).toBeLessThan(span(boxes(lr)[1]!, 0)[0])
  expect(span(boxes(lr)[0]!, 1)).toEqual(span(boxes(lr)[1]!, 1)) // one row of them
  // A name of its own and a text; a state with only a text or only a name; a repeated arrow once.
  const named = await linesOf(block('stateDiagram-v2', 'state "Waiting for input" as Wait', 'Idle : 쉬는 중', 'Idle --> Wait', 'Idle --> Wait', 'Lone'))
  expect(isDrawn(named)).toBe(true)
  expect(boxes(named).length).toBe(3)
  expect(shapesOf(named).filter(s => s[0] === 'f').length).toBe(1)
  expect(text(named)).toContain('Waitingforinput')
  expect(text(named)).toContain('쉬는중')
  expect(text(named)).not.toContain('Idle')
  expect(text(named)).toContain('Lone')
  // Two arrows between two states, both labelled, in a row: the labels do not run into the boxes.
  const pair = await linesOf(block('stateDiagram', 'direction LR', 'Still --> Moving : push', 'Moving --> Still : stop'))
  expect(isDrawn(pair)).toBe(true)
  expect(span(boxes(pair)[1]!, 0)[0] - span(boxes(pair)[0]!, 0)[1]).toBeGreaterThanOrEqual(9 + 2) // `push stop` between the boxes
  expect(text(pair)).toContain('push')
  expect(text(pair)).toContain('stop')

  // What is not drawn stays code, as written: a state with states in it, fork, choice and join, concurrency, notes, styles, classes,
  // clicks, a text on two lines, an arrow from a state to itself, a wrong word, nothing in it, no arrow, an arrow with no end.
  const bad = [
    block('stateDiagram-v2', 'state Outer {', '[*] --> In', 'In --> [*]', '}', '[*] --> Outer'),
    block('stateDiagram-v2', 'state f <<fork>>', '[*] --> f', 'f --> A', 'f --> B'),
    block('stateDiagram-v2', 'state c <<choice>>', 'A --> c', 'c --> B'),
    block('stateDiagram-v2', 'state j <<join>>', 'A --> j'),
    block('stateDiagram-v2', 'A --> B', '--', 'C --> D'),
    block('stateDiagram-v2', 'A --> B', 'note right of A : x'),
    block('stateDiagram-v2', 'A --> B', 'note left of A', 'a long one', 'end note'),
    block('stateDiagram-v2', 'A --> B', 'style A fill:#f00'),
    block('stateDiagram-v2', 'classDef red fill:#f00', 'A --> B', 'class A red'),
    block('stateDiagram-v2', 'A --> B', 'click A call f()'),
    block('stateDiagram-v2', 'A : one', 'A : two', 'A --> B'),
    block('stateDiagram-v2', 'A --> A'),
    block('stateDiagram-v2', 'A --> B :'),
    block('stateDiagram-v2', 'A --> '),
    block('stateDiagram-v2', 'A -> B'),
    block('stateDiagram-v2', 'direction XX', 'A --> B'),
    block('stateDiagram-v2', 'hide empty description', 'A --> B'),
    block('stateDiagram-v3', 'A --> B'),
    block('stateDiagram-v2', 'A : 1<br>2<br>3<br>4<br>5', 'A --> B'),
    block('stateDiagram-v2', ...Array.from({ length: 25 }, (_, i) => `S${i} --> S${i + 1}`)),
    block('stateDiagram-v2', ...Array.from({ length: 9 }, (_, i) => `State${i}`).map((id, i, all) => (i === 0 ? '' : `${all[i - 1]} --> ${id} : 긴 이름의 전이`)).filter(l => l !== ''), 'direction LR'), // wider than the card
    block('stateDiagram-v2'),
    block('stateDiagram-v2', 'A'),
  ]
  for (const one of bad) expect([one, isCode(await linesOf(one))]).toEqual([one, true])
  expect((await linesOf(bad[2]!)).map(l => l.cs.map(c => c[0]).join(''))).toEqual(['stateDiagram-v2', 'statec<<choice>>', 'A-->c', 'c-->B'])
  // Flowcharts and sequence diagrams are as ever; raw is code.
  expect(isDrawn(await linesOf(block('flowchart TD', 'A --> B')))).toBe(true)
  expect(isDrawn(await linesOf(block('sequenceDiagram', 'A->>B: x')))).toBe(true)
  await runEcm($, 'copy card raw')
  expect(isCode(await linesOf(block('stateDiagram-v2', 'A --> B')))).toBe(true)
})

test('/ecm copy card rendered: a mermaid class diagram is drawn as class boxes and relations; anything else as code', async ($, on) => {
  const { linesOf, block, text, shapesOf, isDrawn, isCode } = await cardLines($, on)
  const boxes = (lines: CardLine[]) => shapesOf(lines).filter(s => s[0] === 'p' && s[2] === 0).map(s => s[1] as number[][])
  const span = (ps: number[][], axis: 0 | 1) => [Math.min(...ps.map(q => q[axis]!)), Math.max(...ps.map(q => q[axis]!))] as const
  const bars = (lines: CardLine[]) => shapesOf(lines).filter(s => s[0] === 'l' && s[5] === 0) // the lines across a class box
  const polygons = (lines: CardLine[], color: number) => shapesOf(lines).filter(s => s[0] === 'f' && s[2] === color).map(s => (s[1] as number[][]).length)

  // A box for each class: its name over its attributes over its methods, a line between the parts; written order of the members does
  // not matter (attributes first); Hangul is two cells wide; a class with a name only is a box with no line.
  const lines = await linesOf(block('classDiagram', 'class Animal {', '  +eat() void', '  +String name', '}', 'Animal : +int age', 'class 물고기', 'class Duck {', '  +swim() void', '}', 'Animal <|-- Duck', 'Animal <|-- 물고기'))
  expect(isDrawn(lines)).toBe(true)
  expect(boxes(lines).length).toBe(3)
  expect(bars(lines).length).toBe(2 + 1) // Animal has two (under the name, under the attributes), Duck one, 물고기 none
  const rowOf = (word: string) => lines.findIndex(l => l.cs.map(c => c[0]).join('').includes(word))
  expect(rowOf('Animal')).toBeLessThan(rowOf('+String'))
  expect(rowOf('+String')).toBeLessThan(rowOf('+int'))
  expect(rowOf('+int')).toBeLessThan(rowOf('+eat'))
  expect(text(lines)).toContain('+Stringname')
  expect(text(lines)).toContain('물고기')
  expect(lines.flatMap(l => l.cs).filter(c => c[0] === '물').every(c => c[2] === 2)).toBe(true)
  expect(lines.slice(1).every(l => l.chart === undefined && l.pad === true)).toBe(true)
  expect(lines.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)
  // The class written first is above the other; the hollow triangle (a fill in the card's colour, and its outline) is at the first.
  expect(span(boxes(lines)[0]!, 1)[1]).toBeLessThan(span(boxes(lines)[1]!, 1)[0])
  expect(polygons(lines, 10)).toEqual([4, 4]) // two inheritance arrows, a triangle (4 points, closed) each
  expect(shapesOf(lines).filter(s => s[0] === 'f').length).toBe(2)
  // The ends of a relation: a hollow triangle, a filled and a hollow diamond, an open arrow; dashes for `..`; a label.
  const ends = await linesOf(block('classDiagram', 'A <|-- B', 'C *-- D : has', 'E o-- F', 'G --> H', 'I ..> J', 'K <|.. L', 'M -- N', 'O --|> P', 'Q --* R'))
  expect(isDrawn(ends)).toBe(true)
  expect(polygons(ends, 10)).toEqual([4, 5, 4, 4]) // A<|-- (triangle), E o-- (diamond), K<|.. and O --|> (triangles): in order of the relations
  expect(polygons(ends, 9)).toEqual([5, 5]) // C *-- and Q --*
  expect(shapesOf(ends).filter(s => s[0] === 'p' && s[2] === 9 && (s[1] as number[][]).length === 3).length).toBe(2) // G --> and I ..>
  expect(shapesOf(ends).filter(s => s[0] === 'l' && s[5] === 9).length).toBeGreaterThan(4) // I ..> and K <|..
  expect(text(ends)).toContain('has')
  // `A --|> B` writes A first, so A is above B, the triangle at B; `<--` has its head at the first and the first above all the same.
  const flip = await linesOf(block('classDiagram', 'Dog --|> Animal'))
  expect(span(boxes(flip)[0]!, 1)[1]).toBeLessThan(span(boxes(flip)[1]!, 1)[0])
  expect(shapesOf(flip).find(s => s[0] === 'f' && s[2] === 10)![1]).toBeDefined()
  // `direction LR` puts them in a row; a label has room between the boxes beside the marks.
  const lr = await linesOf(block('classDiagram', 'direction LR', 'Customer --> Order : places', 'Order *-- Item : contains'))
  expect(isDrawn(lr)).toBe(true)
  expect(span(boxes(lr)[0]!, 0)[1]).toBeLessThan(span(boxes(lr)[1]!, 0)[0])
  expect(span(boxes(lr)[1]!, 0)[1] + 3 + 'contains'.length).toBeLessThanOrEqual(span(boxes(lr)[2]!, 0)[0]) // the diamond (3 cells), then `contains`
  // A repeated relation once; a class made by a relation or a member; the case of the words.
  const made = await linesOf(block('ClassDiagram', 'A --> B', 'A --> B', 'C : +x int'))
  expect(boxes(made).length).toBe(3)
  expect(shapesOf(made).filter(s => s[0] === 'p' && s[2] === 9 && (s[1] as number[][]).length === 3).length).toBe(1) // one open head

  // A number at an end of a relation is a small text beside the line there (in a column chart's gap, above the line in a row chart's),
  // at the class it belongs to, and the labels and marks keep their room.
  const many = await linesOf(block('classDiagram', 'Customer "1" --> "0..1" Order : places', 'Order "1" *-- "1..*" Item'))
  expect(isDrawn(many)).toBe(true)
  const place = (lines: CardLine[], word: string) => {
    const row = lines.findIndex(l => l.cs.map(c => c[0]).join('').includes(word))
    const cs = lines[row]!.cs
    const at = cs.findIndex((_, i) => cs.slice(i, i + word.length).map(c => c[0]).join('') === word)

    return [row, cs[at]![1]] as const
  }
  const [r1] = place(many, '1..*')
  expect(place(many, '0..1')[0]).toBeGreaterThan(span(boxes(many)[0]!, 1)[1]) // under Customer, above Order
  expect(place(many, '0..1')[0]).toBeLessThan(span(boxes(many)[1]!, 1)[0] + 1)
  expect(r1).toBeLessThan(span(boxes(many)[2]!, 1)[0] + 1) // 1..* above Item
  expect(text(many)).toContain('places')
  expect(shapesOf(many).filter(s => s[0] === 'f').length).toBe(1) // the diamond
  const row = await linesOf(block('classDiagram', 'direction LR', 'A "1" --> "*" B : x', 'B "0..1" *-- "1..*" C'))
  expect(isDrawn(row)).toBe(true)
  expect(text(row)).toContain('0..1')
  expect(text(row)).toContain('1..*')
  expect(row.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)
  // The notes are inside the gap between the two boxes: after the box they leave, before the box they enter.
  const [nr, nc] = place(row, '1..*')
  expect(nc).toBeGreaterThan(span(boxes(row)[1]!, 0)[1])
  expect(nc + 4).toBeLessThanOrEqual(span(boxes(row)[2]!, 0)[0] + 1)
  expect(nr).toBeLessThan(span(boxes(row)[1]!, 1)[1])

  // What is not drawn stays code, as written: a generic, an annotation, namespace, notes, links, styles, a number at the end of a
  // relation, other relations, no spaces round a relation, a class related to itself, a long member, many members, many classes, a
  // block never closed, nothing in it.
  const bad = [
    block('classDiagram', 'class Square~Shape~', 'A --> B'),
    block('classDiagram', 'class A {', '  List~int~ items', '}'),
    block('classDiagram', 'class A {', '  <<interface>>', '  +f()', '}'),
    block('classDiagram', 'class A', '<<interface>> A'),
    block('classDiagram', 'namespace N {', 'class A', '}'),
    block('classDiagram', 'A --> B', 'note for A "text"'),
    block('classDiagram', 'A --> B', 'link A "https://example.com"'),
    block('classDiagram', 'A --> B', 'click A call f()'),
    block('classDiagram', 'A --> B', 'style A fill:#f00'),
    block('classDiagram', 'classDef c fill:#f00', 'A --> B'),
    block('classDiagram', 'A --> B', 'cssClass "A" c'),
    block('classDiagram', 'class A:::c', 'A --> B'),
    block('classDiagram', 'A "123456789" --> B'), // a number of more than 8 cells
    block('classDiagram', 'A " " --> B'),
    block('classDiagram', 'A "1" --> "*"'),
    block('classDiagram', 'A "1" "2" --> B'),
    block('classDiagram', 'A ()-- B'),
    block('classDiagram', 'A <|--B'),
    block('classDiagram', 'A -> B'),
    block('classDiagram', 'A --> A'),
    block('classDiagram', 'A --> B :'),
    block('classDiagram', 'A --> '),
    block('classDiagram', 'direction XX', 'A --> B'),
    block('classDiagram', 'class A {', '  +f()'),
    block('classDiagram', 'class A {', '  ' + 'x'.repeat(41), '}'),
    block('classDiagram', 'class A {', ...Array.from({ length: 13 }, (_, i) => `  +m${i}()`), '}'),
    block('classDiagram', ...Array.from({ length: 25 }, (_, i) => `C${i} --> C${i + 1}`)),
    block('classDiagram', 'direction LR', ...Array.from({ length: 5 }, (_, i) => `class C${i} {\n  +${'m'.repeat(30)}()\n}`), ...Array.from({ length: 4 }, (_, i) => `C${i} --> C${i + 1}`)), // wider than the card
    block('classDiagram'),
    block('classDiagram', 'class'),
  ]
  for (const one of bad) expect([one, isCode(await linesOf(one))]).toEqual([one, true])
  expect((await linesOf(bad[3]!)).map(l => l.cs.map(c => c[0]).join(''))).toEqual(['classDiagram', 'classA', '<<interface>>A'])
  // The others are as ever; raw is code.
  expect(isDrawn(await linesOf(block('flowchart TD', 'A --> B')))).toBe(true)
  expect(isDrawn(await linesOf(block('stateDiagram-v2', 'A --> B')))).toBe(true)
  expect(isDrawn(await linesOf(block('sequenceDiagram', 'A->>B: x')))).toBe(true)
  await runEcm($, 'copy card raw')
  expect(isCode(await linesOf(block('classDiagram', 'A --> B')))).toBe(true)
})

test('/ecm copy card rendered: a mermaid pie is drawn as the pie chart; anything else as code', async ($, on) => {
  const { linesOf, block, text, shapesOf, isDrawn, isCode } = await cardLines($, on)

  // A slice for each line (none for a zero), the label, value and percentage beside it, the title over it; Hangul two cells wide.
  const lines = await linesOf(block('pie showData title 반려동물', '  "강아지" : 386', "  '고양이' : 85.5", '  "Birds" : 15', '  "없음" : 0'))
  expect(isDrawn(lines)).toBe(true)
  expect(shapesOf(lines).filter(s => s[0] === 's').length).toBe(3)
  expect(text(lines)).toContain('반려동물')
  expect(text(lines)).toContain('강아지')
  expect(text(lines)).toContain('386')
  expect(text(lines)).toContain('(79.3%)')
  expect(text(lines)).toContain('(17.6%)')
  expect(text(lines)).toContain('없음')
  expect(lines.flatMap(l => l.cs).filter(c => c[0] === '강').every(c => c[2] === 2)).toBe(true)
  expect(lines.slice(1).every(l => l.chart === undefined && l.pad === true)).toBe(true)
  expect(lines.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)
  // The first slice starts at the top and runs clockwise: from -90 degrees, 79.3% of the circle.
  const first = shapesOf(lines).find(s => s[0] === 's')!
  expect(first[4]).toBe(-90)
  expect(Math.abs((first[5] as number) - (-90 + 360 * (386 / 486.5)))).toBeLessThan(1e-6)
  // The title on its own line, or not at all; `pie` alone; the case of the words; a comment.
  expect(text(await linesOf(block('pie', 'title Own line', '%% a comment', '"a" : 1', '"b" : 2')))).toContain('Ownline')
  expect(isDrawn(await linesOf(block('PIE showData', '"a" : 1')))).toBe(true)
  expect(text(await linesOf(block('pie', '"a" : 1')))).not.toContain('title')

  // What is not drawn stays code, as written: a label without quotes, a value that is not a number or is negative, a title twice,
  // accessibility lines, an empty label, more than 8 slices, no slice, all zero.
  const bad = [
    block('pie', 'a : 1'),
    block('pie', '"a" : x'),
    block('pie', '"a" : -1'),
    block('pie', '"a" : 1e3'),
    block('pie', '"a" : 1,5'),
    block('pie', '"a"'),
    block('pie title One', 'title Two', '"a" : 1'),
    block('pie', 'accTitle: t', '"a" : 1'),
    block('pie', '"" : 1'),
    block('pie', ...Array.from({ length: 9 }, (_, i) => `"s${i}" : ${i + 1}`)),
    block('pie'),
    block('pie', '"a" : 0', '"b" : 0'),
    block('pie showdata extra', '"a" : 1'),
  ]
  for (const one of bad) expect([one, isCode(await linesOf(one))]).toEqual([one, true])
  expect((await linesOf(bad[0]!)).map(l => l.cs.map(c => c[0]).join(''))).toEqual(['pie', 'a:1'])
  // The chart block and the other diagrams are as ever; raw is code.
  expect(isDrawn(await linesOf('```chart\ntype: pie\nA: 1\nB: 2\n```'))).toBe(true)
  expect(isDrawn(await linesOf(block('flowchart TD', 'A --> B')))).toBe(true)
  await runEcm($, 'copy card raw')
  expect(isCode(await linesOf(block('pie', '"a" : 1')))).toBe(true)
})

test('/ecm copy card rendered: a mermaid xychart is drawn as the bar or line chart; anything else as code', async ($, on) => {
  const { linesOf, block, text, shapesOf, isDrawn, isCode } = await cardLines($, on)
  const bars = (lines: CardLine[]) => shapesOf(lines).filter(s => s[0] === 'r' && typeof s[5] === 'number' && s[5] < 8)
  const polylines = (lines: CardLine[]) => shapesOf(lines).filter(s => s[0] === 'p')

  // Bars from the axis wanted: the labels along the bottom, the values over the bars, the title with the unit over it.
  const lines = await linesOf(block('xychart-beta', 'title "월별 매출"', 'x-axis [1월, 2월, "3월 말"]', 'y-axis "만원" 4000 --> 11000', 'bar [5000, 6000, 7500]'))
  expect(isDrawn(lines)).toBe(true)
  expect(bars(lines).length).toBe(3)
  expect(text(lines)).toContain('월별매출(만원)')
  expect(text(lines)).toContain('3월말')
  expect(text(lines)).toContain('7500')
  expect(text(lines)).toContain('4000') // the axis starts where it was asked to
  expect(text(lines)).toContain('12000') // widened to whole steps
  expect(lines.flatMap(l => l.cs).filter(c => c[0] === '월').every(c => c[2] === 2)).toBe(true)
  expect(lines.slice(1).every(l => l.chart === undefined && l.pad === true)).toBe(true)
  expect(lines.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)
  // The bars start at the bottom of the axis: the lowest one is the shortest and all end on the axis line.
  const heights = bars(lines).map(s => s[4] as number)
  expect(heights[0]!).toBeLessThan(heights[1]!)
  expect(heights[1]!).toBeLessThan(heights[2]!)
  const bottoms = bars(lines).map(s => (s[2] as number) + (s[4] as number))
  expect(new Set(bottoms.map(b => b.toFixed(6))).size).toBe(1)
  // Without an axis it is from 0 (and what a chart block does); lines, and more than one series of them; horizontal bars.
  const zero = await linesOf(block('xychart-beta', 'x-axis [a, b]', 'bar [10, 40]'))
  expect(text(zero)).toContain('40')
  expect(text(zero)).toContain('0')
  const two = await linesOf(block('xychart', 'x-axis [a, b, c]', 'line [1, 3, 2]', 'line [3, 1, 2]'))
  expect(isDrawn(two)).toBe(true)
  expect(polylines(two).filter(s => s[2] === 0 || s[2] === 1).length).toBe(2)
  const across = await linesOf(block('xychart-beta horizontal', 'x-axis [a, b]', 'bar [10, 40]'))
  expect(isDrawn(across)).toBe(true)
  expect(bars(across).length).toBe(2)
  expect((bars(across)[1]![3] as number)).toBeGreaterThan(bars(across)[0]![3] as number) // wide, not tall
  // A negative value sits below the line; the title may be left out; a comment; the case of the words.
  expect(isDrawn(await linesOf(block('XYChart-Beta', '%% c', 'x-axis [a, b]', 'bar [-5, 5]')))).toBe(true)

  // What is not drawn stays code, as written: bars and lines together, a horizontal line, an x axis of numbers or none, no series, a
  // value that is not a number, a count that is not the labels', values outside the axis, an axis backwards, five series, thirteen labels.
  const bad = [
    block('xychart-beta', 'x-axis [a, b]', 'bar [1, 2]', 'line [1, 2]'),
    block('xychart-beta horizontal', 'x-axis [a, b]', 'line [1, 2]'),
    block('xychart-beta', 'x-axis 1 --> 10', 'bar [1, 2]'),
    block('xychart-beta', 'bar [1, 2]'),
    block('xychart-beta', 'x-axis [a, b]'),
    block('xychart-beta', 'x-axis [a, b]', 'bar [1, x]'),
    block('xychart-beta', 'x-axis [a, b]', 'bar [1, 2, 3]'),
    block('xychart-beta', 'x-axis [a, b]', 'y-axis 0 --> 5', 'bar [1, 9]'),
    block('xychart-beta', 'x-axis [a, b]', 'y-axis 5 --> 0', 'bar [1, 2]'),
    block('xychart-beta', 'x-axis [a, b]', ...Array.from({ length: 5 }, () => 'bar [1, 2]')),
    block('xychart-beta', `x-axis [${Array.from({ length: 13 }, (_, i) => `l${i}`).join(', ')}]`, `bar [${Array.from({ length: 13 }, () => '1').join(', ')}]`),
    block('xychart-beta', 'x-axis [a, b]', 'x-axis [c, d]', 'bar [1, 2]'),
    block('xychart-beta', 'accTitle: t', 'x-axis [a, b]', 'bar [1, 2]'),
    block('xychart-beta', 'x-axis [a, , b]', 'bar [1, 2, 3]'),
    block('xychart-beta', 'x-axis [a, b]', 'bar [1e3, 2]'),
    block('xychart-beta'),
  ]
  for (const one of bad) expect([one, isCode(await linesOf(one))]).toEqual([one, true])
  expect((await linesOf(bad[3]!)).map(l => l.cs.map(c => c[0]).join(''))).toEqual(['xychart-beta', 'bar[1,2]'])
  // The chart block is as ever (from 0), and the other diagrams too; raw is code.
  const chart = await linesOf('```chart\ntype: bar\nA: 5\nB: 9\n```')
  expect(isDrawn(chart)).toBe(true)
  expect(text(chart)).toContain('10')
  expect(isDrawn(await linesOf(block('pie', '"a" : 1')))).toBe(true)
  expect(isDrawn(await linesOf(block('flowchart TD', 'A --> B')))).toBe(true)
  await runEcm($, 'copy card raw')
  expect(isCode(await linesOf(block('xychart-beta', 'x-axis [a]', 'bar [1]')))).toBe(true)
})

test('/ecm copy card rendered: a mermaid entity diagram is drawn as entity boxes and relations; anything else as code', async ($, on) => {
  const { linesOf, block, text, shapesOf, isDrawn, isCode } = await cardLines($, on)
  const boxes = (lines: CardLine[]) => shapesOf(lines).filter(s => s[0] === 'p' && s[2] === 0).map(s => s[1] as number[][])
  const span = (ps: number[][], axis: 0 | 1) => [Math.min(...ps.map(q => q[axis]!)), Math.max(...ps.map(q => q[axis]!))] as const
  const dashes = (lines: CardLine[]) => shapesOf(lines).filter(s => s[0] === 'l' && s[5] === 9)
  const rings = (lines: CardLine[]) => shapesOf(lines).filter(s => s[0] === 'f' && s[2] === 10) // the circle of a zero, in the card's colour

  // A box for each entity (its name, a line, its attributes in columns), a line for each relation with its label, a mark at each end.
  const lines = await linesOf(block('erDiagram', '고객 ||--o{ 주문 : 주문한다', '주문 ||--|{ LINE-ITEM : "is in"', '고객 {', '  string name PK', '  string email UK "login"', '  int age', '}'))
  expect(isDrawn(lines)).toBe(true)
  expect(boxes(lines).length).toBe(3)
  expect(shapesOf(lines).filter(s => s[0] === 'l' && s[5] === 0).length).toBe(1) // under 고객's name
  expect(text(lines)).toContain('주문한다')
  expect(text(lines)).toContain('isin')
  expect(text(lines)).toContain('LINE-ITEM')
  expect(text(lines)).toContain('stringnamePK')
  expect(text(lines)).toContain('stringemailUK"login"')
  expect(text(lines)).toContain('intage')
  expect(lines.flatMap(l => l.cs).filter(c => c[0] === '고').every(c => c[2] === 2)).toBe(true)
  // The columns line up: the names start in one column.
  const nameCols = ['name', 'email', 'age'].map(word => {
    const row = lines.find(l => l.cs.map(c => c[0]).join('').includes(word) && l.cs.some(c => c[0] === 's' || c[0] === 'i'))!
    const cs = row.cs
    const at = cs.findIndex((_, i) => cs.slice(i, i + word.length).map(c => c[0]).join('') === word)

    return cs[at]![1]
  })
  expect(new Set(nameCols).size).toBe(1)
  expect(lines.slice(1).every(l => l.chart === undefined && l.pad === true)).toBe(true)
  expect(lines.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)
  // The entity written first is above; each end has its mark: `||` two bars, `o{` a circle and a foot, `|{` a bar and a foot.
  expect(span(boxes(lines)[0]!, 1)[1]).toBeLessThan(span(boxes(lines)[1]!, 1)[0])
  expect(rings(lines).length).toBe(1) // the zero of `o{`
  expect(dashes(lines).length).toBeGreaterThan(10)
  const marks = await linesOf(block('erDiagram', 'A ||--|| B : x'))
  expect(dashes(marks).length).toBeGreaterThanOrEqual(4) // two bars at each end, as lines; the line itself is one polyline
  expect(rings(marks).length).toBe(0)
  const zero = await linesOf(block('erDiagram', 'A |o--o| B : x', 'C }o..|{ D : y', 'E }|--o| F : z'))
  expect(isDrawn(zero)).toBe(true)
  expect(rings(zero).length).toBe(4) // a circle for each zero: `|o`, `o|`, `}o`, and the `o|` of the third; `|{` and `}|` have none
  expect(shapesOf(zero).filter(s => s[0] === 'l' && s[5] === 9 && s[1] !== s[3] && s[2] !== s[4]).length).toBeGreaterThanOrEqual(6) // the feet's prongs
  // `..` is dotted (dashes in place of the line); `direction LR` puts them in a row, the marks and the label with room between.
  const lr = await linesOf(block('erDiagram', 'direction LR', 'A ||--o{ B : has', 'B }|..|| C : in'))
  expect(isDrawn(lr)).toBe(true)
  expect(span(boxes(lr)[0]!, 0)[1]).toBeLessThan(span(boxes(lr)[1]!, 0)[0])
  expect(span(boxes(lr)[1]!, 0)[1]).toBeLessThan(span(boxes(lr)[2]!, 0)[0])
  expect(span(boxes(lr)[0]!, 0)[1] + 6 + 3).toBeLessThanOrEqual(span(boxes(lr)[1]!, 0)[0] + 1)
  // An entity named only, by a relation or alone; a comment; the case of the words.
  const alone = await linesOf(block('ErDiagram', '%% c', 'LONE', 'A ||--o{ B : x'))
  expect(boxes(alone).length).toBe(3)

  // What is not drawn stays code, as written: an alias, a name in quotes, words in place of marks, a relation with no label or no
  // spaces, a relation to itself, styles, other keys, a comment without quotes, a long attribute, many attributes, entities, nothing.
  const bad = [
    block('erDiagram', 'p[Person] ||--o{ O : x'),
    block('erDiagram', '"A B" ||--o{ O : x'),
    block('erDiagram', 'A one or more to zero or one B : x'),
    block('erDiagram', 'A ||--o{ B'),
    block('erDiagram', 'A ||--o{ B :'),
    block('erDiagram', 'A||--o{B : x'),
    block('erDiagram', 'A ||--o{ A : x'),
    block('erDiagram', 'A ||--o{ B : x', 'style A fill:#f00'),
    block('erDiagram', 'A ||--o{ B : x', 'classDef c fill:#f00'),
    block('erDiagram', 'A {', '  int id XX', '}'),
    block('erDiagram', 'A {', '  int id PK a comment', '}'),
    block('erDiagram', 'A {', '  int', '}'),
    block('erDiagram', 'A {', '  ' + 'int ' + 'x'.repeat(40), '}'),
    block('erDiagram', 'A {', ...Array.from({ length: 13 }, (_, i) => `  int a${i}`), '}'),
    block('erDiagram', 'A {', '  int id'),
    block('erDiagram', 'A {', '}', 'A {', '}'),
    block('erDiagram', ...Array.from({ length: 25 }, (_, i) => `E${i} ||--o{ E${i + 1} : x`)),
    block('erDiagram', 'direction LR', ...Array.from({ length: 6 }, (_, i) => `ENTITY_NUMBER_${i} ||--o{ ENTITY_NUMBER_${i + 1} : relation`)), // wider than the card
    block('erDiagram'),
  ]
  for (const one of bad) expect([one, isCode(await linesOf(one))]).toEqual([one, true])
  expect((await linesOf(bad[3]!)).map(l => l.cs.map(c => c[0]).join(''))).toEqual(['erDiagram', 'A||--o{B'])
  // The others are as ever; raw is code.
  expect(isDrawn(await linesOf(block('classDiagram', 'A --> B')))).toBe(true)
  expect(isDrawn(await linesOf(block('flowchart TD', 'A --> B')))).toBe(true)
  await runEcm($, 'copy card raw')
  expect(isCode(await linesOf(block('erDiagram', 'A ||--o{ B : x')))).toBe(true)
})

test('/ecm copy card rendered: a mermaid gantt is drawn as bars on a time line; anything else as code', async ($, on) => {
  const { linesOf, block, text, shapesOf, isDrawn, isCode } = await cardLines($, on)
  const bars = (lines: CardLine[]) => shapesOf(lines).filter(s => s[0] === 'r').map(s => ({ x: s[1] as number, y: s[2] as number, w: s[3] as number, color: s[5] as number }))

  // A bar for each task, from its start for its length, in the order written; the dates along the top, a section's name over its tasks,
  // the colour of its tag (done grey, active blue, crit red) or of its section.
  const lines = await linesOf(block('gantt', 'title 프로젝트 계획', 'dateFormat YYYY-MM-DD', 'axisFormat %m/%d', 'section 설계', '요구사항 분석 :done, a1, 2024-01-01, 10d', '화면 설계 :active, a2, after a1, 2w', 'section 개발', 'API 개발 :crit, b1, after a2, 3w', '웹 개발 :b2, 2024-01-20, 2024-02-25', 'section 출시', '테스트 :after b1, 10d', '배포 :5d'))
  expect(isDrawn(lines)).toBe(true)
  const bs = bars(lines)
  expect(bs.length).toBe(6)
  expect(bs.map(b => b.color)).toEqual([7, 0, 3, 1, 2, 2]) // done, active, crit, then the colour of the section (the second, the third)
  const per = bs[0]!.w / 10 // a day, in cells
  expect(Math.abs(bs[1]!.w - (14 * per))).toBeLessThan(1e-6)
  expect(Math.abs(bs[1]!.x - (bs[0]!.x + bs[0]!.w))).toBeLessThan(1e-6) // after a1: where a1 ends
  expect(Math.abs(bs[2]!.x - (bs[1]!.x + bs[1]!.w))).toBeLessThan(1e-6)
  expect(Math.abs(bs[2]!.w - (21 * per))).toBeLessThan(1e-6)
  expect(Math.abs(bs[3]!.x - (bs[0]!.x + 19 * per))).toBeLessThan(1e-6) // 2024-01-20
  expect(Math.abs(bs[3]!.w - (36 * per))).toBeLessThan(1e-6) // to 2024-02-25, which is not in it
  expect(Math.abs(bs[4]!.x - (bs[2]!.x + bs[2]!.w))).toBeLessThan(1e-6)
  expect(Math.abs(bs[5]!.x - (bs[4]!.x + bs[4]!.w))).toBeLessThan(1e-6) // no start: after the task before it
  expect(Math.abs(bs[5]!.w - (5 * per))).toBeLessThan(1e-6)
  expect(bs.every((b, i) => i === 0 || b.y > bs[i - 1]!.y)).toBe(true)
  expect(text(lines)).toContain('프로젝트계획')
  expect(text(lines)).toContain('24-01-01')
  expect(text(lines)).toContain('요구사항분석')
  expect(lines.flatMap(l => l.cs).filter(c => c[0] === '설').every(c => c[2] === 2)).toBe(true)
  const rowOf = (word: string) => lines.findIndex(l => l.cs.map(c => c[0]).join('').includes(word))
  expect(rowOf('설계')).toBeLessThan(rowOf('요구사항'))
  expect(rowOf('요구사항')).toBeLessThan(rowOf('개발')) // `개발` is first in the section's name, the row above the tasks of it
  expect(lines.some(l => l.cs.some(c => c[0] === '설' && c[3] !== undefined))).toBe(true) // a section's name is bold
  expect(shapesOf(lines).filter(s => s[0] === 'l' && s[5] === 8).length).toBeGreaterThan(3) // a grid line for each date
  expect(lines.slice(1).every(l => l.chart === undefined && l.pad === true)).toBe(true)
  expect(lines.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)
  // The bars span the width of the card; the first starts where the names end; a short task is at least a cell wide.
  const span = await linesOf(block('gantt', 'dateFormat YYYY-MM-DD', 'long :2024-01-01, 365d', 'short :2024-06-01, 1d'))
  expect(isDrawn(span)).toBe(true)
  expect(Math.min(...bars(span).map(b => b.x))).toBeGreaterThan(8)
  expect(Math.max(...bars(span).map(b => b.x + b.w))).toBeLessThanOrEqual(79)
  expect(bars(span)[1]!.w).toBeGreaterThanOrEqual(1)
  // Without a title or a section, with tags together (crit wins), and the case of the words.
  const plain = await linesOf(block('Gantt', '%% a comment', 'dateFormat YYYY-MM-DD', 'x :done, crit, 2024-01-01, 2024-01-03', 'y :1w'))
  expect(isDrawn(plain)).toBe(true)
  expect(bars(plain).map(b => b.color)).toEqual([3, 0])

  // What is not drawn stays code, as written: another date format, excludes and the other directives, milestone, until, a length in
  // hours or months, no start for the first task, a task that ends before it starts, an `after` not yet written or of two, a date that
  // is not one, an id twice, more than 30 tasks, a span of more than 3660 days, no task, no dateFormat before a task.
  const bad = [
    block('gantt', 'dateFormat DD-MM-YYYY', 'a :01-01-2024, 3d'),
    block('gantt', 'dateFormat YYYY-MM-DD', 'excludes weekends', 'a :2024-01-01, 3d'),
    block('gantt', 'dateFormat YYYY-MM-DD', 'tickInterval 1week', 'a :2024-01-01, 3d'),
    block('gantt', 'dateFormat YYYY-MM-DD', 'todayMarker off', 'a :2024-01-01, 3d'),
    block('gantt', 'dateFormat YYYY-MM-DD', 'a :milestone, 2024-01-01, 0d'),
    block('gantt', 'dateFormat YYYY-MM-DD', 'a :2024-01-01, 3d', 'b :until a'),
    block('gantt', 'dateFormat YYYY-MM-DD', 'a :2024-01-01, 3h'),
    block('gantt', 'dateFormat YYYY-MM-DD', 'a :2024-01-01, 2m'),
    block('gantt', 'dateFormat YYYY-MM-DD', 'a :5d'),
    block('gantt', 'dateFormat YYYY-MM-DD', 'a :2024-01-05, 2024-01-01'),
    block('gantt', 'dateFormat YYYY-MM-DD', 'a :2024-01-01, 0d'),
    block('gantt', 'dateFormat YYYY-MM-DD', 'a :after z, 3d'),
    block('gantt', 'dateFormat YYYY-MM-DD', 'a :x, 2024-01-01, 3d', 'b :after x y, 3d'),
    block('gantt', 'dateFormat YYYY-MM-DD', 'a :2024-02-30, 3d'),
    block('gantt', 'dateFormat YYYY-MM-DD', 'a :x, 2024-01-01, 3d', 'b :x, 2024-01-05, 3d'),
    block('gantt', 'dateFormat YYYY-MM-DD', ...Array.from({ length: 31 }, (_, i) => `t${i} :2024-01-01, 3d`)),
    block('gantt', 'dateFormat YYYY-MM-DD', 'a :2024-01-01, 3d', 'b :2040-01-01, 3d'),
    block('gantt', 'dateFormat YYYY-MM-DD', 'title only'),
    block('gantt', 'a :2024-01-01, 3d'),
    block('gantt', 'dateFormat YYYY-MM-DD', ...Array.from({ length: 9 }, (_, i) => `section s${i}\nt${i} :2024-01-01, 3d`)),
    block('gantt'),
  ]
  for (const one of bad) expect([one, isCode(await linesOf(one))]).toEqual([one, true])
  expect((await linesOf(bad[1]!)).map(l => l.cs.map(c => c[0]).join(''))).toEqual(['gantt', 'dateFormatYYYY-MM-DD', 'excludesweekends', 'a:2024-01-01,3d'])
  // The others are as ever; raw is code.
  expect(isDrawn(await linesOf(block('pie', '"a" : 1')))).toBe(true)
  expect(isDrawn(await linesOf(block('flowchart TD', 'A --> B')))).toBe(true)
  await runEcm($, 'copy card raw')
  expect(isCode(await linesOf(block('gantt', 'dateFormat YYYY-MM-DD', 'a :2024-01-01, 3d')))).toBe(true)
})

test('/ecm copy card rendered: a mermaid mindmap is drawn as a tree of boxes from left to right; anything else as code', async ($, on) => {
  const { linesOf, block, text, shapesOf, isDrawn, isCode } = await cardLines($, on)
  type Box = { l: number; r: number; t: number; b: number; color: number; points: number }
  const boxes = (lines: CardLine[]): Box[] =>
    shapesOf(lines).filter(s => s[0] === 'p' && (s[1] as number[][]).length >= 5 && (s[1] as number[][]).at(0)![0] === (s[1] as number[][]).at(-1)![0] && (s[1] as number[][]).at(0)![1] === (s[1] as number[][]).at(-1)![1]).map(s => {
      const ps = s[1] as number[][]

      return { l: Math.min(...ps.map(q => q[0]!)), r: Math.max(...ps.map(q => q[0]!)), t: Math.min(...ps.map(q => q[1]!)), b: Math.max(...ps.map(q => q[1]!)), color: s[2] as number, points: ps.length }
    })
  const links = (lines: CardLine[]) => shapesOf(lines).filter(s => s[0] === 'p' && (s[1] as number[][]).length <= 4)

  // A box for each node (the root a circle, the others rounded unless written square), a level to a column, a line from a node to each
  // of its children; a branch in a colour of its own, the root in the first; a parent centred on its children.
  const lines = await linesOf(block('mindmap', '  root((마인드맵))', '    기원', '      긴 역사', '      대중화', '        토니 부잔', '    연구', '      효과와<br/>특징', '    도구[상자]', '      종이와 펜'))
  expect(isDrawn(lines)).toBe(true)
  const bs = boxes(lines) // in the order written
  expect(bs.length).toBe(9)
  expect(bs.map(b => b.points)).toEqual([33, 21, 21, 21, 21, 21, 21, 5, 21]) // a circle, rounded, one written square (`도구[상자]`)
  expect(bs[0]!.color).toBe(0) // the root
  expect(bs[1]!.color).toBe(bs[2]!.color) // a branch: one colour
  expect(bs[1]!.color).toBe(bs[4]!.color)
  expect(new Set([bs[1]!.color, bs[5]!.color, bs[7]!.color]).size).toBe(3) // each branch its own
  expect(bs[1]!.l).toBeGreaterThan(bs[0]!.r)
  expect(bs[2]!.l).toBeGreaterThan(bs[1]!.r)
  expect(bs[4]!.l).toBeGreaterThan(bs[3]!.r) // 토니 부잔 under 대중화: a level further right
  expect(bs[1]!.l).toBe(bs[5]!.l) // the same level, the same column
  const mid = (b: Box) => (b.t + b.b) / 2
  expect(Math.abs(mid(bs[1]!) - (mid(bs[2]!) + mid(bs[3]!)) / 2)).toBeLessThanOrEqual(0.5) // a parent is centred on its children
  expect(bs.every((b, i) => bs.every((c, j) => i >= j || b.r < c.l || c.r < b.l || b.b < c.t || c.b < b.t))).toBe(true) // none over another
  expect(links(lines).length).toBe(8) // a line to each node but the root
  expect(text(lines)).toContain('마인드맵')
  const rowOf = (word: string) => lines.findIndex(l => l.cs.map(c => c[0]).join('').includes(word))
  expect(rowOf('특징')).toBe(rowOf('효과와') + 1) // `<br/>` breaks the line
  expect(lines.flatMap(l => l.cs).filter(c => c[0] === '마').every(c => c[2] === 2)).toBe(true)
  expect(lines.slice(1).every(l => l.chart === undefined && l.pad === true)).toBe(true)
  expect(lines.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)
  // The root alone is a map; a plain root; other indentation (tabs, steps of one); id[…] and id(…); the case of the words.
  expect(isDrawn(await linesOf(block('mindmap', 'root')))).toBe(true)
  const plain = await linesOf(block('MindMap', '%% c', 'R', ' a', ' b', '  c', ' d(rounded)'))
  expect(isDrawn(plain)).toBe(true)
  expect(boxes(plain).length).toBe(5)
  expect(text(plain)).toContain('rounded')
  expect(text(plain)).not.toContain('d(')
  // A long text is wrapped (20, then 14, then 10 cells) when the map would be wider than the card.
  const wide = await linesOf(block('mindmap', 'root', '  aaaa bbbb cccc dddd', '    eeee ffff gggg hhhh', '      iiii jjjj kkkk llll'))
  expect(isDrawn(wide)).toBe(true)
  expect(text(wide)).toContain('aaaabbbb') // cut into two lines of 9
  expect(wide.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)

  // What is not drawn stays code, as written: a second root, an icon, a class, the other shapes, a markdown string, five levels under
  // the root, forty nodes, a text of four lines, a map wider than the card, nothing in it.
  const bad = [
    block('mindmap', 'a', 'b'),
    block('mindmap', '  root', '    a::icon(fa fa-book)'),
    block('mindmap', '  root', '    a', '    ::icon(fa fa-book)'),
    block('mindmap', '  root', '    a:::urgent'),
    block('mindmap', '  root', '    a))bang(('),
    block('mindmap', '  root', '    a)cloud('),
    block('mindmap', '  root', '    a{{hexagon}}'),
    block('mindmap', '  root', '    a([stadium])'),
    block('mindmap', '  root', '    "`**bold** text`"'),
    block('mindmap', '  root', '    a((b]'),
    block('mindmap', 'r', ' a', '  b', '   c', '    d', '     e', '      f'),
    block('mindmap', 'r', ...Array.from({ length: 40 }, (_, i) => ` n${i}`)),
    block('mindmap', 'r', ' 1<br>2<br>3<br>4'),
    block('mindmap', 'r', ' ' + 'x'.repeat(100)), // five lines
    block('mindmap', ...['', ' ', '  ', '   ', '    ', '     '].map((pad, i) => `${pad}${'a'.repeat(9)} ${'b'.repeat(9)}${i}`.replace(/^(\s*)/, '$1'))), // six levels of two lines: wider than the card
    block('mindmap'),
  ]
  for (const one of bad) expect([one, isCode(await linesOf(one))]).toEqual([one, true])
  expect((await linesOf(bad[0]!)).map(l => l.cs.map(c => c[0]).join(''))).toEqual(['mindmap', 'a', 'b'])
  // The others are as ever; raw is code.
  expect(isDrawn(await linesOf(block('flowchart TD', 'A --> B')))).toBe(true)
  expect(isDrawn(await linesOf(block('gantt', 'dateFormat YYYY-MM-DD', 'a :2024-01-01, 3d')))).toBe(true)
  await runEcm($, 'copy card raw')
  expect(isCode(await linesOf(block('mindmap', 'root', ' a')))).toBe(true)
})

test('/ecm copy card rendered: a mermaid journey is drawn as a bar for each task by its score; anything else as code', async ($, on) => {
  const { linesOf, block, text, shapesOf, isDrawn, isCode } = await cardLines($, on)
  const bars = (lines: CardLine[]) => shapesOf(lines).filter(s => s[0] === 'r').map(s => ({ x: s[1] as number, y: s[2] as number, w: s[3] as number, color: s[5] as number }))

  // A row for each task: the name, a bar as long as the score, in the colour of the score, the score and the people; a section's name,
  // bold, over its tasks; the title over all.
  const lines = await linesOf(block('journey', 'title 나의 하루', 'section 출근', '차 끓이기: 5: 나', '일하기: 1: 나, 고양이', 'section 퇴근', '앉기: 3', '쉬기: 4 :나'))
  expect(isDrawn(lines)).toBe(true)
  const bs = bars(lines)
  expect(bs.length).toBe(4)
  expect(bs.map(b => b.w)).toEqual([20, 4, 12, 16]) // 4 cells for each point
  expect(bs.map(b => b.color)).toEqual([0, 3, 5, 2]) // blue, red, yellow, green (5, 1, 3, 4)
  expect(new Set(bs.map(b => b.x)).size).toBe(1) // from one column
  expect(bs.every((b, i) => i === 0 || b.y > bs[i - 1]!.y)).toBe(true)
  expect(text(lines)).toContain('나의하루')
  expect(text(lines)).toContain('차끓이기')
  expect(text(lines)).toContain('나,고양이') // the people of a task
  expect(lines.flatMap(l => l.cs).filter(c => c[0] === '나').every(c => c[2] === 2)).toBe(true)
  const rowOf = (word: string) => lines.findIndex(l => l.cs.map(c => c[0]).join('').includes(word))
  expect(rowOf('출근')).toBeLessThan(rowOf('차끓이기'))
  expect(rowOf('일하기')).toBeLessThan(rowOf('퇴근'))
  expect(rowOf('퇴근')).toBeLessThan(rowOf('앉기'))
  expect(lines.some(l => l.cs.some(c => c[0] === '출' && c[3] !== undefined))).toBe(true) // a section's name is bold
  expect(lines.slice(1).every(l => l.chart === undefined && l.pad === true)).toBe(true)
  expect(lines.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)
  // Without a title or a section; the case of the words; a comment.
  const plain = await linesOf(block('Journey', '%% c', 'a: 2: X', 'b: 5'))
  expect(isDrawn(plain)).toBe(true)
  expect(bars(plain).map(b => b.w)).toEqual([8, 20])

  // What is not drawn stays code, as written: a score of 0 or 6 or none or not a number, a line that is none of these, more than 30
  // tasks or 8 sections, nothing in it.
  const bad = [
    block('journey', 'a: 0: X'),
    block('journey', 'a: 6: X'),
    block('journey', 'a: x: X'),
    block('journey', 'a'),
    block('journey', 'a: 3: X', 'accTitle: t'),
    block('journey', ...Array.from({ length: 31 }, (_, i) => `t${i}: 3: X`)),
    block('journey', ...Array.from({ length: 9 }, (_, i) => `section s${i}\nt${i}: 3: X`)),
    block('journey', 'title only'),
    block('journey'),
  ]
  for (const one of bad) expect([one, isCode(await linesOf(one))]).toEqual([one, true])
  expect((await linesOf(bad[3]!)).map(l => l.cs.map(c => c[0]).join(''))).toEqual(['journey', 'a'])
  // The others are as ever; raw is code.
  expect(isDrawn(await linesOf(block('mindmap', 'root', ' a')))).toBe(true)
  expect(isDrawn(await linesOf(block('flowchart TD', 'A --> B')))).toBe(true)
  await runEcm($, 'copy card raw')
  expect(isCode(await linesOf(block('journey', 'a: 3: X')))).toBe(true)
})

test('/ecm copy card rendered: a mermaid timeline is drawn as a line with a dot for each period and its events; anything else as code', async ($, on) => {
  const { linesOf, block, text, shapesOf, isDrawn, isCode } = await cardLines($, on)
  const dots = (lines: CardLine[], radius: number) => shapesOf(lines).filter(s => s[0] === 'd' && s[3] === radius).map(s => ({ x: s[1] as number, y: s[2] as number, color: s[4] as number }))
  const rowOf = (lines: CardLine[], word: string) => lines.findIndex(l => l.cs.map(c => c[0]).join('').includes(word))

  // A dot on the line for each period (its name at the left, bold), a small dot and the text for each event at the right, the events of a
  // period one under the other (a line that starts with a colon adds to the period above), a blank line between periods; a section's
  // name over its periods, in the colour of its dots.
  const lines = await linesOf(block('timeline', 'title 소셜 미디어', 'section 초기', '2002 : 링크드인', '2004 : 페이스북 : 구글', '     : 지메일', 'section 성장', '2005 : 유튜브<br>영상', '2006 : 트위터'))
  expect(isDrawn(lines)).toBe(true)
  const periods = dots(lines, 5)
  const events = dots(lines, 2.5)
  expect(periods.length).toBe(4)
  expect(events.length).toBe(6) // LinkedIn, Facebook, Google, Gmail, YouTube, Twitter; the `<br>` text is one event of two lines
  expect(new Set(periods.map(d => d.x)).size).toBe(1) // on one line
  expect(periods.slice(0, 2).every(d => d.color === periods[0]!.color)).toBe(true) // a section: one colour
  expect(periods[2]!.color).not.toBe(periods[0]!.color)
  expect(events.every(d => d.x > periods[0]!.x)).toBe(true)
  const row = (word: string) => rowOf(lines, word)
  expect([row('링크드인'), row('페이스북'), row('구글'), row('지메일'), row('유튜브'), row('트위터')].every((r, i, all) => i === 0 || r > all[i - 1]!)).toBe(true)
  expect(row('구글')).toBe(row('페이스북') + 1)
  expect(row('영상')).toBe(row('유튜브') + 1) // `<br>` breaks the line
  expect(row('2005')).toBeGreaterThan(row('성장')) // the section's name over its first period
  expect(row('2004')).toBe(row('페이스북'))
  expect(text(lines)).toContain('소셜미디어')
  expect(lines.flatMap(l => l.cs).filter(c => c[0] === '소').every(c => c[2] === 2)).toBe(true)
  expect(lines.some(l => l.cs.some(c => c[0] === '2' && c[3] !== undefined))).toBe(true) // a period's name is bold
  expect(shapesOf(lines).filter(s => s[0] === 'l' && s[5] === 9).length).toBe(2) // a line for each section: it does not run through a name
  expect(lines.slice(1).every(l => l.chart === undefined && l.pad === true)).toBe(true)
  expect(lines.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)
  // Without a title or a section; a long event is wrapped; the case of the words; a comment.
  const plain = await linesOf(block('TimeLine', '%% c', '2020 : ' + 'word '.repeat(30)))
  expect(isDrawn(plain)).toBe(true)
  expect(plain.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)
  expect(shapesOf(plain).filter(s => s[0] === 'l').length).toBe(1)

  // What is not drawn stays code, as written: a period with no event, a line with no colon, a colon line with no period above, more than
  // 20 periods, 6 events in a period or 6 sections, an event of more than three lines, no period.
  const bad = [
    block('timeline', '2002 :'),
    block('timeline', '2002'),
    block('timeline', ': orphan', '2002 : a'),
    block('timeline', ...Array.from({ length: 21 }, (_, i) => `${2000 + i} : e`)),
    block('timeline', '2002 : a : b : c : d : e : f : g'),
    block('timeline', ...Array.from({ length: 7 }, (_, i) => `section s${i}\n${2000 + i} : e`)),
    block('timeline', '2002 : ' + 'x'.repeat(400)),
    block('timeline', 'title only'),
    block('timeline'),
  ]
  for (const one of bad) expect([one, isCode(await linesOf(one))]).toEqual([one, true])
  expect((await linesOf(bad[1]!)).map(l => l.cs.map(c => c[0]).join(''))).toEqual(['timeline', '2002'])
  // The others are as ever; raw is code.
  expect(isDrawn(await linesOf(block('journey', 'a: 3: X')))).toBe(true)
  expect(isDrawn(await linesOf(block('flowchart TD', 'A --> B')))).toBe(true)
  await runEcm($, 'copy card raw')
  expect(isCode(await linesOf(block('timeline', '2002 : a')))).toBe(true)
})

test('/ecm copy card rendered: a mermaid quadrant chart is drawn as a square with a cross, quadrant names, axis names and points; anything else as code', async ($, on) => {
  const { linesOf, block, text, shapesOf, isDrawn, isCode } = await cardLines($, on)
  const dots = (lines: CardLine[]) => shapesOf(lines).filter(s => s[0] === 'd').map(s => ({ x: s[1] as number, y: s[2] as number }))
  const square = (lines: CardLine[]) => {
    const ps = shapesOf(lines).find(s => s[0] === 'p')![1] as number[][]

    return { l: ps[0]![0]!, r: ps[1]![0]!, t: ps[0]![1]!, b: ps[2]![1]! }
  }
  const at = (lines: CardLine[], word: string) => {
    const row = lines.findIndex(l => l.cs.map(c => c[0]).join('').includes(word))
    const cs = lines[row]!.cs
    const i = cs.findIndex((_, k) => cs.slice(k, k + word.length).map(c => c[0]).join('') === word)

    return { row, col: cs[i]![1] }
  }

  // A square with a cross; a dot for each point at its place in it (x from the left, y from the bottom: from 0 to 1), its name beside
  // it; the quadrants' names in their tops (1 top right, 2 top left, 3 bottom left, 4 bottom right); the axes' names at the ends.
  const lines = await linesOf(block('quadrantChart', 'title 캠페인', 'x-axis 낮은 도달 --> 높은 도달', 'y-axis 낮은 참여 --> 높은 참여', 'quadrant-1 확대', 'quadrant-2 홍보', 'quadrant-3 재평가', 'quadrant-4 개선', '캠페인 A: [0.3, 0.6]', 'Campaign E: [0.4, 0.34]', 'Campaign D: [0.78, 0.34]', 'Z: [1, 0]', 'O: [0, 1]'))
  expect(isDrawn(lines)).toBe(true)
  const sq = square(lines)
  const ds = dots(lines)
  expect(ds.length).toBe(5)
  expect(Math.abs(ds[0]!.x - (sq.l + 0.3 * (sq.r - sq.l)))).toBeLessThan(1e-9)
  expect(Math.abs(ds[0]!.y - (sq.t + 0.4 * (sq.b - sq.t)))).toBeLessThan(1e-9) // 0.6 up from the bottom
  expect([ds[3]!.x, ds[3]!.y]).toEqual([sq.r, sq.b]) // [1, 0]: the bottom right corner
  expect([ds[4]!.x, ds[4]!.y]).toEqual([sq.l, sq.t]) // [0, 1]: the top left corner
  expect(ds[1]!.y).toBe(ds[2]!.y) // the same height
  const cross = shapesOf(lines).filter(s => s[0] === 'l' && s[5] === 8)
  expect(cross.length).toBe(2)
  const mid = { x: (sq.l + sq.r) / 2, y: (sq.t + sq.b) / 2 }
  expect(cross.some(s => s[1] === mid.x && s[3] === mid.x)).toBe(true)
  expect(cross.some(s => s[2] === mid.y && s[4] === mid.y)).toBe(true)
  const [q1, q2, q3, q4] = ['확대', '홍보', '재평가', '개선'].map(w => at(lines, w))
  expect(q1!.col).toBeGreaterThan(mid.x)
  expect(q2!.col).toBeLessThan(mid.x)
  expect(q1!.row).toBeLessThan(mid.y)
  expect(q3!.row).toBeGreaterThanOrEqual(mid.y) // the row just under the cross
  expect(q3!.col).toBeLessThan(mid.x)
  expect(q4!.col).toBeGreaterThan(mid.x)
  expect(at(lines, '높은참여').row).toBeLessThan(at(lines, '낮은참여').row) // high over low, at the left of the square
  expect(at(lines, '높은참여').col).toBeLessThan(sq.l)
  expect(at(lines, '낮은도달').col).toBeLessThan(at(lines, '높은도달').col) // low at the left, high at the right, under the square
  expect(at(lines, '낮은도달').row).toBeGreaterThan(sq.b)
  expect(text(lines)).toContain('캠페인A')
  expect(lines.flatMap(l => l.cs).filter(c => c[0] === '캠').every(c => c[2] === 2)).toBe(true)
  // No two names run into one another (E and D are on one row: one goes to the left of its dot).
  const used = new Set<string>()
  let clash = false
  for (const [r, l] of lines.entries()) for (const c of l.cs) for (let k = 0; k < c[2]; k++) clash = clash || used.size === used.add(`${r}:${c[1] + k}`).size
  expect(clash).toBe(false)
  expect(lines.slice(1).every(l => l.chart === undefined && l.pad === true)).toBe(true)
  expect(lines.every(l => l.cs.every(c => c[1] + c[2] <= 80))).toBe(true)
  // Axes with one name, none or no quadrant names; no title; the case of the words; a comment.
  const bare = await linesOf(block('QuadrantChart', '%% c', 'x-axis Reach', 'a: [0.5, 0.5]'))
  expect(isDrawn(bare)).toBe(true)
  expect(dots(bare).length).toBe(1)

  // What is not drawn stays code, as written: a point out of 0 to 1 or written otherwise, a style, a config or class, more than 20
  // points, a quadrant or an axis named twice, no point.
  const bad = [
    block('quadrantChart', 'a: [1.2, 0.5]'),
    block('quadrantChart', 'a: [0.5]'),
    block('quadrantChart', 'a: 0.5, 0.5'),
    block('quadrantChart', 'a: [-0.5, 0.5]'),
    block('quadrantChart', 'a:::class1: [0.5, 0.5]'),
    block('quadrantChart', 'a: [0.5, 0.5] radius: 20'),
    block('quadrantChart', 'classDef class1 color: #f00', 'a: [0.5, 0.5]'),
    block('quadrantChart', ...Array.from({ length: 21 }, (_, i) => `p${i}: [0.5, 0.5]`)),
    block('quadrantChart', 'quadrant-1 a', 'quadrant-1 b', 'p: [0.5, 0.5]'),
    block('quadrantChart', 'quadrant-5 a', 'p: [0.5, 0.5]'),
    block('quadrantChart', 'x-axis a', 'x-axis b', 'p: [0.5, 0.5]'),
    block('quadrantChart', 'title only'),
    block('quadrantChart'),
  ]
  for (const one of bad) expect([one, isCode(await linesOf(one))]).toEqual([one, true])
  expect((await linesOf(bad[2]!)).map(l => l.cs.map(c => c[0]).join(''))).toEqual(['quadrantChart', 'a:0.5,0.5'])
  // The others are as ever; raw is code.
  expect(isDrawn(await linesOf(block('timeline', '2002 : a')))).toBe(true)
  expect(isDrawn(await linesOf(block('flowchart TD', 'A --> B')))).toBe(true)
  await runEcm($, 'copy card raw')
  expect(isCode(await linesOf(block('quadrantChart', 'a: [0.5, 0.5]')))).toBe(true)
})

// ecm is for the terminal. On Claude Desktop, in an editor, on a phone or in a headless run it registers no command, says nothing
// (no toast) and its render hooks are never heard: the engine's own rows stay as they are. In a terminal session the same
// rows are drawn as ever, and a terminal session with an app attached draws for the terminal only.
for (const surface of ['desktop', 'vscode', 'mobile', null] as const) {
  test(`ecm does nothing on ${surface ?? 'a headless run'}, and as ever on the terminal`, async ($, on) => {
    engineRow(on)
    const store: Record<string, unknown> = { labels: true, bubbles: true, quote: true }
    const seen = { registered: 0, toasts: [] as string[] }
    on('command.register', () => {
      seen.registered++

      return { value: { command: 'ecm' } }
    })
    on('session.start', (_, e) => ({ cwd: e.cwd }))
    on('store.get', (_, e) => ({ value: store[e.key] }))
    on('ui.toast', (_, e) => {
      seen.toasts.push(e.text)

      return { value: undefined }
    })
    on('ui.copy', () => ({ value: { isCopied: true } }))
    read(on)
    const mounted = async (row: unknown) => {
      const ui = (await $.ui.mount(row as never)) as unknown as Mounted
      const found = {
        texts: ((await ui.findAll({ type: 'Text' })) as unknown as { text?: string }[]).map(t => String(t.text)),
        pictures: (await ui.findAll({ type: 'Image' })).length,
        buttons: (await ui.findAll({ type: 'Button' })).length,
      }
      await ui.unmount()

      return found
    }
    const rows = (on: 'terminal' | NonNullable<typeof surface>) => [
      { ...USER, surface: on, viewport: { columns: 100, rows: 40 } },
      { ...REPLY, surface: on, requestId: 'm1', viewport: { columns: 100, rows: 40 } },
      { ...codeRow('x = 1'), surface: on },
      { ...BAND, surface: on },
    ]

    // A session that starts off the terminal: no command, no state, no toast.
    await $.session.start({ cwd: '/', surface, isInteractive: surface !== null })
    expect(seen.registered).toBe(0)
    expect(seen.toasts).toEqual([])
    if (surface !== null) {
      for (const row of rows(surface)) expect(await mounted(row)).toEqual({ texts: ['engine'], pictures: 0, buttons: 0 })
    }

    // Then on the terminal (bubbles are saved on): the rows are drawn, the command is there. An app
    // that is asked for the same rows after that still gets the engine's own.
    await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
    expect(seen.registered).toBe(1)
    const drawn = await mounted(rows('terminal')[0])
    expect(drawn.texts).toContain('┌') // a bubble's corner
    expect(drawn.texts).toContain('engine')
    if (surface !== null) {
      for (const row of rows(surface)) expect(await mounted(row)).toEqual({ texts: ['engine'], pictures: 0, buttons: 0 })
    }
  })
}
