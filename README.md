# 라이언스클럽 회원 앱

라이언스클럽 회원 전용 앱: 기수별 회원수첩, 일정 참석, 게시판, 회비 장부를 담은 모임 관리 웹앱(PWA).

- 주소: https://park-incheon.github.io/gachion/
- `src/app.html`: 앱 본문(원본). `python3 tools/build.py`로 `index.html`(배포용)을 만든다.
- 데이터: Firebase(구글 로그인 + Firestore). 관리자가 승인한 회원만 볼 수 있고, 모든 기기에서 같은 데이터가 보인다.
- 작업 안내는 [AGENTS.md](AGENTS.md), 현재 상태와 남은 과제는 [HANDOFF.md](HANDOFF.md).
