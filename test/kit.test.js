process.env.TZ = 'Asia/Seoul';
const test = require('node:test'); const assert = require('node:assert');
const K = require('../kit.js');

test('진단: 모두 예면 ok', () => { const a = {}; for (const q of K.QUESTIONS) a[q.id] = true; const r = K.diagnose(a); assert.equal(r.ok, true); assert.equal(r.fails.length, 0); });
test('진단: 자동 삭제 3개월이면 그 이유를 알려 줌', () => { const a = {}; for (const q of K.QUESTIONS) a[q.id] = true; a.autodel = false; const r = K.diagnose(a); assert.equal(r.ok, false); assert.deepEqual(r.fails.map(f => f.id), ['autodel']); assert.match(r.fails[0].why, /3개월/); });
test('진단 문항 7개, 답 안 한 문항은 unknown', () => { assert.equal(K.QUESTIONS.length, 7); assert.equal(K.diagnose({}).unknown.length, 7); });
test('JSON: 영어·한국어 제목, 광고·검색 기록 제외', () => {
  const j = JSON.stringify([
    { header: 'YouTube', title: 'Watched 고양이 영상', titleUrl: 'https://www.youtube.com/watch?v=a', subtitles: [{ name: '고양이 일기' }], time: '2026-03-01T12:00:00.000Z' },
    { header: 'YouTube', title: '김치볶음밥을(를) 시청했습니다.', titleUrl: 'https://www.youtube.com/watch?v=b', subtitles: [{ name: '요리하는 곰' }], time: '2026-03-02T12:00:00.000Z' },
    { header: 'YouTube', title: 'Watched 광고', titleUrl: 'https://www.youtube.com/watch?v=c', details: [{ name: 'From Google Ads' }], time: '2026-03-02T12:00:00.000Z' },
    { header: 'YouTube', title: 'Searched for 고양이', titleUrl: 'https://www.youtube.com/results?search_query=x', time: '2026-03-02T12:00:00.000Z' },
  ]);
  const r = K.parseHistory(j); assert.equal(r.format, 'json'); assert.equal(r.entries.length, 2);
  assert.equal(r.entries[0].title, '고양이 영상'); assert.equal(r.entries[1].title, '김치볶음밥'); assert.equal(r.entries[1].channel, '요리하는 곰');
});
test('HTML: 한국어·영어 날짜', () => {
  const cell = (t, c, d) => `<div class="outer-cell"><div class="content-cell mdl-cell mdl-cell--6-col mdl-typography--body-1"><a href="https://www.youtube.com/watch?v=x">${t}</a>을(를) 시청했습니다.<br><a href="https://www.youtube.com/channel/y">${c}</a><br>${d}<br></div></div>`;
  const h = '<html><body>' + cell('첫 영상', '채널A', '2026. 11. 30. 오후 9:05:12 KST') + cell('둘째', '채널B', 'Nov 3, 2026, 7:01:00 AM KST') + '</body></html>';
  const r = K.parseHistory(h); assert.equal(r.format, 'html'); assert.equal(r.entries.length, 2);
  assert.equal(r.entries[0].time.getHours(), 21); assert.equal(r.entries[1].time.getMonth(), 10); assert.equal(r.entries[1].time.getHours(), 7);
});
test('날짜: 오전 12시는 0시', () => { assert.equal(K.parseDateText('2026. 1. 2. 오전 12:30:00').getHours(), 0); assert.equal(K.parseDateText('Jan 2, 2026, 12:30:00 PM').getHours(), 12); });
test('요약: 채널 순위·연속 일수·가장 많이 본 시간', () => {
  const mk = (d, h, c, t) => ({ title: t || 'v', channel: c, time: new Date(2026, 0, d, h), music: false });
  const es = [mk(1, 21, 'A'), mk(2, 21, 'A'), mk(3, 21, 'B'), mk(5, 8, 'A', 'x'), mk(5, 9, 'C', 'x'), { title: 'm', channel: 'M', time: new Date(2026, 0, 6, 1), music: true }, mk(1, 3, 'Z', 'old')];
  es[6].time = new Date(2025, 0, 1, 3);
  const s = K.summarize(es, 2026);
  assert.equal(s.total, 5); assert.equal(s.topChannels[0].name, 'A'); assert.equal(s.topChannels[0].n, 3); assert.equal(s.streak, 3); assert.equal(s.peakHour, 21); assert.equal(s.activeDays, 4);
  assert.deepEqual(s.rewatch, { title: 'v', n: 3 });
});
test('예시 데이터 640개 → 카드 SVG', () => {
  const s = K.summarize(K.parseHistory(JSON.stringify(K.sample(2026))).entries, 2026);
  assert.equal(s.total, 640); assert.ok(s.topChannels.length === 5);
  const svg = K.toCardSVG(s, { sample: true }); assert.match(svg, /^<svg/); assert.match(svg, /예시 데이터/); assert.ok(!/NaN|undefined/.test(svg));
});
test('빈 기록·잘못된 파일', () => { assert.equal(K.parseHistory('').entries.length, 0); assert.equal(K.parseHistory('[bad').format, 'bad-json'); assert.equal(K.summarize([], 2026).total, 0); assert.ok(!/NaN|undefined/.test(K.toCardSVG(K.summarize([], 2026)))); });
test('카드 글자 escape', () => { const s = K.summarize([{ title: '<b>', channel: 'A&B<', time: new Date(2026, 1, 1, 10), music: false }], 2026); const svg = K.toCardSVG(s); assert.match(svg, /A&amp;B&lt;/); assert.ok(!svg.includes('A&B<')); });
test('외부 요청 코드 없음', () => { const src = require('fs').readFileSync(__dirname + '/../kit.js', 'utf8'); assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket/.test(src)); });
