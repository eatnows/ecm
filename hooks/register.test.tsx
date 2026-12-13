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
  const found = (await ui.findAll({ type: 'Text' })).map(t => t.text)
  await ui.unmount()

  return found
}

test('labels are off until asked, then tell your text from Claude\'s', async ($, on) => {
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

  // Off by default: the engine's row alone.
  expect(await rowTexts($, USER)).toEqual(['engine'])

  expect((await run('labels on')).text).toBe('labels on')
  expect(stored).toBe(true) // kept across sessions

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
  expect(stored).toBe(false)
  expect(await rowTexts($, USER)).toEqual(['engine'])
  expect((await run('nonsense')).text).toMatch(/usage/)
})

test('labels saved by an earlier session are on at the start', async ($, on) => {
  engineRow(on)
  on('command.register', () => ({ value: { command: 'ecm' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', (_, e) => ({ value: e.key === 'labels' ? true : undefined }))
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

// The Boxes a row draws that are bubbles (a border), with the spacer beside them.
const bubbleOf = async ($: { ui: { mount: (m: never) => Promise<unknown> } }, row: unknown) => {
  const ui = (await $.ui.mount(row as never)) as {
    findAll: (q: { type: string }) => Promise<{ props: Record<string, unknown> }[]>
    unmount: () => Promise<void>
  }
  const boxes = (await ui.findAll({ type: 'Box' })).map(b => b.props)
  await ui.unmount()

  return {
    border: boxes.find(b => b.borderStyle === 'round')?.borderColor,
    side: boxes.find(b => b.justifyContent !== undefined)?.justifyContent,
    spacer: boxes.find(b => b.flexShrink === 0)?.width,
  }
}

test('bubbles: yours on the right, Claude\'s on the left, only when asked', async ($, on) => {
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
  const user = { ...USER, viewport: { columns: 100, rows: 40 } }
  const reply = (text: string, columns = 100) => ({ ...REPLY, viewport: { columns, rows: 40 }, props: { text, isFirstOfReply: true } })

  // Off by default: no bubble.
  expect((await bubbleOf($, user)).border).toBeUndefined()
  expect((await run('bubbles')).text).toMatch(/bubbles are off/)

  expect((await run('bubbles on')).text).toBe('bubbles on')
  expect(stored).toBe(true) // kept across sessions

  // Yours: cyan, pushed right, a 30% spacer on its left.
  expect(await bubbleOf($, user)).toEqual({ border: 'cyan', side: 'flex-end', spacer: '30%' })

  // Claude's: magenta, pushed left; the spacer on its right sets the width.
  // 'hi' is 2 cells + the mark (2) + padding (2) + border (2) = 8, so 100 - 8 = 92 are left over.
  expect(await bubbleOf($, reply('hi'))).toEqual({ border: 'magenta', side: 'flex-start', spacer: 92 })
  // Hangul is two cells a character: 4 + 6 = 10, so 90.
  expect((await bubbleOf($, reply('안녕'))).spacer).toBe(90)
  // The longest line counts, and a long text stops at 80% of the width: 20 left over.
  expect((await bubbleOf($, reply('short\n' + 'x'.repeat(30)))).spacer).toBe(100 - 36)
  expect((await bubbleOf($, reply('x'.repeat(500)))).spacer).toBe(20)

  // Too narrow, a summary, or a notification / other session / trigger: no bubble.
  expect((await bubbleOf($, { ...user, viewport: { columns: 30, rows: 40 } })).border).toBeUndefined()
  expect((await bubbleOf($, reply('hi', 30))).border).toBeUndefined()
  expect((await bubbleOf($, { ...reply('hi'), props: { text: 's', isFirstOfReply: true, isSummary: true } })).border).toBeUndefined()
  for (const origin of [{ kind: 'task-notification' }, { kind: 'peer' }, { kind: 'scheduled-trigger' }] as const) {
    expect((await bubbleOf($, { ...user, props: { ...USER.props, origin } })).border).toBeUndefined()
  }

  // With bubbles on, the you/claude labels step aside: a bubble already says who spoke.
  await run('labels on')
  expect(await rowTexts($, user)).toEqual(['engine'])
  expect(await rowTexts($, reply('hi'))).toEqual(['engine'])

  expect((await run('bubbles off')).text).toBe('bubbles off')
  expect(stored).toBe(false)
  expect((await bubbleOf($, user)).border).toBeUndefined()
  expect(await rowTexts($, user)).toEqual(['you    ', 'engine']) // labels are back
})

test('bubbles saved by an earlier session are on at the start', async ($, on) => {
  engineRow(on)
  on('command.register', () => ({ value: { command: 'ecm' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', (_, e) => ({ value: e.key === 'bubbles' ? true : undefined }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  expect((await bubbleOf($, { ...USER, viewport: { columns: 100, rows: 40 } })).border).toBe('cyan')
})
