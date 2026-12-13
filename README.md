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

- 지원: png 는 그대로, jpg/gif/webp/heic 등은 macOS `sips` 로 PNG 변환. 바이트 한도 2 MiB 를
  넘으면 최장변 1600 → 1000 → 600 px 순으로 줄인다. 임시 파일은 `mktemp -d` 폴더에 만들고 끝나면 지운다.
- 크기: 열은 터미널 너비(최대 255), 행은 비율로 계산해 최대 20행. 그림 픽셀보다 크게 키우지 않는다.
- 새 의존성 없음 (macOS 기본 `sips`, `mktemp` 만 사용).

## 개발

```
claude plugin validate .
claude plugin test .
tsc -p .        # 모드를 한 번 로드하면 .claude-plugin/types/ 가 생긴다
```

## 확인된 것 / 확인 안 된 것

- 확인: validate · tsc · `claude plugin test`(5개), 실제 `sips` 변환 명령(HEIC 26 MB → 1000 px PNG 1 MB).
- 확인: Herdr pane 안에서 kitty graphics 질의에 `OK` 응답 (Herdr 가 신호를 막지 않음).
- **미확인: 실제 화면에 픽셀이 그려지는지** (Ghostty 직접, Herdr pane 안 모두). 눈으로 봐야 한다.
