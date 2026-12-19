# Pastel Daily

모니터 한쪽에 띄워두고 수시로 확인하는 파스텔 톤의 Windows 데스크톱 다이어리 위젯입니다.
로그인도 서버도 없이, 할 일과 메모를 내 컴퓨터에만 저장합니다.

| 할 일 | 달력 | D-day |
| --- | --- | --- |
| ![할 일 화면](docs/screenshots/tasks.png) | ![달력 화면](docs/screenshots/calendar.png) | ![D-day 화면](docs/screenshots/dday.png) |

| 메모 | 계산기 | 설정 (라벤더 테마) |
| --- | --- | --- |
| ![메모 화면](docs/screenshots/memo.png) | ![계산기 화면](docs/screenshots/calculator.png) | ![설정 화면](docs/screenshots/settings.png) |

[시연 영상 보기](docs/demo.webm)

## 기능

- **할 일**: 추가, 수정, 삭제, 완료, 다음 날로 미루기, 개인/업무 구분, 우선순위, 진행률
- **반복 일정**: 매일, 평일, 매주, 매월, 매년. 하루만 지우거나 그날부터 모두 지울 수 있습니다.
- **달력**: 날짜별 할 일을 점으로 보여주고, 날짜를 골라 바로 추가합니다.
- **메모**: 자동 저장
- **D-day**: 마감일과 매년 돌아오는 기념일
- **계산기**: 사칙연산, 키보드 입력
- **데스크톱**: 항상 위, 창 위치와 크기 기억, 트레이, Windows 시작 시 실행
- **테마**: 핑크, 라벤더, 민트, 하늘
- **백업**: JSON 파일로 내보내기와 복원

| 단축키 | 동작 |
| --- | --- |
| `Ctrl+Alt+D` | 어디서든 창 열기/숨기기 |
| `Ctrl+N` | 할 일 적기 |
| `Alt+←` / `Alt+→` | 이전 날 / 다음 날 |
| `Alt+Home` | 오늘로 |
| 방향키, `PageUp` / `PageDown` | 달력에서 날짜와 달 이동 |

## 설치

1. `Pastel-Daily-Setup-1.0.0.exe`를 실행합니다.
2. "Windows의 PC 보호" 화면이 나오면 **추가 정보 → 실행**을 누릅니다. 코드 서명 인증서가 없는 앱이라 나타나는 안내입니다.
3. 설치 위치를 고르고 완료합니다. 관리자 권한은 필요하지 않습니다.

창의 X 버튼은 앱을 트레이로 숨깁니다. 완전히 끄려면 트레이 아이콘을 오른쪽 클릭해 **종료**를 누르세요.

앱은 Windows 설정의 **앱 → 설치된 앱**에서 지웁니다. 할 일과 메모는 실수로 잃지 않도록
`%APPDATA%\Pastel Daily`에 남습니다. 데이터까지 지우려면 이 폴더를 직접 삭제하세요.

## 개발

Node.js 22.13 이상이 필요하며 24를 권장합니다.

```sh
npm install
npm run dev        # 개발 실행
npm test           # 단위 테스트
npm run typecheck  # 타입 검사
npm run dist       # 검사와 테스트를 거쳐 dist/에 설치 파일 생성
```

| 영역 | 기술 |
| --- | --- |
| 데스크톱 | Electron |
| 화면 | React, TypeScript, Vite, Tailwind CSS, Lucide |
| 데이터 | SQLite (`node:sqlite`), Zod |
| 테스트와 배포 | Vitest, electron-builder (NSIS) |

## 문서

- [구조 설명](docs/ARCHITECTURE.md): 프로세스 분리, IPC, 보안 설정, ERD
- [의사결정과 문제 해결 기록](docs/DECISIONS.md)

## 만든 방식

요구사항과 개발 단계를 문서로 정한 뒤 Claude Code와 함께 구현했습니다.

캐릭터와 아이콘은 이 앱을 위해 새로 그린 것입니다. 글꼴은 SIL Open Font License 1.1을 따르는
[Pretendard](https://github.com/orioncactus/pretendard)를 사용하며, 함께 배포하는 라이브러리의
라이선스 전문은 설치 폴더의 `THIRD_PARTY_LICENSES.txt`에 있습니다.
