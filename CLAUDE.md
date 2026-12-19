# Pastel Daily

파스텔 핑크 감성의 Windows 데스크톱 다이어리 위젯. Electron + React + TypeScript + Vite + Tailwind CSS + SQLite.

## 명령

- `npm run dev` 개발 실행 / `npm run build && npm start` 빌드 실행
- `npm run typecheck`, `npm test`
- `npm run dist` 검사와 테스트를 거쳐 설치 파일 생성

## 구조

- `src/main` 창, 트레이, 단축키, SQLite, IPC 처리. DB는 `database.ts`와 `taskRepository.ts`에서만 접근한다.
- `src/preload` `window.api`로 허용된 기능만 노출한다.
- `src/renderer` React 화면. Node.js API와 DB에 직접 접근하지 않는다.
- `src/shared` 타입, Zod 스키마, 날짜 계산.

## 규칙

- `contextIsolation`과 `sandbox`는 켜고 `nodeIntegration`은 끈 상태를 유지한다.
- IPC 입력은 main에서 Zod로 검증하고, 결과는 `Result<T>`로 돌려준다.
- 날짜는 `YYYY-MM-DD` 문자열로만 다룬다. `toISOString()`으로 오늘 날짜를 만들지 않는다.
- 반복 일정은 `tasks`에 규칙 한 줄로 저장하고, 완료하거나 건너뛴 날짜만 `task_occurrences`에 기록한다. 날짜별로 복사하지 않는다.
- 화면의 변경 요청은 `store.ts`의 `save()`로 보낸다. 그래야 다른 화면도 함께 새로 고쳐진다.
- 색은 `styles.css`의 테마 변수(`primary`, `soft`, `page` 등)만 쓴다.
- 흰 글씨가 올라가는 배경에는 `button` 색을 쓴다(명암비 4.5 이상). `primary`는 아이콘과 장식용이다.
- 사용자에게 보여줄 오류는 `UserError`로 던진다. 그 밖의 오류는 공통 문구로 바뀌고 로그에만 남는다.
- 표를 추가하거나 열을 바꾸면 `shared/backup.ts`와 `backupRepository.ts`도 함께 고친다.
- 배포한 DB 마이그레이션은 고치지 않고 새 항목을 추가한다.
- 설정은 `DesktopSettings.update()`로만 바꾼다. 화면과 트레이가 같은 상태를 보게 하기 위해서다.
- 창의 닫기는 트레이로 숨기기이고, 종료는 트레이 메뉴에서 한다.
- 로그인, 클라우드, 서버는 넣지 않는다. 캐릭터는 직접 만들거나 사용 허가된 것만 쓴다.

## 작업 방식

- 코드 수정 전 현재 파일 구조와 기존 구현을 확인한다.
- 단계별로 구현하고 각 단계마다 실행하고 테스트한다.
- 기존 기능을 임의로 삭제하거나 대규모 리팩터링하지 않는다.
- 각 작업 후 변경 파일, 핵심 구현, 실행 방법, 테스트 결과를 요약한다.
- 중요한 설계 결정은 선택지와 장단점을 제시한다.

## 개발 단계

1. MVP: 할 일 CRUD, 날짜별 목록, 개인/업무, SQLite, 항상 위
2. Desktop: 창 위치/크기 기억, 트레이, 단축키, 자동 실행
3. Planner: 달력, 메모, D-day, 반복 일정, 테마
4. Quality: 백업/복원, 오류 처리, 접근성
5. Release: 설치 파일, README, 시연 자료

## AI 협업 원칙

- Claude Code를 메인 개발자로 사용한다.
- GPT는 코드 리뷰, 오류 원인 분석, 아키텍처 검토에 활용한다.
- Gemini는 UI/UX 디자인, 화면 구성, 사용성 개선에 활용한다.
- 다른 AI의 의견은 참고 자료로 취급하고 무조건 적용하지 않는다.
- 의견이 충돌하면 근거와 장단점을 비교한 뒤 최종 결정한다.
- 코드 수정과 테스트 결과는 Claude가 직접 확인한다.
- 외부 AI에 공유하기 전 비밀 정보와 개인정보를 제거한다.
