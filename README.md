# img — Claude Code 터미널에 이미지를 보여 주는 모드

데스크탑 앱은 대화 속 이미지를 보여 주지만 터미널은 못 보여 준다. 이 모드는 `ui.render` 로
대화창의 줄(ToolResult, ToolGroup, AssistantMessage)에 `Image` 를 덧붙여 터미널(Ghostty,
kitty)에서 실제 픽셀로 그린다. 그림을 못 그리는 환경에서는 기존 줄이 그대로 남는다
(`next(e)` 를 유지하고 그림만 덧붙이며, 변환 실패는 조용히 무시).

## 쓰는 법

```
claude --plugin-dir ~/workspace/eatnows-claude-mod
```

| 상황 | 동작 |
| --- | --- |
| Claude 가 이미지 파일을 Read 함 | Read 결과 줄(또는 접힌 "Read n files" 줄) 밑에 그림 |
| Claude 의 답에 `/abs/path.png`, `~/x.jpg` 같은 경로가 있고 파일이 실제로 있음 | 그 답 블록 밑에 그림 (한 블록에 최대 3장) |
| `/img <경로>` | 프롬프트 위 band 에 그림 고정, `/img off` 또는 `Hide picture` 로 닫기 |
| `/img --open <경로>` | macOS `open` 으로 기본 앱(Preview)에서 열기. 이미지 확장자의 절대경로만 허용 |

- 지원: png 는 그대로, jpg/gif/webp/heic 등은 macOS `sips` 로 PNG 변환. 바이트 한도 2 MiB 를
  넘으면 최장변 1600 → 1000 → 600 px 순으로 줄인다. 임시 파일은 `mktemp -d` 폴더에 만들고 끝나면 지운다.
- 크기: 열은 터미널 너비(최대 255), 행은 비율로 계산해 최대 20행. 그림 픽셀보다 크게 키우지 않는다.
- 새 의존성 없음 (macOS 기본 `sips`, `mktemp` 만 사용).

## Herdr 안에서 그림이 글자로만 보일 때

Ghostty 단독 창에서는 그려지고, Ghostty 안의 Herdr pane 에서는 `[img: sample.jpg 1400x1400 · /img --open …]`
같은 글자만 보일 수 있다. 원인은 Herdr 가 아니라 Claude Code 엔진의 터미널 판정이다
(`claude --debug-file <파일>` 로그에서 확인):

```
XTVERSION: terminal identified as "libghostty"
Terminal capabilities: ... kittyGraphics=no (probe: graphics reply OK, terminal libghostty) ...
```

Herdr(0.9.5) 는 kitty graphics 질의(`t=d`, `t=f`)에 `OK` 로 답하는데, 엔진은 XTVERSION 이름이
`libghostty` 라서 그림 가능 터미널로 인정하지 않는다. 엔진의 덮어쓰기 환경변수로 켠다:

```
CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1 claude
```

이 변수를 붙인 세션의 판정은 `kittyGraphics=yes (env: CLAUDE_CODE_FORCE_TERMINAL_IMAGES)` 로 바뀐다.
(쉘 rc 의 alias/export 에 넣는 건 사용자가 정한다.) 이 변수 없이 Herdr 안에서 시작하면 모드가 토스트로 안내하고,
그림이 안 그려지는 곳에서는 alt 글자 안의 `/img --open <경로>` 로 Preview 에서 열 수 있다.

## 개발

```
claude plugin validate .
claude plugin test .
tsc -p .        # 모드를 한 번 로드하면 .claude-plugin/types/ 가 생긴다
```

## 확인된 것 / 확인 안 된 것

- 확인: validate · tsc · `claude plugin test`(8개), 실제 `sips` 변환 명령(HEIC 26 MB → 1000 px PNG 1 MB).
- 확인: Ghostty 단독 창에서 그림이 보인다 (사용자 육안).
- 확인: Herdr 안에서는 위 판정 때문에 alt 로 떨어진다 (사용자 육안 + 디버그 로그), 그리고 환경변수를 붙이면 판정이 `yes` 로 바뀐다 (디버그 로그).
- **미확인: 환경변수를 붙인 Herdr pane 에서 실제 픽셀이 그려지는지** — 눈으로 봐야 한다.
- 미확인: `/img --open` 이 실제로 Preview 를 여는지 (시험하면 사용자 화면에 창이 뜬다). 허용 조건은 테스트로만 확인.
