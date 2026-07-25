# 지구온난화 탐구 홈페이지 — 교사/학생 분리 배포판 (Google 로그인 적용)

`교사학생분리_계획.md`(상위 폴더)의 결정 사항을 그대로 구현한 GitHub Pages 배포용 폴더입니다.
기존 "단일 HTML 파일" 원칙은 실시간 취합(Firebase Firestore)이 필요해지면서 제거되었고,
대신 **역할별로 파일을 분리**했습니다. 또한 이번 버전부터 교사·학생 모두 **Google 계정 로그인**이
필요하며, 학생은 교사의 승인을 받아야 수업 자료를 이용할 수 있습니다.

## 파일 구성

| 파일 | 역할 |
|---|---|
| `index.html` | 학생용 페이지. Google 로그인 → 참여 신청 → 교사 승인 후에만 6개 메뉴(메인/탐구안내/시뮬레이터/자료실/갤러리/제출) 전체가 열립니다 |
| `teacher.html` | 교사용 페이지. Google 로그인 후 미리 교사로 등록된 계정만 대시보드(실시간 현황판·학생 승인 관리·내보내기·초기화)에 들어갈 수 있습니다 |
| `common.js` | 두 페이지가 함께 쓰는 ES 모듈 — Firebase 초기화, SITE_DATA, 기후 시뮬레이터 엔진, Google 로그인·역할/승인·Firestore 유틸 |
| `firestore.rules` | Firebase 콘솔에 그대로 붙여넣을 Firestore 보안 규칙 |

`index.html`/`teacher.html`은 각각 `<script type="module">`에서 `common.js`를 `import`합니다.
빌드 도구 없이 GitHub Pages에 네 파일을 그대로 올리면 됩니다(정적 호스팅, 서버 코드 없음).

메인 화면의 "학생/교사" 선택(= 어느 URL로 들어가는지)은 어느 로그인 화면으로 이동할지 정할 뿐,
그 자체로 역할을 부여하지 않습니다. 실제 역할·승인 여부는 항상 Firestore로 판별합니다.

## 배포 전 반드시 해야 하는 일 (코드 밖, Firebase 콘솔 작업)

이 폴더의 코드는 완성되어 있지만, 아래 항목은 **콘솔에서 사람이 직접 해야** 실제로 동작합니다.
(`common.js`는 이미 기존 프로젝트 `globalwarming-c9ed2`의 설정값을 그대로 사용합니다.)

1. **Firestore Database 활성화**
   Firebase 콘솔 → `globalwarming-c9ed2` 프로젝트 → Firestore Database → 만들기 (프로덕션 모드 권장, 리전은 `asia-northeast3` 등 가까운 곳)

2. **Authentication에서 Google 로그인 방법 사용 설정**
   Firebase 콘솔 → Authentication → Sign-in method → **Google** 공급자 사용 설정
   (이메일/비밀번호 방식은 더 이상 쓰지 않으므로 꺼도 됩니다.)

3. **Authorized domains(승인된 도메인) 등록**
   Firebase 콘솔 → Authentication → Settings → Authorized domains에 실제 배포 도메인(GitHub Pages 또는
   Vercel 등)을 등록합니다. `https://`, 경로, 마지막 슬래시는 제외하고 도메인만 입력하세요.
   예) `<user>.github.io` (O), `https://<user>.github.io/` (X)
   ⚠️ 이 등록은 "그 도메인에서 로그인을 허용"할 뿐, 학생·교사 역할을 부여하지 않습니다.

4. **교사 계정을 `roles` 컬렉션에 수동 등록**
   1) 교사가 `teacher.html`에 접속해 Google 계정으로 한 번 로그인을 시도합니다(승인 전이라 "교사
      권한이 없습니다" 화면이 뜨는데, 이 화면에 본인 이메일과 **UID**가 표시됩니다).
   2) 관리자는 Firebase 콘솔 → Firestore Database → `roles` 컬렉션에서, 그 **UID를 문서 ID**로
      하는 문서를 만들고 아래 필드를 입력합니다.
      ```
      role: "teacher"        (string)
      active: true            (boolean)
      classes: ["1모둠","2모둠","3모둠","4모둠","5모둠"]   (array, 담당 학급 — 표시/기록용)
      ```
   3) 저장 후 교사가 `teacher.html`을 새로고침하면 대시보드가 열립니다.
   - 교사를 여러 명 등록하려면 각 교사의 UID로 같은 방식으로 문서를 추가하면 됩니다.
   - `roles` 컬렉션은 브라우저에서 절대 쓸 수 없도록 규칙으로 막혀 있어(§ Firestore 보안 규칙),
     반드시 콘솔(또는 Admin SDK)에서만 등록·수정할 수 있습니다.

5. **Firestore 보안 규칙 적용**
   Firebase 콘솔 → Firestore Database → 규칙 탭 → 이 폴더의 `firestore.rules` 내용을 그대로 붙여넣고 게시

이 단계들을 하기 전까지는 로그인 자체가 되지 않거나(2·3단계 누락), 로그인은 되어도 교사
대시보드·학생 승인·제출·갤러리·피드백이 모두 막힙니다(권한 오류가 표시됨).

## 학생이 처음 로그인했을 때 흐름

1. `index.html`에서 "Google 계정으로 로그인" → 처음 로그인한 계정이면 **참여 신청** 화면이 뜹니다
   (이름 확인 + 모둠 선택 후 "참여 신청 보내기").
2. 신청 직후에는 **승인 대기중** 화면만 보이고, 탐구 안내·시뮬레이터·자료실 등 어떤 메뉴도 열리지
   않습니다(사이트 전체 잠금).
3. 교사가 `teacher.html` 상단 "참여 승인 대기" 목록에서 모둠을 확인하고 **승인**을 누르면, 학생
   화면이 실시간으로 자동 전환되어 전체 메뉴를 쓸 수 있게 됩니다.
4. 반려된 학생은 "반려됨" 화면만 보며, 교사가 명단에서 다시 "대기로" 되돌려야 재신청 화면이 뜹니다.
5. 제출 폼의 "이름"과 "모둠"은 Google 로그인·참여 신청 시 등록된 값이 자동으로 채워지고 수정할
   수 없습니다(다른 학생 이름·모둠 도용 방지). 갤러리의 "상호 피드백 작성" 폼도 동일하게 이름·모둠이
   고정되며, 이 이름은 `feedback_private`에 기록되어 교사만 볼 수 있고 다른 학생에게는 공개되지
   않습니다(동료 피드백 게시판 자체는 계속 익명 유지).

학생·일반 교사는 브라우저에서 자신의 역할·승인 상태·담당 모둠을 스스로 바꿀 수 없습니다 —
이 값들은 모두 Firestore 보안 규칙상 교사(또는 관리자)만 바꿀 수 있습니다.

## GitHub Pages 배포 방법

1. 이 폴더(`index.html`, `teacher.html`, `common.js`, 필요하면 `firestore.rules`)를 GitHub 저장소 루트 또는 `/docs` 폴더에 커밋 & 푸시
2. 저장소 Settings → Pages → 배포 소스(브랜치/폴더) 지정
3. 배포된 URL로 접속
   - 학생: `https://<user>.github.io/<repo>/` (또는 `/index.html`)
   - 교사: `https://<user>.github.io/<repo>/teacher.html`
4. 배포 도메인을 위 "Authorized domains"에 등록하지 않으면 로그인 팝업에서
   `auth/unauthorized-domain` 오류가 납니다.

`teacher.html`은 검색엔진 노출을 막기 위해 `<meta name="robots" content="noindex, nofollow">`가
들어있지만, URL 자체를 아는 사람이라면 누구나 로그인 화면까지는 접속할 수 있습니다. 실제 데이터
보호는 Google 로그인 + `roles` 컬렉션 기반 역할 확인 + Firestore 보안 규칙이 담당합니다.

## 데이터 구조 요약

- `roles` (Firestore) — 교사 역할 등록부. 문서 ID = 사용자 UID. `{ role, active, classes }`.
  관리자가 콘솔에서만 생성·수정 가능(§ 배포 전 4단계).
- `enrollments` (Firestore) — 학생 참여 신청/승인 상태. 문서 ID = 사용자 UID.
  `{ email, displayName, group, status:'pending'|'approved'|'rejected', createdAt }`.
  학생 본인은 최초 1회 생성(신청)만 가능하고, 이후 상태·모둠 변경은 교사만 가능합니다.
- `submissions_board` (Firestore) — 실명 없음. 승인된 학생·교사만 실시간 구독 가능
- `submissions_private` (Firestore) — 실명 포함. `teacher.html` 로그인(교사 확인) 후에만 읽기 가능
- `feedback` (Firestore) — 모둠명 단위라 실명 없음. 승인된 학생·교사만 열람, 삭제는 교사만
- `feedback_private` (Firestore) — `feedback`과 같은 문서 id로 동시 기록되는 실명 포함본. 작성자
  도용 방지·책무성 확인용이며, 교사만 열람 가능(동료 학생에게는 공개되지 않음). 삭제 시 `feedback`과
  함께 지워집니다.
- `climate_scenarios_v1` / `climate_draft_v1` / `climate_progress_v1` — 기기별 `localStorage`
  ("내 시나리오" 이력, 제출 폼 임시저장, 탐구 안내 탭 진행 상태 — 서버 저장 불필요한 개인 편의 기능)

학생이 제출하면 `submissions_board`(실명 없음)와 `submissions_private`(실명 포함)에 같은 문서
id로 동시에 기록됩니다. 제출 폼에는 시뮬레이션 결과 첨부 항목이 없으며(과거 버전에는 있었으나
제거됨), 텍스트 내용만 기록됩니다.

갤러리·상호 피드백 게시판은 이전 버전과 동일하게, 승인된 학생이라면 **다른 모둠의 (익명) 제출물도
모두 보고 서로 피드백을 남길 수 있습니다.** (학생별로 자기 것만 보이도록 제한하지는 않습니다 —
동료 학습·상호 피드백이라는 원래 수업 설계를 유지하기 위한 의도적인 선택입니다.) 갤러리는 "전체 /
정책 제안서 / 성찰일지" 탭으로 유형을 구분해서 볼 수 있습니다.

교사는 `teacher.html` 제출 목록 표와 상세 모달에서 제출물을 삭제할 수 있습니다. 제출물을 삭제하면
`submissions_board`/`submissions_private`와, 그 제출물에 달린 `feedback`/`feedback_private`
피드백까지 함께 삭제됩니다(고아 데이터 방지).

## 남아있는 리스크 (투명하게 공유)

- **Firebase apiKey 노출**은 문제가 아닙니다 — 원래 공개되어도 되는 값이며, 실제 접근 제어는
  Google 로그인 + Firestore 보안 규칙이 담당합니다.
- 로그인 팝업이 차단되는 브라우저 설정(팝업 차단, 시크릿 모드 등)에서는 로그인이 안 될 수
  있습니다. 이 경우 팝업 차단을 해제하도록 안내하세요.
- 승인된 학생 계정이 공유되면(같은 Google 계정을 여러 학생이 씀) 개별 식별이 어려워집니다 —
  1인 1계정 사용을 안내해주세요.
- 시뮬레이터 탐색 자체(슬라이더 조작, 그래프)는 로그인 후에는 네트워크 없이도 동작합니다.
  로그인·참여 신청·제출·갤러리·피드백·교사 대시보드는 인터넷 연결이 필요합니다.

## 이전 버전과의 차이

- 교사 로그인 방식을 이메일/비밀번호 → **Google 로그인**으로 변경했습니다.
- 학생도 이제 **Google 로그인 + 교사 승인**이 필요합니다(이전에는 로그인 없이 바로 이용 가능했습니다).
- 교사 권한 판별을 하드코딩된 이메일 비교에서 **Firestore `roles` 컬렉션 기반**으로 변경했습니다
  (여러 교사 계정 등록·비활성화가 쉬워졌습니다).
- `firestore.rules`가 "로그인 없이 쓰기 허용"에서 "승인된 학생/교사만 읽기·쓰기 허용"으로 강화되었습니다.

기존 `집합연수/index.html`(단일 파일, localStorage 전용, 교사 기능이 학생 화면에 노출)은 그대로
두었습니다. 이 폴더가 그 다음 버전으로, `교사학생분리_계획.md` §8 구현 순서를 그대로 따랐습니다.
