# 우리의 날들

1000일 기념 모바일 웹. 사진과 일정 데이터는 AES-GCM으로 암호화되어 `docs/`에 배포됩니다.

- 소스: `src/index.html`, `src/data.json`
- 빌드: `node build.mjs "<암호>"` (사진 원본은 저장소에 올리지 않음, `build/photos`에서 읽음)
- 배포: GitHub Pages (`main` 브랜치 `/docs`), 도메인 koobong.co.kr
