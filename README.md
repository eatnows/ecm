# ecm

[한국어](README.ko.md)

`ecm` is a Claude Code plugin that changes how the terminal transcript looks and what you can do with it: chat
bubbles, copy icons, pictures drawn in the transcript, and a background behind code blocks.

Requires Claude Code 2.1.275 or later. Developed and tested on 2.1.346, on macOS.

## What it does

- **Bubbles.** What you type is a grey bubble on the right, Claude's reply an orange bubble on the left. Each has a bold
  bar on its outer edge and thin lines on the other three sides. A bubble is as wide as its text needs, and a long text
  fills the screen. On by default.
- **Quote bar.** With bubbles off, or on a terminal narrower than 40 columns, Claude's replies get the same orange bar
  down their left side, like a markdown quote.
- **Labels.** Optional `you` / `claude` words in front of each message. Off by default.
- **Copy icons.** A small copy icon (two overlapping squares) on a bubble's bottom line (or at the top right of a code block, or under a picture) appears when the pointer
  is over it, turns white under the pointer, and copies that one thing: the message's raw markdown, the code alone, or the picture as an image.
- **Code block background.** Fenced code in a reply is drawn on a grey rectangle.
- **Message as a picture.** A second icon next to a message's copy icon (a small picture icon, or `◫` where the terminal draws no pictures) draws that message as a picture (monospace text
  in a bubble shape: orange bar for Claude, grey for you) and puts it on the clipboard, to paste into a chat or a document.
- **Pictures in the transcript.** Images Claude reads with `Read`, picture paths in Claude's replies, and images you
  attach to a prompt are drawn as real pixels under the message, each with a fold button. `/ecm img <path>` pins a
  picture above the prompt.

![Your message on the right, Claude's reply on the left, each in a bubble with a bold bar; the pointer is away, so no icons show](docs/images/bubbles.png)

![With the pointer over Claude's reply: the copy and picture icons on the bubble's bottom line, at the bar, and the code block's own copy icon in its top right corner](docs/images/code-block.png)

![A markdown table that fits inside Claude's bubble](docs/images/table.png)

![A reply drawn as a picture by the second icon, to paste elsewhere](docs/images/card.png)

The images are renders of real terminal output (the text and colours of a live session, drawn with a monospace font),
not screenshots of a terminal window. Fonts and themes change how it looks.

Claude Code's own rows are not replaced. The mod draws a frame around them or adds a row next to them, so markdown,
colours and code blocks stay as Claude Code draws them.

## Install

Requires Claude Code 2.1.275 or later. Commands starting with `/` go at a Claude Code prompt; the others in a shell.

### 1. Install

```
/plugin install ecm --marketplace eatnows/ecm
```

Answer `y` to add the marketplace, then pick a scope. The same from a shell:

```sh
claude plugin install ecm --marketplace eatnows/ecm
```

Or in two steps, adding the marketplace first:

```sh
claude plugin marketplace add eatnows/ecm
claude plugin install ecm@ecm
```

The marketplace is named `ecm` too, so the plugin installs as `ecm@ecm`.

**Installed before 0.3.2?** Up to 0.3.1 the marketplace was named `eatnows-claude-mod` and the plugin showed as
`ecm@eatnows-claude-mod`. Move over once:

```sh
claude plugin uninstall ecm
claude plugin marketplace remove eatnows-claude-mod
claude plugin marketplace add eatnows/ecm
claude plugin install ecm@ecm
```

Saved settings do not follow by themselves: they are stored per marketplace name, in
`~/.claude/plugins/store/ecm_<marketplace>-<id>.json`, and uninstalling leaves the old file in place. The new install
starts from the defaults. To keep your settings, copy the old file to the new name (the id is the first 12 hex digits of
the SHA-256 of `ecm@ecm`):

```sh
cp ~/.claude/plugins/store/ecm_eatnows-claude-mod-d0fc068dd3ac.json ~/.claude/plugins/store/ecm_ecm-914ffb14a86d.json
```

(The old file's `<id>` is shown by `ls ~/.claude/plugins/store/`.)

### 2. Check

```sh
claude plugin list
```

It lists `ecm@ecm` with its version and `Status: enabled`. In a session, `/ecm` alone answers with its
usage line.

### 3. Update

```sh
claude plugin marketplace update ecm
claude plugin update ecm@ecm
```

Then restart Claude Code, or run `/reload-plugins` in a running session.

An update is recognised by the `version` in `.claude-plugin/plugin.json`: a new commit with the same version is not an
update. To confirm it worked, `claude plugin list` shows the new version, and `~/.claude/plugins/installed_plugins.json`
has the new `version` and `gitCommitSha` for `ecm@ecm`, with a folder
`~/.claude/plugins/cache/ecm/ecm/<version>`.

### 4. Uninstall

```sh
claude plugin uninstall ecm
claude plugin marketplace remove ecm   # optional: also forget the marketplace
```

`claude plugin uninstall` also removes the plugin's data directory; add `--keep-data` to keep it.

### Troubleshooting

- **`ecm is already at the latest version`**: run `claude plugin marketplace update ecm` first, then
  `claude plugin update ecm@ecm` again. If it still says so, the repository's `version` has not changed.
- **Pictures show as text only**: see [Terminals](#terminals); in Herdr they need `CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1`.
- **`/ecm` does nothing**: check `claude plugin list` shows it enabled, then run `/reload-plugins` or restart.
- **Claude Code older than 2.1.275**: update Claude Code first.

## Bubble styles

`/ecm bubbles style <name>` changes the thin lines of the bubbles; the bar is the same in all of them, and so is the width
(every character is one cell wide in JetBrains Mono and Menlo). The quote line and the code block background are not
affected.

| Style | Look |
| --- | --- |
| `solid` (default) | <img src="docs/images/bubble-solid.png" width="640" alt="the solid bubble style"> |
| `dashed` | <img src="docs/images/bubble-dashed.png" width="640" alt="the dashed bubble style"> |
| `cloud` | <img src="docs/images/bubble-cloud.png" width="640" alt="the cloud bubble style"> |
| `cloud2` | <img src="docs/images/bubble-cloud2.png" width="640" alt="the cloud2 bubble style"> |

These images are renders of the text and colours of a real session, not a screenshot, drawn with `/ecm copy icons always` so the icons on the bottom lines show. `cloud` repeats its arches along the
whole line, which is heavy on a long message.

## Commands

Everything is under `/ecm`. A command with no argument (`/ecm bubbles`, `/ecm quote`, `/ecm labels`) shows the current
setting.

![/ecm commands answering in the transcript](docs/images/commands.png)

| Command | Does |
| --- | --- |
| `/ecm bubbles on` · `off` | Bubbles for your text and Claude's. |
| `/ecm bubbles style` `solid` · `dashed` · `cloud` · `cloud2` | The look of the bubbles' thin lines (below). With no name it shows the current style. |
| `/ecm quote on` · `off` | The orange bar down Claude's replies when no bubble is drawn. |
| `/ecm labels on` · `off` | `you` / `claude` in front of messages. Not drawn on a message that has a bubble. |
| `/ecm copy icons hover` · `always` · `off` | When the icons show: on hover, dimmed all the time, or never. `/ecm copy on` is `hover`. |
| `/ecm copy glyph <character>` · `reset` | The character the copy icon is where the terminal draws no pictures (default `⿻`): one visible character, one or two cells wide. |
| `/ecm copy last` | Copy Claude's last reply. |
| `/ecm copy code [n]` | Copy a code block of the last reply that has one; no number means the last block. |
| `/ecm copy image` | Copy the last picture the mod showed, as an image (macOS). |
| `/ecm copy card` | Draw Claude's last reply as a picture and copy it (macOS). |
| `/ecm copy card user` | The same for the last message you typed. |
| `/ecm copy card rendered` / `raw` | How a card is drawn: `rendered` (default) reads the markdown, `raw` draws the text as written. Kept across sessions. |
| `/ecm img <path>` | Pin a picture above the prompt. |
| `/ecm img --open <path>` | Open an image file (absolute path) in the default app. |
| `/ecm img off` | Remove the pinned picture. `/ecm img` alone shows usage. |
| `/ecm zoom` · `zoom close` | Show the pinned (else the last) picture large in the zoom pane; close it. |
| `/ecm fold` · `unfold` | Fold or unfold every picture. |

Keys on the pinned picture's band: `f` fold, `h` hide, `c` copy. They work once the band has focus (click it, or
`ctrl+x` then `tab`). Fold buttons in the transcript are clicked.

### Copy icons

| Over | The icon sits | Copies |
| --- | --- | --- |
| Your message, Claude's reply | in a bubble, on its bottom line at the bar's end: the left for Claude, the right for you (the line gives way to the icons while the pointer is over the bubble). With no bubble (bubbles off, or a narrow window): on a row of its own just below the message, at its start | the raw text, markdown as written |
| Your message, Claude's reply, second icon (picture icon, `◫` as text) | right after the copy icon | the message drawn as a picture (see below) |
| A code block | in the top right corner of its grey band, on a row of the band's own above the code (blank until the pointer is over the block) | the code only: no fence lines, no language |
| A picture | on a row just below the picture (beside its fold line with `/ecm copy icons always`) | the picture, as an image |

A toast says what was copied, or why not. A copied image goes into Claude Code's prompt with **Ctrl+V**, not Cmd+V:
Cmd+V is the terminal pasting text, so an image does not go with it, while Ctrl+V makes Claude Code read the image
from the clipboard and attach it (`[Image #1]`). Text goes through Claude Code's own clipboard path. A bubble's icons take no row of their own;
a code block's icon sits on a blank row at the top of its band, and a picture's and a bubble-less message's on a row below, reserved whether
or not the icon shows, so nothing moves when it appears and a long code line is never covered; `/ecm copy icons off` removes them.

### Pictures

- A `Read` of an image file shows the picture under the result row.
- A path to an existing image (`/abs/chart.png`, `~/shot.jpg`) in Claude's reply shows the picture under that reply.
- An image you paste or drop into the prompt box (`[Image #1]` in your message) is shown under your message. The mod
  reads it while the prompt is submitted, so it is not drawn again after a reload or a resume.
- Every picture has a one-line fold button.
- A `zoom` button, beside the copy icon (it shows while the pointer is on the picture; `copy icons always` shows it beside the fold line,
  `off` hides both), shows the picture large in a pane of its own: the whole window where the terminal can give it, as large as the
  pane lets it be, with the name and the whole size, `Open original [o]` (the file, or a PNG of it, in the Preview app; ⌘W closes
  that), `Copy [c]` and `Close [x]`; Esc closes the pane too. Zooming another picture replaces the first. The picture in the pane is
  shrunk for the screen as any (1800 px at most); the original opens in the app. Where the pane is not drawn the picture opens in the
  Preview app at once. (Only the terminal; the Image of an element cannot take a click, so the picture itself is not the button.)

At most 3 pictures per reply or tool group, at most 20 rows tall. A picture that is not a PNG is converted to one, and one over
2 MiB is shrunk, with `sips` (1600, then 1000, then 600 px on the long side).
A picture of more than 1800 px on its long side is drawn at 1800 (a terminal may draw nothing of a larger one, whatever its bytes): the size beside it and
`/ecm copy image` stay the whole picture's.

## Settings

Settings are kept across sessions in Claude Code's store under these keys; the defaults apply when nothing is saved.

| Key | Values | Default |
| --- | --- | --- |
| `bubbles` | `true` / `false` | `true` |
| `bubbleStyle` | `solid` / `dashed` / `cloud` / `cloud2` | `solid` |
| `quote` | `true` / `false` | `true` |
| `labels` | `true` / `false` | `false` |
| `copy` | `hover` / `always` / `off` | `hover` |
| `copyGlyph` | one character | `⿻` |

The pinned picture and the fold state belong to the session and are not kept.

Three constants in `hooks/register.tsx` are not commands:

- `BAR_STYLE`: the bar's thickness. `three-quarter` (default, 75% of a cell), `full` (a whole cell) or `line` (a heavy
  line, about a tenth of a cell).
- `CODE_BG`: the code block background, `#303030`.
- `CLAUDE_COLOR` and `USER_COLOR`: `#D97757` and `#8A8A8A`.

## Terminals

Pictures need a terminal Claude Code knows can draw them: Ghostty and kitty, iTerm2 3.5+ in fullscreen rendering, or
tmux with `allow-passthrough`. Elsewhere you get a text stand-in with the file name and size, and how to open the file.

ecm is for the terminal only. On Claude Desktop, in an editor extension, on a phone or in a headless (`-p`) run it registers no
command, shows no toast and changes no row: the engine draws as it would without the mod.

**Herdr.** Herdr answers Claude Code's terminal query as `libghostty`, which Claude Code does not recognise, so pictures
show as text even though Herdr passes them through. Start Claude Code with `CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1`. To set
it for Herdr only, in `~/.zshrc`:

```sh
[ -n "$HERDR_ENV" ] && export CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1
```

A mod cannot set it: Claude Code reads it at launch, before a mod runs. Without it the mod shows one toast in Herdr.

## Charts in cards

A fenced block whose info string is `chart` is drawn as a real chart in a card (`/ecm copy card`, the ◫ icon; `rendered` mode, macOS):
bars, horizontal bars, lines or a pie, with an axis from 0, value labels, a legend and a colour for each series. Numbers only.
Ask Claude to "write the chart in this format" and copy a card of the reply:

````markdown
```chart
type: bar
title: Sales
unit: USD
Q1: 120
Q2: 90
Q3: 150
```
````

| Line | Meaning |
| --- | --- |
| `type: bar` · `hbar` · `line` · `pie` | Required. `bar` columns, `hbar` bars across, `line` points joined, `pie` shares. |
| `title: …` · `unit: …` | Optional. The title is drawn bold, with the unit after it in brackets. |
| `series: A, B` | Optional names when each row has several values (up to 4; not for `pie`). Shown as a legend. |
| `label: value` or `label: v1, v2` | One row per label (`bar` and `line` up to 12, `hbar` up to 20, `pie` up to 8). Values are plain numbers, negative allowed except in a pie. |

```chart
type: line
title: Visitors
series: 2023, 2024
Q1: 120, 150
Q2: 90, 160
Q3: 140, 130
```

A block that is not a valid chart (an unknown type, a value that is not a number, no rows, too many rows or series, a pie with a
negative value) is drawn as code, as written. `raw` mode draws every chart block as code too. The chart is drawn by the card's picture
script, not by the terminal; in a reply on screen the block stays an ordinary code block.

## Flowcharts in cards

A fenced block whose info string is `mermaid` and whose first line is `flowchart` or `graph` is drawn as boxes and arrows in a card
(`/ecm copy card`, the ◫ icon; `rendered` mode, macOS). The mermaid library is not used: ecm reads the small part of the syntax below and
draws it itself.

````markdown
```mermaid
flowchart LR
  A[Start] --> B{Ready?}
  B -->|yes| C(Go) --> D((Done))
  B -.->|no| A
```
````

| Syntax | Meaning |
| --- | --- |
| `flowchart TD` · `TB` · `LR` · `RL` · `BT` (or `graph …`) | The direction (top to bottom when left out). |
| `A[box]` · `A(rounded)` · `A{diamond}` · `A((circle))` | A node. `"quoted text"` and `<br>` are read; a long label is wrapped (up to 4 lines). |
| `-->` · `---` · `-.->` · `-.-` · `==>` · `===` | An arrow: solid, dotted or thick, with or without a head. |
| `-->\|label\|` | A label on an arrow. |
| `A --> B --> C` · `A --> B; B --> C` · `%% comment` | A chain on a line, several statements on a line, a comment. |
| `subgraph id [title]` … `end` · `subgraph title` | A frame round the nodes named in it, with its title in its top left (not nested; up to 6; not with `BT`). |

The layout is plain layers: each node sits on the layer of its longest path from a start, an arrow back (a loop) points up, and an
arrow leaves a node's middle and enters the next one's middle (so arrows into one node share the last stretch; a label of an arrow back
sits at the line's far end). Hangul labels are two cells wide as everywhere.

Anything else is drawn as code, as written: a subgraph in a subgraph, an arrow to a subgraph, a node in two subgraphs, a frame that would take in a node that is not in it (a node on a layer between the nodes of a subgraph, or a subgraph beside another that the layout interleaves), `style`, `classDef`, `click`, `direction`, `A & B`, `-- text -->`, other shapes
(`[[ ]]`, `[( )]`, `([ ])`, `{{ }}`, `>]`) and arrows (`<-->`, `--o`, `---->`), an arrow from a node to itself, other diagrams
(`gitGraph`, `sankey-beta`…), more than 24 nodes or 40 arrows, and a chart wider than the card's 80 cells (a long row of boxes in `LR`).
`raw` mode draws every `mermaid` block as code too.

## Sequence diagrams in cards

A `mermaid` block whose first line is `sequenceDiagram` is drawn as a box for each participant with a dotted life line down from it, an
arrow for each message and a box for each note, in the order written.

````markdown
```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant S as Server
  U->>S: Log in
  Note right of S: Check the password
  S-->>U: Token
```
````

| Syntax | Meaning |
| --- | --- |
| `participant A` · `participant A as Alice` · `actor A` | A participant (an actor is a rounded box); one not declared is made when first used. |
| `->>` · `-->>` | A message: solid or dotted, with a filled head. |
| `->` · `-->` · `-x` · `--x` · `-)` · `--)` | No head, a cross, an open head. `A->>A: text` is a loop beside the life line. |
| `Note over A,B: text` · `Note over A: …` · `Note left of A: …` · `Note right of A: …` | A note. |
| `loop text` · `alt text` … `else text` · `opt text` · `par text` … `and text` … `end` | A block: a frame round what is in it with its title (`loop [text]`) at its top left; the parts of an `alt` or a `par` are cut by a dotted line and have their own titles. A block may hold one more block (two deep). |
| `autonumber` · `activate A` · `deactivate A` · `<br>` · `;` · `%% comment` | `autonumber` numbers the messages (`1. text`); activate and deactivate are read and left out. |

A long text is wrapped when the diagram would be wider than the card. Anything else is drawn as code, as written: `critical`, `break`, `rect`, `box`, a block never closed, three deep, with a title of more than 50 cells or more than 12 titles in all, `title`, `create`, `destroy`, `link`, `+` or `-` after an arrow, notes over three
participants, a message with no text, more than 8 participants or 40 messages and notes, a text of more than three lines, a diagram
wider than the card.

## State diagrams in cards

A `mermaid` block whose first line is `stateDiagram` or `stateDiagram-v2` is drawn like a flowchart: a rounded box for each state, a dot
for the start and a ringed dot for the end, an arrow for each transition (same layers, same layout notes as above).

````markdown
```mermaid
stateDiagram-v2
  direction LR
  [*] --> Idle
  Idle --> Running : start
  Running --> Idle : stop
  Running --> [*]
```
````

| Syntax | Meaning |
| --- | --- |
| `direction LR` · `RL` · `TB` · `BT` | The direction (top to bottom when left out). |
| `A --> B` · `A --> B : label` | A transition, with a label. A state is made when first named. |
| `[*] --> A` · `A --> [*]` | `[*]` on the left is the start, on the right the end (one of each). |
| `state "Long name" as A` · `A : text` | A state with a text of its own (one line of text; `<br>` is read). |

Anything else is drawn as code, as written: a state with states in it (`state A { … }`), `<<fork>>`, `<<choice>>`, `<<join>>`, `--`, `note`,
`style`, `classDef`, `class`, `click`, a state's text twice, a transition from a state to itself, more than 24 states or 40 transitions,
a diagram wider than the card. Two transitions between the same two states are drawn on one line (a head at each end, the two labels
side by side).

## Class diagrams in cards

A `mermaid` block whose first line is `classDiagram` is drawn like a flowchart: a box for each class (its name, then its attributes, then
its methods, with a line between the parts) and a line for each relation, with the mark at its end.

````markdown
```mermaid
classDiagram
  class Animal {
    +String name
    +eat() void
  }
  Animal <|-- Duck : extends
  Pond o-- Duck
```
````

| Syntax | Meaning |
| --- | --- |
| `class A` · `class A { … }` · `A : +member` | A class, with its members (one with a `(` is a method, one without an attribute; up to 12, of up to 40 cells). A class is also made when a relation names it. |
| `<\|--` `--\|>` · `*--` `--*` · `o--` `--o` · `<--` `-->` · `--` | Inheritance (hollow triangle), composition (filled diamond), aggregation (hollow diamond), association (open arrow), a link. |
| `..` in place of `--` | The same, dotted (`<\|..` realization, `..>` dependency). |
| `A <\|-- B : label` | A label on a relation. A relation has spaces round it. |
| `A "1" --> "*" B` · `"0..1"` · `"1..*"` | A number at an end of a relation (up to 8 cells): a small text beside the line, at its class. |
| `direction LR` · `RL` · `TB` · `BT` | The direction (top to bottom when left out). |

The class written first is above the one written second, as in mermaid, whatever the marks.

Anything else is drawn as code, as written: a generic (`~T~`), an annotation (`<<interface>>`), `namespace`, `note`, `link`, `click`,
`callback`, `style`, `classDef`, `cssClass`, `:::`, other relations (`()--`), a relation
from a class to itself, more than 24 classes or 40 relations, a diagram wider than the card.

## Pie charts in cards

A `mermaid` block whose first line is `pie` (optionally with `showData` and `title …`) is drawn as the pie of a `chart` block.

````markdown
```mermaid
pie showData title Pets
  "Dogs" : 386
  "Cats" : 85.5
```
````

A slice is a quoted label, a colon and a number (not negative, up to 12 digits, not all zero); up to 8 slices; the title may be on its
own line (`title …`). The value is always written beside the label, with the percentage, with or without `showData`. Anything else is
drawn as code, as written: a label without quotes, a value that is not a number, `accTitle` and `accDescr`, more than 8 slices.

## XY charts in cards

A `mermaid` block whose first line is `xychart-beta` (or `xychart`) is drawn as the bar or line chart of a `chart` block.

````markdown
```mermaid
xychart-beta
  title "Sales"
  x-axis [jan, feb, "mar 24"]
  y-axis "Revenue" 4000 --> 11000
  bar [5000, 6000, 7500]
```
````

| Syntax | Meaning |
| --- | --- |
| `title "text"` | The title. |
| `x-axis [a, b, "c d"]` | The labels (up to 12, 20 across); a title before the list is not drawn. |
| `y-axis "unit" 0 --> 100` | The unit, shown with the title, and the axis wanted (widened to whole steps; the values must lie inside it). Both may be left out: then the axis starts at 0 as in a `chart` block. |
| `bar [..]` · `line [..]` | A series: a number for each label. More than one of the same kind are drawn together (up to 4). |
| `xychart-beta horizontal` | Bars across. |

Anything else is drawn as code, as written: bars and lines together, a horizontal line, an x axis of numbers (`x-axis 1 --> 10`) or none,
a count of values that is not the labels', a value that is not a number, `accTitle`, `accDescr`, `config`.

## Entity diagrams in cards

A `mermaid` block whose first line is `erDiagram` is drawn like a class diagram: a box for each entity (its name, then its attributes in
columns) and a line for each relation, with a mark at each end for how many.

````markdown
```mermaid
erDiagram
  CUSTOMER ||--o{ ORDER : places
  CUSTOMER {
    string name PK
    string email UK "the login"
  }
```
````

| Syntax | Meaning |
| --- | --- |
| `A ||--o{ B : label` | A relation (spaces round it; a label of a word or `"words"`). `--` a line, `..` a dotted one. |
| `\|\|` · `\|o` `o\|` · `}\|` `\|{` · `}o` `o{` | The ends: exactly one, zero or one, one or more, zero or more (a bar, a circle, a crow's foot). |
| `A { type name PK "comment" }` | An entity with attributes (up to 12, of up to 40 cells): a type, a name, keys `PK` `FK` `UK`, a quoted comment. An entity is also made when a relation names it. |
| `direction LR` · `RL` · `TB` · `BT` | The direction (top to bottom when left out). |

The entity written first is above the one written second. Anything else is drawn as code, as written: an alias (`p[Person]`), a name in
quotes, words (`one or more`) in place of marks, a relation with no label, `style`, `classDef`, `class`, any other key, a relation of an
entity to itself, more than 24 entities or 40 relations, a diagram wider than the card.

## Gantt charts in cards

A `mermaid` block whose first line is `gantt` is drawn as a bar for each task on a time line, the dates along the top.

````markdown
```mermaid
gantt
  title Plan
  dateFormat YYYY-MM-DD
  section Build
  Design :done, d1, 2024-01-01, 10d
  Code   :crit, c1, after d1, 3w
  Test   :2024-01-20, 2024-02-05
```
````

| Syntax | Meaning |
| --- | --- |
| `dateFormat YYYY-MM-DD` | The only date format (needed before the tasks). `axisFormat` is read and left out: the dates are drawn as `YY-MM-DD`. |
| `title …` · `section …` | The title; a section's name over its tasks (its tasks share a colour). |
| `name : [done\|active\|crit,] [id,] start, end` | A task: a bar from `start` to `end`, a date or a length (`10d`, `2w`; whole days). The day a task ends on is not in it. Tags colour the bar: done grey, active blue, crit red. |
| `after id` · no start | The start: where the task `id` (written before) ends; with no start, where the task before it ends. |

Anything else is drawn as code, as written: another date format, `excludes`, `includes`, `tickInterval`, `weekday`, `todayMarker`,
`click`, `milestone`, `until`, `after` several tasks, a length in hours, minutes or months, a first task with no start, a task that ends
before it starts, an `after` a task not yet written, more than 30 tasks, 8 sections or 3660 days.

## Mind maps in cards

A `mermaid` block whose first line is `mindmap` is drawn as a tree from left to right: the root at the left, a box for each node, a line
from a node to each of its children, each branch (a node of the root) in a colour of its own. The tree is read from the indentation.

````markdown
```mermaid
mindmap
  root((Plan))
    Ideas
      A quick one
    Work[Tasks]
      Write<br/>it up
```
````

| Syntax | Meaning |
| --- | --- |
| The first line under `mindmap` | The root; the nodes indented more are its descendants (up to 5 levels, 40 nodes). |
| `text` · `id[text]` · `id(text)` · `id((text))` | A node: rounded, square, rounded, a circle. `<br>` is a line break; a long text is wrapped (up to 3 lines). |

Anything else is drawn as code, as written: a second root, `::icon(…)`, `:::class`, the other shapes (`))bang((`, `)cloud(`, `{{hexagon}}`),
markdown strings, a map wider than the card (wide levels of text are wrapped first).

## User journeys in cards

A `mermaid` block whose first line is `journey` is drawn as a row for each task: its name, a bar as long as its score (1 to 5, coloured red,
orange, yellow, green, blue), the score and who is in it, a section's name over its tasks.

````markdown
```mermaid
journey
  title My day
  section Go to work
    Make tea: 5: Me
    Do work: 1: Me, Cat
```
````

| Syntax | Meaning |
| --- | --- |
| `title …` · `section …` | The title; a section's name over its tasks. |
| `name: score: people` | A task: a score of 1 to 5; the people (comma separated) may be left out. |

Anything else is drawn as code, as written: a score that is not 1 to 5, a task with no score, `accTitle` and the like, more than 30 tasks
or 8 sections.

## Timelines in cards

A `mermaid` block whose first line is `timeline` is drawn down the card: a line with a dot for each period (its name at the left) and the
events of the period at the right; a section's name over its periods, in the colour of their dots.

````markdown
```mermaid
timeline
  title Social media
  section Early
    2002 : LinkedIn
    2004 : Facebook : Google
         : Gmail
```
````

| Syntax | Meaning |
| --- | --- |
| `title …` · `section …` | The title; a section's name over its periods. |
| `period : event : event` | A period and its events (up to 6; `<br>` is a line break, a long event is wrapped, up to 3 lines). |
| `: event` | More events for the period above. |

Anything else is drawn as code, as written: a period with no event, a line with no colon, more than 20 periods or 6 sections.

## Quadrant charts in cards

A `mermaid` block whose first line is `quadrantChart` is drawn as a square with a cross in it, the names of the quadrants in their tops,
the names of the axes at its sides and a dot with its name for each point.

````markdown
```mermaid
quadrantChart
  title Campaigns
  x-axis Low reach --> High reach
  y-axis Low engagement --> High engagement
  quadrant-1 Expand
  quadrant-2 Promote
  quadrant-3 Re-evaluate
  quadrant-4 Improve
  Campaign A: [0.3, 0.6]
```
````

| Syntax | Meaning |
| --- | --- |
| `title …` | The title. |
| `x-axis Low --> High` · `y-axis Low --> High` | The names of the axes' ends (the left or low end alone is allowed). |
| `quadrant-1` … `quadrant-4` | The names: 1 top right, 2 top left, 3 bottom left, 4 bottom right. |
| `name: [x, y]` | A point, each from 0 to 1 (up to 20). A name that would run into another goes to the other side of its dot, or a line up or down. |

Anything else is drawn as code, as written: a point out of 0 to 1, a style (`:::class`, `radius:`, `color:`), `classDef`, `config`, more
than 20 points, a quadrant or an axis named twice.

## Known limits

- The bar's ends and the thin lines: the 75% bar has no half-height block to end on at the middle of a row, where the
  lines run. So the bar runs between the top and bottom lines and the lines pass over its column, which leaves half a
  row between the bar's end and the line.
- The code block background is one fixed dark grey (`#303030`): a plugin cannot read the terminal's theme. It is made for
  dark themes; on a light theme the code's dark text is hard to read on it, so change `CODE_BG` there.
- A bubble's width is counted from the text: wide characters and emoji as two cells, a table from its columns, code
  with tabs as eight cells. A case the count misjudges can wrap inside its frame.
- A reply whose table is too wide for a bubble (wider than the terminal less eight cells) gets no bubble: the engine draws the
  table with the whole width, and the quote line marks the reply instead. Inside a bubble such a table would wrap and break.
- Not framed: slash command lines, notifications, other sessions' messages, summaries, and blocks with no text.
- A bubble adds two rows to a message's height (its top and bottom lines); the copy icons sit on the bottom line and add none.
- A code block inside a list or a quote has no icon of its own; use `/ecm copy code n`.
- A message card is drawn on macOS only (`osascript -l JavaScript` with AppKit, nothing to install), from the message's text, so it is
  not the screen. `rendered` (the default) reads bold, italic, inline code, headings, lists, quotes and link text, and draws a table as a grid
  (rules, a bold header, the alignment of its dash line; a table wider than the card has its widest columns cut and their cells
  wrapped). Text diagrams are drawn on the grid too: box drawing characters (`┌─┐│├┼`, rounded `╭╮`, double `═║`,
  heavy `┏━┓`; dashed ones are drawn solid), block elements (`█▀▄▌░▒▓` and the quadrants) and the solid triangles `▶◀▲▼` are lines
  and shapes cut to the cell, so boxes, trees and flow charts join without gaps whatever the font; other arrows (`→ ⇒`) and symbols
  stay font glyphs, and `raw` leaves all of it to the font. A `chart` block is drawn as a chart (see Charts in cards); value labels that do not fit are left out. Strikethrough, checkboxes, images, horizontal rules, HTML, a table inside a quote and anything else it does not understand
  stay as written, and a code block loses only its fence lines and gets the code background.
  `raw` draws every character as written. Lines wrap at 80 cells, and a card is cut at 200 lines with a note in the toast.
  The message stays on this machine: it is in a temporary folder while the picture is drawn, and the folder is removed after.
- Copying an image, and converting non-PNG pictures, need macOS (`osascript`, `sips`). Without `sips` only PNGs under
  2 MiB are shown. Copying happens on the machine Claude Code runs on, so over SSH it is not your clipboard.
- The two icons are small pictures (32x32, grey, white under the pointer), drawn only where the terminal draws pictures (see
  Terminals). Elsewhere they are the text glyphs `⿻` (two cells wide, from a fallback font in most terminal fonts) and `◫`,
  with one blank after each; change the first with `/ecm copy glyph`. The terminal draws a bar left of a picture button under
  the pointer; the icons hide its column so it does not show.
- Hover needs the terminal to report mouse movement. It was tested with simulated movement, not a real mouse through
  Herdr. If no icon appears, use `/ecm copy icons always` or the copy commands.
- Pictures Claude read show `[image]` without a file name after a reload, until the next `Read`.

## Develop

```sh
claude plugin validate .
claude plugin test .
tsc -p .                # after one load, so the engine has written .claude-plugin/types/
claude --plugin-dir .   # try it without installing
```

- `hooks/register.tsx`: the whole mod.
- `hooks/register.test.tsx`: tests for `claude plugin test`.
- `types/index.d.ts`: the type contract for the plugin's session state.
- `.claude-plugin/`: `plugin.json` and `marketplace.json`.

## License

[MIT](LICENSE)
