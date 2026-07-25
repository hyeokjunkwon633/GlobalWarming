# 지구온난화 탐구 홈페이지 — 교사/학생 분리 배포판

`교사학생분리_계획.md`(상위 폴더)의 결정 사항을 그대로 구현한 GitHub Pages 배포용 폴더입니다.
기존 "단일 HTML 파일" 원칙은 실시간 취합(Firebase Firestore)이 필요해지면서 제거되었고,
대신 **역할별로 파일을 분리**했습니다.

## 파일 구성

| 파일 | 역할 |
|---|---|
| `index.html` | 학생용 페이지. 기존 6개 메뉴(메인/탐구안내/시뮬레이터/자료실/갤러리/제출) 그대로, 로그인 불필요 |
| `teacher.html` | 교사용 페이지. Firebase 로그인 게이트 뒤에 실시간 현황판·내보내기·초기화 기능이 숨어 있음 |
| `common.js` | 두 페이지가 함께 쓰는 ES 모듈 — Firebase 초기화, SITE_DATA, 기후 시뮬레이터 엔진, Firestore/Auth/Storage 유틸 |
| `firestore.rules` | Firebase 콘솔에 그대로 붙여넣을 Firestore 보안 규칙 |
| `storage.rules` | Firebase 콘솔에 그대로 붙여넣을 Storage(제출 첨부 이미지) 보안 규칙 |

`index.html`/`teacher.html`은 각각 `<script type="module">`에서 `common.js`를 `import`합니다.
빌드 도구 없이 GitHub Pages에 세 파일을 그대로 올리면 됩니다(정적 호스팅, 서버 코드 없음).

## 배포 전 반드시 해야 하는 일 (코드 밖, Firebase 콘솔 작업)

이 폴더의 코드는 완성되어 있지만, 아래 4가지는 **콘솔에서 사람이 직접 해야** 실제로 동작합니다.
(`common.js`는 이미 기존 프로젝트 `globalwarming-c9ed2`의 설정값을 그대로 사용합니다.)

1. **Firestore Database 활성화**
   Firebase 콘솔 → `globalwarming-c9ed2` 프로젝트 → Firestore Database → 만들기 (프로덕션 모드 권장, 리전은 `asia-northeast3` 등 가까운 곳)

2. **Authentication 활성화 + 교사 계정 1개 수동 생성**
   Firebase 콘솔 → Authentication → 로그인 방법 → "이메일/비밀번호" 사용 설정
   → Authentication → Users → "사용자 추가"에서 교사 이메일(`hyeokjunkwon63@gmail.com`)과 비밀번호를 직접 생성
   → `teacher.html`에는 회원가입 화면이 없으므로 반드시 이 단계를 먼저 해야 로그인할 수 있습니다.

3. **Firestore 보안 규칙 적용**
   Firebase 콘솔 → Firestore Database → 규칙 탭 → 이 폴더의 `firestore.rules` 내용을 그대로 붙여넣고 게시
   → 규칙 안에 `hyeokjunkwon63@gmail.com`이 하드코딩되어 있습니다. 교사 계정 이메일을 바꾸면
     `firestore.rules`와 `common.js`의 `TEACHER_EMAIL` 두 곳을 함께 수정해야 합니다.

4. **Storage 활성화 + 보안 규칙 적용** (제출 첨부 이미지용)
   Firebase 콘솔 → `globalwarming-c9ed2` 프로젝트 → Build → Storage → 시작하기 (버킷은 기본값 `globalwarming-c9ed2.firebasestorage.app` 그대로)
   → Storage → 규칙 탭 → 이 폴더의 `storage.rules` 내용을 그대로 붙여넣고 게시
   → 마찬가지로 교사 이메일이 하드코딩되어 있으니, 이메일을 바꾸면 `storage.rules`도 함께 수정하세요.

이 4단계를 하기 전까지는 `index.html`의 시뮬레이터는 정상 동작하지만, 제출·갤러리·피드백·교사
로그인은 오류가 납니다(콘솔에 "Firestore Database가 존재하지 않습니다" 류의 오류가 표시됨). 4번을
빼먹으면 제출 자체는 되지만 이미지 첨부만 실패합니다(다른 필드는 정상 저장).

## GitHub Pages 배포 방법

1. 이 폴더(`index.html`, `teacher.html`, `common.js`, 필요하면 `firestore.rules`/`storage.rules`)를 GitHub 저장소 루트 또는 `/docs` 폴더에 커밋 & 푸시
2. 저장소 Settings → Pages → 배포 소스(브랜치/폴더) 지정
3. 배포된 URL로 접속
   - 학생: `https://<user>.github.io/<repo>/` (또는 `/index.html`)
   - 교사: `https://<user>.github.io/<repo>/teacher.html` (로그인 필요)

`teacher.html`은 검색엔진 노출을 막기 위해 `<meta name="robots" content="noindex, nofollow">`가
들어있지만, URL 자체를 아는 사람이라면 누구나 로그인 화면까지는 접속할 수 있습니다. 실제 데이터
보호는 Firebase 로그인 + Firestore 보안 규칙이 담당합니다(§ 리스크 참고).

## 데이터 구조 요약

- `submissions_board` (Firestore) — 실명 없음. 학생 갤러리/게시판이 로그인 없이 실시간 구독
- `submissions_private` (Firestore) — 실명 포함. `teacher.html` 로그인 후에만 읽기 가능
- `feedback` (Firestore) — 모둠명 단위라 실명 없음. 공개 열람, 삭제는 교사만
- `submissions/{제출문서id}/{파일명}` (Firebase Storage) — 제출 첨부 이미지 원본. 이미지 형식·5MB
  이하만 업로드 가능(§ 배포 전 4번 `storage.rules` 참고). 다운로드 URL은 위 두 Firestore 문서의
  `imageUrl` 필드에 저장되어, 갤러리·게시판·교사 화면 모두 이 URL로 이미지를 표시합니다.
- `climate_scenarios_v1` / `climate_draft_v1` / `climate_progress_v1` — 기기별 `localStorage`
  ("내 시나리오" 이력, 제출 폼 임시저장, 탐구 안내 탭 진행 상태 — 서버 저장 불필요한 개인 편의 기능.
  단, 첨부 이미지 파일 자체는 용량 문제로 임시저장 대상에서 제외됩니다)

학생이 제출하면 `submissions_board`(실명 없음)와 `submissions_private`(실명 포함)에 같은 문서
id로 동시에 기록됩니다. 시뮬레이션 결과를 첨부한 경우, 로컬 시나리오의 `{name, inputs, results}`
를 그대로 두 문서에 복사해 넣습니다(교사 페이지가 학생 로컬 스토리지를 조회할 필요가 없도록).

## 남아있는 리스크 (투명하게 공유)

- **쓰기(create)는 로그인 없이 열려 있습니다.** 학생이 로그인 없이 제출할 수 있어야 하므로,
  `submissions_board`/`submissions_private`/`feedback` 모두 `create`는 필드 검증만 통과하면 누구나
  가능합니다. 프로젝트 설정값을 알아낸 제3자가 스팸성 대량 제출을 시도하는 것 자체는 막지 못합니다.
  더 강한 보호가 필요하면 Firebase **App Check**(reCAPTCHA 기반) 도입을 다음 단계로 고려하세요.
- **Firebase apiKey 노출**은 문제가 아닙니다 — 원래 공개되어도 되는 값이며, 실제 접근 제어는
  Firestore 보안 규칙이 담당합니다.
- **이미지 업로드도 로그인 없이 열려 있습니다.** `storage.rules`가 형식(image/*)과 용량(5MB)만
  검증하므로, 제3자가 프로젝트 설정값을 알아내 부적절한 이미지를 대량 업로드하는 것 자체는
  막지 못합니다. 문제가 생기면 Storage 콘솔에서 해당 파일을 직접 삭제하거나, 위 App Check 도입을
  함께 고려하세요.
- 시뮬레이터 탐색 자체(슬라이더 조작, 그래프)는 네트워크 없이도 동작합니다. 제출·갤러리·피드백·
  교사 로그인·이미지 업로드만 인터넷 연결이 필요합니다.

## 이전 버전과의 차이

기존 `집합연수/index.html`(단일 파일, localStorage 전용, 교사 기능이 학생 화면에 노출)은 그대로
두었습니다. 이 폴더가 그 다음 버전으로, `교사학생분리_계획.md` §8 구현 순서를 그대로 따랐습니다.
