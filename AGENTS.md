# AGENTS.md: 라이언스클럽 회원 앱 작업 안내 (Codex 등 코딩 에이전트용)

사용자와는 **한국어**로 소통합니다. 사용자는 개발자가 아니므로 설명은 쉬운 말로 하고, 결과(무엇이 바뀌었고 어디서 확인하는지)부터 말해 주세요.

## 이 앱은 무엇인가
- 라이언스클럽(회원 약 200명) 전용 모바일 웹앱(PWA). 회원수첩(기수별), 일정·참석, 게시판(공지/자유/경조사/사진첩), 회비·결산, 조직도, 역대 회장, 회칙.
- 배포 주소: https://park-incheon.github.io/gachion/ (GitHub Pages, `main` 브랜치 루트가 그대로 배포됨)
- 빌드 도구·프레임워크 없음. 순수 HTML/CSS/JS 한 파일 + Firebase JS SDK(CDN에서 동적 import).

## 파일 구조
| 파일 | 역할 |
|---|---|
| `src/app.html` | **앱 본문(원본). 고칠 때는 여기만 고친다.** CSS·HTML·JS가 한 파일에 있음 |
| `index.html` | 배포용. `python3 tools/build.py`로 `src/app.html`에서 자동 생성 (manifest·아이콘 메타 추가). 직접 고치지 말 것 |
| `tools/build.py` | `src/app.html` → `index.html` 생성 스크립트 |
| `sw.js` | 서비스 워커(오프라인 캐시). 상단 `const C='club-vN'` |
| `manifest.json`, `icon-*.png`, `apple-touch-icon.png` | PWA 설치 정보·아이콘 |
| `firestore.rules` | Firestore 보안 규칙 원본 |
| `firebase.json`, `.firebaserc` | Firebase CLI 설정(규칙 배포·에뮬레이터용). 프로젝트 ID `lionsclub-app-4e6e2` |
| `HANDOFF.md` | 현재 상태, 남은 과제, 사용자에게 확인할 사항 |

## 수정 규칙 (반드시)
1. 앱 수정은 `src/app.html`에서 한다.
2. 수정 후 `python3 tools/build.py`를 실행해 `index.html`을 다시 만든다. 두 파일을 함께 커밋한다.
3. `sw.js`의 캐시 이름 숫자를 올린다(예: `club-v4` → `club-v5`). 안 올리면 이미 설치한 폰에 새 버전이 늦게 퍼진다.
4. 문법 확인: `python3 -c "import re;s=open('index.html').read();print(re.search(r'<script>(.*)</script>',s,re.S).group(1))" > /tmp/app.js && node --check /tmp/app.js`
5. `firestore.rules`를 고쳤다면 **콘솔에 게시해야 적용된다**(아래 참고). 파일만 커밋하면 반영되지 않는다.
6. 비밀값(서비스 계정 키, 개인 토큰, 비밀번호)은 절대 커밋하지 않는다.
   - `src/app.html`의 `FB_CFG`(apiKey 등 Firebase **웹 설정값**)은 공개돼도 되는 값이다. 브라우저에 그대로 내려가도록 설계된 식별자이고, 실제 보호는 `firestore.rules`와 인증이 담당한다. 그러니 이 값은 커밋돼 있어도 된다.

## 코드 구조 (src/app.html의 `<script>`)
- 화면은 해시 라우팅: `#home`, `#members`, `#m-<회원id>`, `#events`, `#board`, `#board-<게시판>`, `#p-<글id>`, `#more`, `#money`, `#org`, `#presidents`, `#rules`, `#install`, `#settings`, `#approve`.
  `render()`가 `vXxx()` 함수로 HTML 문자열을 만들고 `bind()`가 이벤트를 붙인다.
- 상태는 메모리 객체 `S` 하나: `S.club`, `S.rules`, `S.dues`, `S.members`, `S.events`, `S.posts`, `S.ledger`, `S.presidents`, `S.me`(내 회원 id), `S.admin`.
- **저장 방식**: 화면 코드는 `S`를 고친 뒤 `save()`만 부른다. `save()` → `sync()`가 직전 서버 상태(`last`)와 비교해서 바뀐 문서·필드만 Firestore에 쓴다(새 항목 `setDoc`, 바뀐 필드 `updateDoc`, 사라진 항목 `deleteDoc`). 1단계 중첩 객체(예: `events.att`, `meta.dues`, `meta.club`)는 필드 단위(`att.<회원id>`)로 쓴다.
- 서버 → 화면: `listen()`이 각 컬렉션에 `onSnapshot`을 걸어 `S`를 갱신하고 다시 그린다(입력 중이면 포커스가 빠질 때까지 미룸).
- 체험 모드(`DEMO`): 주소가 `LIVE_HOSTS`(park-incheon.github.io, localhost, 127.0.0.1) 밖이거나 `?demo`가 붙으면 Firebase 없이 이 기기 localStorage에만 저장. 미리보기용.

## Firebase 구성
- 콘솔: https://console.firebase.google.com/project/lionsclub-app-4e6e2 (요금제: Spark 무료)
- 사용 중: Authentication(Google 로그인), Cloud Firestore(기본 DB, 서울 리전). Storage는 쓰지 않음(사진은 축소한 data URL로 문서 안에 저장).
- 승인된 도메인(Authentication > 설정): localhost, park-incheon.github.io 등. 배포 주소를 바꾸면 여기에 추가해야 로그인된다.
- 데이터 구조:
  - `meta/public`: `{name, ready}` 누구나 읽기(로그인 화면에 클럽 이름 표시)
  - `meta/club`: `{owner, club, rules, dues}` 클럽 설정·회칙·월별 회비 납부자 목록
  - `members/{id}`, `events/{id}`, `posts/{id}`, `ledger/{id}`, `presidents/{id}`: 항목 하나당 문서 하나(문서 안에도 `id` 필드)
  - `users/{uid}`: 승인된 계정 `{email, name, memberId, admin}` (memberId = 회원수첩의 누구인지)
  - `requests/{uid}`: 가입 요청 `{email, name, at}`
- 권한 요약(자세한 건 `firestore.rules`): 승인된 계정만 읽기. 관리자는 전부 쓰기. 일반 회원은 본인 회원정보(직책·기수 제외), 본인 참석 여부, 글쓰기(공지 제외), 댓글, 본인 글 삭제만.
- 로그인 흐름: 로그인 → `users/{uid}` 있으면 입장 / 없으면 `requests/{uid}` 생성 후 "승인 대기" → 관리자가 더보기 > 가입 승인에서 회원과 연결해 승인.
  DB가 비어 있을 때 첫 로그인한 사람이 "처음 설정"으로 첫 관리자가 된다.
- 문서 1개 최대 1MiB: 사진은 `resizeImg()`로 줄인다(게시글 760px, 프로필·로고 320px, 글당 최대 6장).

## 배포
- `main`에 푸시하면 GitHub Pages가 1~2분 안에 자동 배포. 확인: https://park-incheon.github.io/gachion/
- 보안 규칙 배포(둘 중 하나):
  - 콘솔: Firestore > 규칙 탭에 `firestore.rules` 내용을 붙여넣고 "게시"
  - CLI: `npx firebase-tools login` 후 `npx firebase-tools deploy --only firestore:rules` (저장소 루트에서)

## 로컬 확인
- `python3 -m http.server 8000` 후 http://localhost:8000/ (실제 Firebase에 연결됨: 진짜 데이터이니 주의)
- 데이터 영향 없이 화면만 보려면 http://localhost:8000/?demo
