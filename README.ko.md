# ecm

[English](README.md)

`ecm` 은 Claude Code 터미널 대화창의 모양과 쓰임을 바꾸는 플러그인입니다: 채팅 말풍선, 복사 아이콘, 대화창 안에 그려지는 그림,
코드블록 배경.

Claude Code 2.1.275 이상이 필요합니다. 2.1.346 의 macOS 에서 개발·시험했습니다. (영어 README 가 정본입니다.)

## 하는 일

- **말풍선.** 내가 입력한 글은 오른쪽의 회색 말풍선, Claude 답변은 왼쪽의 주황 말풍선입니다. 바깥쪽 변에는 굵은 막대가,
  나머지 세 변에는 얇은 선이 있습니다. 말풍선은 글이 필요한 만큼만 넓어지고, 긴 글은 화면을 가득 채웁니다. 기본으로 켜져 있습니다.
- **인용 막대.** 말풍선을 끄거나 터미널이 40열보다 좁으면 Claude 답변 왼쪽에 같은 주황 막대가 마크다운 인용문처럼 그어집니다.
- **라벨.** 메시지 앞에 붙는 `you` / `claude` 글자입니다. 선택 사항이며 기본은 꺼져 있습니다.
- **복사 아이콘.** 말풍선의 아랫변(또는 코드블록의 오른쪽 위, 그림 아래)에 작은 복사 아이콘(겹친 두 사각형)이 포인터를 올리면 나타나고 포인터 아래에서는 흰색이 되며, 그 하나만 복사합니다: 메시지의 마크다운 원문,
  코드만, 또는 그림(이미지).
- **코드블록 배경.** 답변의 펜스 코드를 회색 직사각형 위에 그립니다.
- **메시지를 그림으로.** 메시지의 복사 아이콘 옆 두 번째 아이콘(작은 그림 아이콘, 터미널이 그림을 못 그리면 `◫`)이 그 메시지를 그림(말풍선 모양의 등폭 글자: Claude 는 주황 막대, 내 글은 회색)으로 그려
  클립보드에 넣어 줍니다. 채팅이나 문서에 붙여넣을 수 있습니다.
- **대화창 안의 그림.** Claude 가 `Read` 로 읽은 이미지, 답변 속 그림 경로, 프롬프트에 첨부한 이미지를 메시지 아래에 실제 픽셀로 그리며
  각각 접기 버튼이 있습니다. `/ecm img <경로>` 는 프롬프트 위에 그림을 고정합니다.

![내 메시지는 오른쪽, Claude 답변은 왼쪽의 말풍선, 굵은 막대: 포인터가 멀어서 아이콘은 안 보임](docs/images/bubbles.png)

![포인터를 Claude 답변에 올린 모습: 말풍선 아랫변 막대 쪽의 복사·그림 아이콘, 코드블록 오른쪽 위의 코드블록 복사 아이콘](docs/images/code-block.png)

![Claude 말풍선 안에 맞는 마크다운 표](docs/images/table.png)

![두 번째 아이콘으로 그림이 된 답변: 다른 곳에 붙여넣기용](docs/images/card.png)

이 이미지는 실제 터미널 출력(실행 중인 세션의 글자와 색)을 등폭 글꼴로 다시 그린 것이며, 터미널 창의 스크린샷이 아닙니다. 글꼴과 테마에 따라 모양이 다를 수 있습니다.

Claude Code 가 그리는 줄을 대체하지 않습니다. 그 줄을 틀로 감싸거나 옆에 줄을 덧붙이므로 마크다운, 색, 코드블록은 Claude Code 가 그리는 그대로입니다.

## 설치

Claude Code 2.1.275 이상이 필요합니다. `/` 로 시작하는 명령은 Claude Code 프롬프트에, 나머지는 셸에 입력합니다.

### 1. 설치

```
/plugin install ecm --marketplace eatnows/ecm
```

마켓플레이스 추가를 묻으면 `y` 로 답하고 범위를 고릅니다. 셸에서는 같은 명령입니다:

```sh
claude plugin install ecm --marketplace eatnows/ecm
```

마켓플레이스를 먼저 추가하는 두 단계로도 할 수 있습니다:

```sh
claude plugin marketplace add eatnows/ecm
claude plugin install ecm@ecm
```

마켓플레이스 이름도 `ecm` 이라 플러그인은 `ecm@ecm` 으로 설치됩니다.

**0.3.2 이전에 설치했나요?** 0.3.1 까지는 마켓플레이스 이름이 `eatnows-claude-mod` 였고 플러그인이 `ecm@eatnows-claude-mod` 로 보였습니다. 한 번만 옮기면 됩니다:

```sh
claude plugin uninstall ecm
claude plugin marketplace remove eatnows-claude-mod
claude plugin marketplace add eatnows/ecm
claude plugin install ecm@ecm
```

저장해 둔 설정은 저절로 따라오지 않습니다. 설정은 마켓플레이스 이름별로 `~/.claude/plugins/store/ecm_<마켓플레이스>-<id>.json` 에 저장되고, 삭제해도 옛 파일은 그대로 남으며,
새 설치는 기본값에서 시작합니다. 설정을 유지하려면 옛 파일을 새 이름으로 복사하세요(id 는 `ecm@ecm` 의 SHA-256 앞 16진수 12자리입니다):

```sh
cp ~/.claude/plugins/store/ecm_eatnows-claude-mod-d0fc068dd3ac.json ~/.claude/plugins/store/ecm_ecm-914ffb14a86d.json
```

(옛 파일의 `<id>` 는 `ls ~/.claude/plugins/store/` 로 보입니다.)

### 2. 확인

```sh
claude plugin list
```

`ecm@ecm` 가 버전과 `Status: enabled` 로 나옵니다. 세션에서 `/ecm` 만 입력하면 사용법 한 줄로 답합니다.

### 3. 업데이트

```sh
claude plugin marketplace update ecm
claude plugin update ecm@ecm
```

그다음 Claude Code 를 다시 시작하거나, 실행 중인 세션에서 `/reload-plugins` 를 실행합니다.

업데이트는 `.claude-plugin/plugin.json` 의 `version` 으로 인식합니다: 버전이 같은 새 커밋은 업데이트로 보지 않습니다. 잘 됐는지는 `claude plugin list` 에
새 버전이 나오는지, `~/.claude/plugins/installed_plugins.json` 의 `ecm@ecm` 에 새 `version` 과 `gitCommitSha` 가 기록되고
`~/.claude/plugins/cache/ecm/ecm/<버전>` 폴더가 생겼는지로 확인합니다.

### 4. 삭제

```sh
claude plugin uninstall ecm
claude plugin marketplace remove ecm   # 선택: 마켓플레이스 등록도 지움
```

`claude plugin uninstall` 은 플러그인의 데이터 폴더도 지웁니다. 남기려면 `--keep-data` 를 붙이세요.

### 문제 해결

- **`ecm is already at the latest version`**: 먼저 `claude plugin marketplace update ecm` 를 실행하고 `claude plugin update ecm@ecm` 를
  다시 실행하세요. 그래도 같은 말이 나오면 저장소의 `version` 이 바뀌지 않은 것입니다.
- **그림이 글자로만 보임**: [터미널](#터미널) 절을 보세요. Herdr 에서는 `CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1` 이 필요합니다.
- **`/ecm` 이 반응 없음**: `claude plugin list` 에서 enabled 인지 확인하고 `/reload-plugins` 를 실행하거나 다시 시작하세요.
- **Claude Code 가 2.1.275 보다 낮음**: Claude Code 를 먼저 업데이트하세요.

## 말풍선 스타일

`/ecm bubbles style <이름>` 은 말풍선의 얇은 선 모양을 바꿉니다. 막대는 모든 스타일에서 같고 폭도 같습니다(모든 문자가 JetBrains Mono 와 Menlo 에서 한 칸 폭).
인용선과 코드블록 배경에는 영향이 없습니다.

| 스타일 | 모양 |
| --- | --- |
| `solid`(기본) | <img src="docs/images/bubble-solid.png" width="640" alt="the solid bubble style"> |
| `dashed` | <img src="docs/images/bubble-dashed.png" width="640" alt="the dashed bubble style"> |
| `cloud` | <img src="docs/images/bubble-cloud.png" width="640" alt="the cloud bubble style"> |
| `cloud2` | <img src="docs/images/bubble-cloud2.png" width="640" alt="the cloud2 bubble style"> |

이 이미지들은 실제 세션의 글자와 색을 다시 그린 것이며 스크린샷이 아닙니다. 아랫변의 아이콘이 보이도록 `/ecm copy icons always` 로 그렸습니다. `cloud` 는 아치가 선 전체에 반복되어 긴 메시지에서 무겁습니다.

## 명령

모두 `/ecm` 아래에 있습니다. 인자 없이 쓰면(`/ecm bubbles`, `/ecm quote`, `/ecm labels`) 현재 설정을 보여 줍니다.

![대화창에 답하는 /ecm 명령](docs/images/commands.png)

| 명령 | 동작 |
| --- | --- |
| `/ecm bubbles on` · `off` | 내 글과 Claude 글의 말풍선. |
| `/ecm bubbles style` `solid` · `dashed` · `cloud` · `cloud2` | 말풍선 얇은 선의 모양(아래). 이름 없이 쓰면 현재 스타일을 보여 줍니다. |
| `/ecm quote on` · `off` | 말풍선이 없을 때 Claude 답변 왼쪽의 주황 막대. |
| `/ecm labels on` · `off` | 메시지 앞의 `you` / `claude`. 말풍선이 있는 메시지에는 그리지 않습니다. |
| `/ecm copy icons hover` · `always` · `off` | 아이콘이 보이는 때: 호버할 때, 항상 흐리게, 또는 안 보임. `/ecm copy on` 은 `hover` 입니다. |
| `/ecm copy glyph <문자>` · `reset` | 터미널이 그림을 못 그릴 때 복사 아이콘이 되는 문자(기본 `⿻`): 보이는 문자 하나, 1~2칸 폭. |
| `/ecm copy last` | Claude 의 마지막 답변 복사. |
| `/ecm copy code [n]` | 마지막 답변 중 코드블록이 있는 답변의 코드블록 복사. 번호가 없으면 마지막 블록. |
| `/ecm copy image` | 모드가 마지막으로 보여 준 그림을 이미지로 복사(macOS). |
| `/ecm copy card` | Claude 의 마지막 답변을 그림으로 그려 복사(macOS). |
| `/ecm copy card user` | 내가 마지막으로 입력한 메시지를 같은 방식으로. |
| `/ecm copy card rendered` / `raw` | 그림을 그리는 방식: `rendered`(기본)는 마크다운을 읽어 그리고, `raw` 는 글자를 쓴 그대로 그립니다. 세션을 넘어 유지됩니다. |
| `/ecm img <경로>` | 프롬프트 위에 그림 고정. |
| `/ecm img --open <경로>` | 이미지 파일(절대 경로)을 기본 앱으로 열기. |
| `/ecm img off` | 고정한 그림 치우기. `/ecm img` 만 쓰면 사용법을 보여 줍니다. |
| `/ecm zoom` · `zoom close` | 고정한 그림(없으면 마지막 그림)을 확대 창에 크게 보이기, 닫기. |
| `/ecm fold` · `unfold` | 모든 그림 접기 / 펼치기. |

고정한 그림의 band 단축키: `f` 접기, `h` 숨기기, `c` 복사. band 에 포커스가 있을 때 동작합니다(클릭하거나 `ctrl+x` 다음 `tab`).
대화창 안의 접기 버튼은 클릭합니다.

### 복사 아이콘

| 대상 | 아이콘 위치 | 복사되는 것 |
| --- | --- | --- |
| 내 메시지, Claude 답변 | 말풍선의 아랫변, 막대 쪽 끝: Claude 는 왼쪽, 내 말풍선은 오른쪽(포인터가 말풍선 위에 있는 동안 선이 아이콘에 자리를 내줌). 말풍선이 없으면(말풍선 끔, 좁은 창) 메시지 바로 아래의 별도 줄, 시작 위치 | 마크다운 원문 그대로의 텍스트 |
| 내 메시지, Claude 답변의 두 번째 아이콘(그림 아이콘, 글자로는 `◫`) | 복사 아이콘 바로 오른쪽 | 그 메시지를 그림으로 그린 것(아래 참고) |
| 코드블록 | 회색 띠의 오른쪽 위 모서리, 코드 위 띠 자신의 줄(포인터를 올리기 전에는 빈 줄) | 코드만: 펜스 줄과 언어 이름 제외 |
| 그림 | 그림 바로 아래 줄(`/ecm copy icons always` 이면 접기 줄 옆) | 그림(이미지) |

토스트가 무엇을 복사했는지, 또는 왜 못 했는지 알려 줍니다. 복사한 이미지는 Claude Code 프롬프트에 Cmd+V 가 아니라 **Ctrl+V** 로 붙여넣습니다:
Cmd+V 는 터미널이 글자만 붙여넣는 키라 이미지가 가지 않고, Ctrl+V 는 Claude Code 가 클립보드에서 이미지를 직접 읽어 첨부합니다(`[Image #1]`). 텍스트는 Claude Code 자체의 클립보드 경로를 씁니다. 말풍선의 아이콘은 자기 줄을 차지하지 않습니다.
코드블록의 아이콘은 띠 맨 위의 빈 줄에, 그림과 말풍선 없는 메시지의 아이콘은 아래 줄에 있고 아이콘이 보이든 아니든 확보되어 있어서 아이콘이 나타나도 아무것도 움직이지 않고
긴 코드 줄도 가리지 않으며, `/ecm copy icons off` 는 그 줄들을 없앱니다.

### 그림

- 이미지 파일을 `Read` 하면 결과 줄 아래에 그림이 나옵니다.
- Claude 답변에 실제로 있는 이미지 경로(`/절대/chart.png`, `~/shot.jpg`)가 있으면 그 답변 아래에 그림이 나옵니다.
- 프롬프트 입력창에 붙여넣거나 끌어다 놓은 이미지(메시지의 `[Image #1]`)는 내 메시지 아래에 나옵니다. 프롬프트를 보내는 동안 읽어 두므로
  모드를 다시 불러오거나 세션을 이어받으면 다시 그려지지 않습니다.
- 모든 그림에 한 줄 접기 버튼이 있습니다.
- 복사 아이콘 옆의 `zoom` 버튼(포인터가 그림 위에 있을 때 보이고, `copy icons always` 는 접기 줄 옆에 항상 보이며 `off` 는 둘 다 숨김)을 누르면
  그림을 전용 창에 크게 보여 줍니다: 터미널이 줄 수 있으면 화면 전체, 창이 허락하는 만큼 크게, 이름과 원본 크기, `Open original [o]`(파일 또는 그림의
  PNG 를 미리보기 앱으로 열기, ⌘W 로 닫기), `Copy [c]`, `Close [x]`; Esc 로도 닫힙니다. 다른 그림을 zoom 하면 그림만 바뀝니다. 창 안의 그림도
  화면용으로 줄여 그립니다(1800 px 까지); 원본은 앱으로 엽니다. 창이 그려지지 않는 곳에서는 바로 미리보기 앱으로 엽니다. (터미널만. Image 요소는
  클릭을 받지 못해서 그림 자체가 버튼은 아닙니다.)

답변이나 도구 묶음당 최대 3장, 높이 최대 20줄입니다. PNG 가 아닌 그림은 PNG 로 바꾸고 2 MiB 를 넘으면 `sips` 로 줄입니다(긴 변 1600, 1000, 600 px 순).
긴 변이 1800 px 를 넘는 큰 그림은 화면용으로 1800 px 로 줄여 그립니다(바이트가 작아도 너무 큰 그림은 터미널이 아예 못 그릴 수 있음). 옆에 적는 크기와
`/ecm copy image` 는 원본 그대로입니다.

## 설정

설정은 아래 키로 Claude Code 의 저장소에 세션을 넘어 유지됩니다. 저장된 값이 없으면 기본값을 씁니다.

| 키 | 값 | 기본값 |
| --- | --- | --- |
| `bubbles` | `true` / `false` | `true` |
| `bubbleStyle` | `solid` / `dashed` / `cloud` / `cloud2` | `solid` |
| `quote` | `true` / `false` | `true` |
| `labels` | `true` / `false` | `false` |
| `copy` | `hover` / `always` / `off` | `hover` |
| `copyGlyph` | 문자 하나 | `⿻` |

고정한 그림과 접힘 상태는 세션에 속하며 유지되지 않습니다.

`hooks/register.tsx` 의 상수 세 가지는 명령이 아닙니다:

- `BAR_STYLE`: 막대 두께. `three-quarter`(기본, 칸 폭의 75%), `full`(한 칸 전체), `line`(굵은 선, 칸의 약 1/10).
- `CODE_BG`: 코드블록 배경, `#303030`.
- `CLAUDE_COLOR` 와 `USER_COLOR`: `#D97757` 과 `#8A8A8A`.

## 터미널

그림은 Claude Code 가 그릴 수 있다고 아는 터미널이 필요합니다: Ghostty, kitty, 전체화면 렌더링의 iTerm2 3.5+, `allow-passthrough` 를 켠 tmux.
그 밖에서는 파일 이름과 크기, 여는 방법이 적힌 대체 글자가 나옵니다.

ecm 은 터미널에서만 동작합니다. Claude Desktop, 에디터 확장, 휴대폰, 헤드리스(`-p`) 실행에서는 명령을 등록하지 않고 토스트도 띄우지 않으며
어떤 줄도 바꾸지 않습니다: 엔진이 모드 없이 그리는 그대로입니다.

**Herdr.** Herdr 는 Claude Code 의 터미널 질의에 `libghostty` 로 답하는데 Claude Code 가 이를 알아보지 못해, Herdr 가 그림을 전달해 주는데도 글자로만
나옵니다. `CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1` 로 Claude Code 를 시작하세요. Herdr 에서만 켜려면 `~/.zshrc` 에:

```sh
[ -n "$HERDR_ENV" ] && export CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1
```

모드는 이 값을 설정할 수 없습니다. Claude Code 가 시작할 때, 모드가 실행되기 전에 읽기 때문입니다. 설정하지 않으면 Herdr 에서 토스트가 한 번 나옵니다.

## 카드의 차트 블록

정보 문자열이 `chart` 인 코드 블록은 카드 그림(`/ecm copy card`, ◫ 아이콘, `rendered` 모드, macOS)에서 진짜 차트로 그려집니다:
막대, 가로 막대, 선, 파이. 0에서 시작하는 축, 값 라벨, 범례, 계열마다 다른 색이 붙습니다. 숫자 데이터 전용입니다.
Claude 에게 "이 형식으로 차트를 써줘"라고 한 뒤 그 답을 카드로 복사하세요:

````markdown
```chart
type: bar
title: 월별 매출
unit: 만원
1월: 120
2월: 90
3월: 150
```
````

| 줄 | 뜻 |
| --- | --- |
| `type: bar` · `hbar` · `line` · `pie` | 필수. `bar` 세로 막대, `hbar` 가로 막대, `line` 점을 이은 선, `pie` 비율. |
| `title: …` · `unit: …` | 선택. 제목은 굵게, 단위는 제목 뒤 괄호 안에 그립니다. |
| `series: A, B` | 선택. 한 줄에 값이 여러 개일 때 계열 이름(4개까지, `pie` 는 불가). 범례로 보입니다. |
| `라벨: 값` 또는 `라벨: 값1, 값2` | 라벨마다 한 줄(`bar`·`line` 12줄, `hbar` 20줄, `pie` 8줄까지). 값은 보통의 숫자이고, 파이 외에는 음수도 됩니다. |

```chart
type: line
title: 방문자
series: 2023, 2024
Q1: 120, 150
Q2: 90, 160
Q3: 140, 130
```

올바른 차트가 아니면(모르는 type, 숫자가 아닌 값, 줄 없음, 너무 많은 줄·계열, 음수가 있는 파이) 차트로 그리지 않고 코드 블록처럼 쓴 그대로 그립니다.
`raw` 모드는 차트 블록도 코드로 그립니다. 차트는 터미널이 아니라 카드 그림 스크립트가 그리므로, 화면에서는 그냥 코드 블록으로 보입니다.

## 카드의 플로우차트 블록

정보 문자열이 `mermaid` 이고 첫 줄이 `flowchart` 또는 `graph` 인 코드 블록은 카드 그림(`/ecm copy card`, ◫ 아이콘, `rendered` 모드,
macOS)에서 상자와 화살표로 그려집니다. mermaid 라이브러리는 쓰지 않습니다: ecm 이 아래의 작은 문법만 읽어 직접 그립니다.

````markdown
```mermaid
flowchart LR
  A[시작] --> B{준비됐나?}
  B -->|예| C(진행) --> D((끝))
  B -.->|아니오| A
```
````

| 문법 | 뜻 |
| --- | --- |
| `flowchart TD` · `TB` · `LR` · `RL` · `BT` (또는 `graph …`) | 방향(생략하면 위에서 아래). |
| `A[사각]` · `A(둥근)` · `A{마름모}` · `A((원))` | 노드. `"따옴표 글"` 과 `<br>` 을 읽고, 긴 라벨은 줄바꿈합니다(4줄까지). |
| `-->` · `---` · `-.->` · `-.-` · `==>` · `===` | 화살표: 실선·점선·굵은선, 머리 있음·없음. |
| `-->\|라벨\|` | 화살표 위의 라벨. |
| `A --> B --> C` · `A --> B; B --> C` · `%% 주석` | 한 줄 체인, 한 줄에 문장 여럿, 주석. |
| `subgraph id [제목]` … `end` · `subgraph 제목` | 안에 쓴 노드를 감싸는 틀과 왼쪽 위의 제목(중첩 안 됨, 6개까지, `BT` 에서는 안 됨). |

배치는 단순한 계층입니다: 노드는 시작점에서 가장 긴 길이의 층에 놓이고, 되돌아가는 화살표(순환)는 위로 향하며, 화살표는 노드의 가운데에서
나와 다음 노드의 가운데로 들어갑니다(한 노드로 들어가는 화살표는 마지막 구간을 함께 쓰고, 되돌아가는 화살표의 라벨은 선의 먼 끝에 놓입니다). 한글 라벨은 다른 곳처럼 두 칸 폭입니다.

그 밖의 것은 쓴 그대로 코드로 그립니다: 안에 든 subgraph, subgraph 로 가는 화살표, 두 subgraph 에 든 노드, 틀이 자기 노드가 아닌 노드를 품게 되는 경우(subgraph 노드들 사이의 층에 있는 노드, 배치가 서로 끼워 넣은 subgraph), `style`, `classDef`, `click`, `direction`, `A & B`, `-- 글 -->`, 다른 모양
(`[[ ]]`, `[( )]`, `([ ])`, `{{ }}`, `>]`)·화살표(`<-->`, `--o`, `---->`), 자기 자신으로 가는 화살표, 다른 다이어그램(`mindmap`, `timeline`…),
노드 24개·화살표 40개 초과, 카드 폭 80칸보다 넓어지는 그림(`LR` 에서 상자가 길게 이어진 경우). `raw` 모드는 `mermaid` 블록도 모두 코드로 그립니다.

## 카드의 시퀀스 다이어그램

첫 줄이 `sequenceDiagram` 인 `mermaid` 블록은 참여자마다 상자와 그 아래로 내려가는 점선 생명선, 메시지마다 화살표, 노트마다 상자로, 쓴 순서대로 그려집니다.

````markdown
```mermaid
sequenceDiagram
  autonumber
  actor U as 사용자
  participant S as 서버
  U->>S: 로그인
  Note right of S: 비밀번호 확인
  S-->>U: 토큰
```
````

| 문법 | 뜻 |
| --- | --- |
| `participant A` · `participant A as 별칭` · `actor A` | 참여자(actor 는 둥근 상자). 선언하지 않은 것은 처음 쓰일 때 만들어집니다. |
| `->>` · `-->>` | 메시지: 실선·점선, 속이 찬 머리. |
| `->` · `-->` · `-x` · `--x` · `-)` · `--)` | 머리 없음, 엑스, 열린 머리. `A->>A: 글` 은 생명선 옆의 고리입니다. |
| `Note over A,B: 글` · `Note over A: …` · `Note left of A: …` · `Note right of A: …` | 노트. |
| `loop 글` · `alt 글` … `else 글` · `opt 글` · `par 글` … `and 글` … `end` | 블록: 안에 든 것을 감싸는 틀과 왼쪽 위의 제목(`loop [글]`). `alt`·`par` 의 부분은 점선으로 나뉘고 각자 제목이 있습니다. 블록 안에 블록이 하나 더 들 수 있습니다(두 겹). |
| `autonumber` · `activate A` · `deactivate A` · `<br>` · `;` · `%% 주석` | `autonumber` 는 메시지에 번호(`1. 글`)를 붙이고, activate·deactivate 는 읽고 그리지 않습니다. |

그림이 카드보다 넓어지면 긴 글은 줄바꿈합니다. 그 밖의 것은 쓴 그대로 코드로 그립니다: `critical`,
`break`, `rect`, `box`, 닫지 않은 블록·세 겹 블록·50칸 넘는 제목·제목 12개 초과, `title`, `create`, `destroy`, `link`, 화살표 뒤의 `+`·`-`, 참여자 셋 위의 노트, 글 없는 메시지,
참여자 8명·메시지와 노트 40개 초과, 3줄 넘는 글, 카드보다 넓은 그림.

## 카드의 상태 다이어그램

첫 줄이 `stateDiagram` 또는 `stateDiagram-v2` 인 `mermaid` 블록은 플로우차트처럼 그려집니다: 상태마다 둥근 상자, 시작은 점, 끝은 고리 낀 점,
전이마다 화살표(위와 같은 계층 배치와 같은 유의점).

````markdown
```mermaid
stateDiagram-v2
  direction LR
  [*] --> 대기
  대기 --> 실행 : 시작
  실행 --> 대기 : 멈춤
  실행 --> [*]
```
````

| 문법 | 뜻 |
| --- | --- |
| `direction LR` · `RL` · `TB` · `BT` | 방향(생략하면 위에서 아래). |
| `A --> B` · `A --> B : 라벨` | 전이, 라벨. 상태는 처음 이름이 나올 때 만들어집니다. |
| `[*] --> A` · `A --> [*]` | 왼쪽의 `[*]` 는 시작, 오른쪽은 끝(각각 하나). |
| `state "긴 이름" as A` · `A : 글` | 자기 글이 있는 상태(글은 한 줄만, `<br>` 은 읽습니다). |

그 밖의 것은 쓴 그대로 코드로 그립니다: 안에 상태가 든 상태(`state A { … }`), `<<fork>>`, `<<choice>>`, `<<join>>`, `--`, `note`, `style`,
`classDef`, `class`, `click`, 한 상태의 글을 두 번 쓴 것, 자기 자신으로 가는 전이, 상태 24개·전이 40개 초과, 카드보다 넓은 그림.
같은 두 상태 사이의 전이 둘은 한 선에 그려집니다(양쪽에 머리, 두 라벨은 나란히).

## 카드의 클래스 다이어그램

첫 줄이 `classDiagram` 인 `mermaid` 블록은 플로우차트처럼 그려집니다: 클래스마다 상자(이름, 속성, 메서드 순서이고 부분 사이에 선)와
관계마다 선, 그 끝에 표시.

````markdown
```mermaid
classDiagram
  class Animal {
    +String name
    +eat() void
  }
  Animal <|-- Duck : 상속
  Pond o-- Duck
```
````

| 문법 | 뜻 |
| --- | --- |
| `class A` · `class A { … }` · `A : +멤버` | 클래스와 멤버(`(` 가 있으면 메서드, 없으면 속성; 12개까지, 각 40칸까지). 관계에 이름이 나와도 클래스가 만들어집니다. |
| `<\|--` `--\|>` · `*--` `--*` · `o--` `--o` · `<--` `-->` · `--` | 상속(속 빈 삼각형), 합성(찬 마름모), 집합(속 빈 마름모), 연관(열린 화살표), 연결선. |
| `--` 대신 `..` | 같은 것의 점선(`<\|..` 실체화, `..>` 의존). |
| `A <\|-- B : 라벨` | 관계의 라벨. 관계 둘레에는 공백이 있어야 합니다. |
| `A "1" --> "*" B` · `"0..1"` · `"1..*"` | 관계 끝의 숫자(8칸까지): 그 클래스 쪽 선 옆의 작은 글. |
| `direction LR` · `RL` · `TB` · `BT` | 방향(생략하면 위에서 아래). |

먼저 쓴 클래스가 나중에 쓴 클래스 위에 놓입니다(mermaid 와 같고 표시와 상관없음).

그 밖의 것은 쓴 그대로 코드로 그립니다: 제네릭(`~T~`), 주석(`<<interface>>`), `namespace`, `note`, `link`, `click`, `callback`, `style`, `classDef`,
`cssClass`, `:::`, 다른 관계(`()--`), 자기 자신과의 관계, 클래스 24개·관계 40개 초과, 카드보다 넓은 그림.

## 카드의 파이 차트

첫 줄이 `pie`(`showData` 와 `title …` 를 덧붙일 수 있음)인 `mermaid` 블록은 `chart` 블록의 파이로 그려집니다.

````markdown
```mermaid
pie showData title 반려동물
  "강아지" : 386
  "고양이" : 85.5
```
````

조각은 따옴표 친 라벨, 콜론, 숫자입니다(음수 아님, 12자리까지, 전부 0 아님). 8조각까지이고 제목은 따로 한 줄(`title …`)로 써도 됩니다.
값은 `showData` 와 상관없이 항상 라벨 옆에 퍼센트와 함께 적습니다. 그 밖의 것은 쓴 그대로 코드로 그립니다: 따옴표 없는 라벨, 숫자가 아닌 값,
`accTitle`·`accDescr`, 8조각 초과.

## 카드의 XY 차트

첫 줄이 `xychart-beta`(또는 `xychart`)인 `mermaid` 블록은 `chart` 블록의 막대·선 차트로 그려집니다.

````markdown
```mermaid
xychart-beta
  title "매출"
  x-axis [1월, 2월, "3월 말"]
  y-axis "만원" 4000 --> 11000
  bar [5000, 6000, 7500]
```
````

| 문법 | 뜻 |
| --- | --- |
| `title "글"` | 제목. |
| `x-axis [a, b, "c d"]` | 라벨(12개까지, 가로 막대는 20개); 목록 앞의 축 제목은 그리지 않습니다. |
| `y-axis "단위" 0 --> 100` | 단위(제목 옆에 표시)와 원하는 축(눈금 단위로 넓혀 그리고, 값은 그 안에 있어야 합니다). 둘 다 생략할 수 있고, 그러면 `chart` 블록처럼 0 에서 시작합니다. |
| `bar [..]` · `line [..]` | 계열: 라벨마다 숫자 하나. 같은 종류가 여럿이면 함께 그립니다(4개까지). |
| `xychart-beta horizontal` | 가로 막대. |

그 밖의 것은 쓴 그대로 코드로 그립니다: 막대와 선을 함께 쓴 것, 가로 선, 숫자 x축(`x-axis 1 --> 10`)이나 x축 없음, 라벨 수와 다른 값의 수,
숫자가 아닌 값, `accTitle`·`accDescr`·`config`.

## 카드의 개체 관계(ER) 다이어그램

첫 줄이 `erDiagram` 인 `mermaid` 블록은 클래스 다이어그램처럼 그려집니다: 개체마다 상자(이름, 그리고 열을 맞춘 속성)와 관계마다 선,
양 끝에 개수를 나타내는 표시.

````markdown
```mermaid
erDiagram
  고객 ||--o{ 주문 : 주문한다
  고객 {
    string name PK
    string email UK "로그인"
  }
```
````

| 문법 | 뜻 |
| --- | --- |
| `A ||--o{ B : 라벨` | 관계(둘레에 공백, 라벨은 한 단어 또는 `"여러 단어"`). `--` 선, `..` 점선. |
| `\|\|` · `\|o` `o\|` · `}\|` `\|{` · `}o` `o{` | 끝 표시: 정확히 하나, 0 또는 하나, 하나 이상, 0 이상(막대, 동그라미, 까치발). |
| `A { type name PK "주석" }` | 속성이 있는 개체(12개까지, 각 40칸까지): 타입, 이름, 키 `PK` `FK` `UK`, 따옴표 친 주석. 관계에 이름이 나와도 개체가 만들어집니다. |
| `direction LR` · `RL` · `TB` · `BT` | 방향(생략하면 위에서 아래). |

먼저 쓴 개체가 나중에 쓴 개체 위에 놓입니다. 그 밖의 것은 쓴 그대로 코드로 그립니다: 별칭(`p[Person]`), 따옴표 친 이름, 표시 대신 쓴 말(`one or more`),
라벨 없는 관계, `style`, `classDef`, `class`, 다른 키, 자기 자신과의 관계, 개체 24개·관계 40개 초과, 카드보다 넓은 그림.

## 카드의 간트 차트

첫 줄이 `gantt` 인 `mermaid` 블록은 시간 축 위에 작업마다 막대로 그려지고, 날짜는 위쪽에 놓입니다.

````markdown
```mermaid
gantt
  title 계획
  dateFormat YYYY-MM-DD
  section 개발
  설계 :done, d1, 2024-01-01, 10d
  구현 :crit, c1, after d1, 3w
  테스트 :2024-01-20, 2024-02-05
```
````

| 문법 | 뜻 |
| --- | --- |
| `dateFormat YYYY-MM-DD` | 유일한 날짜 형식(작업보다 앞에 필요). `axisFormat` 은 읽고 쓰지 않으며 날짜는 `YY-MM-DD` 로 그립니다. |
| `title …` · `section …` | 제목, 작업 위의 섹션 이름(한 섹션의 작업은 같은 색). |
| `이름 : [done\|active\|crit,] [id,] 시작, 끝` | 작업: `시작` 부터 `끝` 까지의 막대. 끝은 날짜 또는 길이(`10d`, `2w`; 일 단위). 끝나는 날은 작업에 들지 않습니다. 태그가 막대 색을 정합니다: done 회색, active 파랑, crit 빨강. |
| `after id` · 시작 없음 | 시작: 앞에 쓴 작업 `id` 가 끝나는 곳; 시작이 없으면 바로 앞 작업이 끝나는 곳. |

그 밖의 것은 쓴 그대로 코드로 그립니다: 다른 날짜 형식, `excludes`, `includes`, `tickInterval`, `weekday`, `todayMarker`, `click`, `milestone`, `until`,
여러 작업 뒤의 `after`, 시간·분·월 단위 길이, 시작 없는 첫 작업, 시작보다 일찍 끝나는 작업, 아직 쓰지 않은 작업 뒤의 `after`, 작업 30개·섹션 8개·3660일 초과.

## 알려진 한계

- 막대 끝과 얇은 선: 75% 막대에는 줄의 한가운데(선이 지나는 곳)에서 끝낼 반 높이 블록이 없습니다. 그래서 막대는 위·아래 선 사이에만 있고 선이
  막대 열 위로 지나가므로, 막대 끝과 선 사이에 반 줄 간격이 생깁니다.
- 코드블록 배경은 고정된 어두운 회색(`#303030`) 하나입니다. 플러그인이 터미널 테마를 읽을 수 없기 때문입니다. 어두운 테마용이라 밝은 테마에서는 코드의
  어두운 글자가 읽기 어려우니 그럴 때는 `CODE_BG` 를 바꾸세요.
- 말풍선 폭은 글에서 셉니다: 넓은 문자와 이모지는 2칸, 표는 열에서, 코드는 탭을 8칸으로. 셈이 빗나가는 경우 틀 안에서 줄바꿈될 수 있습니다.
- 표가 말풍선에 들어가기엔 너무 넓은 답(터미널 폭 − 8칸보다 넓은 표)은 말풍선을 씌우지 않습니다. 엔진이 표를 전체 폭으로 그리고 대신 인용 줄이 표시합니다. 말풍선 안에서는 이런 표가 줄바꿈되어 깨집니다.
- 틀을 씌우지 않는 것: 슬래시 명령 줄, 알림, 다른 세션 메시지, 요약, 글이 없는 블록.
- 말풍선은 메시지 높이를 두 줄(윗변, 아랫변) 늘립니다. 복사 아이콘은 아랫변에 놓이므로 줄이 더 늘지 않습니다.
- 목록이나 인용 안의 코드블록에는 자기 아이콘이 없습니다. `/ecm copy code n` 을 쓰세요.
- 메시지 그림(card)은 macOS 에서만 그려지고(`osascript -l JavaScript` 와 AppKit, 설치할 것 없음) 메시지 글자에서 그리므로 화면과 같지 않습니다: `rendered`(기본)는 굵게·기울임·인라인 코드·제목·목록·인용·링크 글자를 읽어 그리고,
  표는 격자로 그립니다(테두리, 굵은 머리 행, 구분선의 정렬 반영, 카드보다 넓으면 가장 넓은 열부터 줄이고 칸 안 글자를 줄바꿈).
  글자 도표도 격자에 맞춰 그립니다: 박스 문자(`┌─┐│├┼`, 둥근 `╭╮`, 이중선 `═║`, 굵은 `┏━┓`; 점선은 실선으로), 블록 문자(`█▀▄▌░▒▓`와 사분원),
  꽉 찬 삼각형 `▶◀▲▼`을 글꼴 글자가 아니라 셀에 맞춘 선·도형으로 그려 박스·트리·흐름도가 글꼴과 상관없이 끊김 없이 이어집니다.
  그 밖의 화살표(`→ ⇒`)와 기호는 글꼴 글자 그대로이고, `raw` 는 모두 글꼴에 맡깁니다. `chart` 블록은 차트로 그립니다(위 「카드의 차트 블록」); 자리가 모자란 값 라벨은 뺍니다.
  취소선·체크박스·이미지·수평선·HTML·인용 안의 표와 이해하지 못하는 것은 쓴 그대로 두며 코드블록은 펜스 줄만 빼고 코드 줄에 코드 배경을 줍니다. `raw` 는 모든 글자를 쓴 그대로 그립니다.
  줄은 80칸에서 바꾸며, 200줄에서 잘리고 토스트로 알립니다.
  메시지는 이 기기 밖으로 나가지 않습니다: 그림을 그리는 동안만 임시 폴더에 있고 끝나면 폴더째 지웁니다.
- 이미지 복사와 PNG 가 아닌 그림의 변환은 macOS(`osascript`, `sips`)가 필요합니다. `sips` 가 없으면 2 MiB 이하 PNG 만 보입니다. 복사는 Claude Code 가
  실행되는 기기에서 일어나므로 SSH 로는 내 클립보드가 아닙니다.
- 두 아이콘은 작은 그림(32x32, 회색, 포인터 아래에서 흰색)이며 터미널이 그림을 그릴 때만 그림입니다(터미널 절 참고). 그 밖에서는 글자 `⿻`(두 칸 폭, 대부분의 터미널 글꼴에서
  대체 글꼴로 그려짐)와 `◫` 이고 각각 뒤에 빈칸 하나가 붙으며, 앞의 것은 `/ecm copy glyph` 로 바꿉니다. 터미널은 포인터 아래의 그림 버튼 왼쪽에 막대를 그리는데 아이콘이 그 열을 가려 보이지 않습니다.
- 호버는 터미널이 마우스 이동을 보고해야 합니다. 시뮬레이션한 이동으로 시험했고 Herdr 를 통한 실제 마우스는 시험하지 못했습니다. 아이콘이 안 나오면
  `/ecm copy icons always` 나 복사 명령을 쓰세요.
- Claude 가 읽은 그림은 모드를 다시 불러온 뒤 다음 `Read` 전까지 파일 이름 없이 `[image]` 로 나옵니다.

## 개발

```sh
claude plugin validate .
claude plugin test .
tsc -p .                # 한 번 불러온 뒤, 엔진이 .claude-plugin/types/ 를 쓴 다음에
claude --plugin-dir .   # 설치하지 않고 써 보기
```

- `hooks/register.tsx`: 모드 전체.
- `hooks/register.test.tsx`: `claude plugin test` 용 테스트.
- `types/index.d.ts`: 플러그인 세션 상태의 타입 계약.
- `.claude-plugin/`: `plugin.json` 과 `marketplace.json`.

## 라이선스

[MIT](LICENSE)
