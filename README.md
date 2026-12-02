# 나만의 시청 리캡 (watch-recap-maker)

**체험:** https://kabarunnie.github.io/watch-recap-maker/

1. **리캡이 안 뜰 때 진단** — YouTube 고객센터 「YouTube Recap 확인 및 공유하기」의 조건 7가지(로그인, 만 13세·감독 대상 계정, 시청 기록 일시중지, 자동 삭제 3개월, 1~11월 기록, 브랜드 계정 위임 사용자, 앱 최신 버전)를 예/아니요로 확인해요.
2. **내 기록으로 나만의 리캡** — Google 테이크아웃에서 받은 시청 기록 파일(`watch-history.json` 또는 `.html`)을 넣으면 많이 본 채널 5개, 가장 많이 본 시간·요일·달, 연속 시청 일수를 세어 1080×1350 카드(PNG)로 저장해요.

- 파일은 **내 브라우저 안에서만** 읽어요. 서버·분석 도구·외부 요청이 없어요.
- AI를 쓰지 않는 간단한 집계예요. YouTube 공식 리캡과 결과가 다를 수 있어요.
- 예시 데이터는 가상의 채널·영상 이름이에요.

## 개발

```
npm test   # node --test (11개)
```

정적 파일 3개(`index.html`, `kit.js`, 테스트)뿐이라 `index.html`을 더블클릭해도 열려요.

## 라이선스

MIT © 2026 kabarunnie · YouTube·Google과 관계없는 개인 제작물이에요.
