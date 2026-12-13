# ecm — eatnows 의 Claude Code 모드 모음

[English](README.md)

Claude Code 터미널용 모드 모음으로, `ecm` 이라는 플러그인 하나로 설치합니다. 지금은 [그림 표시](#그림-표시-img), [you/claude 라벨](#라벨-ecm-labels),
[말풍선](#말풍선-ecm-bubbles) 세 기능이 들어 있고, 앞으로 기능이 더 추가됩니다.

## 설치

Claude Code 세션 프롬프트에서:

```
/plugin install ecm --marketplace eatnows/eatnows-claude-mod
```

마켓플레이스 추가 질문에 `y`, 그다음 범위를 고릅니다. 쉘에서는:

```
claude plugin install ecm --marketplace eatnows/eatnows-claude-mod
```

설치한 세션에서 바로 켜지고, 이후 시작하는 세션에서도 켜집니다.

Claude Code 2.1.275 이상이 필요합니다(한 줄 설치). 2.1.346 에서 개발·시험했습니다.

## 그림 표시 (`/img`)

데스크탑 앱은 대화 속 이미지를 보여 주지만 터미널은 못 보여 줍니다. 이 기능은 그림을 그릴 수 있는
터미널(Ghostty, kitty)에서 대화창 안에 실제 픽셀로 그려 줍니다.

- **Claude 가 읽은 이미지**(`Read` 로 png/jpg/gif/webp 를 읽을 때)가 결과 줄 아래에 나옵니다.
- **답변 속 이미지 경로**(`/절대/경로.png`, `~/shot.jpg`)는 파일이 실제로 있으면 그 답변 아래에 나옵니다.
- **`/img <경로>`** 는 프롬프트 위에 그림을 고정합니다.
- 모든 그림에 한 줄 **접기** 버튼이 있습니다(`▾ 이름 800x400 — fold` / `▸ 이름 800x400 — expand`).

Claude Code 가 그리는 기존 줄은 그대로 두고 그림만 덧붙입니다. 그림이 안 그려지는 환경에서는 대체 글자에
파일 여는 법(`/img --open <경로>`)이 나옵니다.

### 요구사항

- 그림을 그리는 터미널: Ghostty, kitty (iTerm2 3.5+ 전체화면 렌더링, `allow-passthrough` 를 켠 tmux 도 Claude Code 의
  `Image` 지원 범위). 그 밖에는 대체 글자가 나옵니다.
- png 가 아닌 그림(jpg, gif, webp, heic)을 바꾸거나 `/img --open` 을 쓰려면 macOS 가 필요합니다(기본 `sips`, `open` 사용).
  2 MiB 이하 PNG 는 둘 다 필요 없습니다.
- **Herdr 안에서는 `CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1` 로 Claude Code 를 시작해야 합니다**(아래).

### 사용

| 할 일 | 결과 |
| --- | --- |
| Claude 에게 이미지 파일 읽기를 시킴 | `Read` 결과 아래(또는 접힌 "Read n files" 줄 아래)에 그림 |
| Claude 가 답변에 이미지 경로를 씀 | 그 답변 아래에 그림 |
| `/img ~/Pictures/a.png` | 프롬프트 위에 그림, `/img off` 또는 `Hide picture` 버튼으로 닫기 |
| 그림의 접기 줄을 누름 | 그 한 줄로 접힘, 다시 누르면 펼침 |
| `/ecm fold` · `/ecm unfold` (또는 `/img fold` · `/img unfold`) | 클릭 없이 모든 그림 접기·펼치기 |
| `/img` band 에서 `f` · `h` | 접기 / 숨기기: 먼저 band 에 포커스(클릭하거나 `ctrl+x` 다음 `tab`) |
| `/img --open /절대/a.png` | 기본 앱(미리보기)으로 열기 |

그림은 기본이 펼침입니다. 접힘 상태는 세션 동안 유지되고 모드를 다시 불러와도 남습니다.

### Herdr

Herdr 안에서는 터미널이 Claude Code 에 `libghostty` 라고 답하는데, Claude Code 가 이를 그림 가능 터미널로 인정하지
않아 Herdr 가 그림을 통과시켜 주는데도 대체 글자만 보입니다. Claude Code 에는 이를 덮어쓰는 스위치가 있고, Herdr 에서만
켜는 것을 권합니다:

```sh
# ~/.zshrc
[ -n "$HERDR_ENV" ] && export CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1
```

또는 실행할 때마다 `CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1 claude`. 모드가 대신 켜 줄 수는 없습니다. 이 변수는 Claude Code 가
시작할 때 읽히고 그때는 모드가 아직 돌기 전입니다(모드의 `$.env.set` 은 너무 늦고, 플러그인 매니페스트에는 `env` 필드가
없습니다). 변수가 없으면 모드가 Herdr 에서 토스트로 한 번 알려 줍니다.

### 알려진 한계

- 터미널은 그림당 2 MiB 이하 바이트로 그립니다. 더 크면 `sips` 로 줄입니다(긴 변 1600, 1000, 600 px 순). macOS 가 아니면
  2 MiB 이하 PNG 만 보입니다.
- 답변·도구 묶음당 최대 3장, 높이 최대 20행, 너비는 터미널 너비까지.
- 대화창 안의 접기 줄은 클릭하는 버튼이고 단축키가 없습니다. 단축키는 포커스를 가지는 band 나 pane 에서만 동작하고 대화창 줄에는
  해당하지 않습니다. 클릭이 Claude Code 에 닿지 않는 환경(Herdr 안에서 실제 마우스 클릭은 확인하지 못했습니다)에서는
  `/ecm fold`, `/ecm unfold` 로 모든 그림을 한 번에 접고 펴세요.
- Claude 가 읽은 그림의 파일 이름은 `Read` 호출에서 얻습니다. 모드를 다시 불러온 뒤에는 다음 Read 까지 대체 글자가 이름 없이
  `[image]` 로 보일 수 있습니다.
- Claude Code 는 시작할 때 터미널 정체를 읽습니다. 인식하지 못하는 터미널은 Herdr 와 같은 변수가 필요합니다.

## 라벨 (`/ecm labels`)

내가 입력한 글과 Claude 가 쓴 글을 구분해 보여 줍니다. 라벨을 켜면 내 프롬프트 앞에 청록 `you`, Claude 의 답변 앞에 자홍 `claude` 가
붙고, 줄 자체는 글까지 그대로 그려집니다.

```
you    ❯ Read shot.png
claude ⏺ It is a screenshot of …
```

- `/ecm labels on` · `/ecm labels off` · `/ecm labels`(현재 상태). **기본은 꺼짐**: 그림 때문에 설치한 사람의 모든 메시지 모양이
  바뀌면 안 되기 때문입니다. 한 번 정하면 세션을 넘어 유지됩니다.
- 내가 직접 입력한 프롬프트에만 붙습니다. 알림, 다른 세션이 보낸 메시지, 예약 실행은 건드리지 않습니다. 답변은 첫 블록에만 단어가
  붙고 이어지는 블록은 같은 폭만큼 들여씁니다.
- 라벨은 줄 옆에 놓이므로 줄 자체의 배경색(내 프롬프트의 회색)이 라벨 밑까지 닿지는 않습니다. 색과 단어는 지금은 고정입니다.

## 말풍선 (`/ecm bubbles`)

내 글은 오른쪽, Claude 글은 왼쪽에 채팅 앱처럼 보여 줍니다. 각 메시지는 둥근 상자에 들어가고 나는 청록, Claude 는 자홍입니다.
줄 자체는 Claude Code 가 그대로 그려 상자 안에 넣으므로 마크다운, 색, 코드블록이 유지됩니다.

- `/ecm bubbles on` · `/ecm bubbles off` · `/ecm bubbles`(현재 상태). **기본은 꺼짐**이고 라벨처럼 세션을 넘어 유지됩니다.
- 내 말풍선은 글 폭만큼, 최대 너비의 70% 까지이고 그 안에서 줄바꿈됩니다. Claude 말풍선은 가장 긴 줄 폭만큼, 최대 80% 입니다.
  창 크기를 바꾸면 따라갑니다.
- 말풍선을 켜면 `you`/`claude` 라벨은 자동으로 물러납니다. 위치가 이미 누가 말했는지 알려 주기 때문입니다.
- 내가 입력한 프롬프트와 Claude 답변만 상자에 넣습니다. 알림, 다른 세션 메시지, 요약, 그림은 그대로이고 그림은 답변 상자 밖 아래에 붙습니다.
- 폭이 40열보다 좁으면 말풍선을 그리지 않습니다.

한계: Claude Code 는 답변 줄을 전체 폭으로 그리므로 Claude 말풍선 폭은 답변 글에서 **추정**합니다(한글 같은 넓은 글자는 2칸). 추정이
빗나가는 마크다운 표나 이모지는 상자 안에서 줄바꿈될 수 있습니다. 말풍선에는 배경색이나 꼬리가 없습니다. 상자 맨 위의 빈 줄(줄 자체의 위 여백)은
음수 여백으로 상쇄합니다.

## 개발

```sh
claude plugin validate .
claude plugin test .
tsc -p .        # 한 번 로드해 엔진이 .claude-plugin/types/ 를 쓴 뒤
claude --plugin-dir .   # 설치 없이 시험
```

## 라이선스

[MIT](LICENSE)
