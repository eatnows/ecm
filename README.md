# ecm — eatnows' Claude Code mods

[한국어](README.ko.md)

A collection of mods for the Claude Code terminal, installed as one plugin named `ecm`.
Currently it holds five features: [picture display](#pictures-img), [you/claude labels](#labels-ecm-labels),
[a quote line](#quote-line-ecm-quote) down Claude's replies, [chat bubbles](#bubbles-ecm-bubbles) and
[copy icons](#copy-ecm-copy). More will be added.

## Install

At the prompt of a Claude Code session:

```
/plugin install ecm --marketplace eatnows/eatnows-claude-mod
```

Answer `y` to add the marketplace, then pick a scope. From a shell:

```
claude plugin install ecm --marketplace eatnows/eatnows-claude-mod
```

The mod is active in that session at once, and in every session you start after.

Requires Claude Code 2.1.275 or later (one-line install); developed and tested on 2.1.346.

## Pictures (`/ecm img`)

The desktop app shows the pictures in a conversation; the terminal does not. This feature draws them
as real pixels, right in the transcript, in terminals that can (Ghostty, kitty):

- **Images Claude reads** (the `Read` tool on a png/jpg/gif/webp) appear under the result row.
- **Pictures you attach to a prompt** (pasted, or a path dropped into the prompt box: the `[Image #1]` in your message) appear under
  your message, with the same fold button and copy icon. They are read when you send the prompt, so they are not redrawn
  after a reload or a resume (the row shows its `[Image #1]` text, as before).
- **Picture paths in Claude's replies** (`/abs/chart.png`, `~/shot.jpg`) appear under that reply,
  when the file exists.
- **`/ecm img <path>`** pins a picture above the prompt.
- Every picture has a one-line **fold** button (`▾ name 800x400 — fold` / `▸ name 800x400 — expand`).

The rows Claude Code draws stay as they are; the mod only adds the picture. Where a picture cannot
be drawn, its text stand-in says how to open the file (`/ecm img --open <path>`).

### Requirements

- A terminal that draws pictures: Ghostty or kitty (iTerm2 3.5+ in fullscreen rendering, or tmux with
  `allow-passthrough`, per Claude Code's own `Image` support). Elsewhere you get the text stand-in.
- macOS for converting non-PNG pictures (jpg, gif, webp, heic) and for `/ecm img --open`: both use the
  built-in `sips` and `open`. A PNG up to 2 MiB needs neither.
- **Inside Herdr, start Claude Code with `CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1`** (below).

### Use

| You do | You get |
| --- | --- |
| Ask Claude to read an image file | the picture under the `Read` result (or under the folded "Read n files" line) |
| Claude writes a picture's path in a reply | the picture under that reply |
| `/ecm img ~/Pictures/a.png` | the picture above the prompt; `/ecm img off` or the `Hide picture` button closes it |
| Press a picture's fold line | the picture folds to that one line; press again to unfold |
| `/ecm fold` · `/ecm unfold` | fold or unfold every picture, no click needed |
| `f` · `h` on the picture band (`/ecm img`) | fold / hide it: focus the band first (click it, or `ctrl+x` then `tab`) |
| `/ecm img --open /abs/a.png` | opens the file in your default app (Preview) |

Pictures are open by default. Fold state is kept in the session and survives a mod reload.

### Herdr

In Herdr the terminal answers Claude Code as `libghostty`, which Claude Code does not recognise as a
picture-capable terminal, so you only see the text stand-in even though Herdr passes the pictures
through. Claude Code has a switch for this; set it for Herdr only:

```sh
# ~/.zshrc
[ -n "$HERDR_ENV" ] && export CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1
```

or per run: `CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1 claude`. A mod cannot set this for you: the variable is
read when Claude Code starts, before a mod runs (`$.env.set` from a mod is too late, and the plugin
manifest has no `env` field). Without it, the mod shows one toast in Herdr saying so.

### Known limits

- The terminal draws pictures from bytes of at most 2 MiB each; larger ones are shrunk (1600, 1000,
  then 600 px on the long side) with `sips`. Without `sips` (not macOS), only PNGs that fit are shown.
- At most 3 pictures per reply or tool group, at most 20 rows tall, as wide as the terminal.
- Fold lines in the transcript are buttons you click, and they have no hotkey: a hotkey only works in the
  band or a pane, which hold the focus, not in a transcript row. Where a click does not reach Claude Code
  (clicks inside Herdr were not confirmed with a real mouse), use `/ecm fold` and `/ecm unfold`, which fold
  every picture at once.
- A picture Claude read is matched to its file name through the `Read` call; after a mod reload the
  stand-in text may show `[image]` without a name until the next Read.
- Claude Code reads the terminal's identity at launch; a terminal Claude Code does not recognise needs the
  same variable as Herdr.

## Labels (`/ecm labels`)

Tells what you typed from what Claude wrote. With labels on, your own prompts get a grey `you` in front and
Claude's replies an orange `claude`; the rows themselves are drawn as before, text and all.

```
you    ❯ Read shot.png
claude ⏺ It is a screenshot of …
```

- `/ecm labels on` · `/ecm labels off` · `/ecm labels` (shows the state). **Off by default**: installing the mod
  for its pictures should not change how every message looks. The choice is kept across sessions.
- Only prompts you typed are labelled; notifications, messages from other sessions and scheduled triggers are
  left alone. A reply's first block carries the word, its later blocks are indented the same.
- The label sits beside the row, so the row's own background colour (your prompt's grey) does not reach under it.
  Colours and words are fixed for now.

## Colours and the bar: one design language

Claude's text is **Claude's signature orange** (`#D97757`) and yours is a **neutral grey** (`#8A8A8A`), both picked to
read on a dark and a light terminal. Claude's text is also marked by a bold bar, `▊` (three quarters of a cell thick, drawn by the
terminal itself, no font involved); your bubble has the same bar. The labels, the quote line and the bubbles all use these same two colours and the
same bar, so they read as one design.

## Quote line (`/ecm quote`)

An orange `▊` bar down the left of every reply from Claude, like a markdown quote (`>`), so you can tell its text
from yours at a glance. It follows the reply's whole height, whatever the reply holds (lists, code blocks, wrapped
lines); the text sits two cells to its right and the engine's row is drawn as before.

- `/ecm quote on` · `/ecm quote off` · `/ecm quote` (shows the state). **On by default**, and the choice is kept
  across sessions.
- Only Claude's reply text is lined: not what you typed, tool calls and results, pictures or summaries.
- Bubbles are on by default, and a bubble's left edge is the same bar, so by default there is no separate line. The line
  appears when you turn bubbles off (`/ecm bubbles off`), or on a terminal narrower than 40 columns, where no bubble is
  drawn. With labels on you get the line, then `claude` and the reply. The copy icon sits under the line's end, aligned
  with the text.

## Bubbles (`/ecm bubbles`)

Your text on the right, Claude's on the left, like a chat app. The rows themselves are drawn by Claude Code as before
and put inside a plain rectangle, so markdown, colours and code blocks stay (including the `❯` Claude Code puts before a
line you typed).

- **Claude's:** orange. The left edge is the bold `▊` bar (the same bar as the quote line); the top, bottom and right
  are thin lines.
- **Yours:** grey. The right edge is the same bold bar (`▎`, swapped colours); the top, bottom and left are thin lines.
- **No line on the bar's side:** the bar stands where that line would be, the whole height (top and bottom rows
  included), so the two never double up.

```
──────────────┐        ┌───────────────
▊ ⏺ Claude's    │        │ ❯ your         ▎
▊   reply       │        │   message      ▎
──────────────┘        └───────────────
```

- `/ecm bubbles on` · `/ecm bubbles off` · `/ecm bubbles` (shows the state). **On by default**: a new install looks like a
  chat, and `/ecm bubbles off` turns it off. The choice is kept across sessions, and a saved choice (on or off) is what
  you start with, so turning them off sticks.
- A bubble is as wide as its text needs: a short message is a small bubble, yours on the right and Claude's on the left; a
  long one fills the screen (the whole width less one cell of margin) and wraps inside that. Both follow a resize.
- With a bubble drawn, the `you`/`claude` labels step aside (the side and the colour already say who spoke) and the quote
  line is not drawn (the bar is Claude's bubble's left edge). On a terminal narrower than 40 columns no bubble is drawn,
  so the quote line and, if you turned them on, the labels are shown instead.
- Only prompts you typed and Claude's replies with text in them are framed. Slash commands (`/ecm`, `/plugin install`), a
  block with no text, notifications, messages from other sessions, summaries and pictures are drawn as before (pictures stay under the reply, outside the frame).
- Narrower than 40 columns, bubbles are not drawn.

How it is drawn, and the limits: the rectangle is three rows laid out in normal flow around Claude Code's own row: a
top line, the row between a bar and a thin line, a bottom line. There are no pieces placed by offset (`absolute`),
because the terminal misplaces those when a message is only partly on screen: a long reply scrolled past the top or
bottom of the transcript got its top edge drawn at the top of the screen and its bars run on past its bottom edge.
Flow children are cut by the terminal along with the row they belong to, so a scrolled bubble shows exactly the part
that is on screen. The bar and the thin far-side line are one-cell-wide columns that stretch to the row's height; the
thin top and bottom lines stretch to its width; nothing is measured. All of it is box-drawing and block characters,
which the terminal draws itself, so no font is involved.

**The bar's thickness** is 75% of a cell by default: the left 6/8 block `▊`. Claude's bar is `▊`; the right-hand bar
of your bubble would be the right 6/8 of a cell, which no character is, so it is the left 2/8 block `▎` drawn with its
colours swapped (`inverse`): its shape takes the terminal's own background and the rest of the cell takes the bar's
colour, which works on any theme. The bar is the same thickness all the way: it runs on the rows between the thin top and bottom lines, and those two
lines run across the bar's column, over its ends. (A block that stops at the middle of a row, where a thin line runs,
has to be a half block, and no half block is 75% wide: the whole-cell `▄`/`▀` caps the bar had made its ends thicker
than its body. `full` and `line` keep their caps, which are as thick as their bodies.)
The `BAR_STYLE` constant in `hooks/register.tsx` picks the thickness: `'three-quarter'` (default, `▊`/`▎`), `'full'` (a
whole cell, `█`) or `'line'` (the heavy line `┃` with its corners `┎ ┖ ┒ ┚`, about a tenth of a cell). The quote line uses the
same bar.

Claude Code draws its reply and prompt rows at full width, so a bubble's width is set by a spacer beside it, *estimated*
from the text (wide characters such as Hangul count as two cells); a markdown table or an emoji the estimate misjudges
may wrap inside its frame. A bubble has no fill colour or tail. A table or a fenced code block gets the width the engine draws it at (counted from its
columns / lines, a tab as eight cells, emoji and full-width letters as two), so it is never wrapped inside its frame. The frame's rows add two to a message's height, and the blank
row Claude Code puts above a message is cancelled with a negative margin.

## Code blocks

A fenced block of a reply is drawn on a neutral grey background (`#595959`, the `CODE_BG` constant in `hooks/register.tsx`),
one rectangle as wide as the block whatever its lines hold, with or without a bubble. A plugin cannot read the terminal's
theme, so the grey is a middle one that reads under light and dark text; Claude Code itself draws no background behind
code, only syntax colours. Each block has its own copy icon below it (see Copy), which copies the code alone.

## Copy (`/ecm copy`)

Copy a message, a code block or a picture without selecting anything. Move the pointer over it and a small
dim `⧉` icon appears; press it. The icon is a lone glyph: where it sits tells what it copies.

| Over | Icon | Puts on the clipboard |
| --- | --- | --- |
| your message / Claude's reply | `⧉` on the row just below it, two cells in from its left (from its right corner for your bubble) | the raw text, markdown as written |
| a code block of a reply | `⧉` on the row just below the block | the code only: no fence lines, no language |
| a picture | `⧉` beside its fold line | the picture, as an image (PNG) |

A toast says `copied …` or why it could not. Unlike dragging with the terminal's own selection, this copies the
original text: no line breaks from wrapping, no bubble border, no `❯`/`⏺` marks.

- `/ecm copy icons hover|always|off`: show the icon on hover (default), dimmed all the time, or not at all.
  Kept across sessions. The icon sits on a row of its own below what it copies, so it never covers a border or
  text; that row is kept empty whether or not the icon shows, so nothing moves when it appears (it does make the
  gap under each message one line taller; `off` takes the row away too).
- Where the pointer cannot hover (or you prefer the keyboard):
  `/ecm copy last` (the last reply), `/ecm copy code [n]` (a code block of the last reply that has one; no
  number is the last block), `/ecm copy image` (the last picture).
- Text goes through Claude Code's own clipboard path (`pbcopy`, or OSC 52 in a terminal that has it). Copying an
  image needs macOS: it writes the PNG to a temp file, hands it to `osascript` as `«class PNGf»` and deletes the
  file. It copies on the machine Claude Code runs on, so over SSH it is not your own clipboard.
- The icon is `⧉` (U+29C9). It is in neither JetBrains Mono (Ghostty's default font) nor Menlo, so the terminal
  draws it from a fallback font (Apple Symbols, STIX) whose glyph can be much wider than one cell: it ran into its
  neighbour and, under the pointer, where the terminal inverts the icon's block, it was cut off. So the icon has
  room: one space before it and three after, a five-cell block, and what spills to the right lands on an inverted
  space. Nothing else is on the icon's row. (Padding must be real spaces: U+FE0E/U+FE0F leave the width at one cell,
  and U+200A/U+2009 count as a whole cell each.)
- **If the glyph still runs into something, change it:** `/ecm copy glyph <one character>`, for example
  `/ecm copy glyph ⿻` (a two-cell glyph from a CJK font; it gets one space on each side), `◫` or `⌘` (JetBrains Mono
  draws those itself), or `/ecm copy glyph reset` for `⧉`. One visible character, one or two cells wide; it is kept
  across sessions. `/ecm copy glyph` alone shows the current one.
- Limits: a code block inside a list or a quote is not a separate piece for the mod, so it has no icon of its own
  (use `/ecm copy code n`). Hover needs the terminal to report mouse movement to Claude Code; with a
  real mouse through Herdr it was not tested (only simulated movement), so if no icon appears use
  `/ecm copy icons always` or the commands.

## Develop

```sh
claude plugin validate .
claude plugin test .
tsc -p .        # after one load, so the engine has written .claude-plugin/types/
claude --plugin-dir .   # try it without installing
```

## License

[MIT](LICENSE)
