/* 나만의 시청 리캡 — 리캡 안 뜰 때 진단 + 구글 테이크아웃 시청 기록 파일로 나만의 리캡 카드 만들기.
   모든 계산은 내 브라우저 안에서만 해요(파일을 어디로도 보내지 않음). YouTube와 관계없는 개인 제작물(MIT).
   진단 문항 근거: YouTube 고객센터 「YouTube Recap 확인 및 공유하기」(support.google.com/youtube/answer/16723638, 2026-12-02 확인). */
(function (root) {
  'use strict';
  const HELP = 'https://support.google.com/youtube/answer/16723638?hl=ko';

  // ── 1. 리캡 안 뜰 때 진단 ──
  const QUESTIONS = [
    { id: 'login', q: '평소에 동영상을 보는 계정으로 로그인해서 열었나요?', no: '로그인하지 않았거나 다른 계정이면 리캡이 안 보여요. 평소 쓰는 계정으로 로그인해 주세요.' },
    { id: 'age', q: '만 13세 이상이고, 감독 대상(보호자 관리) 계정이 아닌가요?', no: '만 13세 미만이거나 감독 대상 계정은 리캡이 제공되지 않아요.' },
    { id: 'history', q: '올해 시청 기록을 일시중지한 적이 없나요?', no: '시청 기록을 멈춘 기간은 집계되지 않아요. 지금도 멈춰 있으면 리캡이 안 보여요.' },
    { id: 'autodel', q: '시청 기록 자동 삭제가 「3개월」로 설정돼 있지 않나요?', no: '자동 삭제가 3개월이면 데이터가 집계되지 않아 리캡이 안 보여요.' },
    { id: 'enough', q: '1~11월에 여러 채널의 동영상을 꽤 봤나요?', no: '1~11월 시청 기록이 충분하지 않거나, 여러 채널·동영상이 섞여 있지 않으면 리캡이 안 만들어져요.' },
    { id: 'brand', q: '브랜드 계정의 관리자·편집자 권한으로 들어간 게 아닌가요?', no: '브랜드 계정의 관리자·편집자 같은 위임 사용자는 리캡을 쓸 수 없어요. 기본 소유자 계정으로 열어 주세요.' },
    { id: 'app', q: '유튜브 앱이 최신 버전인가요?', no: '앱을 최신 버전으로 업데이트하고 다시 열어 보세요.' },
  ];
  const WAYS = [
    '앱: 화면 아래 프로필 사진(내 페이지) → 「2026년 Recap을 확인해 보세요!」 배너',
    '바로 가기: youtube.com/recap',
    '실수로 지웠다면: myactivity.google.com → 기타 활동 → YouTube 사용자 의견 → 그날의 「닫힌 섹션」 복구',
  ];
  function diagnose(ans) {
    const fails = QUESTIONS.filter(q => ans[q.id] === false);
    const unknown = QUESTIONS.filter(q => ans[q.id] === undefined || ans[q.id] === null);
    return { ok: fails.length === 0, fails: fails.map(q => ({ id: q.id, why: q.no })), unknown: unknown.map(q => q.id), ways: WAYS, source: HELP };
  }

  // ── 2. 시청 기록 파일 읽기 (JSON / HTML) ──
  const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
  function cleanTitle(t) {
    return strip(t).replace(/^Watched\s+/i, '').replace(/\s*을\(를\)\s*시청했습니다\.?$/, '').replace(/\s*시청함$/, '').trim();
  }
  function isAd(e) {
    const det = (e.details || []).map(d => d.name || '').join(' ');
    return /Google Ads|Google 광고/i.test(det);
  }
  function parseJSON(arr) {
    const out = [];
    for (const e of arr) {
      if (!e || typeof e !== 'object' || !e.time) continue;
      if (isAd(e)) continue;
      const url = e.titleUrl || '';
      if (url && !/youtube\.com\/watch|youtu\.be\//.test(url)) continue;     // 검색·구독 같은 다른 활동 제외
      if (!url && !/^Watched|시청/.test(e.title || '')) continue;
      const ch = (e.subtitles && e.subtitles[0] && e.subtitles[0].name) || '';
      const t = new Date(e.time);
      if (isNaN(t)) continue;
      out.push({ title: cleanTitle(e.title || ''), channel: strip(ch), time: t, music: (e.header || '') === 'YouTube Music' });
    }
    return out;
  }
  const EN_MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  function parseDateText(s) {
    s = strip(s);
    let m = s.match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\.?\s*(오전|오후)?\s*(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (m) {
      let h = +m[5]; if (m[4] === '오후' && h < 12) h += 12; if (m[4] === '오전' && h === 12) h = 0;
      return new Date(+m[1], +m[2] - 1, +m[3], h, +m[6], +(m[7] || 0));
    }
    m = s.match(/([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),\s*(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?/i);
    if (m && EN_MON[m[1].toLowerCase()] !== undefined) {
      let h = +m[4]; const ap = (m[7] || '').toUpperCase(); if (ap === 'PM' && h < 12) h += 12; if (ap === 'AM' && h === 12) h = 0;
      return new Date(+m[3], EN_MON[m[1].toLowerCase()], +m[2], h, +m[5], +(m[6] || 0));
    }
    return null;
  }
  function parseHTML(html) {
    const out = [];
    const cells = html.split(/<div class="content-cell[^"]*mdl-typography--body-1"[^>]*>/).slice(1);
    for (const raw of cells) {
      const cell = raw.split('</div>')[0];
      const links = [...cell.matchAll(/<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
      const watch = links.find(l => /youtube\.com\/watch|youtu\.be\//.test(l[1]));
      if (!watch) continue;
      if (/Google Ads|Google 광고/.test(raw.slice(0, 1200))) continue;
      const ch = links.find(l => /youtube\.com\/(channel|@|c\/|user)/.test(l[1]));
      const parts = cell.split(/<br\s*\/?>/).map(strip).filter(Boolean);
      let t = null;
      for (let i = parts.length - 1; i >= 0 && !t; i--) t = parseDateText(parts[i]);
      if (!t) continue;
      out.push({ title: cleanTitle(watch[2]), channel: ch ? strip(ch[2]) : '', time: t, music: /YouTube Music/.test(raw.slice(0, 600)) });
    }
    return out;
  }
  function parseHistory(text) {
    const s = String(text || '').replace(/^\uFEFF/, '').trim();
    if (!s) return { entries: [], format: 'empty' };
    if (s[0] === '[') {
      let arr; try { arr = JSON.parse(s); } catch (e) { return { entries: [], format: 'bad-json' }; }
      return { entries: parseJSON(arr), format: 'json' };
    }
    if (/<html|<div/i.test(s)) return { entries: parseHTML(s), format: 'html' };
    return { entries: [], format: 'unknown' };
  }

  // ── 3. 요약 ──
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const pad = n => String(n).padStart(2, '0');
  const dayKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  function topN(map, n) { return [...map.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n); }
  function summarize(entries, year) {
    const es = entries.filter(e => e.time.getFullYear() === year && !e.music);
    const ch = new Map(), hour = new Array(24).fill(0), mon = new Array(12).fill(0), wd = new Array(7).fill(0), days = new Set(), vids = new Map();
    for (const e of es) {
      const c = e.channel || '(채널 정보 없음)';
      ch.set(c, (ch.get(c) || 0) + 1);
      hour[e.time.getHours()]++; mon[e.time.getMonth()]++; wd[e.time.getDay()]++; days.add(dayKey(e.time));
      if (e.title) vids.set(e.title, (vids.get(e.title) || 0) + 1);
    }
    const sorted = [...days].sort(); let best = 0, cur = 0, prev = null;
    for (const k of sorted) {
      const d = new Date(k + 'T00:00:00'); cur = prev && (d - prev) === 86400000 ? cur + 1 : 1; best = Math.max(best, cur); prev = d;
    }
    const argmax = a => a.reduce((bi, v, i) => v > a[bi] ? i : bi, 0);
    const first = es.length ? es.reduce((a, b) => a.time < b.time ? a : b) : null;
    const re = topN(vids, 1)[0];
    return {
      year, total: es.length, channels: ch.size, activeDays: days.size, streak: best,
      topChannels: topN(ch, 5).map(([name, n]) => ({ name, n })),
      peakHour: es.length ? argmax(hour) : null, topMonth: es.length ? argmax(mon) + 1 : null, topWeekday: es.length ? WD[argmax(wd)] : null,
      first: first ? { title: first.title, date: dayKey(first.time) } : null,
      rewatch: re && re[1] > 1 ? { title: re[0], n: re[1] } : null,
      hours: hour, months: mon,
    };
  }
  function nickname(s) {
    if (!s.total) return '아직 기록이 없어요';
    const h = s.peakHour;
    if (h >= 0 && h < 5) return '새벽 탐험가';
    if (h < 9) return '아침 루틴러';
    if (h < 18) return '낮 시간 알뜰 시청러';
    if (h < 22) return '퇴근길 정주행러';
    return '야행성 몰아보기러';
  }

  // ── 4. 공유 카드 (SVG 1080×1350, 크림·코랄) ──
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function clip(s, n) { s = String(s); let w = 0, out = ''; for (const ch of s) { w += /[\u1100-\uD7AF\u3000-\u9FFF]/.test(ch) ? 1 : 0.55; if (w > n) return out + '…'; out += ch; } return out; }
  function toCardSVG(s, opt) {
    opt = opt || {};
    const C = { bg: '#F6ECE1', paper: '#FFFBF6', ink: '#1A1917', mut: '#6A6158', coral: '#C9644C', ct: '#A94832', line: '#D6C4B0', sage: '#4E6A55', tint: '#FBEAE2' };
    const F = "Pretendard, 'Noto Sans KR', 'Noto Sans CJK KR', 'Apple SD Gothic Neo', sans-serif";
    const T = (x, y, t, sz, w, fill, anchor) => `<text x="${x}" y="${y}" font-family="${F}" font-size="${sz}" font-weight="${w}" fill="${fill}"${anchor ? ` text-anchor="${anchor}"` : ''}>${esc(t)}</text>`;
    const o = [];
    o.push(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">`);
    o.push(`<rect width="1080" height="1350" fill="${C.bg}"/>`);
    o.push(`<rect x="72" y="72" width="936" height="1206" rx="32" fill="${C.paper}" stroke="${C.line}" stroke-width="3"/>`);
    // 티켓 절취선
    o.push(`<line x1="112" y1="424" x2="968" y2="424" stroke="${C.line}" stroke-width="3" stroke-dasharray="14 12"/>`);
    o.push(`<circle cx="72" cy="424" r="28" fill="${C.bg}"/><circle cx="1008" cy="424" r="28" fill="${C.bg}"/>`);
    o.push(T(124, 160, (opt.name ? opt.name + '의 ' : '나의 ') + s.year + ' 시청 리캡', 40, 700, C.mut));
    o.push(T(124, 272, nickname(s), 84, 800, C.ink));
    o.push(`<rect x="124" y="300" width="${Math.min(800, 70 * [...nickname(s)].length)}" height="8" fill="${C.coral}"/>`);
    o.push(T(124, 372, s.total ? `가장 많이 본 시간 ${s.peakHour}시 · ${s.topWeekday}요일 · ${s.topMonth}월` : '시청 기록 파일을 넣어 주세요', 34, 600, C.ct));
    const stats = [[String(s.total), '편 시청'], [String(s.activeDays), '일 동안'], [String(s.streak), '일 연속'], [String(s.channels), '개 채널']];
    stats.forEach(([n, l], i) => { const x = 124 + i * 214; o.push(T(x, 540, n, 72, 800, C.ink)); o.push(T(x, 588, l, 30, 500, C.mut)); });
    o.push(T(124, 690, '많이 본 채널', 34, 700, C.ink));
    s.topChannels.slice(0, 5).forEach((c, i) => {
      const y = 760 + i * 72;
      if (i === 0) o.push(`<rect x="112" y="${y - 50}" width="856" height="66" rx="14" fill="${C.tint}" stroke="${C.coral}" stroke-width="2"/>`);
      o.push(T(140, y, String(i + 1), 34, 800, i === 0 ? C.ct : C.mut));
      o.push(T(196, y, clip(c.name, 22), 34, i === 0 ? 700 : 500, C.ink));
      o.push(T(944, y, c.n + '편', 32, 600, C.mut, 'end'));
    });
    const foot = s.rewatch ? `가장 여러 번 본 영상: ${clip(s.rewatch.title, 20)} (${s.rewatch.n}번)` : (s.first ? `올해 첫 영상: ${clip(s.first.title, 22)}` : '');
    if (foot) o.push(T(124, 1166, foot, 28, 500, C.ink));
    o.push(T(124, 1226, opt.sample ? '예시 데이터로 만든 카드 · AI머니 체험판' : '내 시청 기록 파일로 만든 카드 · AI머니 체험판', 26, 500, C.mut));
    o.push(`</svg>`);
    return o.join('');
  }

  // ── 5. 예시 데이터 (가상의 채널·영상, 시드 고정) ──
  function sample(year, n) {
    year = year || 2026; n = n || 640;
    let x = 20261201; const rnd = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648;
    const chans = [['요리하는 곰', 0.24], ['퇴근길 경제', 0.18], ['10분 홈트', 0.15], ['고양이 일기', 0.13], ['AI 툴 리뷰', 0.11], ['캠핑 브이로그', 0.1], ['오늘의 노래방', 0.09]];
    const vids = { '요리하는 곰': ['5분 김치볶음밥', '자취 밑반찬 3종', '에어프라이어 군고구마'], '퇴근길 경제': ['연말정산 미리 보기', '적금 vs 예금'], '10분 홈트': ['아침 스트레칭 10분', '거북목 풀기'], '고양이 일기': ['박스를 사랑하는 고양이', '첫눈 본 고양이'], 'AI 툴 리뷰': ['무료 AI 번역기 비교', 'AI로 표 만들기'], '캠핑 브이로그': ['겨울 차박 준비물'], '오늘의 노래방': ['겨울 발라드 모음'] };
    const out = [];
    for (let i = 0; i < n; i++) {
      let r = rnd(), c = chans[0][0]; for (const [name, p] of chans) { if (r < p) { c = name; break; } r -= p; }
      const mon = Math.floor(rnd() * 11), day = 1 + Math.floor(rnd() * 28);
      const hr = [7, 8, 12, 13, 19, 20, 21, 21, 22, 22, 23, 1][Math.floor(rnd() * 12)];
      const v = vids[c][Math.floor(rnd() * vids[c].length)];
      const t = new Date(year, mon, day, hr, Math.floor(rnd() * 60));
      out.push({ header: 'YouTube', title: 'Watched ' + v, titleUrl: 'https://www.youtube.com/watch?v=sample' + i, subtitles: [{ name: c, url: 'https://www.youtube.com/channel/sample' }], time: t.toISOString(), products: ['YouTube'] });
    }
    return out;
  }

  const K = { QUESTIONS, WAYS, HELP, diagnose, parseHistory, parseDateText, summarize, nickname, toCardSVG, sample };
  if (typeof module !== 'undefined' && module.exports) module.exports = K; else root.K = K;
})(typeof window !== 'undefined' ? window : globalThis);
