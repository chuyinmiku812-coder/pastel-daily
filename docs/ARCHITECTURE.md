# 구조 설명

## 프로세스와 책임

```mermaid
flowchart LR
  subgraph renderer["renderer (샌드박스)"]
    UI["React 화면"] --> Store["store.ts<br/>읽기와 변경 알림"]
  end
  subgraph preload
    API["window.api<br/>허용된 함수만"]
  end
  subgraph main["main (Node.js)"]
    IPC["ipc.ts<br/>발신 화면 확인, Zod 검증"]
    IPC --> Repo["Repository"]
    IPC --> Settings["DesktopSettings"]
    IPC --> Backup["BackupService"]
    Tray["트레이, 단축키"] --> Settings
    Backup --> Repo
    Settings --> Repo
    Repo --> DB[("SQLite")]
  end
  Store --> API -- "ipcRenderer.invoke" --> IPC
  Settings -. "settings:changed" .-> API
```

| 위치 | 하는 일 | 하지 않는 일 |
| --- | --- | --- |
| `src/main` | 창, 트레이, 파일, DB, 입력 검증 | 화면 그리기 |
| `src/preload` | 정해진 채널을 부르는 함수 노출 | `ipcRenderer` 자체 노출 |
| `src/renderer` | 화면과 사용자 입력 | Node.js, DB 접근 |
| `src/shared` | 타입, 검증 규칙, 날짜/반복/D-day/계산 로직 | Electron에 의존하는 코드 |

계산 로직이 Electron에 의존하지 않아서 앱을 띄우지 않고 테스트할 수 있습니다.

## IPC

모든 요청은 [`ipc.ts`](../src/main/ipc.ts)의 한 함수를 거칩니다.

1. 요청을 보낸 화면의 주소가 앱 자신의 화면인지 확인합니다.
2. 인자를 Zod로 검증합니다. 정의하지 않은 필드가 있으면 거부합니다.
3. 결과를 `{ ok: true, data }` 또는 `{ ok: false, message }`로 돌려줍니다. 예상하지 못한 오류의 내용은 로그에만 남기고 화면에는 공통 문구를 보냅니다.

| 묶음 | 채널 |
| --- | --- |
| 할 일 | `tasks:list`, `create`, `update`, `set-completed`, `remove` |
| 메모, D-day | `memos:*`, `ddays:*` (`list`, `create`, `update`, `remove`) |
| 데이터 | `data:export`, `restore`, `reset` |
| 창, 설정 | `window:minimize`, `close`, `reset-bounds`, `settings:get`, `update` |
| main → 화면 | `settings:changed` |

## 보안 설정

| 설정 | 막는 것 |
| --- | --- |
| `contextIsolation`, `sandbox` 켬, `nodeIntegration` 끔 | 화면 코드가 Node.js와 파일에 접근하는 것 |
| 새 창 차단, 외부 주소 이동 차단 | 앱 창 안에서 다른 사이트가 열리는 것 |
| 권한 요청 거부 | 카메라, 위치 등 쓰지 않는 권한 |
| CSP `default-src 'none'`, `script-src 'self'` | 외부 스크립트와 네트워크 요청 |
| SQL 매개변수 바인딩 | 입력값이 SQL로 실행되는 것 |
| Electron Fuses (설치본) | 앱을 일반 Node.js처럼 실행하거나 앱 코드를 바꿔치기하는 것 |

데이터 파일은 암호화하지 않습니다. 같은 Windows 계정으로 실행되는 다른 프로그램은 읽을 수 있습니다.

## 데이터베이스

```mermaid
erDiagram
  tasks ||--o{ task_occurrences : "반복 일정의 날짜별 기록"
  tasks {
    TEXT id PK
    TEXT title
    TEXT date "YYYY-MM-DD, 반복이면 시작일"
    TEXT category "personal | work"
    TEXT priority "low | normal | high"
    INTEGER completed "한 번만 하는 일의 완료"
    TEXT repeat_rule "NULL이면 한 번"
    TEXT repeat_until "반복의 마지막 날"
    TEXT created_at
    TEXT updated_at
  }
  task_occurrences {
    TEXT task_id PK, FK
    TEXT date PK
    INTEGER completed
    INTEGER skipped "이 날만 지움"
  }
  memos {
    TEXT id PK
    TEXT title
    TEXT content
    TEXT created_at
    TEXT updated_at
  }
  ddays {
    TEXT id PK
    TEXT title
    TEXT target_date
    TEXT type "anniversary | deadline"
    TEXT created_at
  }
  settings {
    TEXT key PK
    TEXT value "JSON"
  }
```

스키마 버전은 `PRAGMA user_version`에 저장하고, [`database.ts`](../src/main/database.ts)의 목록을
순서대로 적용합니다. 각 단계는 트랜잭션이라 중간에 실패하면 이전 상태로 돌아갑니다.

## 테스트

`npm test`로 실행하는 단위 테스트는 다음을 다룹니다.

- 날짜와 반복 계산: 월말, 윤년, 요일, 연도 넘김
- 입력 검증과 백업 파일 검사: 잘린 파일, 다른 프로그램의 JSON, 중복, 없는 날짜
- 저장소: 임시 SQLite로 CRUD, 재실행 후 유지, 이전 버전 DB 업그레이드
- 창 위치 복원: 모니터 분리, 해상도 변경
- 계산기: 연산 순서, 소수 오차, 0으로 나누기
