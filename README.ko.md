# ecm — eatnows 의 Claude Code 모드 모음

[English](README.md)

Claude Code 터미널용 모드 모음으로, `ecm` 이라는 플러그인 하나로 설치합니다. 지금은 [그림 표시](#그림-표시-img)
기능 하나가 들어 있고, 앞으로 기능이 더 추가됩니다.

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
| `/img fold` · `/img unfold` | 모든 그림 접기·펼치기(클릭이 안 되는 화면용) |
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
- 접기 줄은 클릭하는 버튼입니다. 터미널에서 클릭이 안 먹으면 `/img fold`, `/img unfold` 를 쓰세요(모든 터미널을 시험하지는 못했습니다).
- Claude 가 읽은 그림의 파일 이름은 `Read` 호출에서 얻습니다. 모드를 다시 불러온 뒤에는 다음 Read 까지 대체 글자가 이름 없이
  `[image]` 로 보일 수 있습니다.
- Claude Code 는 시작할 때 터미널 정체를 읽습니다. 인식하지 못하는 터미널은 Herdr 와 같은 변수가 필요합니다.

## 개발

```sh
claude plugin validate .
claude plugin test .
tsc -p .        # 한 번 로드해 엔진이 .claude-plugin/types/ 를 쓴 뒤
claude --plugin-dir .   # 설치 없이 시험
```

## 라이선스

[MIT](LICENSE)
